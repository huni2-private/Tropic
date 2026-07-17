// Design Ref: §3.5, §9.4 — 네이버 검색 API(도서)로 초기 카탈로그를 시딩하는 어댑터.
// 표지·줄거리 요약·저자만 확보 가능하고, 리디북스·카카오페이지 등 실제 열람 링크는 이 API로 얻을 수 없다.
import type { CatalogSourceAdapter, RawWorkData } from "@/domain/repositories/catalog-source-adapter";

interface NaverBookItem {
  title: string;
  link: string;
  image: string;
  author: string;
  description: string;
}

interface NaverBookSearchResponse {
  items: NaverBookItem[];
}

function stripNaverMarkup(text: string): string {
  return text.replace(/<\/?b>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"');
}

export class NaverBookSearchAdapter implements CatalogSourceAdapter {
  async fetchByQuery(query: string): Promise<RawWorkData[]> {
    const clientId = process.env.NAVER_API_CLIENT_ID;
    const clientSecret = process.env.NAVER_API_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error("NAVER_API_CLIENT_ID/NAVER_API_CLIENT_SECRET 환경변수가 설정되지 않았습니다.");
    }

    const url = new URL("https://openapi.naver.com/v1/search/book.json");
    url.searchParams.set("query", query);
    url.searchParams.set("display", "20");

    const response = await fetch(url, {
      headers: {
        "X-Naver-Client-Id": clientId,
        "X-Naver-Client-Secret": clientSecret,
      },
    });

    if (!response.ok) {
      throw new Error(`네이버 검색 API 호출 실패: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as NaverBookSearchResponse;

    return data.items.map((item) => ({
      title: stripNaverMarkup(item.title),
      author: stripNaverMarkup(item.author),
      coverImageUrl: item.image || null,
      synopsis: item.description ? stripNaverMarkup(item.description) : null,
      infoUrl: item.link,
    }));
  }
}
