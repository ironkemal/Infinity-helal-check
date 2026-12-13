import { NotFoundResponse, ProductResponse } from "@helal/contracts";
import type { ApiSettings } from "./settings";

/** Barkod + ayarlar -> önbellek anahtarı. */
export function cacheKey(barcode: string, s: ApiSettings): string {
  return `${barcode}|${s.madhab}|${s.meatPolicy}|${s.strict ? 1 : 0}`;
}

export type ResultData =
  | { kind: "found"; product: ProductResponse }
  | { kind: "not_found"; data: NotFoundResponse };

export function serializeResult(r: ResultData): string {
  return JSON.stringify(r);
}

/** Bozuk ya da eski biçimli kayıtlar için null döner. */
export function parseCachedResult(json: string): ResultData | null {
  try {
    const raw = JSON.parse(json) as { kind?: string; product?: unknown; data?: unknown };
    if (raw.kind === "found") {
      const p = ProductResponse.safeParse(raw.product);
      return p.success ? { kind: "found", product: p.data } : null;
    }
    if (raw.kind === "not_found") {
      const d = NotFoundResponse.safeParse(raw.data);
      return d.success ? { kind: "not_found", data: d.data } : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function resultStatus(r: ResultData) {
  return r.kind === "found" ? r.product.verdict.status : r.data.verdict.status;
}

/** Yalnızca rakamlardan oluşan, sözleşmeye uygun barkod mu? */
export function isValidBarcode(code: string): boolean {
  return /^\d{8}$|^\d{12,14}$/.test(code);
}
