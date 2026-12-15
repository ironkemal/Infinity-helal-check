import { describe, expect, it } from "vitest";
import { analyze, ENGINE_VERSION, extractECodes, fold, compileRuleSet } from "../src/index";
import { rule, testRules } from "./helpers";
import type { RuleSet } from "../src/types";

const run = (t: string | null, s = {}, extra = {}) =>
  analyze({ ingredientsText: t, ...extra }, testRules, s);
const ids = (v: ReturnType<typeof run>) => v.findings.map((f) => f.ruleId);

describe("pattern modes", () => {
  it("prefix mode matches Turkish suffix and word start only", () => {
    expect(ids(run("Jelatini, şeker"))).toEqual(["gelatine"]);
    expect(ids(run("Anti-Jelatin"))).toEqual(["gelatine"]);
  });
  it("infix mode matches inside compounds", () => {
    expect(ids(run("Rindergelatine"))).toContain("gelatine");
    expect(ids(run("Schweineschmalz"))).toContain("schwein");
  });
  it("prefix mode does not match mid-word", () => {
    expect(ids(run("Zucker, xaroma2"))).toEqual([]);
  });
  it("whole-word mode", () => {
    expect(ids(run("Rum, Zucker"))).toEqual(["wein"]);
    expect(ids(run("Rumpsteak"))).toEqual([]);
    expect(ids(run("Rum"))).toEqual(["wein"]);
  });
  it("infix + end-anchored mode (*x=)", () => {
    const rs: RuleSet = { version: "t", rules: [rule({ id: "bier", status: "haram", patterns: ["*bier="] })] };
    const f = (t: string) => analyze({ ingredientsText: t }, rs).findings.map((x) => x.ruleId);
    expect(f("Weizenbier")).toEqual(["bier"]);
    expect(f("Bier, Hopfen")).toEqual(["bier"]);
    expect(f("una vez abierto")).toEqual([]);
  });
  it("negation in the same item clears the finding", () => {
    expect(run("Zucker. Ohne Schwein.").findings[0]!.status).toBe("temiz");
    expect(run("Ürünlerimizde domuz yağı yoktur").status).toBe("temiz_gorunuyor");
    expect(run("Zucker, Schweinegelatine, ohne Farbstoffe").status).toBe("haram");
  });
  it("multi-word patterns tolerate whitespace and hyphen runs", () => {
    expect(ids(run("Mono-  und   Diglyceride von Speisefettsäuren"))).toEqual(["e471"]);
    expect(ids(run("Mono- und Diglyceride"))).toEqual(["e471"]);
  });
});

describe("longest match", () => {
  it("schweinegelatine -> haram via schwein; gelatine overridden haram", () => {
    const v = run("Schweinegelatine");
    expect(v.status).toBe("haram");
    expect(ids(v).sort()).toEqual(["gelatine", "schwein"]);
    expect(v.findings.find((f) => f.ruleId === "gelatine")!.status).toBe("haram");
  });
  it("wein inside schwein is dropped", () => {
    expect(ids(run("Schweinefleisch"))).toEqual(["schwein"]);
  });
  it("Weinsäure shielded by istisna", () => {
    const v = run("Zucker, Weinsäure");
    expect(v.status).toBe("temiz_gorunuyor");
    expect(v.findings).toEqual([]);
  });
  it("alkoholfrei shielded", () => {
    expect(ids(run("Bier alkoholfrei"))).toEqual([]);
    expect(run("Zuckeralkohol Sorbit").status).toBe("temiz_gorunuyor");
    expect(run("Alkohol").status).toBe("haram");
  });
  it("Turkish text", () => {
    expect(run("alkolsüz bira").status).toBe("temiz_gorunuyor");
    expect(run("Domuz yağı").status).toBe("haram");
  });
});

describe("gelatine overrides", () => {
  it("Rind -> supheli kesim", () => {
    const f = run("Gelatine (Rind)").findings[0]!;
    expect(f.status).toBe("supheli");
    expect(f.category).toBe("kesim");
  });
  it("Fisch -> temiz shown", () => {
    const v = run("Gelatine (Fisch)");
    expect(v.findings).toHaveLength(1);
    expect(v.findings[0]!.status).toBe("temiz");
    expect(v.status).toBe("temiz_gorunuyor");
  });
  it("halal -> temiz; order halal before rind", () => {
    expect(run("Gelatine (Rind, halal)").findings[0]!.status).toBe("temiz");
    expect(run("Gelatine halal").findings[0]!.status).toBe("temiz");
  });
  it("plain gelatine supheli; neighbours do not leak", () => {
    expect(run("Gelatine, Schweinefleisch").findings.find((f) => f.ruleId === "gelatine")!.status).toBe("supheli");
    expect(run("Füllung (Rindfleisch, Gelatine)").findings.find((f) => f.ruleId === "gelatine")!.status).toBe("supheli");
  });
  it("spans map to original text", () => {
    const t = "Zucker, İstanbul Gelatine";
    const f = run(t).findings[0]!;
    expect(t.slice(...f.span!)).toBe("Gelatine");
    expect(f.matchedText).toBe("Gelatine");
  });
});

