import type { Lang } from "../i18n";

export type Madhab = "hanefi" | "safii" | "maliki" | "hanbeli";
export type MeatPolicy = "supheli" | "kabul";

export interface AppSettings {
  madhab: Madhab;
  meatPolicy: MeatPolicy;
  strict: boolean;
  language: Lang;
}

/** API'ye gönderilen ayar alt kümesi. */
export type ApiSettings = Pick<AppSettings, "madhab" | "meatPolicy" | "strict">;

export const MADHABS: Madhab[] = ["hanefi", "safii", "maliki", "hanbeli"];
export const MEAT_POLICIES: MeatPolicy[] = ["supheli", "kabul"];

export function isMadhab(v: unknown): v is Madhab {
  return typeof v === "string" && (MADHABS as string[]).includes(v);
}
export function isMeatPolicy(v: unknown): v is MeatPolicy {
  return typeof v === "string" && (MEAT_POLICIES as string[]).includes(v);
}
