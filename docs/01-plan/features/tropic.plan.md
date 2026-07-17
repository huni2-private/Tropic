---
template: plan
version: 1.3
---

# tropic Planning Document

> **Summary**: 웹소설 트로프(설정·클리셰) 기반 통합 검색·추천 메타서치 — 본문은 호스팅하지 않고 정식 플랫폼으로 링크만 제공한다.
>
> **Project**: Tropic (트로픽)
> **Version**: 0.1
> **Author**: huni2
> **Date**: 2026-07-14
> **Status**: Draft

---

## Executive Summary

| Perspective | Content |
|-------------|---------|
| **Problem** | 리디북스·카카오페이지 등은 "인기순", "장르" 정도의 얕은 분류만 제공한다. 경쟁사 조사(브라우저 실사용 테스트 포함) 결과, PICKVEL은 동일 아이디어를 시도했으나 아직 정적 목업 단계이고, 소설넷은 통합검색+리뷰/컬렉션을 실제로 제공하지만 트로프 단위 구조화 검색은 없다. |
| **Solution** | 본문 콘텐츠는 호스팅하지 않고 메타데이터·트로프 태그만 관리하는 메타서치(Goodreads/Letterboxd/MyAnimeList 모델). 소설넷의 소셜 레이어 강점을 참고하되, **큐레이션된 트로프 태그 칩 + 커뮤니티 투표** 기반 구조화 검색으로 차별화한다. 검색·추천은 OpenSearch, 계정·태그투표·리뷰는 PostgreSQL이 담당. |
| **Function/UX Effect** | 트로프 다중 조건(포함/제외) 검색을 텍스트 입력이 아닌 클릭형 태그 칩으로 제공하고, 유사 작품 추천이 가능해지며, 결과 클릭 시 정식 플랫폼으로 바로 이동한다. |
| **Core Value** | 저작권 리스크가 낮은 발견(discovery) 서비스 — 동일 아이디어의 선행 시도(PICKVEL)가 아직 미완성인 시점에 구조화된 트로프 분류 체계와 커뮤니티 태깅을 갖춘 완성도로 먼저 자리잡는다. |

---

## Context Anchor

> Auto-generated from Executive Summary. Propagated to Design/Do documents for context continuity.

| Key | Value |
|-----|-------|
| **WHY** | 구조화된 트로프 태그 칩 기반 검색 + 커뮤니티 투표 태깅을 동시에 하는 서비스 부재 (PICKVEL은 목업 단계, 소설넷은 소셜 레이어만 커버) |
| **WHO** | 특정 트로프 조합을 선호하는 웹소설 다독자 |
| **RISK** | PICKVEL이 먼저 완성할 경우의 선점 리스크(현재는 낮음), 소설넷 대비 차별점 체감도 미검증, 시놉시스 기반 자동 태깅의 정확도 한계 |
| **SUCCESS** | 트로프 다중조건 검색·유사작품 추천이 동작하고, 네이버 API로 초기 카탈로그가 채워짐 |
| **SCOPE** | Phase 1: 웹소설만 (MVP). 웹툰·애니메이션·영화는 웹소설에서 가치 검증 후 순차 확장 |

---

## 1. Overview

### 1.1 Purpose

웹소설 독자가 "트로프 조합"으로 원하는 작품을 정확히 찾고, 정식 플랫폼(리디북스/카카오페이지/네이버시리즈)으로 바로 이동할 수 있게 한다.

### 1.2 Background

이 프로젝트는 원래 "Green Oasis"(유기농 커뮤니티 커머스)로 기획됐으나, 검토 과정에서 이미 자본으로 시장을 선점한 경쟁사(오아시스마켓 등)가 존재하고 차별화 지점이 약하다는 문제가 확인되어 폐기됐다. OpenSearch 기반 검색·추천이 진짜 차별점이 되는 도메인을 다시 찾는 과정에서, 저작권 문제 없이 "검색·발견"만 다루는 메타서치 모델(Goodreads/Letterboxd/MyAnimeList)이 웹소설 트로프 검색에 비어 있다는 것을 확인하고 피벗했다.

