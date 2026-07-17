// GET /api/works?include=회귀,능력각성&exclude=하렘&page=1 — 트로프 다중조건 검색
import { NextRequest, NextResponse } from "next/server";
import { SearchService } from "@/services/search.service";
import { OpenSearchWorkRepository } from "@/infrastructure/opensearch/work-repository";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const include = searchParams.get("include")?.split(",").filter(Boolean) ?? [];
  const exclude = searchParams.get("exclude")?.split(",").filter(Boolean) ?? [];
  const page = Number(searchParams.get("page") ?? "1");

  const searchService = new SearchService(new OpenSearchWorkRepository());

  try {
    const { results, total } = await searchService.search({
      include,
      exclude,
      mediaType: "novel",
      page,
    });
    return NextResponse.json({ data: results, pagination: { total, page } });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: { code: "SEARCH_ERROR", message: "검색 중 오류가 발생했습니다." } },
      { status: 500 },
    );
  }
}
