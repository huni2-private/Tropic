// GET /api/admin/trope-tags/pending — 승인 대기 태그 목록
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/require-admin";
import { PostgresTropeTagRepository } from "@/infrastructure/postgres/trope-tag-repository";

export async function GET() {
  const guard = await requireAdminSession();
  if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const tropeTagRepository = new PostgresTropeTagRepository();
  const tags = await tropeTagRepository.listPending();
  return NextResponse.json({ data: tags });
}
