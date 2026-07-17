// GET /api/works/:id/similar — 트로프 조합 유사도 기반 추천
import { NextResponse } from "next/server";
import { OpenSearchWorkRepository } from "@/infrastructure/opensearch/work-repository";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const searchRepository = new OpenSearchWorkRepository();
  const results = await searchRepository.findSimilar(id);
  return NextResponse.json({ data: results });
}
