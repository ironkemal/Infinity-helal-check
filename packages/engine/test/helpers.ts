import type { Rule, RuleSet } from "../src/types";

const T = (tr: string, de = tr) => ({ tr, de });
export function rule(p: Partial<Rule> & Pick<Rule, "id" | "patterns">): Rule {
  return {
    name: T(p.id),
    category: "diger",
    status: "supheli",
    reason: T("sebep " + p.id),
    sources: ["test"],
    reviewed: false,
    ...p,
  };
}

export const testRules: RuleSet = {
  version: "test-1",
  rules: [
    rule({ id: "schwein", category: "domuz", status: "haram", patterns: ["schwein", "domuz", "*schmalz"] }),
    rule({ id: "wein", category: "alkol", status: "haram", patterns: ["*wein", "alkohol", "=rum"] }),
    rule({
      id: "istisna_alkohol",
      category: "istisna",
      status: "temiz",
      patterns: ["alkoholfrei", "alkolsuz", "zuckeralkohol", "weinsaure"],
    }),
    rule({
      id: "gelatine",
      category: "hayvansal_kaynak",
      status: "supheli",
      patterns: ["gelatine", "jelatin", "*gelatine"],
      overrides: [
        { if_near: ["schwein", "domuz"], status: "haram", category: "domuz" },
        { if_near: ["halal", "helal"], status: "temiz" },
        { if_near: ["rind", "sigir"], status: "supheli", category: "kesim" },
        { if_near: ["fisch", "balik"], status: "temiz" },
      ],
    }),
    rule({
      id: "e471",
      category: "hayvansal_kaynak",
      status: "supheli",
      codes: ["E471"],
      patterns: ["mono- und diglyceride"],
    }),
    rule({ id: "e472", category: "hayvansal_kaynak", status: "supheli", codes: ["E472"], patterns: [] }),
    rule({ id: "e472e", category: "diger", status: "bilgi", codes: ["E472e"], patterns: [] }),
    rule({ id: "e120", category: "bocek", status: "haram", codes: ["E120"], patterns: ["karmin"],
      madhab: { maliki: "supheli" } }),
    rule({ id: "aroma", category: "diger", status: "bilgi", strict_status: "supheli", patterns: ["aroma"] }),
    rule({ id: "rindfleisch", category: "kesim", status: "supheli", patterns: ["rindfleisch", "haehnchen"] }),
  ],
};
