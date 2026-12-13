import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyze } from "@helal/engine";
import type { AnalyzeInput, AnalyzeSettings, RuleStatus, VerdictStatus } from "@helal/engine";
import { ruleSet } from "../index";

interface Fixture {
  id: string;
  lang: "tr" | "de";
  synthetic: true;
  note: string;
  input: AnalyzeInput;
  settings?: Partial<AnalyzeSettings>;
  expected: {
    status: VerdictStatus;
    mustInclude?: { ruleId: string; status: RuleStatus }[];
    mustNotInclude?: string[];
  };
}

const dir = new URL("../fixtures/", import.meta.url);
const fixtures: Fixture[] = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .sort()
  .flatMap((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as Fixture[]);

describe("golden fixtures", () => {
  it("en az 30 sentetik örnek var ve kimlikler benzersiz", () => {
    expect(fixtures.length).toBeGreaterThanOrEqual(30);
    expect(new Set(fixtures.map((f) => f.id)).size).toBe(fixtures.length);
    // Her örnek sentetik mi gerçek mi açıkça işaretli olmalı; gerçek ürünler kaynağını notta yazar.
    for (const f of fixtures) expect(typeof f.synthetic).toBe("boolean");
    for (const f of fixtures.filter((x) => !x.synthetic)) expect(f.note).toMatch(/Open Food Facts|gerçek/i);
  });

  for (const f of fixtures) {
    it(`${f.id}`, () => {
      const v = analyze(f.input, ruleSet, f.settings);
      expect(v.status).toBe(f.expected.status);
      for (const m of f.expected.mustInclude ?? []) {
        const hit = v.findings.find((x) => x.ruleId === m.ruleId);
        expect(hit, `${m.ruleId} bulunmadı; bulunanlar: ${v.findings.map((x) => `${x.ruleId}:${x.status}`).join(", ")}`).toBeDefined();
        expect(hit?.status).toBe(m.status);
      }
      for (const id of f.expected.mustNotInclude ?? []) {
        expect(v.findings.map((x) => x.ruleId)).not.toContain(id);
      }
    });
  }
});
