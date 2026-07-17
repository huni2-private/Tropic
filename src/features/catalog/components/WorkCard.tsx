// Design Ref: §5.3 — 검색 결과 카드
import Link from "next/link";
import type { WorkSearchResult } from "@/domain/repositories/work-search-repository";

export function WorkCard({ work }: { work: WorkSearchResult }) {
  return (
    <Link
      href={`/works/${work.workId}`}
      className="block rounded-lg border border-neutral-200 overflow-hidden hover:shadow-md transition-shadow"
    >
      <div className="aspect-3/4 bg-neutral-100">
        {work.coverImageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={work.coverImageUrl} alt={work.title} className="w-full h-full object-cover" />
        ) : null}
      </div>
      <div className="p-3">
        <h3 className="font-medium text-sm line-clamp-2">{work.title}</h3>
        <p className="text-xs text-neutral-500 mt-1">{work.author}</p>
        <div className="flex flex-wrap gap-1 mt-2">
          {work.tropeTagNames.slice(0, 5).map((tag) => (
            <span key={tag} className="text-[11px] px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}
