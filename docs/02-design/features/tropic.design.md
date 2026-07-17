---
template: design
version: 1.3
---

# tropic Design Document

> **Summary**: 웹소설 트로프 기반 통합 검색·추천 메타서치의 클린 아키텍처 설계 — 웹툰·애니메이션·영화로의 향후 확장을 도메인 모델 레벨에서 흡수한다.
>
> **Project**: Tropic (트로픽)
> **Version**: 0.1
> **Author**: huni2
> **Date**: 2026-07-14
> **Status**: Draft
> **Planning Doc**: [tropic.plan.md](../../01-plan/features/tropic.plan.md)

---

## Context Anchor

> Copied from Plan document.

| Key | Value |
|-----|-------|
| **WHY** | 구조화된 트로프 태그 칩 기반 검색 + 커뮤니티 투표 태깅을 동시에 하는 서비스 부재 (PICKVEL은 목업 단계, 소설넷은 소셜 레이어만 커버) |
| **WHO** | 특정 트로프 조합을 선호하는 웹소설 다독자 |
| **RISK** | PICKVEL이 먼저 완성할 경우의 선점 리스크(현재는 낮음), 소설넷 대비 차별점 체감도 미검증, 시놉시스 기반 자동 태깅의 정확도 한계 |
| **SUCCESS** | 트로프 다중조건 검색·유사작품 추천이 동작하고, 네이버 API로 초기 카탈로그가 채워짐 |
| **SCOPE** | Phase 1: 웹소설만 (MVP). 웹툰·애니메이션·영화는 웹소설에서 가치 검증 후 순차 확장 |

---

## 1. Overview

### 1.1 Design Goals

- 웹소설 외 미디어(웹툰·애니메이션·영화)로의 향후 확장을 도메인 모델에서 처음부터 흡수한다 — 확장 시 스키마 전면 재설계가 없어야 한다.
- 검색·추천 로직은 OpenSearch에 완전히 위임한다 — PostgreSQL에는 검색 관련 쿼리 로직을 두지 않는다.
- 플랫폼별 연동(리디북스·카카오페이지·네이버시리즈·문피아·노벨피아·조아라)의 차이를 어댑터 패턴으로 흡수해, 신규 플랫폼 추가 시 어댑터 하나만 구현하면 되게 한다.
- 저작권 원칙을 도메인 모델 레벨에서 강제한다 — 본문 텍스트를 저장할 필드 자체를 어떤 엔티티에도 두지 않는다.

### 1.2 Design Principles

- **Domain-Driven 계층 분리**: Presentation → Application → Domain ← Infrastructure, Domain은 외부 의존성 없음
- **플랫폼 어댑터 추상화**: `CatalogSourceAdapter` 인터페이스로 네이버 API 시딩과 향후 플랫폼별 연동을 통일
- **이벤트 기반 동기화**: PostgreSQL(쓰기 기준) 변경 시 outbox 이벤트를 발행해 OpenSearch 색인을 비동기로 갱신 — 검색 가용성이 쓰기 트랜잭션을 막지 않는다
- **저작권 원칙의 코드화**: Work 엔티티에 본문 필드 없음, PlatformLink는 URL만 저장

---

## 2. Architecture Options

### 2.0 Architecture Comparison

| Criteria | Option A: Minimal | Option B: Clean | Option C: Pragmatic |
|----------|:-:|:-:|:-:|
| **Approach** | Route Handler에서 PG/OpenSearch 직접 호출 | Repository + 플랫폼 어댑터 + 이벤트 기반 동기화 | Feature 모듈 + 얇은 서비스 레이어 |
| **웹소설 외 확장 대응** | 스키마 전면 재설계 필요 | 처음부터 완전 대응 | 컬럼·모듈 추가로 대응 |
| **Complexity** | Low | High | Medium |
| **Maintainability** | Medium | High | High |
| **Effort** | Low | High | Medium |
| **Risk** | 확장 시 재작업 | 초기 개발 속도 저하 (PICKVEL 선점 리스크와 상충) | 균형 |
| **Recommendation** | 빠른 검증용 | 장기 대형 프로젝트용 | 기본 권장 |

