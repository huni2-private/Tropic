// Design Ref: §9.1 — NextAuth 콜백이 소셜 로그인 계정을 자체 users 테이블과 동기화할 때 사용하는 계약
import type { NewUser, User } from "../user";

export interface UserRepository {
  findByProviderAccount(provider: User["provider"], providerAccountId: string): Promise<User | null>;
  create(user: NewUser): Promise<User>;
}
