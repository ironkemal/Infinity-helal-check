import { describe, expect, it, vi } from "vitest";
import { normalizeText, similarity, submitContribution } from "../src/consensus";
import { getProduct, type ProductDeps, type ProductRow } from "../src/products";
import { fakeAnalyze, fakeRepos, settings } from "./helpers";

const B = "12345678";
const NOW = 2_000_000_000;
const T = "Zucker, Wasser, Salz, Gelatine, Aroma (natürlich), Säuerungsmittel: Citronensäure";
const sub = (repos: any, deviceId: string, text: string, extra: object = {}, at = NOW) =>
  submitContribution(repos, { barcode: B, ingredientsText: text, deviceId, ...extra }, at);
const pd = (repos: any, off?: unknown): ProductDeps => ({
  repo: repos, fetchOff: vi.fn(async () => off ?? { status: 0 }), analyze: fakeAnalyze, now: () => NOW,
});

describe("normalize / similarity", () => {
  it("katlama ve noktalama", () => {
    expect(normalizeText("  İÇİNDEKİLER:  Şeker,  Süt (%3,5) ")).toBe("icindekiler seker sut %3 5");
    expect(normalizeText("A-B, 12%")).toBe("a b 12%");
  });
  it("dice", () => {
    expect(similarity("a b c", "a b c")).toBe(1);
    expect(similarity("a b", "c d")).toBe(0);
    expect(similarity("a b c d", "a b c")).toBeCloseTo(6 / 7);
  });
});

describe("konsensus", () => {
  it("2 cihaz ayni metin -> kabul", async () => {
    const { repos, state } = fakeRepos();
    const r1 = await sub(repos, "d1", T, { name: "Gummi" });
    expect(r1).toMatchObject({ ok: true, status: "bekliyor", confirmations: 1 });
    const r2 = await sub(repos, "d2", T.toUpperCase().replace(/,/g, " ,"), { lang: "de" });
    expect(r2).toMatchObject({ ok: true, status: "onaylandi", confirmations: 2, needed: 2 });
    const p = state.products.get(B)!;
    expect(p).toMatchObject({ source: "community", verifiedBy: "konsensus:2", name: "Gummi", lang: "de" });
    expect(state.contributions.every((c) => c.status === "onaylandi")).toBe(true);
  });

  it("ayni cihaz iki kez -> kabul yok", async () => {
    const { repos, state } = fakeRepos();
    await sub(repos, "d1", T);
    const r = await sub(repos, "d1", T);
    expect(r).toMatchObject({ status: "bekliyor", confirmations: 1 });
    expect(state.products.size).toBe(0);
  });

  it("3 yakin metin (bir kelime eksik) -> en uzun kabul", async () => {
    const { repos, state } = fakeRepos();
    const full = "Zucker, Wasser, Salz, Gelatine, Aroma, Citronensaeure, Glucosesirup, Stärke, Farbstoff, Maltodextrin";
    await sub(repos, "d1", full.replace("Stärke, ", ""));
    await sub(repos, "d2", full.replace("Salz, ", ""));
    const r = await sub(repos, "d3", full);
    expect(r).toMatchObject({ status: "onaylandi", confirmations: 3 });
    expect(state.products.get(B)).toMatchObject({ ingredientsText: full, verifiedBy: "konsensus:3" });
  });

  it("2 farkli metin -> bekliyor", async () => {
    const { repos, state } = fakeRepos();
    await sub(repos, "d1", T);
    const r = await sub(repos, "d2", "Wasser, Schweinefleisch, Zwiebeln, Gewürze");
    expect(r).toMatchObject({ status: "bekliyor", confirmations: 1 });
    expect(state.products.size).toBe(0);
  });

  it("admin ezilmez", async () => {
    const admin: ProductRow = { barcode: B, name: "A", brand: null, ingredientsText: "Admin Text hier", lang: "de", source: "admin", verifiedBy: "x", updatedAt: 1 };
    const { repos, state } = fakeRepos({ product: admin });
    await sub(repos, "d1", T);
    const r = await sub(repos, "d2", T);
    expect(r).toMatchObject({ status: "bekliyor" });
    expect(state.products.get(B)).toEqual(admin);
  });

  it("yeni konsensus mevcut topluluk urununu degistirir", async () => {
    const { repos, state } = fakeRepos();
    await sub(repos, "d1", T); await sub(repos, "d2", T);
    const T2 = "Wasser, Zucker, Pektin, Zitronensäure, Aroma, Farbstoff";
    await sub(repos, "d3", T2, {}, NOW + 10);
    await sub(repos, "d4", T2, {}, NOW + 20);
    expect(state.products.get(B)!.ingredientsText).toBe(T2);
  });

  it("kisa metin ve gunluk limit", async () => {
    const { repos } = fakeRepos();
    expect(await sub(repos, "d1", "Zucker, a")).toMatchObject({ ok: false, error: "icerik_gecersiz" });
    for (let i = 0; i < 3; i++) await sub(repos, "d1", T + i);
    expect(await sub(repos, "d1", T + "x")).toMatchObject({ ok: false, error: "cok_fazla_katki" });
    expect(await sub(repos, "d1", T + "x", {}, NOW + 86400 + 1)).toMatchObject({ ok: true });
  });

  it("eski satir (norm_hash NULL) konsensusa katilir", async () => {
    const { repos, state } = fakeRepos();
    state.contributions.push({ id: 1, barcode: B, ingredientsText: T, deviceId: "old", createdAt: 1, status: "bekliyor", normHash: null, name: null, brand: null, lang: null });
    expect(await sub(repos, "d2", T)).toMatchObject({ status: "onaylandi" });
  });
});

