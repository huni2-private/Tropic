// Design Ref: §9.4, §7 Security — 트로프 태그 제안·투표·승격 구현체.
// 득표 임계치(APPROVAL_VOTE_THRESHOLD)는 Plan §9 Next Steps에 남아있던 TBD 항목의 잠정값이다 —
// 운영 데이터를 보고 조정할 것.
import type {
  TropeTagRepository,
  WorkTropeTagView,
} from "@/domain/repositories/trope-tag-repository";
import type { NewTropeTag, TropeTag, TropeTagSource } from "@/domain/trope-tag";
import { getPostgresPool } from "./client";

const APPROVAL_VOTE_THRESHOLD = 5;

interface TropeTagRow {
  id: string;
  name: string;
  status: TropeTag["status"];
  proposed_by: string | null;
  created_at: Date;
}

function toTropeTag(row: TropeTagRow): TropeTag {
  return {
    id: row.id,
    name: row.name,
    status: row.status,
    proposedBy: row.proposed_by,
    createdAt: row.created_at,
  };
}

export class PostgresTropeTagRepository implements TropeTagRepository {
  async findByName(name: string): Promise<TropeTag | null> {
    const pool = getPostgresPool();
    const result = await pool.query<TropeTagRow>("SELECT * FROM trope_tags WHERE name = $1", [name]);
    return result.rows[0] ? toTropeTag(result.rows[0]) : null;
  }

  async propose(tag: NewTropeTag): Promise<TropeTag> {
    const pool = getPostgresPool();
    const result = await pool.query<TropeTagRow>(
      `INSERT INTO trope_tags (name, status, proposed_by)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [tag.name, tag.status, tag.proposedBy],
    );
    return toTropeTag(result.rows[0]);
  }

  async listPending(): Promise<TropeTag[]> {
    const pool = getPostgresPool();
    const result = await pool.query<TropeTagRow>(
      "SELECT * FROM trope_tags WHERE status = 'pending' ORDER BY created_at ASC",
    );
    return result.rows.map(toTropeTag);
  }

  async listByWork(workId: string): Promise<WorkTropeTagView[]> {
    const pool = getPostgresPool();
    const result = await pool.query<TropeTagRow & { vote_score: number }>(
      `SELECT tt.*, wtt.vote_score
       FROM work_trope_tags wtt
       JOIN trope_tags tt ON tt.id = wtt.trope_tag_id
       WHERE wtt.work_id = $1
       ORDER BY wtt.vote_score DESC`,
      [workId],
    );
    return result.rows.map((row) => ({ ...toTropeTag(row), voteScore: row.vote_score }));
  }

  async vote(workId: string, tropeTagId: string, userId: string, source: TropeTagSource): Promise<void> {
    const pool = getPostgresPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      await client.query(
        `INSERT INTO work_trope_tags (work_id, trope_tag_id, source, vote_score)
         VALUES ($1, $2, $3, 0)
         ON CONFLICT (work_id, trope_tag_id) DO NOTHING`,
        [workId, tropeTagId, source],
      );

      const voteResult = await client.query(
        `INSERT INTO trope_tag_votes (user_id, work_id, trope_tag_id)
         VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING
         RETURNING user_id`,
        [userId, workId, tropeTagId],
      );

      if (voteResult.rowCount === 0) {
        // 이미 투표한 경우 아무 변화 없이 종료
        await client.query("ROLLBACK");
        return;
      }

      const updateResult = await client.query<{ vote_score: number }>(
        `UPDATE work_trope_tags SET vote_score = vote_score + 1
         WHERE work_id = $1 AND trope_tag_id = $2
         RETURNING vote_score`,
        [workId, tropeTagId],
      );
      const newScore = updateResult.rows[0].vote_score;

      if (newScore >= APPROVAL_VOTE_THRESHOLD) {
        const approvalResult = await client.query(
          `UPDATE trope_tags SET status = 'approved'
           WHERE id = $1 AND status = 'pending'
           RETURNING id`,
          [tropeTagId],
        );
        if ((approvalResult.rowCount ?? 0) > 0) {
          await client.query(
            `INSERT INTO outbox_events (aggregate_type, aggregate_id, event_type, payload)
             VALUES ('work', $1, 'tag_approved', $2)`,
            [workId, JSON.stringify({ workId, tropeTagId })],
          );
        }
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async attachAutoTag(workId: string, tropeTagId: string): Promise<void> {
    const pool = getPostgresPool();
    await pool.query(
      `INSERT INTO work_trope_tags (work_id, trope_tag_id, source, vote_score)
       VALUES ($1, $2, 'llm_auto', 0)
       ON CONFLICT (work_id, trope_tag_id) DO NOTHING`,
      [workId, tropeTagId],
    );
  }

  // 어드민 승인 — 이 태그가 이미 연결된 모든 작품을 재색인 대상으로 outbox에 발행한다 (다대다 관계라 여러 건일 수 있음)
  async approve(tropeTagId: string): Promise<void> {
    const pool = getPostgresPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query(
        `UPDATE trope_tags SET status = 'approved' WHERE id = $1 AND status = 'pending' RETURNING id`,
        [tropeTagId],
      );
      if ((result.rowCount ?? 0) > 0) {
        const affectedWorks = await client.query<{ work_id: string }>(
          "SELECT work_id FROM work_trope_tags WHERE trope_tag_id = $1",
          [tropeTagId],
        );
        for (const row of affectedWorks.rows) {
          await client.query(
            `INSERT INTO outbox_events (aggregate_type, aggregate_id, event_type, payload)
             VALUES ('work', $1, 'tag_approved', $2)`,
            [row.work_id, JSON.stringify({ workId: row.work_id, tropeTagId })],
          );
        }
      }
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  async reject(tropeTagId: string): Promise<void> {
    const pool = getPostgresPool();
    await pool.query(`UPDATE trope_tags SET status = 'rejected' WHERE id = $1 AND status = 'pending'`, [
      tropeTagId,
    ]);
  }
}
