// works 인덱스를 생성하는 1회성 설정 스크립트 (Design §3.4 매핑) — 이미 존재하면 건너뛴다.
// 주의: nori 분석기(analysis-nori 플러그인)가 클러스터에 설치돼 있어야 한다.
// 사용: npm run setup:opensearch
import { getOpenSearchClient, WORKS_INDEX } from "../src/infrastructure/opensearch/client";

async function main() {
  const client = getOpenSearchClient();

  const exists = await client.indices.exists({ index: WORKS_INDEX });
  if (exists.body) {
    console.log(`"${WORKS_INDEX}" 인덱스가 이미 존재합니다.`);
    return;
  }

  await client.indices.create({
    index: WORKS_INDEX,
    body: {
      mappings: {
        properties: {
          workId: { type: "keyword" },
          mediaType: { type: "keyword" },
          title: { type: "text", analyzer: "nori" },
          author: { type: "keyword" },
          synopsis: { type: "text", analyzer: "nori" },
          tropeTagNames: { type: "keyword" },
          platforms: { type: "keyword" },
          coverImageUrl: { type: "keyword", index: false },
          avgRating: { type: "float" },
          reviewCount: { type: "integer" },
        },
      },
    },
  });

  console.log(`"${WORKS_INDEX}" 인덱스를 생성했습니다.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
