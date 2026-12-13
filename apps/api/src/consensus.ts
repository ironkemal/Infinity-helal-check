import { fold } from "@helal/engine";
import type { ProductRow } from "./products";

/** Konsensus eşikleri. */
export const NEEDED = 2;
export const SIMILARITY_THRESHOLD = 0.9;
export const MIN_NORM_CHARS = 10;
export const MAX_RAW_CHARS = 5000;
export const MAX_PER_DEVICE_PER_DAY = 3;

/**
 * Normalleştirme: engine `fold` (küçük harf, aksan/İ/ı/ß katlama), harf/rakam/% dışındaki
 * her şey boşluk, ardışık boşluklar tek boşluk, kırp.
 */
export function normalizeText(text: string): string {
  return fold(text).replace(/[^\p{L}\p{N}%]+/gu, " ").trim();
}

export async function sha256Hex(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function normalizeAndHash(text: string): Promise<{ norm: string; hash: string }> {
  const norm = normalizeText(text);
  return { norm, hash: await sha256Hex(norm) };
}

/**
 * Benzerlik: normalize metindeki KELİME çoklu kümesi (multiset) üzerinde Sørensen–Dice
 * katsayısı = 2·|A∩B| / (|A|+|B|), [0,1]. Sıra önemsizdir; bir kelimenin eksik olması
 * uzun içindekiler listesinde skoru ~0.95+ tutar.
 */
export function similarity(normA: string, normB: string): number {
  if (normA === normB) return 1;
  const a = normA ? normA.split(" ") : [];
  const b = normB ? normB.split(" ") : [];
  if (!a.length || !b.length) return 0;
  const counts = new Map<string, number>();
  for (const w of a) counts.set(w, (counts.get(w) ?? 0) + 1);
  let inter = 0;
  for (const w of b) {
    const n = counts.get(w) ?? 0;
    if (n > 0) {
      inter++;
      counts.set(w, n - 1);
    }
  }
  return (2 * inter) / (a.length + b.length);
}

export interface PendingRow {
  id: number;
  deviceId: string | null;
  ingredientsText: string;
  name: string | null;
  brand: string | null;
  lang: string | null;
  normHash: string | null;
  createdAt: number;
}

export interface Entry extends PendingRow {
  norm: string;
  hash: string;
}

/** norm_hash NULL (eski satır) ise anlık hesaplanır. */
export async function toEntries(rows: PendingRow[]): Promise<Entry[]> {
  return Promise.all(
    rows.map(async (r) => {
      const norm = normalizeText(r.ingredientsText);
      return { ...r, norm, hash: r.normHash ?? (await sha256Hex(norm)) };
    }),
  );
}

const newer = (a: Entry, b: Entry) => (a.createdAt !== b.createdAt ? a.createdAt - b.createdAt : a.id - b.id);

/** Her cihazın yalnız en son katkısı (cihazsız satırlar ayrı sayılır). */
export function latestPerDevice(entries: Entry[]): Entry[] {
  const m = new Map<string, Entry>();
  for (const e of entries) {
    const k = e.deviceId ?? `id:${e.id}`;
    const cur = m.get(k);
    if (!cur || newer(cur, e) < 0) m.set(k, e);
  }
  return [...m.values()];
}

export interface Accepted {
  chosen: Entry;
  members: Entry[];
  verifiedBy: string;
}

const longest = (es: Entry[]) => es.reduce((a, b) => (b.ingredientsText.length > a.ingredientsText.length ? b : a));
const latest = (es: Entry[]) => es.reduce((a, b) => (newer(a, b) < 0 ? b : a));

/** Aynı hash'e sahip cihaz gruplarını döndürür (en çok cihaz, sonra en yeni önce). */
export function hashGroups(latestEntries: Entry[]): Entry[][] {
  const g = new Map<string, Entry[]>();
  for (const e of latestEntries) g.set(e.hash, [...(g.get(e.hash) ?? []), e]);
  return [...g.values()].sort((a, b) => b.length - a.length || newer(latest(b), latest(a)));
}

/**
 * Konsensüs: (1) ≥2 cihaz aynı hash → kabul; (2) ≥3 cihaz bir adaya ≥0.90 benzer → kabul.
 * `focusId` içeren aday kümeler öncelikli (yeni gelen katkı "daha yeni kabul" kuralı).
 */
export function evaluate(all: Entry[], focusId?: number): Accepted | null {
  const es = latestPerDevice(all);
  const hasFocus = (g: Entry[]) => (focusId !== undefined && g.some((e) => e.id === focusId) ? 1 : 0);

  const exact = hashGroups(es)
    .filter((g) => g.length >= NEEDED)
    .sort((a, b) => hasFocus(b) - hasFocus(a));
  if (exact.length) {
    const g = exact[0]!;
    return { chosen: longest(g), members: g, verifiedBy: "konsensus:2" };
  }

  if (es.length >= 3) {
    let best: { cand: Entry; members: Entry[]; score: number } | null = null;
    for (const cand of es) {
      let score = 0;
      const members: Entry[] = [];
      for (const e of es) {
        const s = e === cand ? 1 : similarity(cand.norm, e.norm);
        if (s >= SIMILARITY_THRESHOLD) {
          members.push(e);
          score += s;
        }
      }
      if (members.length < 3) continue;
      let better = !best;
      if (best) {
        const f = hasFocus(members) - hasFocus(best.members);
        if (f !== 0) better = f > 0;
        else if (score !== best.score) better = score > best.score;
        else better = cand.ingredientsText.length > best.cand.ingredientsText.length;
      }
      if (better) best = { cand, members, score };
    }
    if (best) return { chosen: best.cand, members: best.members, verifiedBy: "konsensus:3" };
  }
  return null;
}

/** Bekleyen katkılar içinden en çok onaylanan (sonra en yeni) metin; provizyonel gösterim için. */
export function bestPending(all: Entry[]): { entry: Entry; confirmations: number } | null {
  const g = hashGroups(latestPerDevice(all));
  if (!g.length) return null;
  return { entry: longest(g[0]!), confirmations: g[0]!.length };
}

export interface ConsensusRepo {
  getProduct(barcode: string): Promise<ProductRow | null>;
  addContribution(c: {
    barcode: string; ingredientsText: string; name?: string; brand?: string; lang?: string;
    deviceId: string; createdAt: number; normHash: string;
  }): Promise<number>;
  listPendingContributions(barcode: string): Promise<PendingRow[]>;
  countDeviceContributionsSince(barcode: string, deviceId: string, since: number): Promise<number>;
  acceptConsensus(a: {
    barcode: string; ingredientsText: string; name: string | null; brand: string | null; lang: string | null;
    verifiedBy: string; contributionIds: number[]; now: number;
  }): Promise<void>;
}

export type SubmitResult =
  | { ok: true; id: number; status: "bekliyor" | "onaylandi"; confirmations: number; needed: number }
  | { ok: false; error: "icerik_gecersiz" | "cok_fazla_katki"; message: string };

export async function submitContribution(
  repo: ConsensusRepo,
  c: { barcode: string; ingredientsText: string; name?: string; brand?: string; lang?: string; deviceId: string },
  now: number,
): Promise<SubmitResult> {
  const { norm, hash } = await normalizeAndHash(c.ingredientsText);
  if (norm.length < MIN_NORM_CHARS || c.ingredientsText.length > MAX_RAW_CHARS) {
    return { ok: false, error: "icerik_gecersiz", message: "icerik cok kisa veya cok uzun" };
  }
  const recent = await repo.countDeviceContributionsSince(c.barcode, c.deviceId, now - 86400);
  if (recent >= MAX_PER_DEVICE_PER_DAY) {
    return { ok: false, error: "cok_fazla_katki", message: "bu urun icin gunluk katki siniri doldu" };
  }
  const id = await repo.addContribution({ ...c, createdAt: now, normHash: hash });

  const existing = await repo.getProduct(c.barcode);
  const pending = await toEntries(await repo.listPendingContributions(c.barcode));
  const me = pending.find((e) => e.id === id);
  const sameHashCount = latestPerDevice(pending).filter((e) => e.hash === hash).length;

  if (existing?.source === "admin") {
    return { ok: true, id, status: "bekliyor", confirmations: sameHashCount, needed: NEEDED };
  }
  const acc = evaluate(pending, id);
  if (!acc) return { ok: true, id, status: "bekliyor", confirmations: sameHashCount, needed: NEEDED };

  const withMeta = (k: "name" | "brand" | "lang") => {
    const withK = acc.members.filter((m) => m[k]);
    return withK.length ? (latest(withK)[k] as string) : null;
  };
  await repo.acceptConsensus({
    barcode: c.barcode,
    ingredientsText: acc.chosen.ingredientsText,
    name: withMeta("name"),
    brand: withMeta("brand"),
    lang: acc.chosen.lang ?? withMeta("lang"),
    verifiedBy: acc.verifiedBy,
    contributionIds: acc.members.map((m) => m.id),
    now,
  });
  const included = !!me && acc.members.some((m) => m.deviceId === me.deviceId);
  return {
    ok: true,
    id,
    status: included ? "onaylandi" : "bekliyor",
    confirmations: included ? acc.members.length : sameHashCount,
    needed: NEEDED,
  };
}
