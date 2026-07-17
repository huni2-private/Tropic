"use client";
// Design Ref: §5.1, §5.4 — 검색 페이지: 트로프 태그 칩 필터 + 결과 그리드
//
// 알려진 트레이드오프: Design §1.1은 "검색 결과 페이지는 SSR로 SEO 확보"를 목표로 뒀지만,
// Zustand 필터 상태를 그대로 쓰기 위해 클라이언트 사이드 fetch로 구현했다. URL 쿼리 파라미터
// 기반 서버 컴포넌트 렌더링으로 바꾸면 SEO 목표를 달성할 수 있는데, MVP 속도를 위해 지금은 보류.
import { useEffect, useState } from "react";
import { TropeFilterSidebar } from "@/features/search/components/TropeFilterSidebar";
import { WorkCard } from "@/features/catalog/components/WorkCard";
import { useTropeFilterStore } from "@/features/search/store/trope-filter.store";
import type { WorkSearchResult } from "@/domain/repositories/work-search-repository";

export default function SearchPage() {
  const { include, exclude } = useTropeFilterStore();
  const [results, setResults] = useState<WorkSearchResult[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    if (include.length) params.set("include", include.join(","));
    if (exclude.length) params.set("exclude", exclude.join(","));

    setLoading(true);
    setError(null);

    fetch(`/api/works?${params.toString()}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.error) {
          setError(json.error.message);
          setResults([]);
          setTotal(0);
          return;
        }
        setResults(json.data);
        setTotal(json.pagination.total);
      })
      .catch(() => setError("검색 중 오류가 발생했습니다."))
      .finally(() => setLoading(false));
  }, [include, exclude]);

  return (
    <main className="max-w-5xl mx-auto px-4 py-8 flex flex-col sm:flex-row gap-8">
      <TropeFilterSidebar />
      <section className="flex-1">
        <p className="text-sm text-neutral-500 mb-4">
          {loading ? "검색 중..." : error ? error : `${total}개의 작품`}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {results.map((work) => (
            <WorkCard key={work.workId} work={work} />
          ))}
        </div>
        {!loading && !error && results.length === 0 ? (
          <p className="text-center text-neutral-400 py-16">결과가 없습니다. 태그 조합을 조정해보세요.</p>
        ) : null}
      </section>
    </main>
  );
}
