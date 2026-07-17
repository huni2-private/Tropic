"use client";
// Design Ref: §5.4 작품 상세 — 마이 리스트 추가 드롭다운
import { useState } from "react";
import type { CollectionStatus } from "@/domain/collection-item";

const LABELS: Record<CollectionStatus, string> = {
  want_to_read: "읽고 싶어요",
  reading: "읽는 중",
  completed: "완독",
};

export function CollectionButton({ workId }: { workId: string }) {
  const [status, setStatus] = useState<CollectionStatus | "">("");
  const [error, setError] = useState<string | null>(null);

  async function handleSelect(next: CollectionStatus) {
    setError(null);
    const res = await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workId, status: next }),
    });
    const json = await res.json();
    if (json.error) {
      setError(json.error.message);
      return;
    }
    setStatus(next);
  }

  return (
    <div className="mt-4">
      <select
        value={status}
        onChange={(e) => handleSelect(e.target.value as CollectionStatus)}
        className="text-sm px-3 py-1.5 border border-neutral-300 rounded-md"
      >
        <option value="" disabled>
          마이리스트에 추가
        </option>
        {(Object.keys(LABELS) as CollectionStatus[]).map((key) => (
          <option key={key} value={key}>
            {LABELS[key]}
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-red-600 mt-1">{error}</p> : null}
    </div>
  );
}
