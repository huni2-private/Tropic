// 루트 레이아웃 — 모든 소비자 페이지에 공통 적용되는 HTML 셸
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tropic — 트로프로 찾는 웹소설",
  description: "웹소설 트로프 조합 검색 · 추천 메타서치",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-white text-neutral-900 antialiased">{children}</body>
    </html>
  );
}
