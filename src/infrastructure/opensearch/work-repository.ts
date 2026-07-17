// Design Ref: §3.4, §9.4 — 트로프 다중조건(포함/제외) 검색과 색인을 담당하는 구현체 (OpenSearch)
import type {
  TropeSearchCriteria,
  WorkSearchDocument,
  WorkSearchRepository,
  WorkSearchResult,
} from "@/domain/repositories/work-search-repository";
import { getOpenSearchClient, WORKS_INDEX } from "./client";

interface OpenSearchHit {
  _source: WorkSearchResult;
}

interface OpenSearchSearchResponseBody {
  hits: {
    total: number | { value: number };
    hits: OpenSearchHit[];
  };
}

export class OpenSearchWorkRepository implements WorkSearchRepository {
  async search(criteria: TropeSearchCriteria): Promise<{ results: WorkSearchResult[]; total: number }> {
    const client = getOpenSearchClient();
    const { include = [], exclude = [], mediaType, page = 1, pageSize = 20 } = criteria;

    const filter: object[] = [];
    if (mediaType) filter.push({ term: { mediaType } });
    for (const tag of include) filter.push({ term: { tropeTagNames: tag } });

    const mustNot = exclude.map((tag) => ({ term: { tropeTagNames: tag } }));

    const response = await client.search({
      index: WORKS_INDEX,
      body: {
        query: { bool: { filter, must_not: mustNot } },
        from: (page - 1) * pageSize,
        size: pageSize,
      },
    });

    const body = response.body as OpenSearchSearchResponseBody;
    const total = typeof body.hits.total === "number" ? body.hits.total : body.hits.total.value;

    return {
      results: body.hits.hits.map((hit) => hit._source),
      total,
    };
  }

  // Design Ref: §2.2, FR-03 — 트로프 조합 유사도 기반 추천 (more_like_this)
  async findSimilar(workId: string, limit = 6): Promise<WorkSearchResult[]> {
    const client = getOpenSearchClient();
    const response = await client.search({
      index: WORKS_INDEX,
      body: {
        query: {
          more_like_this: {
            fields: ["tropeTagNames", "title", "synopsis"],
            like: [{ _index: WORKS_INDEX, _id: workId }],
            min_term_freq: 1,
            min_doc_freq: 1,
          },
        },
        size: limit,
      },
    });

    const body = response.body as OpenSearchSearchResponseBody;
    return body.hits.hits.map((hit) => hit._source);
  }

  async indexWork(doc: WorkSearchDocument): Promise<void> {
    const client = getOpenSearchClient();
    await client.index({
      index: WORKS_INDEX,
      id: doc.workId,
      body: doc,
      refresh: true,
    });
  }
}
