import * as SQLite from "expo-sqlite";
import type { VerdictT } from "@helal/contracts";
import { cacheKey, parseCachedResult, serializeResult, type ResultData } from "../lib/cache";
import type { ApiSettings, AppSettings } from "../lib/settings";
import { isMadhab, isMeatPolicy, migrateSettings } from "../lib/settings";
import type { Lang } from "../i18n";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  dbPromise ??= (async () => {
    const db = await SQLite.openDatabaseAsync("helalcheck.db");
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS scans (
        barcode TEXT PRIMARY KEY NOT NULL,
        name TEXT,
        status TEXT NOT NULL,
        verdict TEXT NOT NULL,
        scanned_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_scans_at ON scans (scanned_at DESC);
      CREATE TABLE IF NOT EXISTS result_cache (
        cache_key TEXT PRIMARY KEY NOT NULL,
        payload TEXT NOT NULL,
        fetched_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    `);
    return db;
  })();
  return dbPromise;
}

// ---- Ayarlar ----
export async function loadSettings(): Promise<Partial<AppSettings>> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ key: string; value: string }>("SELECT key, value FROM kv");
  const m = new Map(rows.map((r) => [r.key, r.value]));
  const out: Partial<AppSettings> = {};
  const madhab = m.get("madhab");
  if (isMadhab(madhab)) out.madhab = madhab;
  const meat = m.get("meatPolicy");
  if (isMeatPolicy(meat)) out.meatPolicy = meat;
  const strict = m.get("strict");
  if (strict === "1" || strict === "0") out.strict = strict === "1";
  const lang = m.get("language");
  if (lang === "tr" || lang === "de") out.language = lang as Lang;
  const version = Number(m.get("settingsVersion") ?? 0) || 0;
  const mig = migrateSettings(out, version);
  if (mig.changed) {
    await db.runAsync("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", ["strict", "1"]);
    await db.runAsync("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", ["settingsVersion", String(mig.version)]);
  }
  return mig.settings;
}

export async function saveSetting(key: keyof AppSettings, value: string | boolean): Promise<void> {
  const db = await getDb();
  const v = typeof value === "boolean" ? (value ? "1" : "0") : value;
  await db.runAsync("INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)", [key, v]);
}

// ---- Önbellek ----
export async function getCachedResult(
  barcode: string,
  s: ApiSettings,
): Promise<{ data: ResultData; fetchedAt: number } | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ payload: string; fetched_at: number }>(
    "SELECT payload, fetched_at FROM result_cache WHERE cache_key = ?",
    [cacheKey(barcode, s)],
  );
  if (!row) return null;
  const data = parseCachedResult(row.payload);
  return data ? { data, fetchedAt: row.fetched_at } : null;
}

export async function putCachedResult(barcode: string, s: ApiSettings, data: ResultData): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO result_cache (cache_key, payload, fetched_at) VALUES (?, ?, ?)",
    [cacheKey(barcode, s), serializeResult(data), Date.now()],
  );
}

// ---- Geçmiş ----
export interface ScanRow {
  barcode: string;
  name: string | null;
  status: string;
  verdict: VerdictT | null;
  scannedAt: number;
}

export async function recordScan(barcode: string, name: string | null, verdict: VerdictT): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO scans (barcode, name, status, verdict, scanned_at) VALUES (?, ?, ?, ?, ?)",
    [barcode, name, verdict.status, JSON.stringify(verdict), Date.now()],
  );
}

export async function listScans(limit = 200): Promise<ScanRow[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    barcode: string;
    name: string | null;
    status: string;
    verdict: string;
    scanned_at: number;
  }>("SELECT barcode, name, status, verdict, scanned_at FROM scans ORDER BY scanned_at DESC LIMIT ?", [limit]);
  return rows.map((r) => {
    let verdict: VerdictT | null = null;
    try {
      verdict = JSON.parse(r.verdict) as VerdictT;
    } catch {
      /* bozuk kayıt */
    }
    return { barcode: r.barcode, name: r.name, status: r.status, verdict, scannedAt: r.scanned_at };
  });
}

export async function clearScans(): Promise<void> {
  const db = await getDb();
  await db.runAsync("DELETE FROM scans");
}
