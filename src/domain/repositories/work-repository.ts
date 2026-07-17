// Design Ref: §9.1 Domain 레이어 — PostgreSQL(source of truth) 구현체가 따라야 할 계약
import type { NewWork, PlatformLink, Work, WorkWithLinks } from "../work";

export interface WorkRepository {
  create(work: NewWork): Promise<Work>;
  findById(id: string): Promise<WorkWithLinks | null>;
  findByTitleAndAuthor(title: string, author: string): Promise<Work | null>;
  addPlatformLink(link: Omit<PlatformLink, "id">): Promise<PlatformLink>;
  listByMediaType(mediaType: Work["mediaType"], limit?: number): Promise<Work[]>;
}
