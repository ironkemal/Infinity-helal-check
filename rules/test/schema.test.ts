import { describe, expect, it } from "vitest";
import { RuleSetSchema } from "../schema";
import { validateRules } from "../validation";
import { ruleSet } from "../index";

describe("kural dosyaları", () => {
  it("doğrulamadan hatasız geçer", () => {
    const r = validateRules();
    expect(r.errors).toEqual([]);
    expect(r.counts.total).toBe(ruleSet.rules.length);
  });

  it("birleşik ruleSet şemaya uyar", () => {
    expect(RuleSetSchema.safeParse(ruleSet).success).toBe(true);
  });

  it("hiçbir kural incelenmiş sayılmaz", () => {
    expect(ruleSet.rules.every((r) => r.reviewed === false)).toBe(true);
  });

  it("bozuk veriyi yakalar", () => {
    const bad = validateRules({
      additives: { rules: [{ id: "Bad_Id", name: { tr: "a", de: "a" }, category: "diger", status: "bilgi",
        codes: ["X12"], patterns: ["="], overrides: [{ if_near: [], status: "haram" }],
        reason: { tr: "a", de: "a" }, sources: ["x"], reviewed: false }] },
    });
    expect(bad.errors.length).toBeGreaterThanOrEqual(3);
  });
});