**Selected**: **Option B — Clean Architecture**
**Rationale**: 웹소설 → 웹툰 → 애니메이션 → 영화로 이어지는 다단계 확장 로드맵이 확정돼 있고, 매 확장마다 재설계 비용을 지불하지 않는 것이 이 프로젝트의 장기 성공에 더 중요하다고 판단해 개발 속도 저하(PICKVEL 대비 선점 리스크)를 감수하기로 결정했다. Plan §5 Risks에 기록된 대로, 이 리스크는 의도적으로 수용한 트레이드오프다.

> 아래 상세 설계는 Option B(클린 아키텍처)를 따른다.

### 2.1 Component Diagram

```
┌──────────────┐    ┌───────────────────┐    ┌──────────────────────┐
│   Client     │───▶│  Next.js Route     │───▶│  Application Services │
│  (Browser)   │    │  Handlers (Pres.)  │    │  (SearchService,       │
└──────────────┘    └───────────────────┘    │   TaggingService,      │
                                              │   SeedService)         │
                                              └──────────┬─────────────┘
                                                          │
                     ┌────────────────────────────────────┼─────────────────────────────────┐
                     ▼                                    ▼                                  ▼
            ┌────────────────┐               ┌──────────────────────┐            ┌──────────────────────┐
            │  Domain Layer  │               │  Repository Layer     │            │  Platform Adapters    │
            │  (Work, Trope, │               │  (PG Repos / OpenSearch│           │  (NaverBookSearch      │
            │   PlatformLink)│               │   Repos)               │            │   Adapter, 향후 플랫폼) │
            └────────────────┘               └──────────┬─────────────┘            └──────────┬─────────────┘
                                                          │                                     │
                                                 ┌────────┴────────┐                   ┌─────────┴─────────┐
                                                 │   PostgreSQL     │                   │  네이버 검색 API    │
                                                 │  (source of truth)│                  │  (초기 시딩 소스)    │
                                                 └────────┬─────────┘                   └────────────────────┘
                                                          │ outbox event
                                                          ▼
                                                 ┌────────────────────┐
                                                 │  Indexer (async)    │
                                                 └────────┬────────────┘
                                                          ▼
                                                 ┌────────────────────┐
                                                 │  OpenSearch          │
                                                 │  (검색 전용 읽기)     │
                                                 └────────────────────┘
```

### 2.2 Data Flow

**시딩 흐름**: `네이버 검색 API → NaverBookSearchAdapter → Work 도메인 객체 생성 → PostgreSQL 저장 (outbox 이벤트 발행) → Indexer → OpenSearch works 인덱스 색인`

**LLM 자동 태깅 흐름**: `Work.synopsis → LLM 태깅 파이프라인 → WorkTropeTag(source='llm_auto') 생성 → PostgreSQL 저장 → outbox 이벤트 → Indexer → OpenSearch 태그 필드 갱신`

**검색 흐름**: `Client (트로프 태그 칩 선택) → SearchService → OpenSearch bool 쿼리(must/must_not) → 결과 → PlatformLink로 아웃바운드 이동`

**커뮤니티 태깅 흐름**: `Client → TaggingService → WorkTropeTag(source='community') 투표 기록 → PostgreSQL → 득표 임계치 도달 시 status='approved' 전환 → outbox 이벤트 → OpenSearch 갱신`

### 2.3 Dependencies

| Component | Depends On | Purpose |
|-----------|-----------|---------|
| SearchService | OpenSearchWorkRepository | 트로프 조합 검색·유사작품 추천 |
| TaggingService | PostgresTropeTagRepository, OutboxPublisher | 태그 제안·투표·승격 |
| SeedService | NaverBookSearchAdapter, PostgresWorkRepository | 초기 카탈로그 시딩 |
| Indexer | OutboxConsumer, OpenSearchWorkRepository | PG→OpenSearch 비동기 동기화 |
| AuthService | NextAuth (Google/Kakao Provider) | 소셜 로그인 |

---

## 3. Data Model

### 3.1 Entity Definition

