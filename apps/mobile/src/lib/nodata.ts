import type { ResultData } from "./cache";

/** Veri yok / içindekiler metni yok ise sonuç ekranı yerine doğrudan fotoğraf ekranına gidilir. */
export function shouldGoToOcr(data: ResultData): boolean {
  if (data.kind === "not_found") return true;
  const p = data.product;
  // Bekleyen (provizyonel) metin varsa sonucu göster; doğrulama isteğe bağlıdır.
  if (p.source === "provisional" && p.ingredientsText?.trim()) return false;
  return p.verdict.status === "veri_yok" || !p.ingredientsText?.trim();
}

/** Ürün var ama içindekiler eksik/yok: sonuçta belirgin "fotoğrafla" düğmesi göster. */
export function needsIngredientsPhoto(data: ResultData): boolean {
  if (data.kind === "not_found") return true;
  return data.product.dataQuality !== "tam" || !data.product.ingredientsText?.trim();
}
