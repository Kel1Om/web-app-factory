import { and, desc, eq } from 'drizzle-orm';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import { auditLog, subscriptions } from './schema';

// Rule 8: every read and write takes the caller's orgId; nothing in this file queries across organizations.
export type Db = PgDatabase<PgQueryResultHKT>;

type NewSubscription = Omit<typeof subscriptions.$inferInsert, 'id' | 'orgId' | 'createdAt' | 'updatedAt'>;
type NewAuditEntry = Omit<typeof auditLog.$inferInsert, 'id' | 'orgId' | 'createdAt'>;

export const subscriptionsRepo = (db: Db) => ({
  async create(orgId: string, values: NewSubscription) {
    const [row] = await db
      .insert(subscriptions)
      .values({ ...values, orgId })
      .returning();
    if (!row) throw new Error('subscriptions.create returned no row');
    return row;
  },
  async findById(orgId: string, id: string) {
    const [row] = await db
      .select()
      .from(subscriptions)
      .where(and(eq(subscriptions.orgId, orgId), eq(subscriptions.id, id)));
    return row;
  },
  listByOrg: (orgId: string) => db.select().from(subscriptions).where(eq(subscriptions.orgId, orgId)),
});

/** Append-only by design (AC3): no update or delete is exposed. */
export const auditLogRepo = (db: Db) => ({
  async append(orgId: string, entry: NewAuditEntry) {
    await db.insert(auditLog).values({ ...entry, orgId });
  },
  // Capped: a route must never let a client request an unbounded page.
  list: (orgId: string, limit = 100) =>
    db
      .select()
      .from(auditLog)
      .where(eq(auditLog.orgId, orgId))
      .orderBy(desc(auditLog.createdAt))
      .limit(Math.min(limit, 100)),
});