```typescript
type MediaType = 'novel' | 'webtoon' | 'anime' | 'movie'; // Phase 1: 'novel'만 실사용

interface Work {
  id: string;
  mediaType: MediaType;       // 확장 대비 컬럼. Phase 1에는 'novel' 고정
  title: string;
  author: string;
  coverImageUrl: string;      // 공식 API 제공 썸네일만 (CLAUDE.md 저작권 원칙)
  synopsis: string;           // 공개 시놉시스 — LLM 자동 태깅 입력, 원문 아님
  createdAt: Date;
  updatedAt: Date;
}

interface PlatformLink {
  id: string;
  workId: string;
  platform: 'ridibooks' | 'kakaopage' | 'naverseries' | 'munpia' | 'novelpia' | 'joara';
  url: string;                // 정식 플랫폼 작품 페이지 URL (아웃바운드 전용)
}

interface TropeTag {
  id: string;
  name: string;                // 예: "회귀", "빙의", "능력각성", "하렘"
  status: 'approved' | 'pending' | 'rejected';
  proposedBy: string;          // userId
  createdAt: Date;
}

interface WorkTropeTag {
  workId: string;
  tropeTagId: string;
  source: 'llm_auto' | 'community'; // 콜드스타트(LLM) vs 커뮤니티 태깅 구분
  voteScore: number;                // 승격 기준(§Plan TBD) 판단에 사용
}

interface User {
  id: string;
  provider: 'google' | 'kakao';
  providerAccountId: string;
  displayName: string;
  role: 'user' | 'admin';
}

interface Review {
  id: string;
  workId: string;
  userId: string;
  rating: number;              // 1~5
  comment: string;
  createdAt: Date;
}

interface CollectionItem {     // 마이 리스트
  userId: string;
  workId: string;
  status: 'want_to_read' | 'reading' | 'completed';
  updatedAt: Date;
}
```

### 3.2 Entity Relationships

```
[User] 1 ──── N [Review]
   │
   └── 1 ──── N [CollectionItem] ──── N 1 [Work]
                                          │
[Work] 1 ──── N [PlatformLink]           │
   │                                     │
   └── N ──── N [TropeTag] (경유: WorkTropeTag)
                    │
                    └── proposedBy N ─── 1 [User]
```

### 3.3 Database Schema (PostgreSQL)

```sql
CREATE TYPE media_type AS ENUM ('novel', 'webtoon', 'anime', 'movie');
CREATE TYPE platform_name AS ENUM ('ridibooks', 'kakaopage', 'naverseries', 'munpia', 'novelpia', 'joara');
CREATE TYPE tag_status AS ENUM ('approved', 'pending', 'rejected');
CREATE TYPE tag_source AS ENUM ('llm_auto', 'community');
CREATE TYPE collection_status AS ENUM ('want_to_read', 'reading', 'completed');

CREATE TABLE works (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  media_type media_type NOT NULL DEFAULT 'novel',
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  cover_image_url TEXT,
  synopsis TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE platform_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_id UUID NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  platform platform_name NOT NULL,
  url TEXT NOT NULL,
  UNIQUE (work_id, platform)
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  provider_account_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (provider, provider_account_id)
);

CREATE TABLE trope_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  status tag_status NOT NULL DEFAULT 'pending',
  proposed_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE work_trope_tags (
  work_id UUID NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  trope_tag_id UUID NOT NULL REFERENCES trope_tags(id) ON DELETE CASCADE,
  source tag_source NOT NULL,
  vote_score INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (work_id, trope_tag_id)
);

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_id UUID NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE collection_items (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  work_id UUID NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  status collection_status NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, work_id)
);

-- outbox 패턴: PG 변경사항을 OpenSearch로 비동기 전파
CREATE TABLE outbox_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aggregate_type TEXT NOT NULL,   -- 'work' | 'work_trope_tag'
  aggregate_id UUID NOT NULL,
  event_type TEXT NOT NULL,       -- 'created' | 'updated' | 'tag_approved'
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 3.4 OpenSearch 인덱스 스키마

```json
// index: works
{
  "mappings": {
    "properties": {
      "workId": { "type": "keyword" },
      "mediaType": { "type": "keyword" },
      "title": { "type": "text", "analyzer": "nori" },
      "author": { "type": "keyword" },
      "synopsis": { "type": "text", "analyzer": "nori" },
      "tropeTagNames": { "type": "keyword" },
      "platforms": { "type": "keyword" },
      "avgRating": { "type": "float" },
      "reviewCount": { "type": "integer" }
    }
  }
}
```

`tropeTagNames`는 `work_trope_tags`에서 `status='approved'`인 태그만 반영한다. 검색 시 `bool.must`(포함 태그)와 `bool.must_not`(제외 태그)를 `tropeTagNames`에 대해 조합한다.

### 3.5 Platform Adapter Interface

```typescript
interface CatalogSourceAdapter {
  fetchByQuery(query: string): Promise<RawWorkData[]>;
}