### 1.3 Related Documents

- 프로젝트 개요·아키텍처: [README.md](../../../README.md)
- 저장소 규칙·저작권 원칙: [CLAUDE.md](../../../CLAUDE.md)

### 1.4 경쟁사 분석 (2026-07-14 조사, 2026-07-14 브라우저 실사용 테스트로 갱신)

| 서비스 | 통합검색 | 포함/제외 검색 | 구조화된 트로프 태그 칩 | 커뮤니티 태깅·투표 | 리뷰·별점·마이리스트 | 링크아웃 | 실사용 가능 여부 |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **PICKVEL** | 표방함 | 표방함 (실제로는 미작동) | ❌ | 미확인 | 미확인 | 표방함 (미확인) | ❌ **정적 목업 — 실사용 불가** |
| **소설넷(ssn.so)** | ✅ (6개 플랫폼) | ❌ | ❌ (장르 12개만) | ❌ | ✅ | ✅ | 미검증 (WebFetch만 진행, 브라우저 실사용 테스트 안 함) |
| **리디북스 자체 키워드 검색** | ❌ (자사 카탈로그 한정) | ✅ (다중 키워드 선택) | 부분적 (플랫폼 자체 태그) | ❌ | 부분적 | N/A | 실사용 서비스 (리디 정식 기능) |
| **Tropic (계획)** | ✅ | ✅ (구조화 태그 칩) | ✅ | ✅ | ✅ | ✅ | — |

**브라우저 실사용 테스트 결과 (PICKVEL, 2026-07-14)**: 홈페이지 검색창에 "회귀" 입력 시 결과 목록은 뜨지만, ① 결과 제목이 전부 클릭 불가능한 정적 텍스트, ② "PICKVEL 정보"·"통합탐색" 상단 메뉴 클릭 시 반응 없음, ③ "검색 도구" 클릭 시 포함어/제외어 필터 패널이 실제로 열리지 않음(DOM에 텍스트만 존재, 인터랙티브 요소 아님), ④ "88조회수" 등 비정상적인 더미 조회수 데이터. **PICKVEL은 현재 살아있는 서비스가 아니라 프론트엔드 프로토타입/목업이다.** 이전 WebFetch 조사에서 "포함어/제외어 기능 있음"으로 판단했던 것은 정적 UI 라벨을 실제 기능으로 오인한 것으로 정정한다.

**갱신된 결론**: PICKVEL은 현재 시점에는 실질적 경쟁 위협이 아니다 — 다만 **누군가 이미 동일한 아이디어(트로프/태그 기반 다중 플랫폼 통합검색)로 서비스를 만들려고 시도했다는 신호**이므로, 개발 속도가 중요하다는 점은 유효하다. 소설넷은 실제로 동작하는 서비스로 보이나(리뷰 수·평점 등 동적 데이터 정황), 소셜/리뷰 레이어에 강하고 트로프 단위 구조화 검색은 없는 것으로 보인다 — 다만 이 역시 브라우저로 직접 검증하지 않았으므로 확정적이지 않다. **가장 확실한 경쟁자는 리디북스 자체 키워드 검색**(자사 카탈로그 한정이지만 실사용 가능한 다중 키워드 선택 기능)이다.

> PICKVEL은 브라우저 자동화로 직접 테스트했다. 소설넷은 아직 WebFetch(원격 텍스트 조회)로만 확인했다 — Design 단계 진입 전 소설넷도 동일한 방식으로 직접 사용 테스트할 것을 권장한다.

---

## 2. Scope

### 2.1 In Scope

