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

export const ENGINE_VERSION = "0.4.0";

const MADHABS: Madhab[] = ["hanefi", "safii", "maliki", "hanbeli"];
const RANK: Record<RuleStatus, number> = { haram: 0, supheli: 1, bilgi: 2, temiz: 3 };

interface RawMatch {
  cr: CompiledRule;
  start: number;
  end: number;
  code?: string;
  tag?: string;
  /** OFF içerik etiketinden gelen eşleşmede override bağlamı ve etiket metnindeki konum. */
  ctxText?: string;
  tStart?: number;
  tEnd?: number;
}

const VEG_LABEL_TAGS = new Set([
  "en:vegetarian", "en:v-label-vegetarian", "en:eu-vegetarian",
  "en:vegan", "en:v-label-vegan", "en:eu-vegan",
]);
const VEGAN_LABEL_TAGS = new Set(["en:vegan", "en:v-label-vegan", "en:eu-vegan"]);
const VEG_NAME_RE = /(?<![\p{L}\p{N}])(vegetarisch\p{L}*|vegetarian|vejetaryen\p{L}*|vegan\p{L}*)(?![\p{L}\p{N}])/u;
const VEGAN_NAME_RE = /(?<![\p{L}\p{N}])vegan\p{L}*(?![\p{L}\p{N}])/u;

