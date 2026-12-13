import * as Localization from "expo-localization";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { loadSettings, saveSetting } from "../db";
import { pickLang, translate, type Lang, type TranslationKey } from "../i18n";
import type { ApiSettings, AppSettings } from "../lib/settings";

interface Ctx {
  settings: AppSettings;
  apiSettings: ApiSettings;
  update: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  lang: Lang;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const SettingsContext = createContext<Ctx | null>(null);

function deviceLang(): Lang {
  try {
    return pickLang(Localization.getLocales().map((l) => l.languageCode));
  } catch {
    return "tr";
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings | null>(null);

  useEffect(() => {
    let alive = true;
    loadSettings()
      .catch(() => ({}))
      .then((saved) => {
        if (!alive) return;
        setSettings({
          madhab: "hanefi",
          meatPolicy: "supheli",
          strict: false,
          language: deviceLang(),
          ...saved,
        });
      });
    return () => {
      alive = false;
    };
  }, []);

  const update = useCallback<Ctx["update"]>((key, value) => {
    setSettings((s) => (s ? { ...s, [key]: value } : s));
    void saveSetting(key, value as string | boolean).catch(() => {});
  }, []);

  const value = useMemo<Ctx | null>(() => {
    if (!settings) return null;
    const lang = settings.language;
    return {
      settings,
      apiSettings: { madhab: settings.madhab, meatPolicy: settings.meatPolicy, strict: settings.strict },
      update,
      lang,
      t: (key, params) => translate(lang, key, params),
    };
  }, [settings, update]);

  if (!value) return null;
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const c = useContext(SettingsContext);
  if (!c) throw new Error("SettingsProvider eksik");
  return c;
}
