"use client";
// Design Ref: §5.4 작품 상세 — 별점·한줄평 작성 폼
import { useState, type FormEvent } from "react";

export function ReviewForm({ workId }: { workId: string }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workId, rating, comment }),
    });
    const json = await res.json();
    if (json.error) {
      setError(json.error.message);
      return;
    }
    setSubmitted(true);
  }

  if (submitted) {
    return <p className="text-sm text-neutral-500 mt-4">리뷰가 등록됐습니다. 감사합니다!</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-2">
      <div className="flex items-center gap-2">
        <label className="text-sm text-neutral-600">별점</label>
        <select
          value={rating}
          onChange={(e) => setRating(Number(e.target.value))}
          className="text-sm border border-neutral-300 rounded-md px-2 py-1"
        >
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n}점
            </option>
          ))}
        </select>
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="한줄평을 남겨주세요"
        className="w-full text-sm border border-neutral-300 rounded-md px-3 py-2"
        rows={2}
      />
      <button type="submit" className="text-sm px-3 py-1.5 bg-neutral-900 text-white rounded-md">
        리뷰 등록
      </button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </form>
  );
}