const RENNET_RULES = new Set(["kaese", "molke", "lab-tierisch"]);
const MICROBIAL_RENNET_RE =
  /labaustauschstoff|mikrobiell\p{L}*\s+(?:lab|labferment|enzym\p{L}*)|(?:vegetarisch|pflanzlich)\p{L}*\s+lab|fermentationschymosin|chymosin\s*\(?\s*mikrobiell|mikrobiyal\s+(?:peynir\s+mayasi|maya)|bitkisel\s+maya|microbial\s+rennet|vegetarian\s+rennet/u;
const ANIMAL_RENNET_RE = /tierische[sn]?\s+lab|kalberlab|animal\s+rennet|hayvansal\s+(?:peynir\s+)?maya/u;

const HALAL_RE = /(?<![\p{L}\p{N}])(?:halal|helal)(?![\p{L}\p{N}])/u;
/** OFF etiket varyantları: en:halal, fr:halal, en:halal-certified, de:halal-zertifiziert, tr:helal... */
const HALAL_TAG_RE = /^[a-z]{2}:(?:halal|helal)(?:-|$)/;

/**
 * Olumsuzlama: "domuz yağı ... yoktur", "ohne Schweinefleisch", "kein Alkohol", "frei von Gelatine".
 * Yalnız aynı içerik öğesinde (virgül/nokta arası) ve eşleşmeye yakınsa sayılır.
 */
const NEG_BEFORE_RE =
  /(?:^|[^\p{L}])(?:ohne|kein\p{L}*|frei\s+von|free\s+from|without|contains\s+no|sans|icermeyen|kullanilmayan)\s+(?:[\p{L}\-]+\s+){0,2}[\p{L}\-]*$/u;
const NEG_AFTER_RE =
  /^[\p{L}\s\-]{0,40}?(?<![\p{L}])(?:yoktur|yok|icermez|icermemektedir|bulunmaz|bulunmamaktadir|kullanilmamistir|kullanilmaz|frei|free)(?![\p{L}])/u;

function isNegated(folded: string, start: number, end: number): boolean {
  const [a, b] = itemContext(folded, start, end);
  return NEG_BEFORE_RE.test(folded.slice(Math.max(a, start - 40), start)) ||
    NEG_AFTER_RE.test(folded.slice(end, b));
}

/** OFF "en:" içerik etiketlerinden aranabilir metin ("en:whey-permeate" -> "whey permeate"). */
function tagsToText(tags: string[]): { text: string; items: { start: number; end: number; tag: string }[] } {
  let text = "";
  const items: { start: number; end: number; tag: string }[] = [];
  // OFF taksonomi ebeveynlerini de listeler ("en:alcohol-vinegar" yanında "en:alcohol").
  // Daha özel bir etiketin parçası olan etiket atlanır.
  const en = tags.filter((t) => t.startsWith("en:")).map((t) => t.slice(3));
  for (const t of tags) {
    if (!t.startsWith("en:")) continue;
    const id = t.slice(3);
    if (en.some((o) => o !== id && `-${o}-`.includes(`-${id}-`))) continue;
    const w = t.slice(3).replace(/-/g, " ").trim();
    if (!w) continue;
    if (text) text += ", ";
    items.push({ start: text.length, end: text.length + w.length, tag: t });
    text += w;
  }
  return { text, items };
}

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
  const halalTag = (input.labelsTags ?? []).find((t) => HALAL_TAG_RE.test(t.toLowerCase()));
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

  // 2b. Desteklenmeyen dildeki metin için OFF "en:" içerik etiketleri (konum yok; metinde
  // aynı kural zaten eşleştiyse eklenmez).
  if (input.ingredientTags?.length) {
    const { text: tagText, items } = tagsToText(input.ingredientTags);
    const tf = fold(tagText);
    const tagMatches: RawMatch[] = [];
    // Tüm kurallar taranır (metinde eşleşmiş olanlar da kalkan olabilsin: "wine vinegar" > "wine"),
    // ama yalnız metinde eşleşmemiş kurallar sonuca eklenir.
    const inText = new Set(matches.map((m) => m.cr));
    for (const cr of compiled.rules) {
      for (const re of cr.regexes) {
        re.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = re.exec(tf)) !== null) {
          if (m[0].length === 0) { re.lastIndex++; continue; }
          const it = items.find((i) => m!.index >= i.start && m!.index < i.end);
          if (it) tagMatches.push({ cr, start: -1, end: -1, tag: it.tag, ctxText: tf.slice(it.start, it.end), tStart: m.index, tEnd: m.index + m[0].length });
        }
      }
    }
    // Etiket metninde de en uzun eşleşme kuralı (whey permeate > whey; istisnalar kalkan olur)
    for (const m of tagMatches) {
      const len = m.tEnd! - m.tStart!;
      const shadowed = tagMatches.some(
        (o) => o.cr !== m.cr && o.tStart! <= m.tStart! && o.tEnd! >= m.tEnd! && o.tEnd! - o.tStart! > len,
      );
      if (!shadowed && !inText.has(m.cr)) matches.push(m);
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

  // Üretici beyanı: vejetaryen/vegan etiketi (OFF hesaplanan analysisTags "vegetarian" kullanılmaz)
  const lbl = (input.labelsTags ?? []).map((t) => t.toLowerCase());
  const nameFolded = input.productName ? fold(input.productName) : "";
  const declared = input.declaredLabels ?? [];
  const veganLabel =
    declared.includes("vegan") || lbl.some((t) => VEGAN_LABEL_TAGS.has(t)) || VEGAN_NAME_RE.test(nameFolded);
  const vegLabel =
    veganLabel || declared.includes("vegetarian") || lbl.some((t) => VEG_LABEL_TAGS.has(t)) || VEG_NAME_RE.test(nameFolded);
  const microbialRennet =
    hasText && MICROBIAL_RENNET_RE.test(folded) && !ANIMAL_RENNET_RE.test(folded);
  const vegan = (input.analysisTags ?? []).some((t) => t.toLowerCase() === "en:vegan");

  // 4. Durum hesabı
  const findings: Finding[] = [];
  for (const m of survivors) {
    const rule = m.cr.rule;
    if (rule.category === "istisna") continue;
    const ctx =
      m.start >= 0 ? folded.slice(...itemContext(folded, m.start, m.end)) : (m.ctxText ?? "");
    const ov = m.cr.overrides.find((o) => o.terms.some((t) => ctx.includes(t)));
    const negated =
      m.start >= 0 && (rule.status === "haram" || rule.status === "supheli" || rule.strict_status === "supheli") &&
      isNegated(folded, m.start, m.end);

    const evaluate = (mh: Madhab) => {
      let status: RuleStatus = rule.status;
      let category: Category = rule.category;
      let reason: Text = rule.reason;
      let note: Text | undefined;
      let explained = false;
      if (negated) {
        return {
          status: "temiz" as RuleStatus,
          category,
          reason: {
            tr: "Ambalajda bu maddenin bulunmadığı yazıyor (ör. \"... içermez\", \"ohne ...\")",
            de: "Laut Verpackung nicht enthalten (z. B. \"ohne ...\", \"frei von ...\")",
          },
          note,
          explained: true,
        };
      }
      if (ov) {
        status = ov.override.status;
        if (ov.override.category) category = ov.override.category;
        if (ov.override.reason) reason = ov.override.reason;
        explained = true;
      } else {
        const md = rule.madhab?.[mh];
        const base: RuleStatus = strict && rule.strict_status ? rule.strict_status : status;
        if (md) {
          status = md;
          if (md !== base) note = { tr: "Mezhep ayarına göre", de: "Gemäß Rechtsschule-Einstellung" };
        } else {
          status = base;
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
      if (
        !ov && microbialRennet && RENNET_RULES.has(rule.id) &&
        (status === "supheli" || status === "bilgi")
      ) {
        status = "temiz";
        explained = true;
        reason = {
          tr: "Mikrobiyal/bitkisel maya (peynir mayası) belirtilmiş",
          de: "Mikrobielles/pflanzliches Lab angegeben",
        };
      }
      if (vegLabel && status !== "haram") {
        const relax =
          (category === "hayvansal_kaynak" || category === "kesim" || category === "deniz") &&
          (status === "supheli" || status === "bilgi");
        const insect = veganLabel && category === "bocek" && status === "supheli";
        if (relax || insect) {
          status = "temiz";
          note = {
            tr: "Üründe vejetaryen/vegan etiketi var: kesim ürünü (hayvansal maya, jelatin, hayvansal yağ) kullanılamaz.",
            de: "Produkt als vegetarisch/vegan gekennzeichnet: keine Schlachtprodukte (tierisches Lab, Gelatine, tierische Fette).",
          };
        }
      }
      return { status, category, reason, note, explained };
    };

    const { status, category, reason, note, explained } = evaluate(madhab);

    // Yalnız mezhebe göre değişen kural varsa (override/strict mezhepten bağımsız).
    let byMadhab: Partial<Record<Madhab, RuleStatus>> | undefined;
    if (!ov && rule.madhab) {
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
