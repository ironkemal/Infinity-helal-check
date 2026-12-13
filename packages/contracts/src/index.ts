/**
 * API v1 sözleşmesi. Mobil uygulama ve Worker aynı şemaları kullanır.
 * Bkz. docs/MIMARI.md bölüm 3.
 */
import { z } from "zod";

export const Lang = z.enum(["tr", "de"]);
export const TextZ = z.object({ tr: z.string(), de: z.string() });
export const Madhab = z.enum(["hanefi", "safii", "maliki", "hanbeli"]);
export const MeatPolicy = z.enum(["supheli", "kabul"]);
export const RuleStatus = z.enum(["haram", "supheli", "bilgi", "temiz"]);
export const VerdictStatus = z.enum(["haram", "supheli", "temiz_gorunuyor", "veri_yok"]);
export const Category = z.enum([
  "domuz", "alkol", "bocek", "hayvansal_kaynak", "kesim", "deniz", "istisna", "diger",
]);

/** EAN-8, UPC-A (12), EAN-13, GTIN-14 */
export const Barcode = z.string().regex(/^\d{8}$|^\d{12,14}$/, "gecersiz barkod");

/** Sorgu parametreleri: ?madhab=hanefi&meat=supheli&strict=0 (varsayilan: strict acik; gevsetmek icin strict=0) */
export const SettingsQuery = z.object({
  madhab: Madhab.default("hanefi"),
  meat: MeatPolicy.default("supheli"),
  strict: z.enum(["0", "1"]).default("1").transform((v) => v === "1"),
});

export const Finding = z.object({
  ruleId: z.string(),
  name: TextZ,
  code: z.string().optional(),
  matchedText: z.string(),
  span: z.tuple([z.number(), z.number()]).optional(),
  status: RuleStatus,
  category: Category,
  reason: TextZ,
  note: TextZ.optional(),
  byMadhab: z.object({ hanefi: RuleStatus, safii: RuleStatus, maliki: RuleStatus, hanbeli: RuleStatus }).partial().optional(),
  sources: z.array(z.string()),
  reviewed: z.boolean(),
});

export const Verdict = z.object({
  status: VerdictStatus,
  findings: z.array(Finding),
  certificate: z.object({
    signal: z.enum(["etiket", "metin", "yok"]),
    detail: z.string().optional(),
  }),
  rulesVersion: z.string(),
  engineVersion: z.string(),
});

export const ProductSource = z.enum(["off", "community", "admin", "provisional"]);
export const DataQuality = z.enum(["tam", "eksik", "yok"]);

export const ProductResponse = z.object({
  barcode: Barcode,
  name: z.string().nullable(),
  brand: z.string().nullable(),
  imageUrl: z.string().url().nullable(),
  ingredientsText: z.string().nullable(),
  ingredientsLang: z.string().nullable(),
  /** Tüm mevcut dillerdeki içindekiler metinleri (karar `ingredientsText` ile verilir). */
  ingredientsTexts: z.array(z.object({ lang: z.string(), text: z.string() })).optional(),
  /** Ürün adının mevcut dillerdeki karşılıkları. */
  names: z.array(z.object({ lang: z.string(), text: z.string() })).optional(),
  source: ProductSource,
  dataQuality: DataQuality,
  /** Yalnız source=provisional: aynı metni gönderen farklı cihaz sayısı. */
  confirmations: z.number().int().optional(),
  verdict: Verdict,
  attribution: z.string(),
  /** Kaynak verinin son güncellenme zamanı (ISO). */
  updatedAt: z.string().nullable(),
});

export const NotFoundResponse = z.object({
  barcode: Barcode,
  verdict: Verdict,
  canContribute: z.literal(true),
});

export const AnalyzeRequest = z.object({
  text: z.string().min(3).max(5000),
  barcode: Barcode.optional(),
  madhab: Madhab.default("hanefi"),
  meat: MeatPolicy.default("supheli"),
  strict: z.boolean().default(true),
  declaredLabels: z.array(z.enum(["vegetarian", "vegan"])).max(2).optional(),
});

export const ContributionRequest = z.object({
  barcode: Barcode,
  ingredientsText: z.string().min(3).max(5000),
  name: z.string().max(200).optional(),
  brand: z.string().max(200).optional(),
  lang: Lang.optional(),
});

export const ContributionResponse = z.object({
  id: z.number().int(),
  /** Eski sürümlerde yoktu; yoksa "bekliyor" varsayılır. */
  status: z.enum(["bekliyor", "onaylandi"]).optional(),
  confirmations: z.number().int().optional(),
  needed: z.number().int().optional(),
});

export const ReportRequest = z.object({
  barcode: Barcode,
  expected: VerdictStatus,
  message: z.string().max(1000).optional(),
});

export const DeviceResponse = z.object({ deviceKey: z.string() });

export const RulesMeta = z.object({ rulesVersion: z.string(), engineVersion: z.string() });

export const ErrorResponse = z.object({ error: z.string(), message: z.string().optional() });

/** İsteklerde cihaz anahtarı başlığı. */
export const DEVICE_HEADER = "x-device-key";

export type ProductResponse = z.infer<typeof ProductResponse>;
export type NotFoundResponse = z.infer<typeof NotFoundResponse>;
export type AnalyzeRequest = z.infer<typeof AnalyzeRequest>;
export type ContributionRequest = z.infer<typeof ContributionRequest>;
export type ContributionResponse = z.infer<typeof ContributionResponse>;
export type ReportRequest = z.infer<typeof ReportRequest>;
export type VerdictT = z.infer<typeof Verdict>;
