import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const offCache = sqliteTable("off_cache", {
  barcode: text("barcode").primaryKey(),
  raw: text("raw"),
  status: text("status", { enum: ["found", "not_found"] }).notNull(),
  fetchedAt: integer("fetched_at").notNull(),
  offLastModified: integer("off_last_modified"),
});

export const products = sqliteTable("products", {
  barcode: text("barcode").primaryKey(),
  name: text("name"),
  brand: text("brand"),
  ingredientsText: text("ingredients_text"),
  lang: text("lang"),
  source: text("source", { enum: ["community", "admin"] }).notNull(),
  verifiedBy: text("verified_by"),
  updatedAt: integer("updated_at").notNull(),
});

export const contributions = sqliteTable("contributions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  barcode: text("barcode").notNull(),
  ingredientsText: text("ingredients_text").notNull(),
  name: text("name"),
  brand: text("brand"),
  lang: text("lang"),
  deviceId: text("device_id"),
  normHash: text("norm_hash"),
  status: text("status", { enum: ["bekliyor", "onaylandi", "reddedildi"] }).notNull().default("bekliyor"),
  createdAt: integer("created_at").notNull(),
  reviewedAt: integer("reviewed_at"),
  reviewedBy: text("reviewed_by"),
});

export const reports = sqliteTable("reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  barcode: text("barcode").notNull(),
  expected: text("expected").notNull(),
  message: text("message"),
  deviceId: text("device_id"),
  status: text("status", { enum: ["acik", "kapali"] }).notNull().default("acik"),
  createdAt: integer("created_at").notNull(),
});

export const devices = sqliteTable("devices", {
  id: text("id").primaryKey(),
  keyHash: text("key_hash").notNull().unique(),
  createdAt: integer("created_at").notNull(),
  blocked: integer("blocked").notNull().default(0),
});
