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

/** Ayar şeması sürümü. 2: sıkı mod (şüpheli maddeleri işaretle) varsayılan olarak açık. */
export const SETTINGS_VERSION = 2;

export const DEFAULT_SETTINGS: Omit<AppSettings, "language"> = {
  madhab: "hanefi",
  meatPolicy: "supheli",
  strict: true,
};

/** Eski sürümden gelen kayıtlı ayarları bir kez yükseltir (v<2: strict=true). */
export function migrateSettings(
  saved: Partial<AppSettings>,
  storedVersion: number,
): { settings: Partial<AppSettings>; version: number; changed: boolean } {
  if (storedVersion >= SETTINGS_VERSION) return { settings: saved, version: storedVersion, changed: false };
  return { settings: { ...saved, strict: true }, version: SETTINGS_VERSION, changed: true };
}
