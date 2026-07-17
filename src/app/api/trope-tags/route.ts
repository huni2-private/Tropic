// POST /api/trope-tags — 트로프 태그 제안 (제안과 동시에 해당 작품에 1표 투표된 상태로 시작)
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth-options";
import { TaggingService } from "@/services/tagging.service";
import { PostgresTropeTagRepository } from "@/infrastructure/postgres/trope-tag-repository";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." } },
      { status: 401 },
    );
  }

  const body = await request.json();
  const { name, workId } = body as { name?: string; workId?: string };
  if (!name?.trim() || !workId) {
    return NextResponse.json(
      { error: { code: "INVALID_INPUT", message: "name, workId가 필요합니다." } },
      { status: 400 },
    );
  }

  const taggingService = new TaggingService(new PostgresTropeTagRepository());
  const tag = await taggingService.proposeTag(name.trim(), session.user.id, workId);
  return NextResponse.json({ data: tag }, { status: 201 });
}
