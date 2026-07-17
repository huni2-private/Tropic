// 작품(Work) 도메인 타입 — Phase 1은 mediaType='novel'만 실사용, 웹툰/애니/영화 확장을 위해 미리 열어둔 필드
export type MediaType = "novel" | "webtoon" | "anime" | "movie";

export type Platform =
  | "ridibooks"
  | "kakaopage"
  | "naverseries"
  | "munpia"
  | "novelpia"
  | "joara";

export interface PlatformLink {
  id: string;
  workId: string;
  platform: Platform;
  url: string;
}

export interface Work {
  id: string;
  mediaType: MediaType;
  title: string;
  author: string;
  coverImageUrl: string | null;
  synopsis: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkWithLinks extends Work {
  platformLinks: PlatformLink[];
}

export type NewWork = Omit<Work, "id" | "createdAt" | "updatedAt">;
