// Design Ref: §9.4, §11.2 8 — 커뮤니티 트로프 태깅 오케스트레이션 (Application 레이어)
import type { TropeTagRepository } from "@/domain/repositories/trope-tag-repository";
import type { TropeTag } from "@/domain/trope-tag";

export class TaggingService {
  constructor(private readonly tropeTagRepository: TropeTagRepository) {}

  async proposeTag(name: string, userId: string, workId: string): Promise<TropeTag> {
    let tag = await this.tropeTagRepository.findByName(name);
    if (!tag) {
      tag = await this.tropeTagRepository.propose({ name, status: "pending", proposedBy: userId });
    }
    await this.tropeTagRepository.vote(workId, tag.id, userId, "community");
    return tag;
  }

  async voteTag(workId: string, tropeTagId: string, userId: string): Promise<void> {
    await this.tropeTagRepository.vote(workId, tropeTagId, userId, "community");
  }
}
