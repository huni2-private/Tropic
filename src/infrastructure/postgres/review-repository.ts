// Design Ref: §9.4 — 리뷰 구현체. 생성 시 평균 평점이 바뀌므로 outbox 이벤트를 함께 발행해
// OpenSearch avgRating을 갱신한다 (Indexer가 reviews를 재집계).
import type { ReviewRepository } from "@/domain/repositories/review-repository";
import type { NewReview, Review } from "@/domain/review";
import { getPostgresPool } from "./client";

interface ReviewRow {
  id: string;
  work_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: Date;
}

function toReview(row: ReviewRow): Review {
  return {
    id: row.id,
    workId: row.work_id,
    userId: row.user_id,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
  };
}

export class PostgresReviewRepository implements ReviewRepository {
  async create(review: NewReview): Promise<Review> {
    const pool = getPostgresPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await client.query<ReviewRow>(
        `INSERT INTO reviews (work_id, user_id, rating, comment)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [review.workId, review.userId, review.rating, review.comment],
      );
      const created = toReview(result.rows[0]);
      await client.query(
        `INSERT INTO outbox_events (aggregate_type, aggregate_id, event_type, payload)
         VALUES ('work', $1, 'review_added', $2)`,
        [created.workId, JSON.stringify({ workId: created.workId })],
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

  async listByWork(workId: string): Promise<Review[]> {
    const pool = getPostgresPool();
    const result = await pool.query<ReviewRow>(
      "SELECT * FROM reviews WHERE work_id = $1 ORDER BY created_at DESC",
      [workId],
    );
    return result.rows.map(toReview);
  }
}
