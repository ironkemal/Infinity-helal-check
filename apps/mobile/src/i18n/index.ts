import { de } from "./de";
import { tr, type TranslationKey } from "./tr";

export type Lang = "tr" | "de";
export type { TranslationKey };

export const dictionaries: Record<Lang, Record<TranslationKey, string>> = { tr, de };

/** Cihaz dili Almanca ise "de", aksi halde "tr". */
export function pickLang(languageCodes: ReadonlyArray<string | null | undefined>): Lang {
  const first = languageCodes.find((c) => !!c);
  return first && first.toLowerCase().startsWith("de") ? "de" : "tr";
}

export function translate(
  lang: Lang,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  let s: string = dictionaries[lang][key] ?? dictionaries.tr[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

/** Sözleşmedeki { tr, de } metinlerinden seçer. */
export function pickText(text: { tr: string; de: string }, lang: Lang): string {
  return text[lang] || text.tr || text.de;
}
