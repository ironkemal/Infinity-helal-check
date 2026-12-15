/** Open Food Facts istemcisi ve eşleme. */

export const OFF_FIELDS = [
  "code",
  "product_name",
  "product_name_de",
  "product_name_tr",
  "brands",
  "ingredients_text",
  "ingredients_text_de",
  "ingredients_text_tr",
  "ingredients_text_fr",
  "ingredients_text_nl",
  "ingredients_text_en",
  "additives_tags",
  "labels_tags",
  "ingredients_analysis_tags",
  "ingredients_tags",
  "image_front_url",
  "last_modified_t",
].join(",");

export interface MappedOff {
  name: string | null;
  brand: string | null;
  imageUrl: string | null;
  ingredientsText: string | null;
  /** de | tr | fr | nl | en, genel alan için null */
  ingredientsLang: string | null;
  ingredientsTexts: { lang: string; text: string }[];
  names: { lang: string; text: string }[];
  additivesTags: string[];
  labelsTags: string[];
  analysisTags: string[];
  /**
   * OFF ingredients_tags; yalnız içerik metni desenlerimizin kapsamadığı bir dildeyse
   * (fr, nl ya da başka) dolu, aksi halde boş. Motor "en:" etiketlerini ek olarak tarar.
   */
  ingredientTags: string[];
  /** unix saniye */
  lastModified: number | null;
}

export class OffError extends Error {
  constructor(message: string, readonly cause2?: unknown) {
    super(message);
    this.name = "OffError";
  }
}

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
}

/** Gerçek bir içerik listesine benziyor mu? (OFF'ta "实验-Ingredients-EN" gibi deneme/çöp girdiler var.) */
export function plausibleIngredients(t: string | null): t is string {
  if (!t) return false;
  if (/[\p{Script=Han}\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(t)) return false;
  if (/^\s*ingredients?[\s\-_:]*(?:[a-z]{2})?\s*$/i.test(t)) return false;
  return /\p{L}{3,}/u.test(t);
}

function strArr(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

/** OFF yanıtını eşler. Ürün yoksa null (status 0 / product yok). */
export function mapOffProduct(json: unknown): MappedOff | null {
  if (!json || typeof json !== "object") return null;
  const j = json as { status?: unknown; product?: unknown };
  if (j.status === 0 || j.status === "0") return null;
  const p = j.product;
  if (!p || typeof p !== "object") return null;
  const o = p as Record<string, unknown>;

  const name = str(o.product_name_de) ?? str(o.product_name_tr) ?? str(o.product_name);
  const brand = str(typeof o.brands === "string" ? o.brands.split(",")[0] : null);

  let ingredientsText: string | null = null;
  let ingredientsLang: string | null = null;
  // Kural desenleri DE/TR/EN; FR/NL ancak bunlar yoksa kullanılır.
  for (const lang of ["de", "tr", "en", "fr", "nl"]) {
    const t = str(o[`ingredients_text_${lang}`]);
    if (plausibleIngredients(t)) {
      ingredientsText = t;
      ingredientsLang = lang;
      break;
    }
  }
  if (!ingredientsText) {
    const g = str(o.ingredients_text);
    if (plausibleIngredients(g)) ingredientsText = g;
  }

  const ingredientsTexts: { lang: string; text: string }[] = [];
  const seen = new Set<string>();
  for (const lang of ["de", "tr", "en", "fr", "nl"]) {
    const t = str(o[`ingredients_text_${lang}`]);
    if (plausibleIngredients(t) && !seen.has(t)) {
      seen.add(t);
      ingredientsTexts.push({ lang, text: t });
    }
  }
  const names: { lang: string; text: string }[] = [];
  for (const lang of ["de", "tr"]) {
    const t = str(o[`product_name_${lang}`]);
    if (t) names.push({ lang, text: t });
  }

  return {
    name,
    ingredientsTexts,
    names,
    brand,
    imageUrl: str(o.image_front_url),
    ingredientsText,
    ingredientsLang,
    additivesTags: strArr(o.additives_tags),
    labelsTags: strArr(o.labels_tags),
    analysisTags: strArr(o.ingredients_analysis_tags),
    ingredientTags:
      ingredientsText && !["de", "tr", "en"].includes(ingredientsLang ?? "") ? strArr(o.ingredients_tags) : [],
    lastModified: typeof o.last_modified_t === "number" ? o.last_modified_t : null,
  };
}

export interface OffConfig {
  baseUrl: string;
  userAgent: string;
  fetch?: typeof fetch;
  /** Cache API kullan (varsayılan: caches.default varsa). */
  cache?: Cache | null;
}

const DAY = 86400;

/**
 * Ham OFF yanıtını getirir. Bulunamazsa `{status: 0}` döner (önbelleğe alınabilir).
 * Ağ hatası / 5xx -> OffError.
 */
export async function fetchOffRaw(cfg: OffConfig, barcode: string): Promise<unknown> {
  const url = `${cfg.baseUrl}/api/v2/product/${barcode}?fields=${OFF_FIELDS}`;
  const cache = cfg.cache === undefined ? defaultCache() : cfg.cache;
  const cacheKey = new Request(url);

  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return await hit.json();
    } catch {
      /* önbellek hatası kritik değil */
    }
  }

  const f = cfg.fetch ?? fetch;
  let res: Response;
  try {
    res = await f(url, {
      headers: { "User-Agent": cfg.userAgent, Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
  } catch (e) {
    throw new OffError("OFF erisilemedi", e);
  }

  let json: unknown;
  if (res.status === 404) {
    json = { status: 0 };
  } else if (!res.ok) {
    throw new OffError(`OFF ${res.status}`);
  } else {
    try {
      json = await res.json();
    } catch (e) {
      throw new OffError("OFF yaniti okunamadi", e);
    }
  }

  if (cache) {
    try {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify(json), {
          headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${DAY}` },
        }),
      );
    } catch {
      /* yoksay */
    }
  }
  return json;
}

function defaultCache(): Cache | null {
  if (typeof caches === "undefined") return null;
  return (caches as unknown as { default?: Cache }).default ?? null;
}
