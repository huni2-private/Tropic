// Design Ref: §9.4 — 마이 리스트 구현체
import type { CollectionRepository } from "@/domain/repositories/collection-repository";
import type { CollectionItem, CollectionStatus } from "@/domain/collection-item";
import { getPostgresPool } from "./client";

interface CollectionItemRow {
  user_id: string;
  work_id: string;
  status: CollectionStatus;
  updated_at: Date;
}

function toCollectionItem(row: CollectionItemRow): CollectionItem {
  return {
    userId: row.user_id,
    workId: row.work_id,
    status: row.status,
    updatedAt: row.updated_at,
  };
}

export class PostgresCollectionRepository implements CollectionRepository {
  async upsert(userId: string, workId: string, status: CollectionStatus): Promise<CollectionItem> {
    const pool = getPostgresPool();
    const result = await pool.query<CollectionItemRow>(
      `INSERT INTO collection_items (user_id, work_id, status)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, work_id) DO UPDATE SET status = EXCLUDED.status, updated_at = NOW()
       RETURNING *`,
      [userId, workId, status],
    );
    return toCollectionItem(result.rows[0]);
  }

  async listByUser(userId: string): Promise<CollectionItem[]> {
    const pool = getPostgresPool();
    const result = await pool.query<CollectionItemRow>(
      "SELECT * FROM collection_items WHERE user_id = $1 ORDER BY updated_at DESC",
      [userId],
    );
    return result.rows.map(toCollectionItem);
  }
}