- [ ] 웹소설 작품 카탈로그 (제목·작가·표지·줄거리 요약·플랫폼별 링크)
- [ ] 트로프 태그 다중 조건 검색 (포함/제외)
- [ ] 트로프 조합 기반 유사 작품 추천
- [ ] 커뮤니티 트로프 태깅 (제안·투표)
- [ ] 마이 리스트 (읽고싶어요/읽는 중/완독)
- [ ] 별점·한줄평
- [ ] 소셜 로그인(구글/카카오) 계정 시스템
- [ ] 네이버 검색 API 기반 초기 카탈로그 시딩
- [ ] 공개 시놉시스 기반 LLM 자동 트로프 태깅 (콜드스타트)
- [ ] 어드민: 트로프 태그 승인/거부, 카탈로그 관리, 신고 처리

### 2.2 Out of Scope

- 웹툰·애니메이션·영화 카테고리 확장 (Phase 1 검증 후 별도 기획)
- 본문 콘텐츠 호스팅/프록시 (모든 형태 금지 — CLAUDE.md 저작권 원칙 참고)
- 리뷰 블로그(네이버 블로그/티스토리) 크롤링 (저작권·노이즈 리스크로 Phase 2 이후 검토)
- 구글 검색 API를 통한 카탈로그 메인 시딩 (구조화 데이터 부재로 부적합, 보조 링크 검색 용도로만 검토 가능)
- 수익 모델(제휴 마케팅 등) 구체화 — TBD, Design 단계 이전 별도 결정 필요

---

## 3. Requirements

### 3.1 Functional Requirements

| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-01 | 작품 카탈로그 조회 (제목/작가/표지/줄거리/플랫폼 링크) | High | Pending |
| FR-02 | 트로프 태그 포함/제외 다중 조건 검색 | High | Pending |
| FR-03 | 특정 작품 기준 유사 작품 추천 (트로프 조합 유사도) | High | Pending |
| FR-04 | 소셜 로그인(구글/카카오, NextAuth) | High | Pending |
| FR-05 | 커뮤니티 트로프 태그 제안·투표 | High | Pending |
| FR-06 | 마이 리스트 (읽고싶어요/읽는 중/완독) | Medium | Pending |
| FR-07 | 별점·한줄평 작성 | Medium | Pending |
| FR-08 | 네이버 검색 API 기반 카탈로그 시딩 스크립트 | High | Pending |
| FR-09 | 공개 시놉시스 기반 LLM 자동 트로프 태깅 파이프라인 | High | Pending |
| FR-10 | 어드민 — 트로프 태그 승인/거부 | High | Pending |
| FR-11 | 어드민 — 카탈로그 관리(CRUD), 신고 처리 | Medium | Pending |
| FR-12 | 작품 상세 페이지 "정식 플랫폼에서 보기" 외부 링크 (필수 노출) | High | Pending |

### 3.2 Non-Functional Requirements

| Category | Criteria | Measurement Method |
|----------|----------|-------------------|
| Copyright | 본문·삽화 텍스트/이미지를 어떤 형태로도 저장·표시하지 않음 | 코드 리뷰 — 원문 저장 로직 존재 여부 확인 |
| Search Latency | 트로프 다중조건 검색 응답 < 500ms | OpenSearch 쿼리 응답시간 측정 |
| SEO | 작품 상세·검색 결과 페이지 SSR 렌더링 | Lighthouse SEO 점수 |

---

## 4. Success Criteria

### 4.1 Definition of Done

- [ ] FR-01~FR-12 전체 기능 구현
- [ ] 네이버 API 시딩 스크립트로 카탈로그 N건 이상 확보
- [ ] LLM 자동 태깅 파이프라인이 시딩된 작품에 트로프 태그를 부여
- [ ] 코드 리뷰 완료 — 본문 콘텐츠 저장 로직 없음을 확인
- [ ] 문서화 완료 (README/CLAUDE.md와 실제 구현 일치)

### 4.2 Quality Criteria

- [ ] 저작권 원칙(CLAUDE.md) 위반 사항 0건
- [ ] 빌드 성공 (`next build`)
- [ ] 검색·추천 기능은 항상 OpenSearch를 경유 (PostgreSQL 직접 검색 로직 없음)

