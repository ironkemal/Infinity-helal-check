import type { Madhab } from "./settings";
import { MADHABS } from "./settings";

export type ByMadhab = Partial<Record<Madhab, string>>;
export type Simple = "haram" | "supheli" | "helal";

/** "bilgi"/"temiz" kullanıcıya "helal" olarak gösterilir. */
export function simplify(status: string): Simple {
  return status === "haram" ? "haram" : status === "supheli" ? "supheli" : "helal";
}

/** Mevcut mezhep dışındaki mezhepleri duruma göre gruplar; fark yoksa boş döner. */
export function groupOthers(by: ByMadhab | undefined, current: Madhab): { status: Simple; madhabs: Madhab[] }[] {
  if (!by) return [];
  const cur = simplify(by[current] ?? "");
  const groups = new Map<Simple, Madhab[]>();
  for (const m of MADHABS) {
    if (m === current || !by[m]) continue;
    const st = simplify(by[m]!);
    if (st === cur) continue;
    groups.set(st, [...(groups.get(st) ?? []), m]);
  }
  return [...groups.entries()].map(([status, madhabs]) => ({ status, madhabs }));
}