describe("e-codes", () => {
  it("extraction variants", () => {
    const codes = (s: string) => extractECodes(fold(s)).map((c) => c.code);
    expect(codes("E 471")).toEqual(["E471"]);
    expect(codes("e-471, E472e, E 1520")).toEqual(["E471", "E472e", "E1520"]);
    expect(codes("E160a(ii)")).toEqual(["E160a"]);
    expect(codes("Eis 471")).toEqual([]);
    expect(codes("E47")).toEqual([]);
  });
  it("span is in original text", () => {
    const t = "Emulgator (E 471)";
    const c = extractECodes(fold(t))[0]!;
    expect(t.slice(...c.span!)).toBe("E 471");
  });
  it("finding for code with span", () => {
    const f = run("Emulgator (e-471)").findings[0]!;
    expect(f.code).toBe("E471");
    expect(f.matchedText).toBe("e-471");
  });
  it("OFF tags", () => {
    const v = analyze({ additivesTags: ["en:e471", "en:e120"] }, testRules);
    expect(v.status).toBe("haram");
    expect(v.findings.map((f) => f.code).sort()).toEqual(["E120", "E471"]);
    expect(v.findings.every((f) => f.span === undefined)).toBe(true);
    expect(v.findings[0]!.matchedText).toBe("en:e120");
  });
  it("tag not duplicated when same code in text", () => {
    const v = analyze({ ingredientsText: "E471", additivesTags: ["en:e471"] }, testRules);
    expect(v.findings).toHaveLength(1);
    expect(v.findings[0]!.span).toBeDefined();
  });
  it("family matching", () => {
    expect(ids(run("E472a"))).toEqual(["e472"]);
    expect(ids(run("E472c"))).toEqual(["e472"]);
    expect(ids(run("E472e")).sort()).toEqual(["e472", "e472e"]);
    expect(ids(run("E473"))).toEqual([]);
    expect(ids(analyze({ additivesTags: ["en:e472b"] }, testRules))).toEqual(["e472"]);
  });
});

describe("settings and signals", () => {
  it("meatPolicy kabul", () => {
    expect(run("Rindfleisch").status).toBe("supheli");
    const v = run("Rindfleisch", { meatPolicy: "kabul" });
    expect(v.status).toBe("temiz_gorunuyor");
    expect(v.findings[0]!.status).toBe("bilgi");
    expect(v.findings[0]!.note).toBeDefined();
    expect(run("Gelatine (Rind)", { meatPolicy: "kabul" }).findings[0]!.status).toBe("bilgi");
  });
  it("certificate tag turns kesim to bilgi but not haram", () => {
    const v = run("Rindfleisch, Schweinefett Wein", {}, { labelsTags: ["en:halal"] });
    expect(v.certificate).toEqual({ signal: "etiket", detail: "en:halal" });
    expect(v.findings.find((f) => f.ruleId === "rindfleisch")!.status).toBe("bilgi");
    expect(v.findings.find((f) => f.ruleId === "wein")!.status).toBe("haram");
    expect(v.status).toBe("haram");
  });
  it("certificate from text", () => {
    const v = run("Rindfleisch, Halal-zertifiziert");
    expect(v.certificate.signal).toBe("metin");
    expect(v.findings[0]!.status).toBe("bilgi");
    expect(run("Helâl Hähnchen").certificate.signal).toBe("metin");
    expect(run("Halalfreier Rindfleisch").certificate.signal).toBe("yok");
  });
  it("vegan tag clears hayvansal_kaynak supheli only", () => {
    const v = run("E471, Rindfleisch", {}, { analysisTags: ["en:vegan"] });
    expect(v.findings.find((f) => f.ruleId === "e471")!.status).toBe("temiz");
    expect(v.findings.find((f) => f.ruleId === "rindfleisch")!.status).toBe("supheli");
  });
  it("strict_status", () => {
    expect(run("Aroma").findings[0]!.status).toBe("bilgi");
    expect(run("Aroma").status).toBe("temiz_gorunuyor");
    expect(run("Aroma", { strict: true }).status).toBe("supheli");
  });
  it("madhab", () => {
    expect(run("E120").status).toBe("haram");
    const v = run("E120", { madhab: "maliki" });
    expect(v.status).toBe("supheli");
    expect(v.findings[0]!.note).toBeDefined();
  });
  it("veri_yok", () => {
    expect(run(null).status).toBe("veri_yok");
    expect(run("   ").status).toBe("veri_yok");
    expect(analyze({ ingredientsText: "", additivesTags: [] }, testRules).status).toBe("veri_yok");
  });
  it("clean text and metadata", () => {
    const v = run("Zucker, Salz");
    expect(v.status).toBe("temiz_gorunuyor");
    expect(v.rulesVersion).toBe("test-1");
    expect(v.engineVersion).toBe(ENGINE_VERSION);
  });
  it("dedupe keeps worst per rule, sorted by severity then position", () => {
    const v = run("Gelatine (Fisch), Gelatine, Rindfleisch, Wein");
    expect(ids(v)).toEqual(["wein", "gelatine", "rindfleisch"]);
    expect(v.findings.find((f) => f.ruleId === "gelatine")!.status).toBe("supheli");
  });
  it("compile is cached", () => {
    expect(compileRuleSet(testRules)).toBe(compileRuleSet(testRules));
  });
});

