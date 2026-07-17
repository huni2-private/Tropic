// Design Ref: §3.4, §9.1 — OpenSearch(검색 전용 읽기) 구현체가 따라야 할 계약. 검색·추천은 반드시 이 인터페이스를 경유한다
import type { MediaType } from "../work";

export interface TropeSearchCriteria {
  include?: string[];
  exclude?: string[];
  mediaType?: MediaType;
  page?: number;
  pageSize?: number;
}

export interface WorkSearchResult {
  workId: string;
  title: string;
  author: string;
  coverImageUrl: string | null;
  tropeTagNames: string[];
  avgRating: number;
}

export interface WorkSearchDocument {
  workId: string;
  mediaType: MediaType;
  title: string;
  author: string;
  coverImageUrl: string | null;
  synopsis: string | null;
  tropeTagNames: string[];
  platforms: string[];
  avgRating: number;
  reviewCount: number;
}

export interface WorkSearchRepository {
  search(criteria: TropeSearchCriteria): Promise<{ results: WorkSearchResult[]; total: number }>;
  findSimilar(workId: string, limit?: number): Promise<WorkSearchResult[]>;
  indexWork(doc: WorkSearchDocument): Promise<void>;
}