// Phase 1 구현체
class NaverBookSearchAdapter implements CatalogSourceAdapter { /* ... */ }

// 향후 플랫폼 확장 시 이 인터페이스만 구현하면 SeedService 변경 없이 연동 가능
```

---

## 4. API Specification

### 4.1 Endpoint List

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | /api/works | 트로프 다중조건 검색 (`include`, `exclude` 쿼리 파라미터) | 불필요 |
| GET | /api/works/:id | 작품 상세 (플랫폼 링크·태그·리뷰 포함) | 불필요 |
| GET | /api/works/:id/similar | 유사 작품 추천 | 불필요 |
| POST | /api/trope-tags | 트로프 태그 제안 | 필요 |
| POST | /api/trope-tags/:id/vote | 태그 투표 | 필요 |
| GET/POST | /api/collections | 마이 리스트 조회/추가 | 필요 |
| POST | /api/reviews | 리뷰·별점 작성 | 필요 |
| GET | /api/admin/trope-tags/pending | (어드민) 승인 대기 태그 목록 | 필요 (admin) |
| POST | /api/admin/trope-tags/:id/approve | (어드민) 태그 승인 | 필요 (admin) |

### 4.2 Detailed Specification

#### `GET /api/works?include=회귀,능력각성&exclude=하렘`

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "예시 작품",
      "author": "작가명",
      "coverImageUrl": "https://...",
      "tropeTagNames": ["회귀", "능력각성"],
      "platformLinks": [{ "platform": "ridibooks", "url": "https://ridibooks.com/..." }]
    }
  ],
  "pagination": { "total": 42, "page": 1 }
}
```

**Error Responses:**
- `400 Bad Request`: 유효하지 않은 트로프 태그명
- `500 Internal Server Error`: OpenSearch 조회 실패

---

## 5. UI/UX Design

### 5.1 Screen Layout (소비자 — 검색 페이지)

```
┌────────────────────────────────────────────┐
│  Header (로고, 로그인)                        │
├───────────────┬──────────────────────────────┤
│  트로프 태그 칩  │  검색 결과 카드 그리드          │
│  필터 사이드바   │  (표지, 제목, 작가, 태그 chips) │
│  (포함/제외)    │                              │
└───────────────┴──────────────────────────────┘
```

### 5.2 User Flow

```
홈 → 트로프 태그 칩 선택(포함/제외) → 검색 결과 → 작품 상세 → 정식 플랫폼 링크 클릭(아웃바운드)
                                              └→ 마이리스트 추가 / 리뷰 작성 (로그인 필요)
```

### 5.3 Component List

| Component | Location | Responsibility |
|-----------|----------|----------------|
| TropeFilterSidebar | `src/features/search/components/` | 트로프 태그 칩 다중 선택(포함/제외) |
| WorkCard | `src/features/catalog/components/` | 검색 결과 카드 |
| WorkDetail | `src/features/catalog/components/` | 작품 상세 + 플랫폼 링크 |
| TropeTagVoteButton | `src/features/tagging/components/` | 커뮤니티 태그 투표 |
| AdminTagApprovalTable | `src/app/admin/` (Ant Design Table) | 태그 승인/거부 |

### 5.4 Page UI Checklist

#### 검색 페이지 (`/search`)

- [ ] Filter: 트로프 태그 칩 — 포함(클릭 시 초록), 제외(클릭 시 빨강), 미선택(회색) 3-state 토글
- [ ] Filter: 미디어 타입 (Phase 1은 "웹소설" 고정 노출, 선택 불가)
- [ ] Sort: 정확도순 / 평점순 / 최신순
- [ ] Card: 표지 이미지, 제목, 작가, 트로프 태그 chips(최대 5개), 평균 평점
- [ ] Empty state: 결과 없음 + 태그 조합 재조정 안내

