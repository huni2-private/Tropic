// Design Ref: §9.1 — 리뷰·별점 계약
import type { NewReview, Review } from "../review";

export interface ReviewRepository {
  create(review: NewReview): Promise<Review>;
  listByWork(workId: string): Promise<Review[]>;
}
