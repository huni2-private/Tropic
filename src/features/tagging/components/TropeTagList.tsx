"use client";
// Design Ref: §5.4 작품 상세 — 트로프 태그 목록 + 투표 버튼 + 신규 태그 제안 폼
import { useEffect, useState, type FormEvent } from "react";
import type { TropeTag } from "@/domain/trope-tag";

interface TagWithVotes extends TropeTag {
  voteScore: number;
}

export function TropeTagList({ workId }: { workId: string }) {
  const [tags, setTags] = useState<TagWithVotes[]>([]);
  const [votedIds, setVotedIds] = useState<Set<string>>(new Set());
  const [newTagName, setNewTagName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function refetchTags() {
    fetch(`/api/works/${workId}/trope-tags`)
      .then((res) => res.json())
      .then((json) => setTags(json.data ?? []));
  }

  useEffect(() => {
    refetchTags();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workId]);

  async function handleVote(tagId: string) {
    setError(null);
    const res = await fetch(`/api/trope-tags/${tagId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workId }),
    });
    const json = await res.json();
    if (json.error) {
      setError(json.error.message);
      return;
    }
    setVotedIds((prev) => new Set(prev).add(tagId));
    setTags((prev) => prev.map((t) => (t.id === tagId ? { ...t, voteScore: t.voteScore + 1 } : t)));
  }

  async function handlePropose(event: FormEvent) {
    event.preventDefault();
    if (!newTagName.trim()) return;
    setError(null);

    const res = await fetch("/api/trope-tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newTagName.trim(), workId }),
    });
    const json = await res.json();
    if (json.error) {
      setError(json.error.message);
      return;
    }
    setNewTagName("");
    refetchTags();
  }

  return (
    <div className="mt-4">
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <button
            key={tag.id}
            type="button"
            onClick={() => handleVote(tag.id)}
            disabled={votedIds.has(tag.id)}
            className="text-xs px-3 py-1 rounded-full border border-neutral-300 hover:border-neutral-500 disabled:opacity-50"
          >
            {tag.name} · {tag.voteScore}
            {tag.status === "pending" ? " (심사중)" : ""}
          </button>
        ))}
      </div>
      <form onSubmit={handlePropose} className="mt-3 flex gap-2">
        <input
          value={newTagName}
          onChange={(e) => setNewTagName(e.target.value)}
          placeholder="새 트로프 태그 제안 (예: 시간회귀)"
          className="text-sm px-3 py-1.5 border border-neutral-300 rounded-md flex-1"
        />
        <button type="submit" className="text-sm px-3 py-1.5 bg-neutral-900 text-white rounded-md">
          제안
        </button>
      </form>
      {error ? <p className="text-xs text-red-600 mt-1">{error}</p> : null}
    </div>
  );
}