---

## 5. Risks and Mitigation

| Risk | Impact | Likelihood | Mitigation |
|------|--------|------------|------------|
| 동일 아이디어(트로프/태그 기반 통합검색)를 이미 시도한 개발자가 있음(PICKVEL) — 지금은 목업 단계지만 먼저 완성할 경우 선점 리스크 | Medium | Low | 개발 착수 속도를 우선시. 소설넷의 실사용 여부도 Design 단계 진입 전 직접 테스트로 재확인 |
| 소설넷 대비 차별점(구조화 트로프 태그, 커뮤니티 투표)이 사용자에게 실제로 체감될 만큼 충분한지 미검증 | Medium | Medium | MVP는 태그 칩 UX와 커뮤니티 태깅 완성도에 집중, 초기 사용자 피드백으로 조기 검증 |
| 시놉시스 기반 LLM 자동 태깅의 정확도 한계 | Medium | High | 커뮤니티 투표로 지속 보정하는 하이브리드 구조로 완화 |
| 저작권/약관 위반(본문 접근·표지 재호스팅) | High | Low | CLAUDE.md 저작권 원칙 강제, 표지는 공식 API 썸네일만 사용 |
| 네이버 검색 API 쿼터/정책 변경 | Low | Low | 카카오 책 검색 API를 대체 소스로 검토 가능 |
| 소비자(Tailwind+shadcn)·어드민(Ant Design) 이중 UI 라이브러리로 번들 증가 | Medium | Low | `/admin` 라우트 코드 스플리팅으로 분리, 소비자 페이지 번들에 Ant Design 포함 안 되도록 검증 |
| 초기 카탈로그 커버리지 부족(인기작 편중) | Medium | Medium | 네이버 API 시딩 범위를 장르별로 고르게 설정 |

---

## 6. Impact Analysis

> 신규 프로젝트로 기존 리소스에 대한 영향 없음 — N/A. Design 단계에서 데이터 모델이 확정되면 이후 기능 추가 시 이 섹션을 실질적으로 사용한다.

---

## 7. Architecture Considerations

### 7.1 Project Level Selection

| Level | Characteristics | Recommended For | Selected |
|-------|-----------------|-----------------|:--------:|
| **Starter** | Simple structure | Static sites, portfolios | ☐ |
| **Dynamic** | Feature-based modules, 커스텀 백엔드 통합 | Web apps with backend, SaaS MVPs | ☑ |
| **Enterprise** | Strict layer separation, DI, microservices | High-traffic systems | ☐ |

### 7.2 Key Architectural Decisions

| Decision | Options | Selected | Rationale |
|----------|---------|----------|-----------|
| Framework | Next.js / React / Vue | Next.js (App Router) | 검색 결과·작품 상세 SSR로 SEO 확보 |
| 주 데이터베이스 | PostgreSQL / MySQL | PostgreSQL | 계정·태그투표·리뷰·마이리스트의 source of truth |
| 검색·추천 엔진 | OpenSearch / Elasticsearch | OpenSearch | 트로프 다중조건 검색 + `more_like_this` 유사작품 추천 |
| 인증 | NextAuth / Firebase Auth / Supabase Auth | NextAuth + 소셜 로그인(구글/카카오) | 회원가입 마찰 최소화, PostgreSQL과 자연스럽게 결합 |
| 소비자 UI | Tailwind / Ant Design | Tailwind + shadcn/ui + TanStack Table | 카드형 디스커버리 UI, 이 워크스페이스 다른 프로젝트와 스타일 일관성 |
| 어드민 UI | Ant Design / shadcn 자체구현 | Ant Design (`/admin` 라우트 한정) | 태그 승인·카탈로그 관리 등 데이터 헤비 작업에 최적화된 완성도 |
| State Management | Zustand / Redux / Context | Zustand (제안값 — Design 단계 확정 필요) | 다중 트로프 필터 상태 관리, 이 워크스페이스에서 검증된 패턴 |
| Backend | BaaS / Custom Server | Custom Server (Next.js Route Handlers) | PostgreSQL + OpenSearch 직접 제어 필요 |

