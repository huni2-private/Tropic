-- 트로프 태그 투표 중복 방지 테이블 (Design §7 Security에 명시됐으나 001에서 빠져있던 스키마)
CREATE TABLE trope_tag_votes (
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  work_id UUID NOT NULL,
  trope_tag_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, work_id, trope_tag_id),
  FOREIGN KEY (work_id, trope_tag_id) REFERENCES work_trope_tags(work_id, trope_tag_id) ON DELETE CASCADE
);
