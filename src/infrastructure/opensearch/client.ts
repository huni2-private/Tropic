// OpenSearch 클라이언트 — 검색 전용 읽기 경로. 이 클라이언트로는 쓰기(색인)만 하고, 트랜잭션 데이터는 다루지 않는다
import { Client } from "@opensearch-project/opensearch";

let client: Client | null = null;

export function getOpenSearchClient(): Client {
  if (!client) {
    const node = process.env.OPENSEARCH_URL;
    if (!node) {
      throw new Error("OPENSEARCH_URL 환경변수가 설정되지 않았습니다.");
    }
    client = new Client({ node });
  }
  return client;
}

export const WORKS_INDEX = "works";
