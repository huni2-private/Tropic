// GET /api/works/:id/trope-tags — 작품에 달린 트로프 태그 + 득표수 (승인/심사중 모두 포함)
import { NextResponse } from "next/server";
import { PostgresTropeTagRepository } from "@/infrastructure/postgres/trope-tag-repository";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const tropeTagRepository = new PostgresTropeTagRepository();
  const tags = await tropeTagRepository.listByWork(id);
  return NextResponse.json({ data: tags });
}
