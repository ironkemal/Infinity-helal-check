import { readFileSync } from "node:fs";
import { z } from "zod";
import { RuleSchema, RuleSetSchema } from "./schema";
import type { Rule } from "../packages/engine/src/types";

export interface ValidationResult {
  errors: string[];
  warnings: string[];
  counts: { additives: number; ingredients: number; total: number };
}

const FileSchema = z.object({ rules: z.array(RuleSchema) });
const CODE_RE = /^E\d{3,4}[a-f]?$/;

function load(name: string): unknown {
  return JSON.parse(readFileSync(new URL(`./${name}`, import.meta.url), "utf8"));
}

export function validateRules(
  files: { additives?: unknown; ingredients?: unknown; version?: unknown } = {},
): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const additivesRaw = files.additives ?? load("additives.json");
  const ingredientsRaw = files.ingredients ?? load("ingredients.json");
  const versionRaw = files.version ?? load("version.json");

  const parsed: Rule[] = [];
  let counts = { additives: 0, ingredients: 0, total: 0 };
  const parts: [string, unknown][] = [
    ["additives.json", additivesRaw],
    ["ingredients.json", ingredientsRaw],
  ];
  const sizes: number[] = [];
  for (const [name, raw] of parts) {
    const r = FileSchema.safeParse(raw);
    if (!r.success) {
      for (const i of r.error.issues) errors.push(`${name}: ${i.path.join(".")}: ${i.message}`);
      sizes.push(0);
    } else {
      parsed.push(...r.data.rules);
      sizes.push(r.data.rules.length);
    }
  }
  counts = { additives: sizes[0] ?? 0, ingredients: sizes[1] ?? 0, total: parsed.length };

  const vr = z.object({ version: z.string().regex(/^\d{4}\.\d{2}\.\d{2}-\d+$/) }).safeParse(versionRaw);
  if (!vr.success) errors.push("version.json: sürüm biçimi YYYY.MM.DD-N olmalı");
  else {
    const rs = RuleSetSchema.safeParse({ version: vr.data.version, rules: parsed });
    if (!rs.success) errors.push("RuleSet şeması geçersiz");
  }

  const ids = new Set<string>();
  const patternOwner = new Map<string, string>();
  for (const rule of parsed) {
    const at = `[${rule.id}]`;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(rule.id)) errors.push(`${at} id kebab-case değil`);
    if (ids.has(rule.id)) errors.push(`${at} yinelenen id`);
    ids.add(rule.id);
    if (rule.patterns.length === 0 && (rule.codes ?? []).length === 0)
      errors.push(`${at} ne desen ne kod var`);
    for (const p of rule.patterns) {
      const body = p.replace(/^[*=]/, "").trim();
      if (!body) errors.push(`${at} boş desen: "${p}"`);
      const key = p.trim().toLowerCase();
      const owner = patternOwner.get(key);
      if (owner && owner !== rule.id) warnings.push(`${at} desen "${p}" ayrıca ${owner} kuralında var`);
      else patternOwner.set(key, rule.id);
    }
    for (const c of rule.codes ?? []) if (!CODE_RE.test(c)) errors.push(`${at} geçersiz kod: ${c}`);
    (rule.overrides ?? []).forEach((o, i) => {
      if (o.if_near.length === 0 || o.if_near.some((t) => !t.trim()))
        errors.push(`${at} override[${i}] if_near boş`);
    });
    if (rule.reviewed) errors.push(`${at} reviewed=true olamaz (fıkhi inceleme yapılmadı)`);
    if (rule.sources.length === 0) errors.push(`${at} kaynak yok`);
    if (rule.category === "istisna" && rule.status !== "temiz")
      errors.push(`${at} istisna kuralı temiz olmalı`);
  }
  return { errors, warnings, counts };
}