#### 작품 상세 페이지 (`/works/[id]`)

- [ ] 표지, 제목, 작가, 줄거리 요약
- [ ] 트로프 태그 목록 + 각 태그 투표 버튼
- [ ] "정식 플랫폼에서 보기" 버튼 — 플랫폼별 아이콘 + 링크 (필수 노출, CLAUDE.md 저작권 원칙)
- [ ] 유사 작품 추천 섹션 (카드 4~6개)
- [ ] 리뷰·별점 목록 + 작성 폼(로그인 시)
- [ ] 마이리스트 추가 버튼 (읽고싶어요/읽는 중/완독 드롭다운)

#### 어드민 태그 승인 (`/admin/trope-tags`)

- [ ] Table (Ant Design): 태그명, 제안자, 득표수, 상태, 승인/거부 버튼
- [ ] Filter: 상태별(대기/승인/거부)

---

## 6. Error Handling

### 6.1 Error Code Definition

| Code | Message | Cause | Handling |
|------|---------|-------|----------|
| 400 | 유효하지 않은 트로프 태그 | 존재하지 않는 태그명으로 검색 | 클라이언트에 유효 태그 목록 재요청 |
| 401 | 로그인 필요 | 태깅·투표·리뷰 등 인증 필요 액션 | 로그인 페이지로 리다이렉트 |
| 403 | 권한 없음 | 일반 유저가 어드민 API 호출 | 403 페이지 |
| 404 | 작품 없음 | 존재하지 않는 workId | 404 페이지 |
| 500 | 검색 엔진 오류 | OpenSearch 연결 실패 | 에러 로깅 + 사용자에게 재시도 안내 |

### 6.2 Error Response Format

```json
{
  "error": {
    "code": "INVALID_TROPE_TAG",
    "message": "요청한 트로프 태그를 찾을 수 없습니다.",
    "details": { "invalidTags": ["존재하지않는태그"] }
  }
}
```

---

## 7. Security Considerations

- [ ] 트로프 태그 투표 Rate Limiting — 동일 유저의 동일 작품 중복 투표 방지 (PostgreSQL unique constraint + API 레벨 체크)
- [ ] 어드민 라우트(`/admin/**`, `/api/admin/**`) NextAuth 세션의 `role='admin'` 검사
- [ ] 리뷰·태그 제안 입력값 XSS 방지 (서버사이드 sanitize)
- [ ] OpenSearch 쿼리 인젝션 방지 — 사용자 입력 태그명은 반드시 화이트리스트(trope_tags 테이블에 존재하는 approved 태그) 검증 후 쿼리에 사용
- [ ] HTTPS 강제, NextAuth 세션 쿠키 httpOnly

---

## 8. Test Plan

### 8.1 Test Scope

| Type | Target | Tool | Phase |
|------|--------|------|-------|
| L1: API Tests | `/api/works`, `/api/trope-tags`, `/api/collections` 등 | curl / Playwright request | Do |
| L2: UI Action Tests | 태그 필터 클릭, 투표, 마이리스트 추가 | Playwright | Do |
| L3: E2E Scenario Tests | 검색→상세→아웃바운드, 태그 제안→승인 플로우 | Playwright | Do |

### 8.2 L1: API Test Scenarios

| # | Endpoint | Method | Test Description | Expected Status | Expected Response |
|---|----------|--------|-----------------|:--------------:|-------------------|
| 1 | /api/works?include=회귀 | GET | 포함 태그로 필터링 | 200 | 모든 결과의 `tropeTagNames`에 "회귀" 포함 |
| 2 | /api/works?include=회귀&exclude=하렘 | GET | 포함+제외 동시 적용 | 200 | 결과에 "하렘" 태그 없음 |
| 3 | /api/works | GET | 존재하지 않는 태그로 검색 | 400 | `.error.code` = "INVALID_TROPE_TAG" |
| 4 | /api/trope-tags/:id/vote | POST | 비로그인 투표 시도 | 401 | `.error.code` = "UNAUTHORIZED" |
| 5 | /api/trope-tags/:id/vote | POST | 동일 유저 중복 투표 | 409 | `.error.code` = "DUPLICATE_VOTE" |
| 6 | /api/admin/trope-tags/:id/approve | POST | 일반 유저가 승인 시도 | 403 | `.error.code` = "FORBIDDEN" |

