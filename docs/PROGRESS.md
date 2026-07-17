# Tropic 진행 상황 정리 (2026-07-15)

> 세션 간 컨텍스트 연속성을 위한 스냅샷 문서. PDCA 공식 산출물(Plan/Design)이 아니라 "지금까지 뭘 했고 다음에 뭘 할지"를 사람이 빠르게 파악하기 위한 문서다.

---

## 1. 여기까지 오게 된 배경

원래 요청은 "여러 프로젝트 중 OpenSearch를 쓸 만한 곳을 찾아달라"였다. 처음엔 `greOa/green-oasis`(유기농 커머스 커뮤니티)를 골라 README·아키텍처를 다시 썼지만, 경쟁사 조사 중 **오아시스마켓**이라는 이미 자본으로 시장을 선점한 동일 컨셉 서비스가 있다는 게 드러나 폐기했다. 검색·추천(OpenSearch)이 진짜 차별점이 되는 도메인을 다시 찾다가, "웹소설 트로프(설정·클리셰) 기반 통합 검색"이 국내에 제대로 없다는 걸 확인하고 **Tropic**으로 피벗했다.

---

## 2. Plan 단계 요약

- **문제**: 리디북스·카카오페이지는 장르 수준 분류만 제공, 트로프 조합(예: "회귀+능력각성, 하렘 제외") 검색이 안 되고 플랫폼 간 통합 검색도 없다.
- **경쟁사 조사** (`tropic.plan.md` §1.4):
  - **PICKVEL** — 브라우저로 직접 클릭해서 테스트한 결과, 검색결과·메뉴·필터가 전부 눌러도 반응 없는 **정적 목업**이었다. 실질적 경쟁 위협 아님, 다만 같은 아이디어를 시도한 사람이 있다는 신호.
  - **소설넷** — 6개 플랫폼 통합 + 리뷰/별점/컬렉션을 실제로 제공하는 것으로 보이나(직접 테스트는 안 함), 트로프 단위 구조화 태그는 없고 장르 12개 필터만 있음.
  - 결론: 빈 시장이 아니라 "검색 인프라(PICKVEL) + 소셜 레이어(소설넷)"로 절반씩 나뉜 시장. Tropic은 둘을 합치고 구조화된 태그 칩 + 커뮤니티 투표로 차별화.
- **범위**: 웹소설만 (Phase 1). 웹툰·애니메이션·영화는 검증 후 순차 확장 — 지금 코드에 미리 만들지 않는다.
- **기술 스택**: Next.js(App Router) + PostgreSQL(트랜잭션) + OpenSearch(검색/추천), 소비자 UI=Tailwind+shadcn, 어드민=Ant Design, 인증=NextAuth(구글/카카오)+JWT.

## 3. Design 단계 요약

- 아키텍처 3안(A 최소구현 / B 클린아키텍처 / C 실용균형) 중 **B(클린 아키텍처)** 선택 — 확장 로드맵(웹소설→웹툰→애니→영화)을 우선시해 개발 속도 저하(PICKVEL 선점 리스크)를 의도적으로 감수.
- Domain / Application / Infrastructure 계층 분리, `CatalogSourceAdapter` 플랫폼 어댑터 패턴, outbox 이벤트 기반 PostgreSQL→OpenSearch 비동기 동기화.
- 데이터 모델: `Work`(mediaType enum으로 확장 대비), `PlatformLink`, `TropeTag`/`WorkTropeTag`, `User`, `Review`, `CollectionItem`, `outbox_events`.

## 4. Do 단계 요약 (module-1~5, 소스/SQL 파일 61개)

| 모듈 | 핵심 산출물 | 검증 |
|---|---|---|
| module-1 데이터 계층 | 프로젝트 스캐폴딩, Domain 타입, Repository 인터페이스, `PostgresWorkRepository`/`OpenSearchWorkRepository`, `migrations/001_init.sql` | `tsc --noEmit` 통과 |
| module-2 시딩·색인 | `NaverBookSearchAdapter`, `SeedService`(중복방지), `Indexer`(outbox consumer) | 스크립트 실행 시 예상된 에러로 정상 실패 확인 |
| module-3 검색·소비자 UI | `SearchService`, `/api/works*`, 검색/작품상세 페이지, Zustand 트로프 필터, `more_like_this` 추천 | `next build` 통과 |
| module-4 태깅·인증·소셜 | `TaggingService`(제안/투표/자동승격), NextAuth(구글/카카오), 리뷰, 마이리스트 | `next build` 통과 |
| module-5 어드민+LLM | Ant Design 태그 승인/거부 UI, Claude 기반 시놉시스 자동 태깅(`AutoTaggingService`) | `next build` 통과 (16개 라우트) |

