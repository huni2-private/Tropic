// POST /api/trope-tags/:id/vote — 트로프 태그 투표 (동일 유저 중복 투표는 trope_tag_votes로 무시됨)
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { TaggingService } from "@/services/tagging.service";
import { PostgresTropeTagRepository } from "@/infrastructure/postgres/trope-tag-repository";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
      { status: 401 },
    );
  }

  const { id } = await params;
  const body = await request.json();
  const { workId } = body as { workId?: string };
  if (!workId) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "workId가 필요합니다." } },
      { status: 400 },
    );
  }

  const taggingService = new TaggingService(new PostgresTropeTagRepository());
  await taggingService.voteTag(workId, id, session.user.id);
  return NextResponse.json({ data: { success: true } });
}
