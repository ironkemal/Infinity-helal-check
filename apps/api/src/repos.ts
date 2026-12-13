import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./db/schema";
import type { DeviceRepo } from "./devices";
import type { OffCacheRow, ProductRepo, ProductRow } from "./products";

export interface ContributionInput {
  barcode: string;
  ingredientsText: string;
  name?: string;
  brand?: string;
  lang?: string;
  deviceId: string;
  createdAt: number;
}

export interface ReportInput {
  barcode: string;
  expected: string;
  message?: string;
  deviceId: string;
  createdAt: number;
}

export type ContributionRow = typeof schema.contributions.$inferSelect;
export type ReportRow = typeof schema.reports.$inferSelect;

export interface AdminRepo {
  listContributions(status: ContributionRow["status"]): Promise<ContributionRow[]>;
  /** Onaylar ve products'a yazar. Kayıt yoksa / bekliyor değilse null. */
  approveContribution(id: number, email: string, now: number): Promise<ContributionRow | null>;
  rejectContribution(id: number, email: string, now: number): Promise<boolean>;
  listReports(status: ReportRow["status"]): Promise<ReportRow[]>;
  closeReport(id: number): Promise<boolean>;
}

export interface Repos extends ProductRepo, DeviceRepo, AdminRepo {
  addContribution(c: ContributionInput): Promise<number>;
  addReport(r: ReportInput): Promise<number>;
}

export function createRepos(d1: D1Database): Repos {
  const db = drizzle(d1, { schema });
  const { offCache, products, contributions, reports, devices } = schema;

  return {
    async getProduct(barcode): Promise<ProductRow | null> {
      const r = await db.select().from(products).where(eq(products.barcode, barcode)).get();
      return r ?? null;
    },
    async getOffCache(barcode): Promise<OffCacheRow | null> {
      const r = await db.select().from(offCache).where(eq(offCache.barcode, barcode)).get();
      return r ?? null;
    },
    async putOffCache(row) {
      await db
        .insert(offCache)
        .values(row)
        .onConflictDoUpdate({
          target: offCache.barcode,
          set: { raw: row.raw, status: row.status, fetchedAt: row.fetchedAt, offLastModified: row.offLastModified },
        });
    },

    async createDevice(dev) {
      await db.insert(devices).values({ id: dev.id, keyHash: dev.keyHash, createdAt: dev.createdAt });
    },
    async findDeviceByHash(keyHash) {
      const r = await db.select().from(devices).where(eq(devices.keyHash, keyHash)).get();
      return r ? { id: r.id, blocked: r.blocked === 1 } : null;
    },

    async addContribution(c) {
      const [r] = await db
        .insert(contributions)
        .values({
          barcode: c.barcode,
          ingredientsText: c.ingredientsText,
          name: c.name ?? null,
          brand: c.brand ?? null,
          lang: c.lang ?? null,
          deviceId: c.deviceId,
          createdAt: c.createdAt,
        })
        .returning({ id: contributions.id });
      return r!.id;
    },
    async addReport(r) {
      const [row] = await db
        .insert(reports)
        .values({
          barcode: r.barcode,
          expected: r.expected,
          message: r.message ?? null,
          deviceId: r.deviceId,
          createdAt: r.createdAt,
        })
        .returning({ id: reports.id });
      return row!.id;
    },

    async listContributions(status) {
      return db.select().from(contributions).where(eq(contributions.status, status)).limit(200).all();
    },
    async approveContribution(id, email, now) {
      const c = await db
        .select()
        .from(contributions)
        .where(and(eq(contributions.id, id), eq(contributions.status, "bekliyor")))
        .get();
      if (!c) return null;
      await db.batch([
        db
          .insert(products)
          .values({
            barcode: c.barcode,
            name: c.name,
            brand: c.brand,
            ingredientsText: c.ingredientsText,
            lang: c.lang,
            source: "community",
            verifiedBy: email,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: products.barcode,
            set: {
              name: c.name,
              brand: c.brand,
              ingredientsText: c.ingredientsText,
              lang: c.lang,
              source: "community",
              verifiedBy: email,
              updatedAt: now,
            },
          }),
        db
          .update(contributions)
          .set({ status: "onaylandi", reviewedAt: now, reviewedBy: email })
          .where(eq(contributions.id, id)),
      ]);
      return c;
    },
    async rejectContribution(id, email, now) {
      const r = await db
        .update(contributions)
        .set({ status: "reddedildi", reviewedAt: now, reviewedBy: email })
        .where(and(eq(contributions.id, id), eq(contributions.status, "bekliyor")))
        .returning({ id: contributions.id });
      return r.length > 0;
    },
    async listReports(status) {
      return db.select().from(reports).where(eq(reports.status, status)).limit(200).all();
    },
    async closeReport(id) {
      const r = await db
        .update(reports)
        .set({ status: "kapali" })
        .where(eq(reports.id, id))
        .returning({ id: reports.id });
      return r.length > 0;
    },
  };
}
