// Integration tests: need Postgres (docker compose -f infra/docker-compose.yml up -d, or the CI service).
import { fileURLToPath } from 'node:url';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { auditLogRepo, subscriptionsRepo } from './index';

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

describe('org isolation', () => {
  it('AC2: a subscription is invisible to another organization', async () => {
    const repo = subscriptionsRepo(db);
    const created = await repo.create('org-a', {
      provider: 'polar',
      providerSubscriptionId: `sub_${crypto.randomUUID()}`,
      plan: 'pro',
      status: 'active',
    });
    expect(await repo.findById('org-a', created.id)).toMatchObject({ id: created.id, orgId: 'org-a' });
    expect(await repo.findById('org-b', created.id)).toBeUndefined();
    expect((await repo.listByOrg('org-b')).some((s) => s.id === created.id)).toBe(false);
  });
});

describe('audit log', () => {
  it('AC3: append-only, read filtered by organization', async () => {
    const log = auditLogRepo(db);
    expect(Object.keys(log).sort()).toEqual(['append', 'list']);
    await log.append('org-c', { action: 'subscription.created', actorUserId: 'u1' });
    expect((await log.list('org-c')).map((e) => e.action)).toContain('subscription.created');
    expect(await log.list('org-d')).toEqual([]);
  });

  it('AC3: the database itself refuses UPDATE, DELETE and TRUNCATE on audit_log', async () => {
    await auditLogRepo(db).append('org-e', { action: 'x' });
    await expect(sql`update audit_log set action = 'tampered' where org_id = 'org-e'`).rejects.toThrow(/append-only/);
    await expect(sql`delete from audit_log where org_id = 'org-e'`).rejects.toThrow(/append-only/);
    await expect(sql`truncate audit_log`).rejects.toThrow(/append-only/);
  });
});
