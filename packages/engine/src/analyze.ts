import { compileRuleSet, type CompiledRule } from "./compile";
import { codeMatches, extractECodes, parseAdditiveTags } from "./ecodes";
import { fold } from "./fold";
import { itemContext } from "./segment";
import type {
  AnalyzeInput,
  AnalyzeSettings,
  Category,
  Finding,
  Madhab,
  RuleSet,
  RuleStatus,
  Text,
  Verdict,
} from "./types";

export const ENGINE_VERSION = "0.2.0";

const MADHABS: Madhab[] = ["hanefi", "safii", "maliki", "hanbeli"];
const RANK: Record<RuleStatus, number> = { haram: 0, supheli: 1, bilgi: 2, temiz: 3 };

interface RawMatch {
  cr: CompiledRule;
  start: number;
  end: number;
  code?: string;
  tag?: string;
}

const HALAL_RE = /(?<![\p{L}\p{N}])(?:halal|helal)(?![\p{L}\p{N}])/u;

export function analyze(
  input: AnalyzeInput,
  rules: RuleSet,
  settings?: Partial<AnalyzeSettings>,
): Verdict {
  const madhab = settings?.madhab ?? "hanefi";
  const meatPolicy = settings?.meatPolicy ?? "supheli";
  const strict = settings?.strict ?? false;

  const text = input.ingredientsText ?? "";
  const hasText = text.trim().length > 0;
  const tags = input.additivesTags ?? [];
  const folded = hasText ? fold(text) : "";

  // Sertifika sinyali
  let certificate: Verdict["certificate"] = { signal: "yok" };
  const halalTag = (input.labelsTags ?? []).find((t) => t.toLowerCase() === "en:halal");
  if (halalTag) certificate = { signal: "etiket", detail: halalTag };
  else if (hasText) {
    const m = HALAL_RE.exec(folded);
    if (m) certificate = { signal: "metin", detail: text.slice(m.index, m.index + m[0].length) };
  }

  const base = { certificate, rulesVersion: rules.version, engineVersion: ENGINE_VERSION };
  if (!hasText && tags.length === 0) return { status: "veri_yok", findings: [], ...base };

  const compiled = compileRuleSet(rules);
  const ecodes = hasText ? extractECodes(folded) : [];
  const tagCodes = parseAdditiveTags(tags);

  // 2. Ham eşleşmeler
  const matches: RawMatch[] = [];
  for (const cr of compiled.rules) {
    if (hasText) {
      for (const re of cr.regexes) {
        re.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = re.exec(folded)) !== null) {
          if (m[0].length === 0) { re.lastIndex++; continue; }
          matches.push({ cr, start: m.index, end: m.index + m[0].length });
        }
      }
    }
    if (cr.codes.length === 0) continue;
    for (const ec of ecodes) {
      if (cr.codes.some((c) => codeMatches(c, ec))) {
        matches.push({ cr, start: ec.span![0], end: ec.span![1], code: ec.code });
      }
    }
    for (const tc of tagCodes) {
      if (!cr.codes.some((c) => codeMatches(c, tc))) continue;
      // Metinde aynı kod zaten varsa etiket tekrar eklenmez
      if (ecodes.some((e) => e.code === tc.code && cr.codes.some((c) => codeMatches(c, e)))) continue;
      matches.push({ cr, start: -1, end: -1, code: tc.code, tag: tags.find((t) => parseAdditiveTags([t])[0]?.code === tc.code) ?? tc.code });
    }
  }

  // 3. En uzun eşleşme
  const spanned = matches.filter((m) => m.start >= 0);
  const survivors = matches.filter((m) => {
    if (m.start < 0) return true;
    const len = m.end - m.start;
    return !spanned.some(
      (o) => o.cr !== m.cr && o.start <= m.start && o.end >= m.end && o.end - o.start > len,
    );
  });

  const vegan = (input.analysisTags ?? []).some((t) => t.toLowerCase() === "en:vegan");

  // 4. Durum hesabı
  const findings: Finding[] = [];
  for (const m of survivors) {
    const rule = m.cr.rule;
    if (rule.category === "istisna") continue;
    const ctx =
      m.start >= 0 ? folded.slice(...itemContext(folded, m.start, m.end)) : "";
    const ov = m.cr.overrides.find((o) => o.terms.some((t) => ctx.includes(t)));

    const evaluate = (mh: Madhab) => {
      let status: RuleStatus = rule.status;
      let category: Category = rule.category;
      let reason: Text = rule.reason;
      let note: Text | undefined;
      let explained = false;
      if (ov) {
        status = ov.override.status;
        if (ov.override.category) category = ov.override.category;
        if (ov.override.reason) reason = ov.override.reason;
        explained = true;
      } else if (strict && rule.strict_status) {
        status = rule.strict_status;
      } else {
        const md = rule.madhab?.[mh];
        if (md && md !== status) {
          status = md;
          note = { tr: "Mezhep ayarına göre", de: "Gemäß Rechtsschule-Einstellung" };
        }
      }

      if (category === "kesim" && meatPolicy === "kabul" && status === "supheli") {
        status = "bilgi";
        note = {
          tr: "Ehl-i kitap kesimi kabul ayarına göre",
          de: "Gemäß Einstellung: Schlachtung der Leute des Buches akzeptiert",
        };
      }
      if (
        certificate.signal !== "yok" &&
        (category === "kesim" || category === "hayvansal_kaynak") &&
        status === "supheli"
      ) {
        status = "bilgi";
        note = {
          tr: "Helal sertifika/ibare sinyali var",
          de: "Halal-Zertifikat/Hinweis vorhanden",
        };
      }
      if (vegan && category === "hayvansal_kaynak" && status === "supheli") {
        status = "temiz";
        note = { tr: "OFF: ürün vegan", de: "OFF: Produkt vegan" };
      }
      return { status, category, reason, note, explained };
    };

    const { status, category, reason, note, explained } = evaluate(madhab);

    // Yalnız mezhebe göre değişen kural varsa (override/strict mezhepten bağımsız).
    let byMadhab: Partial<Record<Madhab, RuleStatus>> | undefined;
    if (!ov && rule.madhab && !(strict && rule.strict_status)) {
      const all = {} as Record<Madhab, RuleStatus>;
      let differs = false;
      for (const mh of MADHABS) {
        all[mh] = mh === madhab ? status : evaluate(mh).status;
        if (all[mh] !== status) differs = true;
      }
      if (differs) byMadhab = all;
    }

    if (status === "temiz" && !explained && !note && !byMadhab) continue;

    findings.push({
      ruleId: rule.id,
      name: rule.name,
      ...(m.code ? { code: m.code } : {}),
      matchedText: m.start >= 0 ? text.slice(m.start, m.end) : (m.tag ?? m.code ?? ""),
      ...(m.start >= 0 ? { span: [m.start, m.end] as [number, number] } : {}),
      status,
      category,
      reason,
      ...(note ? { note } : {}),
      ...(byMadhab ? { byMadhab } : {}),
      sources: rule.sources,
      reviewed: rule.reviewed,
    });
  }

  // 6. Kural başına tekilleştirme (en kötü kalır, eşitlikte ilk)
  const best = new Map<string, Finding>();
  for (const f of findings) {
    const cur = best.get(f.ruleId);
    if (!cur || RANK[f.status] < RANK[cur.status]) best.set(f.ruleId, f);
  }
  const out = [...best.values()].sort(
    (a, b) =>
      RANK[a.status] - RANK[b.status] ||
      (a.span?.[0] ?? 1e9) - (b.span?.[0] ?? 1e9),
  );

  const status: Verdict["status"] = out.some((f) => f.status === "haram")
    ? "haram"
    : out.some((f) => f.status === "supheli")
      ? "supheli"
      : "temiz_gorunuyor";
  return { status, findings: out, ...base };
}
