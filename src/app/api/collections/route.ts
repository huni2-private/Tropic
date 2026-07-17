// GET/POST /api/collections — 마이 리스트 조회·추가
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { PostgresCollectionRepository } from "@/infrastructure/postgres/collection-repository";
import type { CollectionStatus } from "@/domain/collection-item";

const VALID_STATUSES: CollectionStatus[] = ["want_to_read", "reading", "completed"];

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
      { status: 401 },
    );
  }

  const collectionRepository = new PostgresCollectionRepository();
  const items = await collectionRepository.listByUser(session.user.id);
  return NextResponse.json({ data: items });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
      { status: 401 },
    );
  }

  const body = await request.json();
  const { workId, status } = body as { workId?: string; status?: string };
  if (!workId || !status || !VALID_STATUSES.includes(status as CollectionStatus)) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_INPUT",
          message: "workId, status(want_to_read/reading/completed)가 필요합니다.",
        },
      },
      { status: 400 },
    );
  }

  const collectionRepository = new PostgresCollectionRepository();
  const item = await collectionRepository.upsert(session.user.id, workId, status as CollectionStatus);
  return NextResponse.json({ data: item }, { status: 201 });
}
