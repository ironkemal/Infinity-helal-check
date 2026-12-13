import { analyze } from "@helal/engine";
import { ruleSet } from "@helal/rules";
import type { VerdictT } from "@helal/contracts";
import type { ApiSettings } from "./settings";

/** Çevrimdışı yedek: sunucuyla aynı motor, cihazdaki kural dosyasıyla. */
export type DeclaredLabel = "none" | "vegetarian" | "vegan";

export function analyzeLocally(text: string, s: ApiSettings, declared: DeclaredLabel = "none"): VerdictT {
  return analyze(
    { ingredientsText: text, ...(declared !== "none" ? { declaredLabels: [declared] } : {}) },
    ruleSet,
    { madhab: s.madhab, meatPolicy: s.meatPolicy, strict: s.strict },
  ) as VerdictT;
}
