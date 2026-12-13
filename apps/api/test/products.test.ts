import { describe, expect, it, vi } from "vitest";
import { OffError } from "../src/off";
import { getProduct, type ProductDeps, type ProductRow } from "../src/products";
import { fakeAnalyze, fakeRepos, settings } from "./helpers";

const NOW = 2_000_000_000;
const offJson = {
  status: 1,
  product: { product_name: "Gummi", brands: "Haribo", ingredients_text_de: "Zucker, Gelatine", additives_tags: ["en:e471"], last_modified_t: 1700000000 },
};

function deps(repos: ProductDeps["repo"], fetchOff: ProductDeps["fetchOff"]): ProductDeps {
  return { repo: repos, fetchOff, analyze: fakeAnalyze, now: () => NOW };
}

describe("getProduct", () => {
  it("onbellek tazeyse fetch cagrilmaz", async () => {
    const { repos, state } = fakeRepos({
      off: { barcode: "12345678", raw: JSON.stringify(offJson), status: "found", fetchedAt: NOW - 3600, offLastModified: 1 },
    });
    const fetchOff = vi.fn();
    const r = await getProduct(deps(repos, fetchOff), "12345678", settings);
    expect(fetchOff).not.toHaveBeenCalled();
    expect(state.offWrites).toBe(0);
    expect(r.found && r.body.ingredientsLang).toBe("de");
    expect(r.found && r.body.ingredientsTexts).toEqual([{ lang: "de", text: "Zucker, Gelatine" }]);
  });

  it("onbellek ucretsiz kacirsa bir kez yazar", async () => {
    const { repos, state } = fakeRepos();
    const fetchOff = vi.fn(async () => offJson);
    const r = await getProduct(deps(repos, fetchOff), "12345678", settings);
    expect(fetchOff).toHaveBeenCalledTimes(1);
    expect(state.offWrites).toBe(1);
    expect(state.off.get("12345678")?.status).toBe("found");
    expect(r.found && r.body).toMatchObject({
      source: "off", dataQuality: "tam", attribution: "Open Food Facts (ODbL)", name: "Gummi", brand: "Haribo",
      updatedAt: new Date(1700000000_000).toISOString(),
    });
  });

  it("7 gunden eski onbellek yenilenir", async () => {
    const { repos } = fakeRepos({
      off: { barcode: "12345678", raw: JSON.stringify(offJson), status: "found", fetchedAt: NOW - 8 * 86400, offLastModified: 1 },
    });
    const fetchOff = vi.fn(async () => offJson);
    await getProduct(deps(repos, fetchOff), "12345678", settings);
    expect(fetchOff).toHaveBeenCalledTimes(1);
  });

  it("not_found: 404 govdesi, veri_yok, 1 gun onbellek", async () => {
    const { repos, state } = fakeRepos();
    const fetchOff = vi.fn(async () => ({ status: 0 }));
    const r = await getProduct(deps(repos, fetchOff), "12345678", settings);
    expect(r.found).toBe(false);
    expect(r.body).toMatchObject({ barcode: "12345678", canContribute: true, verdict: { status: "veri_yok" } });
    expect(state.off.get("12345678")?.status).toBe("not_found");
    // 1 gun icinde tekrar: fetch yok
    await getProduct(deps(repos, fetchOff), "12345678", settings);
    expect(fetchOff).toHaveBeenCalledTimes(1);
    // 1 gunden sonra: yeniden dener
    const later = { ...deps(repos, fetchOff), now: () => NOW + 86400 + 1 };
    await getProduct(later, "12345678", settings);
    expect(fetchOff).toHaveBeenCalledTimes(2);
  });

  it("OFF hatasi onbellege yazilmaz", async () => {
    const { repos, state } = fakeRepos();
    await expect(getProduct(deps(repos, async () => { throw new OffError("x"); }), "12345678", settings)).rejects.toBeInstanceOf(OffError);
    expect(state.offWrites).toBe(0);
  });

  it("topluluk metni tercih edilir, OFF etiketleri korunur", async () => {
    const product: ProductRow = {
      barcode: "12345678", name: "Bizim", brand: null, ingredientsText: "Schweinefleisch", lang: "de",
      source: "community", verifiedBy: "a@b.c", updatedAt: 1700000500,
    };
    const { repos } = fakeRepos({
      product,
      off: { barcode: "12345678", raw: JSON.stringify(offJson), status: "found", fetchedAt: NOW - 10, offLastModified: 1 },
    });
    const fetchOff = vi.fn();
    const analyze = vi.fn(fakeAnalyze);
    const r = await getProduct({ ...deps(repos, fetchOff), analyze }, "12345678", settings);
    expect(fetchOff).not.toHaveBeenCalled();
    expect(analyze.mock.calls[0]![0]).toMatchObject({ ingredientsText: "Schweinefleisch", additivesTags: ["en:e471"] });
    expect(r.found && r.body).toMatchObject({ source: "community", name: "Bizim", brand: "Haribo", ingredientsText: "Schweinefleisch" });
  });

  it("yalniz topluluk verisi: atif topluluk", async () => {
    const product: ProductRow = {
      barcode: "12345678", name: "X", brand: null, ingredientsText: "Zucker", lang: "de",
      source: "admin", verifiedBy: null, updatedAt: 1700000500,
    };
    const { repos } = fakeRepos({ product });
    const r = await getProduct(deps(repos, vi.fn()), "12345678", settings);
    expect(r.found && r.body.attribution).toBe("Infinity Helal Check topluluğu");
  });

  it("dataQuality eksik / yok", async () => {
    const tagsOnly = { status: 1, product: { labels_tags: ["en:halal"] } };
    const r1 = await getProduct(deps(fakeRepos().repos, async () => tagsOnly), "12345678", settings);
    expect(r1.found && r1.body.dataQuality).toBe("eksik");
    const empty = { status: 1, product: { product_name: "Leer" } };
    const r2 = await getProduct(deps(fakeRepos().repos, async () => empty), "12345678", settings);
    expect(r2.found && r2.body.dataQuality).toBe("yok");
  });
});