describe("getProduct onceligi", () => {
  const off = { status: 1, product: { product_name: "OffName", brands: "OB", ingredients_text_de: "Zucker, Gelatine", image_front_url: "https://x.y/a.jpg" } };
  const offNoIng = { status: 1, product: { product_name: "OffName", brands: "OB", image_front_url: "https://x.y/a.jpg", labels_tags: ["en:halal"] } };

  it("provizyonel: confirmations=1", async () => {
    const { repos } = fakeRepos();
    await sub(repos, "d1", T);
    const r = await getProduct(pd(repos), B, settings);
    expect(r.found && r.body).toMatchObject({ source: "provisional", confirmations: 1, ingredientsText: T, dataQuality: "tam" });
  });
  it("provizyonel en cok onaylanan", async () => {
    const { repos } = fakeRepos();
    await sub(repos, "d1", "Wasser, Salz, Zucker, Pfeffer, Senf");
    await sub(repos, "d2", "Wasser, Schwein, Zucker, Pfeffer, Senf");
    await sub(repos, "d2", "Wasser, Salz, Zucker, Pfeffer, Senf", {}, NOW + 1);
    const r = await getProduct(pd(repos), B, settings);
    expect(r.found && r.body.confirmations).toBeUndefined(); // 2 cihaz -> zaten onaylandi
  });
  it("OFF ingredients > provizyonel", async () => {
    const { repos } = fakeRepos();
    await sub(repos, "d1", T);
    const r = await getProduct(pd(repos, off), B, settings);
    expect(r.found && r.body).toMatchObject({ source: "off", ingredientsText: "Zucker, Gelatine" });
  });
  it("provizyonel > OFF iceriksiz, OFF ad/gorsel korunur", async () => {
    const { repos } = fakeRepos();
    await sub(repos, "d1", T);
    const r = await getProduct(pd(repos, offNoIng), B, settings);
    expect(r.found && r.body).toMatchObject({ source: "provisional", name: "OffName", imageUrl: "https://x.y/a.jpg" });
  });
  it("kabul edilmis topluluk > OFF", async () => {
    const { repos } = fakeRepos();
    await sub(repos, "d1", T); await sub(repos, "d2", T);
    const r = await getProduct(pd(repos, off), B, { ...settings });
    expect(r.found && r.body).toMatchObject({ source: "community", ingredientsText: T });
  });
  it("OFF iceriksiz + kabul edilmis topluluk: topluluk metni, OFF ad/gorsel", async () => {
    const { repos } = fakeRepos();
    await sub(repos, "d1", T); await sub(repos, "d2", T);
    const r = await getProduct(pd(repos, offNoIng), B, settings);
    expect(r.found && r.body).toMatchObject({ source: "community", ingredientsText: T, name: "OffName", imageUrl: "https://x.y/a.jpg" });
  });
  it("admin > her sey", async () => {
    const admin: ProductRow = { barcode: B, name: "A", brand: null, ingredientsText: "Admin", lang: "de", source: "admin", verifiedBy: "x", updatedAt: 1 };
    const { repos } = fakeRepos({ product: admin });
    await sub(repos, "d1", T);
    const r = await getProduct(pd(repos, off), B, settings);
    expect(r.found && r.body).toMatchObject({ source: "admin", ingredientsText: "Admin" });
  });
  it("hicbiri yok -> 404", async () => {
    expect((await getProduct(pd(fakeRepos().repos), B, settings)).found).toBe(false);
  });
});
