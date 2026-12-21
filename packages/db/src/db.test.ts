// Integration tests: need Postgres (docker compose -f infra/docker-compose.yml up -d, or the CI service).
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const url = process.env.DATABASE_URL ?? 'postgres://postgres@127.0.0.1:5432/app_test';
const sql = postgres(url, { max: 1, onnotice: () => {} });
const db = drizzle(sql);

beforeAll(async () => {
  await migrate(db, { migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)) });
});
afterAll(() => sql.end());

describe('migrations', () => {
  it('AC1: create subscriptions and audit_log, each indexed on org_id', async () => {
    const indexes = await sql<{ tablename: string; indexdef: string }[]>`
      select tablename, indexdef from pg_indexes
      where schemaname = 'public' and tablename in ('subscriptions', 'audit_log')`;
    for (const table of ['subscriptions', 'audit_log']) {
      expect(indexes.some((i) => i.tablename === table && /\(org_id/.test(i.indexdef))).toBe(true);
    }
  });
});
