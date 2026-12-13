import { analyze } from "@helal/engine";
import { ruleSet } from "@helal/rules";
import type { VerdictT } from "@helal/contracts";
import type { ApiSettings } from "./settings";

/** Çevrimdışı yedek: sunucuyla aynı motor, cihazdaki kural dosyasıyla. */
export function analyzeLocally(text: string, s: ApiSettings): VerdictT {
  return analyze(
    { ingredientsText: text },
    ruleSet,
    { madhab: s.madhab, meatPolicy: s.meatPolicy, strict: s.strict },
  ) as VerdictT;
}