### 구현하며 스스로 발견해 고친 설계 공백

Plan/Design 문서에는 없었는데 코드로 옮기면서 드러난 것들 — 전부 그 자리에서 고쳤다.

1. 네이버 검색 API는 표지·저자·줄거리만 주지 리디북스 등 **실제 열람 링크는 못 준다** — `SeedService` 주석에 명시, 아직 해결 안 됨(§6 참고).
2. OpenSearch 색인 문서에 `coverImageUrl`/`avgRating`/`reviewCount` 필드가 원래 누락됨 → `Indexer` 쿼리에 반영.
3. OpenSearch **인덱스 생성 코드 자체가 없었음** (매핑은 문서에만 있었음) → `scripts/setup-opensearch-index.ts` 추가.
4. Design §7 Security가 "중복 투표 방지"를 요구했는데 그걸 가능케 할 테이블이 스키마에 없었음 → `trope_tag_votes`(`migrations/002`) 추가.

### 의도적으로 감수한 트레이드오프

- shadcn CLI는 대화형 설치라 자동화 환경에서 못 돌려서, 대신 Tailwind로 직접 컴포넌트 작성 (기능은 동일, shadcn 컴포넌트 라이브러리 자체는 아님).
- 검색 페이지는 "SSR로 SEO 확보"가 Design 목표였는데, Zustand 필터 상태를 그대로 쓰려고 클라이언트 사이드 fetch로 구현 — 지금 SEO는 포기 상태.
- 트로프 태그 승격 기준 "5표"는 Plan에 TBD로 남아있던 항목의 잠정값 — 운영 데이터로 조정 필요.
- LLM 자동 태깅 결과도 즉시 승인되지 않고 어드민 검토/커뮤니티 투표를 거쳐야 검색에 노출됨 (의도된 설계).

---

## 5. 아직 실제로 검증 못 한 것

코드 레벨(TypeScript 컴파일 + `next build`)로만 검증했고, 아래는 전부 실제 연결 없이 통과한 상태다.

- PostgreSQL 서버 (마이그레이션 001, 002 적용 안 됨)
- OpenSearch 서버 (인덱스 생성 스크립트 실행 안 됨)
- 네이버 검색 API 클라이언트 ID/시크릿
- 구글/카카오 OAuth 앱 등록
- Claude API 키 (LLM 자동 태깅)

---

## 6. 다음 할 일

### 우선순위 높음 — 실사용 검증 전 필수
- [ ] 로컬 PostgreSQL·OpenSearch 실행 후 `migrations/001_init.sql`, `002_trope_tag_votes.sql` 적용
- [ ] `npm run setup:opensearch`로 인덱스 생성 (nori 분석기 플러그인 필요)
- [ ] 네이버 검색 API 키 발급 → `npm run seed -- 회귀 빙의`로 실제 시딩
- [ ] `npm run index`로 색인 반영 확인, `/search` 페이지에서 실제 검색 동작 확인

### 결정 필요 (TBD로 남아있는 것)
- [ ] **PlatformLink 확보 전략** — 어드민 수동 입력만으로 할지, 플랫폼별 제목 매칭 로직을 별도로 만들지
- [ ] 트로프 태그 승격 기준(현재 5표 잠정값) 재검토
- [ ] 수익 모델 (제휴 마케팅 링크 등 미정)

### bkit PDCA 다음 단계
- [ ] `/pdca analyze tropic` — Check 단계, Design 대비 Gap 분석 (서버 없이는 정적 분석 위주)

### 인프라/계정 준비
- [ ] 구글 OAuth 앱 등록 (Google Cloud Console)
- [ ] 카카오 OAuth 앱 등록 (Kakao Developers)
- [ ] Claude API 키 발급 → `npm run auto-tag` 실사용 테스트

### 장기 (검증 후)
- [ ] 웹소설에서 트로프 검색 가치가 실사용자에게 검증되면 웹툰 확장 검토 (README/CLAUDE.md 로드맵 참고)