### 8.3 L2: UI Action Test Scenarios

| # | Page | Action | Expected Result | Data Verification |
|---|------|--------|----------------|-------------------|
| 1 | /search | 트로프 태그 칩 클릭(포함) | 결과 목록 필터링 | 결과 수 감소, 모두 해당 태그 보유 |
| 2 | /search | 태그 칩 재클릭(제외로 전환) | 결과에서 해당 태그 작품 제외 | 결과 목록에 해당 태그 없음 |
| 3 | /works/[id] | "정식 플랫폼에서 보기" 클릭 | 새 탭으로 외부 플랫폼 이동 | `window.open` 호출, 아웃바운드 URL 검증 |
| 4 | /works/[id] | 태그 투표 버튼 클릭(로그인 상태) | 득표수 +1 반영 | API 200, UI 카운트 갱신 |

### 8.4 L3: E2E Scenario Test Scenarios

| # | Scenario | Steps | Success Criteria |
|---|----------|-------|-----------------|
| 1 | 트로프 검색 → 아웃바운드 | 홈 → 트로프 칩 선택 → 결과 확인 → 상세 → 플랫폼 링크 클릭 | 전체 플로우에서 에러 없음, 아웃바운드 링크 정상 |
| 2 | 커뮤니티 태깅 | 로그인 → 작품 상세 → 새 트로프 태그 제안 → (어드민) 승인 → 검색에 반영 확인 | 승인된 태그가 OpenSearch 검색 결과에 나타남 |
| 3 | 마이리스트 | 로그인 → 작품 검색 → 마이리스트 추가("읽고 싶어요") → 마이페이지에서 확인 | 마이페이지 목록에 정확히 반영 |

### 8.5 Seed Data Requirements

| Entity | Minimum Count | Key Fields Required |
|--------|:------------:|---------------------|
| works | 50+ | title, author, synopsis, mediaType='novel' |
| trope_tags | 15+ (회귀/빙의/능력각성/하렘/먼치킨 등 자주 쓰이는 태그) | name, status='approved' |
| work_trope_tags | works당 평균 3개+ | source 다양하게(llm_auto/community) |
| users | 3+ (일반 2, 어드민 1) | provider, role |

---

## 9. Clean Architecture

### 9.1 Layer Structure

| Layer | Responsibility | Location |
|-------|---------------|----------|
| **Presentation** | UI 컴포넌트, 훅, 페이지 | `src/app/`, `src/features/*/components/` |
| **Application** | SearchService, TaggingService, SeedService, AuthService | `src/services/` |
| **Domain** | Work, TropeTag, PlatformLink 타입 및 순수 비즈니스 규칙 | `src/domain/` |
| **Infrastructure** | PostgresWorkRepository, OpenSearchWorkRepository, NaverBookSearchAdapter, Indexer | `src/infrastructure/` |

### 9.2 Dependency Rules

```
Presentation ──→ Application ──→ Domain ←── Infrastructure
                       │
                       └──→ Infrastructure (Repository 인터페이스 경유)

Rule: Domain은 외부 의존성 없음 (순수 타입·규칙)
      Infrastructure는 Domain의 인터페이스를 구현
```

### 9.3 File Import Rules

| From | Can Import | Cannot Import |
|------|-----------|---------------|
| Presentation | Application, Domain | Infrastructure 직접 |
| Application | Domain, Infrastructure(인터페이스 경유) | Presentation |
| Domain | 없음 (순수 타입/로직) | 모든 외부 레이어 |
| Infrastructure | Domain만 | Application, Presentation |

### 9.4 This Feature's Layer Assignment

| Component | Layer | Location |
|-----------|-------|----------|
| SearchService | Application | `src/services/search.service.ts` |
| TaggingService | Application | `src/services/tagging.service.ts` |
| SeedService | Application | `src/services/seed.service.ts` |
| Work, TropeTag, PlatformLink | Domain | `src/domain/work.ts`, `src/domain/trope-tag.ts` |
| WorkRepository (interface) | Domain | `src/domain/repositories/work-repository.ts` |
| PostgresWorkRepository | Infrastructure | `src/infrastructure/postgres/work-repository.ts` |
| OpenSearchWorkRepository | Infrastructure | `src/infrastructure/opensearch/work-repository.ts` |
| NaverBookSearchAdapter | Infrastructure | `src/infrastructure/adapters/naver-book-search.adapter.ts` |
| Indexer (outbox consumer) | Infrastructure | `src/infrastructure/indexer/indexer.ts` |

