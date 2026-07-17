// 트로프 태그 도메인 타입 — source로 LLM 자동 태깅과 커뮤니티 태깅을 구분한다
export type TropeTagStatus = "approved" | "pending" | "rejected";
export type TropeTagSource = "llm_auto" | "community";

export interface TropeTag {
  id: string;
  name: string;
  status: TropeTagStatus;
  proposedBy: string | null;
  createdAt: Date;
}

export interface WorkTropeTag {
  workId: string;
  tropeTagId: string;
  source: TropeTagSource;
  voteScore: number;
}

export type NewTropeTag = Omit<TropeTag, "id" | "createdAt">;
