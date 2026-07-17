// 리뷰·별점 도메인 타입
export interface Review {
  id: string;
  workId: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: Date;
}

export type NewReview = Omit<Review, "id" | "createdAt">;
