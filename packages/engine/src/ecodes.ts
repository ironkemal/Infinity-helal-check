import type { ParsedCode } from "./compile";

export interface ECodeMatch {
  /** Normalleştirilmiş: "E471", "E472e". */
  code: string;
  digits: string;
  letter?: string;
  span?: [number, number];
}

/** `folded` katlanmış metin olmalıdır. */
export function extractECodes(folded: string): ECodeMatch[] {
  const re = /(?<![\p{L}\p{N}])e\s?-?\s?(\d{3,4})\s?([a-f])?(?![\p{L}\p{N}])/gu;
  const out: ECodeMatch[] = [];
  for (const m of folded.matchAll(re)) {
    const digits = m[1]!;
    const letter = m[2];
    const start = m.index!;
    out.push({
      code: `E${digits}${letter ?? ""}`,
      digits,
      letter,
      span: [start, start + m[0].length],
    });
  }
  return out;
}

/** OFF additives_tags ("en:e471", "en:e472e", "en:e160aii") -> kodlar. */
export function parseAdditiveTags(tags: string[] | undefined): ECodeMatch[] {
  const out: ECodeMatch[] = [];
  for (const t of tags ?? []) {
    const m = /^(?:[a-z]{2,3}:)?e(\d{3,4})([a-f])?(?:[ivx]+|\(.*\))?$/i.exec(t.trim());
    if (!m) continue;
    const letter = m[2]?.toLowerCase();
    out.push({ code: `E${m[1]}${letter ?? ""}`, digits: m[1]!, letter });
  }
  return out;
}

/** Harf soneki olmayan kural kodu aileyi kapsar; harfli ise tam eşleşir. */
export function codeMatches(rule: ParsedCode, found: { digits: string; letter?: string }): boolean {
  if (rule.digits !== found.digits) return false;
  return rule.letter === undefined || rule.letter === found.letter;
}
