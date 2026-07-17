// Design Ref: §2.2, §9.4 — outbox_events를 폴링해 PostgreSQL 변경사항을 OpenSearch에 반영하는 배치 프로세서.
// 색인용 읽기 모델은 WorkRepository를 거치지 않고 직접 조인 조회한다 — Indexer는 여러 테이블을 조합해
// 검색 문서를 만드는 CQRS 프로젝터 역할이라, 트랜잭션 쓰기용으로 설계된 도메인 Repository와 관심사가 다르다.
import type { WorkSearchRepository } from "@/domain/repositories/work-search-repository";
import type { MediaType } from "@/domain/work";
import { getPostgresPool } from "../postgres/client";

interface OutboxEventRow {
  id: string;
  aggregate_type: string;
  aggregate_id: string;
}

interface WorkProjectionRow {
  id: string;
  media_type: MediaType;
  title: string;
  author: string;
  cover_image_url: string | null;
  synopsis: string | null;
  platforms: string[] | null;
  trope_tag_names: string[] | null;
  avg_rating: string | null;
  review_count: string;
}

export class Indexer {
  constructor(private readonly searchRepository: WorkSearchRepository) {}

  async processPendingEvents(limit = 50): Promise<{ processed: number }> {
    const pool = getPostgresPool();
    const pending = await pool.query<OutboxEventRow>(
      `SELECT id, aggregate_type, aggregate_id FROM outbox_events
       WHERE processed_at IS NULL ORDER BY created_at ASC LIMIT $1`,
      [limit],
    );

    let processed = 0;
    for (const event of pending.rows) {
      if (event.aggregate_type === "work") {
        await this.indexWork(event.aggregate_id);
      }
      await pool.query("UPDATE outbox_events SET processed_at = NOW() WHERE id = $1", [event.id]);
      processed += 1;
    }

    return { processed };
  }

  private async indexWork(workId: string): Promise<void> {
    const pool = getPostgresPool();

    const result = await pool.query<WorkProjectionRow>(
      `SELECT
         w.id, w.media_type, w.title, w.author, w.cover_image_url, w.synopsis,
         array_remove(array_agg(DISTINCT pl.platform::text), NULL) AS platforms,
         array_remove(
           array_agg(DISTINCT tt.name) FILTER (WHERE tt.status = 'approved'),
           NULL
         ) AS trope_tag_names,
         AVG(r.rating) AS avg_rating,
         COUNT(DISTINCT r.id) AS review_count
       FROM works w
       LEFT JOIN platform_links pl ON pl.work_id = w.id
       LEFT JOIN work_trope_tags wtt ON wtt.work_id = w.id
       LEFT JOIN trope_tags tt ON tt.id = wtt.trope_tag_id
       LEFT JOIN reviews r ON r.work_id = w.id
       WHERE w.id = $1
       GROUP BY w.id`,
      [workId],
    );

    const row = result.rows[0];
    if (!row) return;

    await this.searchRepository.indexWork({
      workId: row.id,
      mediaType: row.media_type,
      title: row.title,
      author: row.author,
      coverImageUrl: row.cover_image_url,
      synopsis: row.synopsis,
      tropeTagNames: row.trope_tag_names ?? [],
      platforms: row.platforms ?? [],
      avgRating: row.avg_rating ? parseFloat(row.avg_rating) : 0,
      reviewCount: row.review_count ? parseInt(row.review_count, 10) : 0,
    });
  }
}
