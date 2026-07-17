// PostgreSQL 커넥션 풀 — 서버 전용, 클라이언트 번들에 포함되지 않아야 한다
import { Pool } from "pg";

let pool: Pool | null = null;

export function getPostgresPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL 환경변수가 설정되지 않았습니다.");
    }
    pool = new Pool({ connectionString });
  }
  return pool;
}
