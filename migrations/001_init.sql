-- 초기 스키마: 작품·플랫폼링크·트로프태그·유저·리뷰·마이리스트·outbox 이벤트 (Design §3.3)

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

-- outbox 패턴: PostgreSQL 변경사항을 OpenSearch로 비동기 전파 (module-2 Indexer가 소비)
CREATE TABLE outbox_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aggregate_type TEXT NOT NULL,
  aggregate_id UUID NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
