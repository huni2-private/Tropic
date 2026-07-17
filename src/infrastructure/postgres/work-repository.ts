// Design Ref: §9.4 — Work 도메인의 source-of-truth 구현체 (PostgreSQL)
import type { WorkRepository } from "@/domain/repositories/work-repository";
import type { NewWork, PlatformLink, Work, WorkWithLinks } from "@/domain/work";
import { getPostgresPool } from "./client";

interface WorkRow {
  id: string;
  media_type: Work["mediaType"];
  title: string;
  author: string;
  cover_image_url: string | null;
  synopsis: string | null;
  created_at: Date;
  updated_at: Date;
}

interface PlatformLinkRow {
  id: string;
  work_id: string;
  platform: PlatformLink["platform"];
  url: string;
}

function toWork(row: WorkRow): Work {
  return {
    id: row.id,
    mediaType: row.media_type,
    title: row.title,
    author: row.author,
    coverImageUrl: row.cover_image_url,
    synopsis: row.synopsis,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toPlatformLink(row: PlatformLinkRow): PlatformLink {
  return {
    id: row.id,
    workId: row.work_id,
    platform: row.platform,
    url: row.url,
  };
}

export class PostgresWorkRepository implements WorkRepository {
  // Design Ref: §2.2 시딩 흐름 — Work 생성과 outbox 이벤트 발행을 한 트랜잭션으로 묶어 색인 유실을 방지한다
  async create(work: NewWork): Promise<Work> {
    const pool = getPostgresPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query<WorkRow>(
        `INSERT INTO works (media_type, title, author, cover_image_url, synopsis)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [work.mediaType, work.title, work.author, work.coverImageUrl, work.synopsis],
      );
      const created = toWork(result.rows[0]);
      await client.query(
        `INSERT INTO outbox_events (aggregate_type, aggregate_id, event_type, payload)
         VALUES ('work', $1, 'created', $2)`,
        [created.id, JSON.stringify({ workId: created.id })],
      );
      await client.query("COMMIT");
      return created;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async findByTitleAndAuthor(title: string, author: string): Promise<Work | null> {
    const pool = getPostgresPool();
    const result = await pool.query<WorkRow>(
      "SELECT * FROM works WHERE title = $1 AND author = $2 LIMIT 1",
      [title, author],
    );
    return result.rows[0] ? toWork(result.rows[0]) : null;
  }

  async findById(id: string): Promise<WorkWithLinks | null> {
    const pool = getPostgresPool();
    const workResult = await pool.query<WorkRow>("SELECT * FROM works WHERE id = $1", [id]);
    const workRow = workResult.rows[0];
    if (!workRow) return null;

    const linksResult = await pool.query<PlatformLinkRow>(
      "SELECT * FROM platform_links WHERE work_id = $1",
      [id],
    );

    return {
      ...toWork(workRow),
      platformLinks: linksResult.rows.map(toPlatformLink),
    };
  }

  async addPlatformLink(link: Omit<PlatformLink, "id">): Promise<PlatformLink> {
    const pool = getPostgresPool();
    const result = await pool.query<PlatformLinkRow>(
      `INSERT INTO platform_links (work_id, platform, url)
       VALUES ($1, $2, $3)
       ON CONFLICT (work_id, platform) DO UPDATE SET url = EXCLUDED.url
       RETURNING *`,
      [link.workId, link.platform, link.url],
    );
    return toPlatformLink(result.rows[0]);
  }

  async listByMediaType(mediaType: Work["mediaType"], limit = 50): Promise<Work[]> {
    const pool = getPostgresPool();
    const result = await pool.query<WorkRow>(
      "SELECT * FROM works WHERE media_type = $1 ORDER BY created_at DESC LIMIT $2",
      [mediaType, limit],
    );
    return result.rows.map(toWork);
  }
}