describe("performance", () => {
  it("avg < 3ms per call", () => {
    const rs: RuleSet = {
      version: "perf",
      rules: Array.from({ length: 60 }, (_, i) =>
        rule({
          id: `r${i}`,
          patterns: [`zutatx${i}`, `*bestandy${i}`, `=wort${i}`, `mehrere woerter${i}`],
          codes: [`E${100 + i}`],
        }),
      ),
    };
    const base =
      "Zutaten: Weizenmehl, Zucker, pflanzliche Öle (Palm, Raps), Magermilchpulver, Süßmolkenpulver, Salz, " +
      "Emulgator (Sojalecithin, E 322), Backtriebmittel (Natriumcarbonate), natürliches Aroma, Gelatine (Rind), " +
      "Säuerungsmittel Citronensäure, Weinsäure, Kakao 1.5 %, Haselnüsse, Stabilisator E 440, Mono- und Diglyceride. ";
    const text = base.repeat(3).slice(0, 620);
    analyze({ ingredientsText: text }, rs);
    const N = 2000;
    const t0 = performance.now();
    for (let i = 0; i < N; i++) analyze({ ingredientsText: text }, rs);
    const avg = (performance.now() - t0) / N;
    console.log(`engine perf avg ms/call: ${avg.toFixed(4)} (text ${text.length} chars)`);
    expect(avg).toBeLessThan(3);
  });
});

describe("byMadhab", () => {
  it("is set when the status differs across madhabs", () => {
    const f = run("E120").findings[0]!;
    expect(f.status).toBe("haram");
    expect(f.byMadhab).toEqual({ hanefi: "haram", safii: "haram", maliki: "supheli", hanbeli: "haram" });
    const g = run("E120", { madhab: "maliki" }).findings[0]!;
    expect(g.status).toBe("supheli");
    expect(g.byMadhab?.hanefi).toBe("haram");
  });
  it("is absent when no madhab difference exists", () => {
    expect(run("Schweinefett").findings[0]!.byMadhab).toBeUndefined();
    expect(run("Jelatin, schwein").findings.every((f) => f.byMadhab === undefined)).toBe(true);
  });
  it("engine version", () => expect(ENGINE_VERSION).toBe("0.4.0"));
});

describe("vegetarian label and microbial rennet", () => {
  it("label relaxes e471 but not wine; name word counts", () => {
    const v = run("Mono- und Diglyceride, Wein", {}, { declaredLabels: ["vegetarian"] });
    expect(v.findings.find((f) => f.ruleId === "e471")!.status).toBe("temiz");
    expect(v.findings.find((f) => f.ruleId === "wein")!.status).toBe("haram");
    expect(run("E471", {}, { productName: "Vegane Bonbons" }).findings[0]!.status).toBe("temiz");
    expect(run("E471", {}, { productName: "Nonvegetarisch" }).findings[0]!.status).toBe("supheli");
    expect(run("E471", {}, { analysisTags: ["en:vegetarian"] }).findings[0]!.status).toBe("supheli");
    expect(run("E471", {}, { labelsTags: ["EN:V-Label-Vegan"] }).findings[0]!.status).toBe("temiz");
  });
  it("pork stays haram, byMadhab consistent", () => {
    const v = run("Schweinegelatine", {}, { declaredLabels: ["vegan"] });
    expect(v.status).toBe("haram");
    const k = run("Karmin", {}, { declaredLabels: ["vegetarian"] });
    expect(k.findings[0]!.status).toBe("haram");
  });
  it("engine version", () => expect(ENGINE_VERSION).toBe("0.4.0"));
});
