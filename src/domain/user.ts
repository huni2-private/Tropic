// 사용자 도메인 타입 — NextAuth 세션은 이 타입과 별개로 provider/providerAccountId로 동기화된다
export type UserRole = "user" | "admin";
export type AuthProvider = "google" | "kakao";

export interface User {
  id: string;
  provider: AuthProvider;
  providerAccountId: string;
  displayName: string;
  role: UserRole;
  createdAt: Date;
}

export type NewUser = Omit<User, "id" | "createdAt">;
