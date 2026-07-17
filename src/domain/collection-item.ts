// 마이 리스트(읽고싶어요/읽는 중/완독) 도메인 타입
export type CollectionStatus = "want_to_read" | "reading" | "completed";

export interface CollectionItem {
  userId: string;
  workId: string;
  status: CollectionStatus;
  updatedAt: Date;
}
