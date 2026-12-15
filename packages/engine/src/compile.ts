import { fold } from "./fold";
import type { Override, Rule, RuleSet } from "./types";

export interface ParsedCode {
  digits: string;
  letter?: string;
}

export interface CompiledRule {
  rule: Rule;
  regexes: RegExp[];
  codes: ParsedCode[];
  overrides: { terms: string[]; override: Override }[];
}

export interface CompiledRuleSet {
  rs: RuleSet;
  rules: CompiledRule[];
}

const CODE_RE = /^e(\d{3,4})([a-f])?$/i;

export function parseRuleCode(code: string): ParsedCode | null {
  const m = CODE_RE.exec(code.replace(/[\s-]/g, ""));
  if (!m) return null;
  return { digits: m[1]!, letter: m[2]?.toLowerCase() };
}

const WORD = "\\p{L}\\p{N}";

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
}

export function compilePattern(pattern: string): RegExp | null {
  let p = pattern.trim();
  let mode: "prefix" | "infix" | "whole" = "prefix";
  if (p.startsWith("*")) { mode = "infix"; p = p.slice(1); }
  else if (p.startsWith("=")) { mode = "whole"; p = p.slice(1); }
  // "*bier=" -> kelime içinde olabilir ama kelimenin SONUNDA bitmeli (Weizenbier evet, abierto hayır).
  let endAnchored = mode === "whole";
  if (p.endsWith("=")) { endAnchored = true; p = p.slice(0, -1); }
  p = fold(p).trim();
  if (!p) return null;
  const body = p
    .split(/\s+/)
    .map((w) => w.split("-").map(escapeRe).join("[\\s\\-]*"))
    .join("[\\s\\-]+");
  const pre = mode === "infix" ? "" : `(?<![${WORD}])`;
  const post = endAnchored ? `(?![${WORD}])` : "";
  return new RegExp(pre + body + post, "gu");
}

const cache = new WeakMap<RuleSet, CompiledRuleSet>();

export function compileRuleSet(rs: RuleSet): CompiledRuleSet {
  const hit = cache.get(rs);
  if (hit) return hit;
  const rules: CompiledRule[] = rs.rules.map((rule) => ({
    rule,
    regexes: rule.patterns.map(compilePattern).filter((r): r is RegExp => r !== null),
    codes: (rule.codes ?? []).map(parseRuleCode).filter((c): c is ParsedCode => c !== null),
    overrides: (rule.overrides ?? []).map((override) => ({
      override,
      terms: override.if_near.map((t) => fold(t).trim()).filter((t) => t.length > 0),
    })),
  }));
  const out = { rs, rules };
  cache.set(rs, out);
  return out;
}
