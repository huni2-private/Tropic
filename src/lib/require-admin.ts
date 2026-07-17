// 어드민 API 라우트 공통 가드 — 세션 없으면 401, 관리자 아니면 403
import { getServerSession } from "next-auth";
import { authOptions } from "./auth-options";

interface AdminGuardOk {
  session: { user: { id: string; role: string } };
  error: null;
  status: 200;
}

interface AdminGuardFail {
  session: null;
  error: { code: string; message: string };
  status: 401 | 403;
}

export async function requireAdminSession(): Promise<AdminGuardOk | AdminGuardFail> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return {
      session: null,
      error: { code: "UNAUTHORIZED", message: "로그인이 필요합니다." },
      status: 401,
    };
  }
  if (session.user.role !== "admin") {
    return {
      session: null,
      error: { code: "FORBIDDEN", message: "관리자 권한이 필요합니다." },
      status: 403,
    };
  }
  return { session: { user: { id: session.user.id, role: session.user.role } }, error: null, status: 200 };
}
