// POST /api/admin/trope-tags/:id/approve — 태그 승인 (연결된 모든 작품 재색인 트리거)
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/require-admin";
import { PostgresTropeTagRepository } from "@/infrastructure/postgres/trope-tag-repository";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminSession();
  if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const { id } = await params;
  const tropeTagRepository = new PostgresTropeTagRepository();
  await tropeTagRepository.approve(id);
  return NextResponse.json({ data: { success: true } });
}
