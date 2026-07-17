// Design Ref: §9.4 — User 도메인 구현체 (PostgreSQL)
import type { UserRepository } from "@/domain/repositories/user-repository";
import type { NewUser, User } from "@/domain/user";
import { getPostgresPool } from "./client";

interface UserRow {
  id: string;
  provider: User["provider"];
  provider_account_id: string;
  display_name: string;
  role: User["role"];
  created_at: Date;
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    provider: row.provider,
    providerAccountId: row.provider_account_id,
    displayName: row.display_name,
    role: row.role,
    createdAt: row.created_at,
  };
}

export class PostgresUserRepository implements UserRepository {
  async findByProviderAccount(provider: User["provider"], providerAccountId: string): Promise<User | null> {
    const pool = getPostgresPool();
    const result = await pool.query<UserRow>(
      "SELECT * FROM users WHERE provider = $1 AND provider_account_id = $2",
      [provider, providerAccountId],
    );
    return result.rows[0] ? toUser(result.rows[0]) : null;
  }

  async create(user: NewUser): Promise<User> {
    const pool = getPostgresPool();
    const result = await pool.query<UserRow>(
      `INSERT INTO users (provider, provider_account_id, display_name, role)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [user.provider, user.providerAccountId, user.displayName, user.role],
    );
    return toUser(result.rows[0]);
  }
}
