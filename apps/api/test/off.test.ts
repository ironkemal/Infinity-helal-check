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
  it("dil onceligi de > tr > en > fr > nl > genel", () => {
    expect(mapOffProduct(full)).toMatchObject({ ingredientsText: "english", ingredientsLang: "en", name: "Turkce", brand: "Haribo" });
    const withDe = { ...full, product: { ...full.product, ingredients_text_de: "deutsch", ingredients_text_tr: "seker", product_name_de: "Name" } };
    expect(mapOffProduct(withDe)).toMatchObject({ ingredientsText: "deutsch", ingredientsLang: "de", name: "Name" });
    const tr = { ...full, product: { ...full.product, ingredients_text_tr: "seker" } };
    expect(mapOffProduct(tr)).toMatchObject({ ingredientsLang: "tr" });
    const fr = { ...full, product: { ...full.product, ingredients_text_en: undefined } };
    expect(mapOffProduct(fr)).toMatchObject({ ingredientsText: "francais", ingredientsLang: "fr" });
    const generic = { status: 1, product: { ingredients_text: "Zucker", ingredients_text_de: "  " } };
    expect(mapOffProduct(generic)).toMatchObject({ ingredientsText: "Zucker", ingredientsLang: null });
    const junk = { status: 1, product: { ingredients_text_en: "实验-Ingredients-EN", ingredients_text_fr: "sucre, sel" } };
    expect(mapOffProduct(junk)).toMatchObject({ ingredientsText: "sucre, sel", ingredientsLang: "fr" });
  });
  it("icerik etiketleri yalniz desteklenmeyen dilde tasinir", () => {
    const tags = ["en:whey", "en:alcohol"];
    const fr = { status: 1, product: { ingredients_text_fr: "lactoserum", ingredients_tags: tags } };
    expect(mapOffProduct(fr)!.ingredientTags).toEqual(tags);
    const de = { status: 1, product: { ingredients_text_de: "Molke", ingredients_tags: tags } };
    expect(mapOffProduct(de)!.ingredientTags).toEqual([]);
  });
  it("tum dillerdeki icindekileri toplar ve tekrarlari eler", () => {
    const j = { status: 1, product: { product_name_de: "N", product_name_tr: "T", ingredients_text_de: "Zucker", ingredients_text_tr: "seker", ingredients_text_en: "Zucker", ingredients_text_fr: " " } };
    const m = mapOffProduct(j)!;
    expect(m.ingredientsTexts).toEqual([{ lang: "de", text: "Zucker" }, { lang: "tr", text: "seker" }]);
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
