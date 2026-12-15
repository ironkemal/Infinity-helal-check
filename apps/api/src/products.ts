import type { NotFoundResponse, ProductResponse, VerdictT } from "@helal/contracts";
import type { AnalyzeInput, AnalyzeSettings } from "@helal/engine";
import { bestPending, toEntries, type PendingRow } from "./consensus";
import { mapOffProduct, type MappedOff } from "./off";

export const OFF_TTL_SECONDS = 7 * 86400;
export const OFF_NOT_FOUND_TTL_SECONDS = 86400;

export interface ProductRow {
  barcode: string;
  name: string | null;
  brand: string | null;
  ingredientsText: string | null;
  lang: string | null;
  source: "community" | "admin";
  verifiedBy: string | null;
  updatedAt: number;
}

export interface OffCacheRow {
  barcode: string;
  raw: string | null;
  status: "found" | "not_found";
  fetchedAt: number;
  offLastModified: number | null;
}

export interface ProductRepo {
  getProduct(barcode: string): Promise<ProductRow | null>;
  getOffCache(barcode: string): Promise<OffCacheRow | null>;
  putOffCache(row: OffCacheRow): Promise<void>;
  listPendingContributions(barcode: string): Promise<PendingRow[]>;
}

export interface ProductDeps {
  repo: ProductRepo;
  /** Ham OFF JSON; ürün yoksa `{status: 0}`. Ağ hatasında fırlatır. */
  fetchOff: (barcode: string) => Promise<unknown>;
  analyze: (input: AnalyzeInput, settings: AnalyzeSettings) => VerdictT;
  /** unix saniye */
  now: () => number;
}

export type ProductResult =
  | { found: true; body: ProductResponse }
  | { found: false; body: NotFoundResponse };

const OFF_ATTRIBUTION = "Open Food Facts (ODbL)";
const COMMUNITY_ATTRIBUTION = "Halal Check topluluğu";

/** OFF verisini önbellekten ya da ağdan getirir. Önbellek ömrü dolmuşsa yeniler. */
async function loadOff(
  deps: ProductDeps,
  barcode: string,
  allowFetch: boolean,
): Promise<MappedOff | null> {
  const now = deps.now();
  const cached = await deps.repo.getOffCache(barcode);
  if (cached) {
    const ttl = cached.status === "found" ? OFF_TTL_SECONDS : OFF_NOT_FOUND_TTL_SECONDS;
    if (now - cached.fetchedAt < ttl) {
      if (cached.status === "not_found" || !cached.raw) return null;
      try {
        return mapOffProduct(JSON.parse(cached.raw));
      } catch {
        // bozuk önbellek satırı: yenile
      }
    }
  }
  if (!allowFetch) return null;

  const raw = await deps.fetchOff(barcode); // OffError dışarı çıkar, önbelleğe yazılmaz
  const mapped = mapOffProduct(raw);
  await deps.repo.putOffCache({
    barcode,
    raw: mapped ? JSON.stringify(raw) : null,
    status: mapped ? "found" : "not_found",
    fetchedAt: now,
    offLastModified: mapped?.lastModified ?? null,
  });
  return mapped;
}

export async function getProduct(
  deps: ProductDeps,
  barcode: string,
  settings: AnalyzeSettings,
): Promise<ProductResult> {
  const row = await deps.repo.getProduct(barcode);
  const rowHasText = !!row?.ingredientsText?.trim();
  // Kendi metnimiz ve adımız varsa OFF'a ağ isteği atmayız; yalnız önbellekteki etiketleri kullanırız.
  const off = await loadOff(deps, barcode, !rowHasText || !row?.name);

  // Öncelik: admin > topluluk(kabul) > OFF(içerikli) > bekleyen (provizyonel) > OFF(içeriksiz)/404
  let prov: { text: string; lang: string | null; name: string | null; brand: string | null; n: number; at: number } | null = null;
  if (!rowHasText && !off?.ingredientsText) {
    const best = bestPending(await toEntries(await deps.repo.listPendingContributions(barcode)));
    if (best) {
      const e = best.entry;
      prov = { text: e.ingredientsText, lang: e.lang, name: e.name, brand: e.brand, n: best.confirmations, at: e.createdAt };
    }
  }

  const ingredientsText = rowHasText ? row!.ingredientsText! : (off?.ingredientsText ?? prov?.text ?? null);
  const ingredientsLang = rowHasText ? row!.lang : prov ? prov.lang : (off?.ingredientsLang ?? null);
  const ingredientsTexts =
    rowHasText && row!.lang && ["de", "tr", "en", "fr", "nl"].includes(row!.lang)
      ? [{ lang: row!.lang, text: row!.ingredientsText!.trim() }]
      : rowHasText
        ? []
        : prov
          ? prov.lang && ["de", "tr", "en", "fr", "nl"].includes(prov.lang)
            ? [{ lang: prov.lang, text: prov.text.trim() }]
            : []
          : (off?.ingredientsTexts ?? []);
  const names = off?.names ?? [];
  const additivesTags = off?.additivesTags ?? [];
  const labelsTags = off?.labelsTags ?? [];
  const analysisTags = off?.analysisTags ?? [];
  // OFF içerik etiketleri yalnız metin OFF'tan geldiyse ve desteklenmeyen dildeyse
  const ingredientTags = !rowHasText && !prov ? (off?.ingredientTags ?? []) : [];

  if (!row && !off && !prov) {
    const verdict = deps.analyze({}, settings);
    return {
      found: false,
      body: { barcode, verdict: { ...verdict, status: "veri_yok" }, canContribute: true },
    };
  }

  const verdict = deps.analyze(
    { ingredientsText, additivesTags, labelsTags, analysisTags, ingredientTags, productName: row?.name ?? off?.name ?? prov?.name ?? null },
    settings,
  );

  const dataQuality: ProductResponse["dataQuality"] = ingredientsText
    ? "tam"
    : additivesTags.length + labelsTags.length > 0
      ? "eksik"
      : "yok";

  const updatedSec = row ? row.updatedAt : prov ? prov.at : (off?.lastModified ?? null);

  return {
    found: true,
    body: {
      barcode,
      name: row?.name ?? off?.name ?? prov?.name ?? null,
      brand: row?.brand ?? off?.brand ?? prov?.brand ?? null,
      imageUrl: off?.imageUrl ?? null,
      ingredientsText,
      ingredientsLang,
      ...(ingredientsTexts.length ? { ingredientsTexts } : {}),
      ...(names.length ? { names } : {}),
      source: row ? row.source : prov ? "provisional" : "off",
      ...(prov ? { confirmations: prov.n } : {}),
      dataQuality,
      verdict,
      attribution: off && !prov ? OFF_ATTRIBUTION : COMMUNITY_ATTRIBUTION,
      updatedAt: updatedSec != null ? new Date(updatedSec * 1000).toISOString() : null,
    },
  };
}
