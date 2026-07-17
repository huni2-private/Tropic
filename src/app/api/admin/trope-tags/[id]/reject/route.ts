// POST /api/admin/trope-tags/:id/reject — 태그 거부 (Design §5.4 UI 체크리스트에는 있었으나 §4.1 API 명세에는 빠져있던 엔드포인트)
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/require-admin";
import { PostgresTropeTagRepository } from "@/infrastructure/postgres/trope-tag-repository";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await requireAdminSession();
  if (guard.error) return NextResponse.json({ error: guard.error }, { status: guard.status });

  const { id } = await params;
  const tropeTagRepository = new PostgresTropeTagRepository();
  await tropeTagRepository.reject(id);
  return NextResponse.json({ data: { success: true } });
}
