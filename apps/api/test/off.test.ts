import { describe, expect, it } from "vitest";
import { fetchOffRaw, mapOffProduct, OffError } from "../src/off";

const full = {
  status: 1,
  product: {
    product_name: "Generic",
    product_name_tr: "Turkce",
    brands: "Haribo, Other",
    ingredients_text: "generic",
    ingredients_text_en: "english",
    ingredients_text_fr: "francais",
    additives_tags: ["en:e471"],
    labels_tags: ["en:halal"],
    ingredients_analysis_tags: ["en:vegan"],
    image_front_url: "https://img/x.jpg",
    last_modified_t: 1700000000,
  },
};

describe("mapOffProduct", () => {
  it("dil onceligi de > tr > fr > nl > en > genel", () => {
    expect(mapOffProduct(full)).toMatchObject({ ingredientsText: "francais", ingredientsLang: "fr", name: "Turkce", brand: "Haribo" });
    const withDe = { ...full, product: { ...full.product, ingredients_text_de: "deutsch", ingredients_text_tr: "tr", product_name_de: "Name" } };
    expect(mapOffProduct(withDe)).toMatchObject({ ingredientsText: "deutsch", ingredientsLang: "de", name: "Name" });
    const tr = { ...full, product: { ...full.product, ingredients_text_tr: "tr" } };
    expect(mapOffProduct(tr)).toMatchObject({ ingredientsLang: "tr" });
    const en = { ...full, product: { ...full.product, ingredients_text_fr: undefined } };
    expect(mapOffProduct(en)).toMatchObject({ ingredientsLang: "en" });
    const generic = { status: 1, product: { ingredients_text: "x", ingredients_text_de: "  " } };
    expect(mapOffProduct(generic)).toMatchObject({ ingredientsText: "x", ingredientsLang: null });
  });
  it("tum dillerdeki icindekileri toplar ve tekrarlari eler", () => {
    const j = { status: 1, product: { product_name_de: "N", product_name_tr: "T", ingredients_text_de: "a", ingredients_text_tr: "b", ingredients_text_en: "a", ingredients_text_fr: " " } };
    const m = mapOffProduct(j)!;
    expect(m.ingredientsTexts).toEqual([{ lang: "de", text: "a" }, { lang: "tr", text: "b" }]);
    expect(m.names).toEqual([{ lang: "de", text: "N" }, { lang: "tr", text: "T" }]);
  });
  it("etiketleri ve tarihi tasir", () => {
    expect(mapOffProduct(full)).toMatchObject({
      additivesTags: ["en:e471"], labelsTags: ["en:halal"], analysisTags: ["en:vegan"],
      imageUrl: "https://img/x.jpg", lastModified: 1700000000,
    });
  });
  it("bulunamayan urun null", () => {
    expect(mapOffProduct({ status: 0, status_verbose: "product not found" })).toBeNull();
    expect(mapOffProduct(null)).toBeNull();
    expect(mapOffProduct({ status: 1 })).toBeNull();
  });
});

describe("fetchOffRaw", () => {
  const cfg = (f: typeof fetch) => ({ baseUrl: "https://off.test", userAgent: "UA/1", fetch: f, cache: null });
  it("User-Agent gonderir, 404 -> status 0", async () => {
    let seen: any;
    const f = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response("{}", { status: 404 });
    }) as unknown as typeof fetch;
    expect(await fetchOffRaw(cfg(f), "12345678")).toEqual({ status: 0 });
    expect(seen.url).toContain("https://off.test/api/v2/product/12345678?fields=code,product_name");
    expect((seen.init.headers as any)["User-Agent"]).toBe("UA/1");
  });
  it("5xx ve ag hatasi OffError", async () => {
    await expect(fetchOffRaw(cfg((async () => new Response("", { status: 503 })) as any), "12345678")).rejects.toBeInstanceOf(OffError);
    await expect(fetchOffRaw(cfg((async () => { throw new Error("net"); }) as any), "12345678")).rejects.toBeInstanceOf(OffError);
  });
});