---

## 10. Coding Convention Reference

### 10.1 Naming Conventions

| Target | Rule | Example |
|--------|------|---------|
| Components | PascalCase | `WorkCard`, `TropeFilterSidebar` |
| Services | camelCase + `.service.ts` | `search.service.ts` |
| Repository 인터페이스 | PascalCase + `Repository` | `WorkRepository` |
| Repository 구현체 | `{DataSource}{Entity}Repository` | `PostgresWorkRepository`, `OpenSearchWorkRepository` |
| Adapter | `{Platform}{Purpose}Adapter` | `NaverBookSearchAdapter` |
| Folders | kebab-case | `trope-filter-sidebar/` |

### 10.2 Import Order

```typescript
// 1. External libraries
import { useState } from 'react'

// 2. Internal absolute imports (Domain → Application → Infrastructure → Presentation 순)
import type { Work } from '@/domain/work'
import { searchService } from '@/services/search.service'

// 3. Relative imports
import { useTropeFilter } from './hooks'

// 4. Type imports
import type { SearchResult } from '@/domain/search-result'
```

### 10.3 Environment Variables

| Prefix | Purpose | Scope | Example |
|--------|---------|-------|---------|
| `NEXT_PUBLIC_` | 클라이언트 접근 가능 | Browser | (현재 없음 — 모든 API 키는 서버 전용) |
| `DATABASE_URL` | PostgreSQL 연결 | Server | — |
| `OPENSEARCH_URL` | OpenSearch 클러스터 | Server | — |
| `NAVER_API_` | 네이버 검색 API | Server | `NAVER_API_CLIENT_ID` |
| `AUTH_` | NextAuth 시크릿·소셜 로그인 | Server | `AUTH_SECRET`, `AUTH_GOOGLE_ID` |
| `LLM_API_KEY` | 시놉시스 기반 자동 태깅 | Server | — |

### 10.4 This Feature's Conventions

| Item | Convention Applied |
|------|-------------------|
| Component naming | 소비자 페이지는 `src/features/*/components/`, 어드민은 `src/app/admin/` 내부에 Ant Design 컴포넌트 직접 배치 |
| State management | Zustand — 트로프 필터 선택 상태(포함/제외 태그 목록) 관리 |
| Error handling | API Route Handler에서 §6.2 형식으로 통일된 에러 응답 |
| 검색 접근 원칙 | 모든 검색·추천은 OpenSearchWorkRepository 경유 — PostgresWorkRepository에 검색 메서드 추가 금지 |

---

## 11. Implementation Guide

### 11.1 File Structure

```
src/
├── app/
│   ├── (consumer)/
│   │   ├── search/page.tsx
│   │   └── works/[id]/page.tsx
│   ├── admin/
│   │   └── trope-tags/page.tsx        # Ant Design
│   └── api/
│       ├── works/route.ts
│       ├── trope-tags/route.ts
│       └── admin/trope-tags/route.ts
├── domain/
│   ├── work.ts
│   ├── trope-tag.ts
│   └── repositories/
│       └── work-repository.ts          # 인터페이스
├── services/
│   ├── search.service.ts
│   ├── tagging.service.ts
│   └── seed.service.ts
├── infrastructure/
│   ├── postgres/
│   │   └── work-repository.ts
│   ├── opensearch/
│   │   └── work-repository.ts
│   ├── adapters/
│   │   └── naver-book-search.adapter.ts
│   └── indexer/
│       └── indexer.ts
├── features/
│   ├── search/components/TropeFilterSidebar.tsx
│   ├── catalog/components/{WorkCard,WorkDetail}.tsx
│   └── tagging/components/TropeTagVoteButton.tsx
└── scripts/
    └── seed.ts                          # NaverBookSearchAdapter 실행 스크립트
```

### 11.2 Implementation Order

