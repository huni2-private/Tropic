// Design Ref: §11.2 11 — 공개 시놉시스 기반 LLM(Claude) 자동 트로프 태깅 (콜드스타트)
//
// 중요: LLM이 제안한 태그도 trope_tags.status는 'pending'에서 시작한다. LLM 추천이라고 곧바로
// 검색에 노출되지 않으며, 어드민이 module-5 승인 UI에서 검토하거나 커뮤니티 투표(TaggingService)로
// 검증돼야 approved로 전환된다 — 자동 태깅 = 자동 승인이 아니다.
import Anthropic from "@anthropic-ai/sdk";
import type { WorkRepository } from "@/domain/repositories/work-repository";
import type { TropeTagRepository } from "@/domain/repositories/trope-tag-repository";

const KNOWN_TROPE_TAGS = [
  "회귀",
  "빙의",
  "환생",
  "능력각성",
  "하렘",
  "먼치킨",
  "복수",
  "회사물",
  "이세계",
  "아카데미",
];

export class AutoTaggingService {
  private readonly client: Anthropic;

  constructor(
    private readonly workRepository: WorkRepository,
    private readonly tropeTagRepository: TropeTagRepository,
  ) {
    const apiKey = process.env.LLM_API_KEY;
    if (!apiKey) {
      throw new Error("LLM_API_KEY 환경변수가 설정되지 않았습니다.");
    }
    this.client = new Anthropic({ apiKey });
  }

  async tagWork(workId: string): Promise<string[]> {
    const work = await this.workRepository.findById(workId);
    if (!work || !work.synopsis) return [];

    const suggestedNames = await this.extractTropeTags(work.title, work.synopsis);

    const appliedTags: string[] = [];
    for (const name of suggestedNames) {
      let tag = await this.tropeTagRepository.findByName(name);
      if (!tag) {
        tag = await this.tropeTagRepository.propose({ name, status: "pending", proposedBy: null });
      }
      await this.tropeTagRepository.attachAutoTag(workId, tag.id);
      appliedTags.push(name);
    }
    return appliedTags;
  }

  private async extractTropeTags(title: string, synopsis: string): Promise<string[]> {
    const message = await this.client.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 200,
      messages: [
        {
          role: "user",
          content:
            `다음 웹소설 줄거리에서 해당하는 트로프(설정/클리셰)를 아래 목록 중에서만 골라 쉼표로 구분해 응답해줘.\n` +
            `목록: ${KNOWN_TROPE_TAGS.join(", ")}\n\n` +
            `제목: ${title}\n줄거리: ${synopsis}\n\n` +
            `해당하는 트로프가 없으면 "없음"이라고만 답해. 다른 설명은 하지 마.`,
        },
      ],
    });

    const text = message.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("");

    if (text.includes("없음")) return [];

    return text
      .split(",")
      .map((s) => s.trim())
      .filter((s) => KNOWN_TROPE_TAGS.includes(s));
  }
}
