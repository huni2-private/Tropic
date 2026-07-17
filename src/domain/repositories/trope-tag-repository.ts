// Design Ref: §9.1, §7 Security — 트로프 태그 제안·투표·승격 계약.
// vote()는 trope_tag_votes(migrations/002)로 중복 투표를 막고, 득표 임계치 도달 시 status를 approved로
// 승격하며 outbox 이벤트를 발행하는 것까지 구현체 책임으로 둔다 (트랜잭션 원자성 확보를 위해).
import type { NewTropeTag, TropeTag, TropeTagSource } from "../trope-tag";

export interface WorkTropeTagView extends TropeTag {
  voteScore: number;
}

export interface TropeTagRepository {
  findByName(name: string): Promise<TropeTag | null>;
  propose(tag: NewTropeTag): Promise<TropeTag>;
  vote(workId: string, tropeTagId: string, userId: string, source: TropeTagSource): Promise<void>;
  // LLM 자동 태깅 전용 — trope_tag_votes(유저 투표)를 거치지 않고 work_trope_tags에 바로 연결한다.
  // 태그 자체의 status는 'pending'을 유지하므로, 검색에 노출되려면 어드민 승인 또는 커뮤니티 투표가 필요하다.
  attachAutoTag(workId: string, tropeTagId: string): Promise<void>;
  listPending(): Promise<TropeTag[]>;
  listByWork(workId: string): Promise<WorkTropeTagView[]>;
  approve(tropeTagId: string): Promise<void>;
  reject(tropeTagId: string): Promise<void>;
}
