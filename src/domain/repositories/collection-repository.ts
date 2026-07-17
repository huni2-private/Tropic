// Design Ref: §9.1 — 마이 리스트 계약
import type { CollectionItem, CollectionStatus } from "../collection-item";

export interface CollectionRepository {
  upsert(userId: string, workId: string, status: CollectionStatus): Promise<CollectionItem>;
  listByUser(userId: string): Promise<CollectionItem[]>;
}
