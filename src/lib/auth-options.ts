// NextAuth 설정 — 소셜 로그인(구글/카카오) 성공 시 JWT 콜백에서 자체 users 테이블과 동기화한다.
// NextAuth 자체 DB 어댑터(accounts/sessions 테이블)는 쓰지 않는다 — Design §3.3의 단순화된
// users 테이블 스키마와 충돌하기 때문에, JWT 세션 전략 + 수동 동기화로 대체했다.
import type { NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";
import Kakao from "next-auth/providers/kakao";
import { PostgresUserRepository } from "@/infrastructure/postgres/user-repository";

export const authOptions: NextAuthOptions = {
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    Kakao({
      clientId: process.env.KAKAO_CLIENT_ID ?? "",
      clientSecret: process.env.KAKAO_CLIENT_SECRET ?? "",
    }),
  ],
  session: { strategy: "jwt" },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account) {
        const provider = account.provider as "google" | "kakao";
        const providerAccountId = account.providerAccountId;
        const userRepository = new PostgresUserRepository();

        let user = await userRepository.findByProviderAccount(provider, providerAccountId);
        if (!user) {
          user = await userRepository.create({
            provider,
            providerAccountId,
            displayName: profile?.name ?? (token.name as string) ?? "사용자",
            role: "user",
          });
        }
        token.userId = user.id;
        token.role = user.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.userId) {
        session.user.id = token.userId;
        session.user.role = token.role ?? "user";
      }
      return session;
    },
  },
};
