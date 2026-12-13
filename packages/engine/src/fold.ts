/**
 * Katlama: çıktı uzunluğu girdiyle BİREBİR aynıdır (UTF-16), böylece katlanmış
 * metindeki indeksler orijinal metne doğrudan karşılık gelir.
 */
const cache = new Map<string, string>();

function foldChar(ch: string): string {
  const code = ch.charCodeAt(0);
  if (code < 128) {
    // ASCII hızlı yol (I -> i dahil)
    return code >= 65 && code <= 90 ? String.fromCharCode(code + 32) : ch;
  }
  const hit = cache.get(ch);
  if (hit !== undefined) return hit;
  let out: string;
  if (ch === "İ" || ch === "ı") out = "i";
  else if (ch === "ß" || ch === "ẞ") out = "s";
  else {
    const nfd = ch.toLowerCase().normalize("NFD");
    out = nfd.length > 0 ? nfd.charAt(0) : ch;
  }
  if (cache.size < 5000) cache.set(ch, out);
  return out;
}

export function fold(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) out += foldChar(s.charAt(i));
  return out;
}

const WORD_RE = /[\p{L}\p{N}]/u;
export function isWordChar(c: string): boolean {
  return WORD_RE.test(c);
}
