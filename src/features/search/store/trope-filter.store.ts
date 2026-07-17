// 트로프 필터(포함/제외) 선택 상태 — Zustand (Design §10.4). 태그 클릭 시 미선택→포함→제외→미선택 순환
import { create } from "zustand";

interface TropeFilterState {
  include: string[];
  exclude: string[];
  toggleTag: (tag: string) => void;
  reset: () => void;
}

function nextState(
  include: string[],
  exclude: string[],
  tag: string,
): { include: string[]; exclude: string[] } {
  if (include.includes(tag)) {
    return { include: include.filter((t) => t !== tag), exclude: [...exclude, tag] };
  }
  if (exclude.includes(tag)) {
    return { include, exclude: exclude.filter((t) => t !== tag) };
  }
  return { include: [...include, tag], exclude };
}

export const useTropeFilterStore = create<TropeFilterState>((set, get) => ({
  include: [],
  exclude: [],
  toggleTag: (tag) => {
    const { include, exclude } = get();
    set(nextState(include, exclude, tag));
  },
  reset: () => set({ include: [], exclude: [] }),
}));
