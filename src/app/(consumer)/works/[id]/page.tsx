// Design Ref: §5.4 — 작품 상세 페이지: 표지/줄거리/플랫폼 링크(필수)/유사 작품 추천
import { notFound } from "next/navigation";
import Link from "next/link";
import { PostgresWorkRepository } from "@/infrastructure/postgres/work-repository";
import { OpenSearchWorkRepository } from "@/infrastructure/opensearch/work-repository";
import { WorkCard } from "@/features/catalog/components/WorkCard";
import { TropeTagList } from "@/features/tagging/components/TropeTagList";
import { CollectionButton } from "@/features/collection/components/CollectionButton";
import { ReviewForm } from "@/features/review/components/ReviewForm";

const PLATFORM_LABELS: Record<string, string> = {
  ridibooks: "리디북스",
  kakaopage: "카카오페이지",
  naverseries: "네이버시리즈",
  munpia: "문피아",
  novelpia: "노벨피아",
  joara: "조아라",
};

export default async function WorkDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const workRepository = new PostgresWorkRepository();
  const work = await workRepository.findById(id);
  if (!work) notFound();

  const searchRepository = new OpenSearchWorkRepository();
  const similar = await searchRepository.findSimilar(id);

  return (
    <main className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex gap-6">
        <div className="w-40 aspect-3/4 bg-neutral-100 rounded-lg overflow-hidden shrink-0">
          {work.coverImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={work.coverImageUrl} alt={work.title} className="w-full h-full object-cover" />
          ) : null}
        </div>
        <div>
          <h1 className="text-xl font-bold">{work.title}</h1>
          <p className="text-neutral-500 mt-1">{work.author}</p>
          {work.synopsis ? <p className="text-sm text-neutral-700 mt-4">{work.synopsis}</p> : null}
        </div>
      </div>

      {/* CLAUDE.md 저작권 원칙: 정식 플랫폼 링크는 필수 노출 — 본문은 여기서도 절대 렌더링하지 않는다 */}
      <div className="mt-6 flex flex-wrap gap-2">
        {work.platformLinks.map((link) => (
          <a
            key={link.id}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-md bg-neutral-900 text-white text-sm hover:bg-neutral-700"
          >
            {PLATFORM_LABELS[link.platform] ?? link.platform}에서 보기
          </a>
        ))}
        {work.platformLinks.length === 0 ? (
          <p className="text-sm text-neutral-400">등록된 정식 플랫폼 링크가 없습니다.</p>
        ) : null}
      </div>

      <CollectionButton workId={work.id} />
      <TropeTagList workId={work.id} />
      <ReviewForm workId={work.id} />

      {similar.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-sm font-semibold text-neutral-500 mb-3">비슷한 작품</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {similar.map((w) => (
              <WorkCard key={w.workId} work={w} />
            ))}
          </div>
        </section>
      ) : null}

      <Link href="/search" className="inline-block mt-10 text-sm text-neutral-500 hover:underline">
        ← 검색으로 돌아가기
      </Link>
    </main>
  );
}
