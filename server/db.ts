import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "../shared/schema";

const connectionString = process.env.NEON_DATABASE_URL || process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set.");
}

// Neon(그리고 대부분의 관리형 Postgres)은 TLS를 요구한다.
// 커넥션 스트링에 sslmode=require가 있으면 node-postgres가 ssl 옵션을 요구하지 않으므로 직접 넣어 준다.
const needsSsl =
  /sslmode=(require|verify-ca|verify-full)/.test(connectionString) ||
  (!connectionString.includes("localhost") && !connectionString.includes("127.0.0.1"));

// 서버리스(Vercel)에서는 인스턴스마다 짧게 살아 있는 커넥션만 필요하므로 풀을 작게 유지한다.
const maxConnections = Number(process.env.PGPOOL_MAX || (process.env.VERCEL ? 3 : 10));

export const pool = new pg.Pool({
  connectionString,
  max: Number.isFinite(maxConnections) && maxConnections > 0 ? maxConnections : 3,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000,
  ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
});

export const db = drizzle(pool, { schema });
