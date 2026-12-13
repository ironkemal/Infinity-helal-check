import { describe, expect, it } from "vitest";
import { highlightSegments } from "../src/lib/highlight";
import { cacheKey, type ResultData, isValidBarcode, parseCachedResult, serializeResult } from "../src/lib/cache";

describe("highlightSegments", () => {
  const text = "Zucker, Gelatine, Aroma";
  it("span ile böler", () => {
    const segs = highlightSegments(text, [{ matchedText: "Gelatine", span: [8, 16], status: "haram" }]);
    expect(segs).toEqual([
      { text: "Zucker, " },
      { text: "Gelatine", status: "haram" },
      { text: ", Aroma" },
    ]);
  });
  it("span yoksa matchedText aranır (büyük/küçük harf duyarsız)", () => {
    const segs = highlightSegments(text, [{ matchedText: "aroma", status: "supheli" }]);
    expect(segs.at(-1)).toEqual({ text: "Aroma", status: "supheli" });
  });
  it("örtüşenleri birleştirir, en kötü durum kazanır", () => {
    const segs = highlightSegments(text, [
      { matchedText: "x", span: [8, 12], status: "supheli" },
      { matchedText: "y", span: [10, 16], status: "haram" },
    ]);
    expect(segs.filter((s) => s.status)).toEqual([{ text: "Gelatine", status: "haram" }]);
  });
  it("geçersiz span ve temiz bulguları atlar", () => {
    expect(highlightSegments(text, [{ matchedText: "yok", span: [50, 60], status: "haram" }])).toEqual([{ text }]);
    expect(highlightSegments(text, [{ matchedText: "Zucker", span: [0, 6], status: "temiz" }])).toEqual([{ text }]);
    expect(highlightSegments("", [])).toEqual([]);
  });
});

describe("cache helpers", () => {
  const s = { madhab: "hanefi", meatPolicy: "supheli", strict: false } as const;
  it("cacheKey ayarlara duyarlı", () => {
    expect(cacheKey("4000417025005", s)).toBe("4000417025005|hanefi|supheli|0");
    expect(cacheKey("4000417025005", { ...s, strict: true })).not.toBe(cacheKey("4000417025005", s));
  });
  it("barkod doğrulama", () => {
    expect(isValidBarcode("4000417025005")).toBe(true);
    expect(isValidBarcode("12345678")).toBe(true);
    expect(isValidBarcode("1234567")).toBe(false);
    expect(isValidBarcode("abc12345678")).toBe(false);
  });
  it("bozuk kayıt null döner, geçerli kayıt gidiş-dönüş yapar", () => {
    expect(parseCachedResult("{not json")).toBeNull();
    expect(parseCachedResult(JSON.stringify({ kind: "found", product: {} }))).toBeNull();
    const nf: ResultData = {
      kind: "not_found",
      data: {
        barcode: "4000417025005",
        verdict: {
          status: "veri_yok", findings: [], certificate: { signal: "yok" }, rulesVersion: "1", engineVersion: "1",
        },
        canContribute: true,
      },
    };
    expect(parseCachedResult(serializeResult(nf))).toEqual(nf);
  });
});
