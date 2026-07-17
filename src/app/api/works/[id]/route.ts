// GET /api/works/:id — 작품 상세 (플랫폼 링크 포함)
import { NextResponse } from "next/server";
import { PostgresWorkRepository } from "@/infrastructure/postgres/work-repository";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workRepository = new PostgresWorkRepository();
  const work = await workRepository.findById(id);

  if (!work) {
    return NextResponse.json(
      { error: { code: "WORK_NOT_FOUND", message: "작품을 찾을 수 없습니다." } },
      { status: 404 },
    );
  }

  return NextResponse.json({ data: work });
}
