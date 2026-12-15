/**
 * Kural motoru ve kural dosyalarının (rules/*.json) ortak sözleşmesi.
 * rules/schema.ts bu tiplerle birebir uyumlu olmalı.
 */

export type Lang = "tr" | "de";
export type Text = Record<Lang, string>;

export type Madhab = "hanefi" | "safii" | "maliki" | "hanbeli";

/** Kuralın kendi durumu. "bilgi" kararı etkilemez, yalnız gösterilir. "temiz" istisna/yanlış pozitif kalkanıdır. */
export type RuleStatus = "haram" | "supheli" | "bilgi" | "temiz";

/** Ürün için nihai karar. */
export type VerdictStatus = "haram" | "supheli" | "temiz_gorunuyor" | "veri_yok";

export type Category =
  | "domuz"
  | "alkol"
  | "bocek"
  | "hayvansal_kaynak" // kaynağı hayvansal olabilir (E471, gliserin...)
  | "kesim" // et/hayvansal doku: kesim şekli belirsiz
  | "deniz"
  | "istisna" // yanlış pozitif kalkanı; sonuçta gösterilmez
  | "diger";

/**
 * Desen sözdizimi (katlanmış metinde aranır, bkz. fold()):
 *  "gelatine"  -> kelime başında başlar, sonu serbest (Türkçe ekler, Almanca çekimler)
 *  "*gelatine" -> kelimenin içinde de olabilir (Almanca bileşik: Rindergelatine)
 *  "=rum"      -> yalnız tam kelime
 *  "*bier="    -> kelimenin içinde olabilir ama kelime sonunda biter (Weizenbier; abierto değil)
 * Desen birden çok kelime içerebilir ("seker alkol").
 */
export type Pattern = string;

export interface Override {
  /** Bağlamda (aynı öğe + parantez içi) bu ifadelerden biri geçerse (alt dize, katlanmış). */
  if_near: string[];
  status: RuleStatus;
  /** Verilirse kategori değişir (ör. jelatin + sığır -> kesim). */
  category?: Category;
  reason?: Text;
}

export interface Rule {
  id: string;
  /** Ekranda gösterilecek ad. */
  name: Text;
  category: Category;
  status: RuleStatus;
  /** settings.strict açıkken kullanılacak durum (ör. aroma: bilgi -> supheli). */
  strict_status?: RuleStatus;
  /** E-kodları. Harf soneki olmayan kod aileyi kapsar: "E472" -> E472a..f. */
  codes?: string[];
  patterns: Pattern[];
  /** İlk eşleşen kazanır. */
  overrides?: Override[];
  /** Override eşleşmediğinde mezhebe göre durum. */
  madhab?: Partial<Record<Madhab, RuleStatus>>;
  reason: Text;
  sources: string[];
  /** Fıkhi kontrolden geçti mi? İlk sürümde hepsi false. */
  reviewed: boolean;
}

export interface RuleSet {
  version: string;
  rules: Rule[];
}

export type MeatPolicy = "supheli" | "kabul";

export interface AnalyzeSettings {
  madhab: Madhab;
  /** Sertifikasız et/kesim: "supheli" (varsayılan) ya da "kabul" (ehl-i kitap kesimi kabul). */
  meatPolicy: MeatPolicy;
  /** Sıkı mod: strict_status kullanılır. */
  strict: boolean;
}

export interface AnalyzeInput {
  ingredientsText?: string | null;
  /** OFF additives_tags, ör. ["en:e471"]. */
  additivesTags?: string[];
  /** OFF labels_tags, ör. ["en:halal"]. */
  labelsTags?: string[];
  /** OFF ingredients_analysis_tags, ör. ["en:vegan"]. */
  analysisTags?: string[];
  /** Ürün adı; "vegetarisch"/"vegan" gibi beyanlar için. */
  productName?: string | null;
  /** Ambalaj beyanı (OCR için kullanıcı seçimi). */
  declaredLabels?: ("vegetarian" | "vegan")[];
  /**
   * OFF ingredients_tags (ör. ["en:whey", "fr:xyz"]). Yalnız metin desenlerimizin kapsamadığı
   * bir dildeyse (fr, nl, it...) verilir: "en:" etiketleri İngilizce desenlerle ek olarak taranır.
   */
  ingredientTags?: string[];
}

export interface Finding {
  ruleId: string;
  name: Text;
  code?: string;
  /** Orijinal metindeki eşleşen parça (ya da OFF etiketi). */
  matchedText: string;
  /** Orijinal metindeki konum; OFF etiketinden geldiyse yok. */
  span?: [number, number];
  status: RuleStatus;
  category: Category;
  reason: Text;
  /** Durumu değiştiren ayar/sinyal notu (sertifika, vegan, mezhep...). */
  note?: Text;
  /** Yalnız durum mezhebe göre değişiyorsa: 4 mezhep için etkin durum. */
  byMadhab?: Partial<Record<Madhab, RuleStatus>>;
  sources: string[];
  reviewed: boolean;
}

export interface Verdict {
  status: VerdictStatus;
  findings: Finding[];
  certificate: { signal: "etiket" | "metin" | "yok"; detail?: string };
  rulesVersion: string;
  engineVersion: string;
}
