import { describe, expect, it } from "vitest";
import type { ResultData } from "../src/lib/cache";
import { needsIngredientsPhoto, shouldGoToOcr } from "../src/lib/nodata";
import { migrateSettings, SETTINGS_VERSION } from "../src/lib/settings";

const verdict = (status: string) => ({ status }) as never;
const found = (status: string, text: string | null, q = "tam"): ResultData =>
  ({ kind: "found", product: { verdict: verdict(status), ingredientsText: text, dataQuality: q } }) as never;

describe("shouldGoToOcr", () => {
  it("provizyonel metin -> sonuç gösterilir", () => {
    const d = { kind: "found", product: { verdict: verdict("veri_yok"), ingredientsText: "Zucker", dataQuality: "tam", source: "provisional" } } as never;
    expect(shouldGoToOcr(d)).toBe(false);
    const empty = { kind: "found", product: { verdict: verdict("veri_yok"), ingredientsText: "", dataQuality: "yok", source: "provisional" } } as never;
    expect(shouldGoToOcr(empty)).toBe(true);
  });
  it("404 -> OCR", () => {
    expect(shouldGoToOcr({ kind: "not_found", data: { verdict: verdict("veri_yok") } } as never)).toBe(true);
  });
  it("veri_yok veya boş içindekiler -> OCR", () => {
    expect(shouldGoToOcr(found("veri_yok", "x"))).toBe(true);
    expect(shouldGoToOcr(found("supheli", "  "))).toBe(true);
    expect(shouldGoToOcr(found("supheli", null))).toBe(true);
  });
  it("veri varsa sonuç ekranında kalır", () => {
    expect(shouldGoToOcr(found("temiz_gorunuyor", "Zucker"))).toBe(false);
  });
  it("eksik kalite için fotoğraf düğmesi", () => {
    expect(needsIngredientsPhoto(found("supheli", "Zucker", "eksik"))).toBe(true);
    expect(needsIngredientsPhoto(found("supheli", "Zucker", "tam"))).toBe(false);
  });
});

describe("migrateSettings", () => {
  it("v<2: strict true yapılır, bir kez", () => {
    const m = migrateSettings({ strict: false }, 0);
    expect(m).toEqual({ settings: { strict: true }, version: SETTINGS_VERSION, changed: true });
    const again = migrateSettings({ strict: false }, SETTINGS_VERSION);
    expect(again.changed).toBe(false);
    expect(again.settings.strict).toBe(false);
  });
});
