// 네이버 검색 API로 웹소설 카탈로그를 시딩하는 실행 스크립트.
// 사용: npm run seed -- 회귀 빙의 능력각성
import { NaverBookSearchAdapter } from "../src/infrastructure/adapters/naver-book-search.adapter";
import { PostgresWorkRepository } from "../src/infrastructure/postgres/work-repository";
import { SeedService } from "../src/services/seed.service";

async function main() {
  const queries = process.argv.slice(2);
  if (queries.length === 0) {
    console.error("사용법: npm run seed -- <검색어1> <검색어2> ...");
    process.exit(1);
  }

  const seedService = new SeedService(new NaverBookSearchAdapter(), new PostgresWorkRepository());

  for (const query of queries) {
    const { created, skipped } = await seedService.seedByQuery(query);
    console.log(`"${query}" 시딩 완료 — 생성 ${created}건, 중복 스킵 ${skipped}건`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
