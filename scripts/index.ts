// outbox_events에 쌓인 미처리 이벤트를 OpenSearch에 반영하는 실행 스크립트.
// 사용: npm run index
import { Indexer } from "../src/infrastructure/indexer/indexer";
import { OpenSearchWorkRepository } from "../src/infrastructure/opensearch/work-repository";

async function main() {
  const indexer = new Indexer(new OpenSearchWorkRepository());
  const { processed } = await indexer.processPendingEvents();
  console.log(`색인 처리 완료 — ${processed}건`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