> State Management, API Client, Form Handling, Testing 도구는 아직 확정되지 않았다 — Design 단계에서 결정한다.

### 7.3 Clean Architecture Approach

```
Selected Level: Dynamic

Folder Structure Preview:
tropic/
├── docs/                        # PDCA 문서 (본 Plan 포함)
├── src/
│   ├── app/                     # Next.js App Router
│   │   ├── (consumer)/          # 검색/작품상세/마이리스트 — Tailwind+shadcn
│   │   └── admin/                # 태그승인/카탈로그관리 — Ant Design
│   ├── components/
│   ├── features/                # 도메인별 모듈 (search, tagging, catalog, auth)
│   ├── services/                 # OpenSearch/PostgreSQL 접근 레이어
│   └── lib/
├── scripts/                      # 네이버 API 시딩, LLM 태깅 파이프라인
└── README.md / CLAUDE.md
```

---

## 8. Convention Prerequisites

### 8.1 Existing Project Conventions

- [x] `CLAUDE.md` — 저작권 원칙·범위 원칙 명시됨
- [ ] `docs/01-plan/conventions.md` — 미작성
- [ ] ESLint/Prettier/tsconfig — 코드 시작 시점에 설정

### 8.2 Conventions to Define/Verify

| Category | Current State | To Define | Priority |
|----------|---------------|-----------|:--------:|
| 저작권 원칙 | 정의됨 (CLAUDE.md) | — | High |
| 폴더 구조 | 제안됨 (§7.3) | Design 단계에서 확정 | High |
| 인덱스 네이밍(OpenSearch) | 미정 | `works`, `trope_votes` 등 인덱스명 확정 | Medium |

### 8.3 Environment Variables Needed

| Variable | Purpose | Scope | To Be Created |
|----------|---------|-------|:-------------:|
| `DATABASE_URL` | PostgreSQL 연결 | Server | ☐ |
| `OPENSEARCH_URL` | OpenSearch 클러스터 연결 | Server | ☐ |
| `NAVER_API_CLIENT_ID` / `NAVER_API_CLIENT_SECRET` | 네이버 검색 API 시딩 | Server | ☐ |
| `NEXTAUTH_SECRET` | NextAuth 세션 암호화 | Server | ☐ |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | 구글 소셜 로그인 | Server | ☐ |
| `KAKAO_CLIENT_ID` / `KAKAO_CLIENT_SECRET` | 카카오 소셜 로그인 | Server | ☐ |
| `LLM_API_KEY` | 시놉시스 기반 트로프 자동 태깅 | Server | ☐ |

---

## 9. Next Steps

1. [x] 경쟁사(국내 유사 서비스) 조사 — PICKVEL·소설넷 확인, §1.4 참고 (2026-07-14)
2. [x] PICKVEL 브라우저 직접 사용 테스트 — 정적 목업으로 확인, 실질적 위협 아님 (2026-07-14)
3. [~] 소설넷 브라우저 직접 사용 테스트 — 의도적으로 보류 (WebFetch 조사 수준으로 진행, PICKVEL만큼 심각한 경쟁 신호는 아니라고 판단)
4. [x] Design 문서 작성 (`tropic.design.md`) — Option B(클린 아키텍처) 선택, `media_type` 컬럼으로 확장 여지 반영 (2026-07-14)
5. [ ] 트로프 태그 승격 기준(득표수 등), 수익 모델 결정

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-07-14 | Initial draft | huni2 |
| 0.2 | 2026-07-14 | PICKVEL 브라우저 실사용 테스트 반영 — 목업 단계로 확인, 경쟁 리스크 하향 조정 | huni2 |
