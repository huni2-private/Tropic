// Design Ref: §2.2 시딩 흐름, §11.2 4 — 카탈로그 초기 시딩 오케스트레이션 (Application 레이어)
//
// 알려진 공백: CatalogSourceAdapter(네이버 검색 API)는 표지·줄거리·저자만 주고, 리디북스·카카오페이지
// 등 실제 열람 링크(PlatformLink)는 확보하지 못한다. 이 서비스는 Work만 생성하며, PlatformLink는
// module-5 어드민 "카탈로그 관리"에서 수동 입력하거나 별도 매칭 로직이 필요하다 — Plan/Design 문서에
// 명시적으로 반영되지 않았던 공백이라 여기 기록해둔다.
import type { CatalogSourceAdapter } from "@/domain/repositories/catalog-source-adapter";
import type { WorkRepository } from "@/domain/repositories/work-repository";

export interface SeedResult {
  created: number;
  skipped: number;
}

export class SeedService {
  constructor(
    private readonly catalogSource: CatalogSourceAdapter,
    private readonly workRepository: WorkRepository,
  ) {}

  async seedByQuery(query: string): Promise<SeedResult> {
    const rawWorks = await this.catalogSource.fetchByQuery(query);
    let created = 0;
    let skipped = 0;

    for (const raw of rawWorks) {
      const existing = await this.workRepository.findByTitleAndAuthor(raw.title, raw.author);
      if (existing) {
        skipped += 1;
        continue;
      }

      await this.workRepository.create({
        mediaType: "novel",
        title: raw.title,
        author: raw.author,
        coverImageUrl: raw.coverImageUrl,
        synopsis: raw.synopsis,
      });
      created += 1;
    }

    return { created, skipped };
  }
}