1. [x] Domain 타입 정의 (`Work`, `TropeTag`, `PlatformLink`, Repository 인터페이스) — module-1
2. [x] PostgreSQL 스키마 마이그레이션 (§3.3) — module-1
3. [x] PostgresWorkRepository, OpenSearchWorkRepository 구현 — module-1
4. [x] NaverBookSearchAdapter + SeedService — 초기 카탈로그 시딩 — module-2 (알려진 공백: PlatformLink는 자동 확보 안 됨, seed.service.ts 주석 참고)
5. [x] Indexer (outbox consumer) — PG→OpenSearch 동기화 — module-2
6. [x] SearchService + `/api/works` — 트로프 다중조건 검색, `/api/works/:id/similar` 추천도 함께 구현 — module-3
7. [x] 소비자 UI: 검색 페이지, 작품 상세 (Tailwind) — module-3. shadcn CLI는 인터랙티브 설치라 대신 Tailwind로 직접 구현. SSR 목표(§1.1)는 클라이언트 fetch로 대체(검색페이지 주석 참고), 추후 개선 여지
8. [x] TaggingService + 커뮤니티 태깅 UI — module-4. 득표 임계치는 5표로 잠정 설정(Plan TBD 항목의 기본값), `trope_tag_votes` 테이블 신규 추가(migrations/002, §7 Security 요구사항인데 001에 빠져있었음)
9. [x] NextAuth 설정(구글/카카오) + 마이리스트·리뷰 — module-4. NextAuth 자체 DB 어댑터 대신 JWT 세션 + 자체 users 테이블 수동 동기화로 구현(Design §3.3 스키마와의 충돌 회피)
10. [x] 어드민 UI: 태그 승인 (Ant Design) — module-5. 거부(reject) API는 §4.1에 빠져있었지만 §5.4 UI 체크리스트엔 있어서 함께 추가. `/admin/**`는 role='admin' 세션 가드
11. [x] 시놉시스 기반 LLM 자동 태깅 파이프라인 — module-5. Claude(Anthropic SDK) 사용, LLM 제안 태그도 자동승인 아님 — 어드민 승인/커뮤니티 투표로 검증 필요

### 11.3 Session Guide

#### Module Map

| Module | Scope Key | Description | Estimated Turns | Status |
|--------|-----------|-------------|:---------------:|:------:|
| 데이터 계층 | `module-1` | Domain 타입, PG 스키마, Repository 구현체 (§11.2 1~3) | 40-50 | ✅ 완료 |
| 시딩·색인 파이프라인 | `module-2` | NaverBookSearchAdapter, SeedService, Indexer (§11.2 4~5) | 40-50 | ✅ 완료 |
| 검색·소비자 UI | `module-3` | SearchService, 검색/상세 페이지 (§11.2 6~7) | 40-50 | ✅ 완료 (`next build` 통과) |
| 태깅·인증·소셜 | `module-4` | TaggingService, NextAuth, 마이리스트/리뷰 (§11.2 8~9) | 30-40 | ✅ 완료 (`next build` 통과) |
| 어드민 + LLM 태깅 | `module-5` | 어드민 UI, LLM 자동 태깅 (§11.2 10~11) | 30-40 | ✅ 완료 (`next build` 통과, 16개 라우트) |

**module-1~5 전체 완료 (2026-07-15).** Do 단계 구현은 모두 끝났고, 다음은 Check(`/pdca analyze tropic`) 단계 — 실제 PostgreSQL/OpenSearch 서버가 없어 정적 분석 중심으로 진행하게 된다.

#### Recommended Session Plan

| Session | Phase | Scope | Turns |
|---------|-------|-------|:-----:|
| Session 1 | Plan + Design | 전체 (완료) | - |
| Session 2 | Do | `--scope module-1` | 40-50 |
| Session 3 | Do | `--scope module-2` | 40-50 |
| Session 4 | Do | `--scope module-3` | 40-50 |
| Session 5 | Do | `--scope module-4` | 30-40 |
| Session 6 | Do | `--scope module-5` | 30-40 |
| Session 7 | Check + Report | 전체 | 30-40 |

---

## Version History

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1 | 2026-07-14 | Initial draft — Option B(클린 아키텍처) 선택 반영 | huni2 |
