"use client";
// Design Ref: §5.3, §5.4 — 트로프 태그 칩 다중 선택(포함/제외) 사이드바, 3-state 토글
//
// TODO(module-4): 지금은 태그 목록을 하드코딩했다. TaggingService/trope_tags 테이블이 생기면
// approved 태그 목록을 /api/trope-tags 에서 가져오도록 교체해야 한다.
import { useTropeFilterStore } from "../store/trope-filter.store";

const AVAILABLE_TROPE_TAGS = [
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

export function TropeFilterSidebar() {
  const { include, exclude, toggleTag } = useTropeFilterStore();

  return (
    <aside className="w-full sm:w-56 shrink-0">
      <h2 className="text-sm font-semibold text-neutral-500 mb-3">트로프 태그</h2>
      <div className="flex flex-wrap gap-2">
        {AVAILABLE_TROPE_TAGS.map((tag) => {
          const state = include.includes(tag) ? "include" : exclude.includes(tag) ? "exclude" : "none";
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={
                "px-3 py-1 rounded-full text-sm border transition-colors " +
                (state === "include"
                  ? "bg-green-600 text-white border-green-600"
                  : state === "exclude"
                    ? "bg-red-600 text-white border-red-600 line-through"
                    : "bg-white text-neutral-700 border-neutral-300 hover:border-neutral-400")
              }
            >
              {tag}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
