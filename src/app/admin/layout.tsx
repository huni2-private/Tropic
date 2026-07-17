// 어드민 레이아웃 — role='admin' 세션 가드 + Ant Design SSR 스타일 레지스트리
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { authOptions } from "@/lib/auth-options";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== "admin") {
    redirect("/search");
  }

  return <AntdRegistry>{children}</AntdRegistry>;
}
