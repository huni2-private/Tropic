// 시딩된(줄거리 있는) 웹소설에 LLM 기반 트로프 태그를 부여하는 실행 스크립트.
// 사용: npm run auto-tag
import { PostgresWorkRepository } from "../src/infrastructure/postgres/work-repository";
import { PostgresTropeTagRepository } from "../src/infrastructure/postgres/trope-tag-repository";
import { AutoTaggingService } from "../src/services/auto-tagging.service";
import { getPostgresPool } from "../src/infrastructure/postgres/client";

async function main() {
  const pool = getPostgresPool();
  const result = await pool.query<{ id: string }>(
    "SELECT id FROM works WHERE media_type = 'novel' AND synopsis IS NOT NULL",
  );

  const autoTaggingService = new AutoTaggingService(
    new PostgresWorkRepository(),
    new PostgresTropeTagRepository(),
  );

  for (const row of result.rows) {
    const tags = await autoTaggingService.tagWork(row.id);
    console.log(`${row.id} → [${tags.join(", ")}]`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
