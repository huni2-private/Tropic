// Design Ref: §9.4, §11.2 6 — 트로프 다중조건 검색 오케스트레이션 (Application 레이어)
import type {
  TropeSearchCriteria,
  WorkSearchRepository,
  WorkSearchResult,
} from "@/domain/repositories/work-search-repository";

export class SearchService {
  constructor(private readonly searchRepository: WorkSearchRepository) {}

  async search(criteria: TropeSearchCriteria): Promise<{ results: WorkSearchResult[]; total: number }> {
    return this.searchRepository.search(criteria);
  }
}
