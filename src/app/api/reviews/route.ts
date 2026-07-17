// POST /api/reviews — 리뷰·별점 작성
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { PostgresReviewRepository } from "@/infrastructure/postgres/review-repository";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
      { status: 401 },
    );
  }

  const body = await request.json();
  const { workId, rating, comment } = body as { workId?: string; rating?: number; comment?: string };
  if (!workId || !rating || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "workId, rating(1~5)이 필요합니다." } },
      { status: 400 },
    );
  }

  const reviewRepository = new PostgresReviewRepository();
  const review = await reviewRepository.create({
    workId,
    userId: session.user.id,
    rating,
    comment: comment ?? null,
  });
  return NextResponse.json({ data: review }, { status: 201 });
}
