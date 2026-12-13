const OPEN = "([{";
const CLOSE = ")]}";

function isSpace(c: string | undefined): boolean {
  return c === undefined || /\s/.test(c);
}

function isSep(text: string, i: number): boolean {
  const c = text.charAt(i);
  if (c === "," || c === ";" || c === ":") return true;
  if (c === ".") return i + 1 >= text.length || isSpace(text.charAt(i + 1));
  return false;
}

/**
 * Eşleşmeyi içeren içerik öğesinin [başlangıç, bitiş) aralığı.
 * Aynı parantez derinliğindeki ayırıcılarda ya da çevreleyen parantezde durur;
 * taranırken karşılaşılan iç içe gruplar bütün olarak dahil edilir.
 */
export function itemContext(text: string, pos: number, end: number): [number, number] {
  let start = 0;
  let depth = 0;
  for (let i = pos - 1; i >= 0; i--) {
    const c = text.charAt(i);
    if (CLOSE.includes(c)) depth++;
    else if (OPEN.includes(c)) {
      if (depth > 0) depth--;
      else { start = i + 1; break; }
    } else if (depth === 0 && isSep(text, i)) { start = i + 1; break; }
  }
  let stop = text.length;
  depth = 0;
  for (let i = end; i < text.length; i++) {
    const c = text.charAt(i);
    if (OPEN.includes(c)) depth++;
    else if (CLOSE.includes(c)) {
      if (depth > 0) depth--;
      else { stop = i; break; }
    } else if (depth === 0 && isSep(text, i)) { stop = i; break; }
  }
  while (start < pos && /\s/.test(text.charAt(start))) start++;
  while (stop > end && /\s/.test(text.charAt(stop - 1))) stop--;
  return [start, stop];
}
