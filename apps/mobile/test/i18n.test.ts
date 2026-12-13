import { describe, expect, it } from "vitest";
import { de } from "../src/i18n/de";
import { pickLang, pickText, translate } from "../src/i18n";
import { tr } from "../src/i18n/tr";

describe("i18n", () => {
  it("tr ve de aynı anahtarlara sahip", () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(tr).sort());
  });
  it("hiçbir çeviri boş değil", () => {
    for (const d of [tr, de]) for (const v of Object.values(d)) expect(v.trim()).not.toBe("");
  });
  it("durum etiketleri belirtilen metinlerle aynı", () => {
    expect(tr["status.temiz_gorunuyor"]).toBe("SORUNLU MADDE BULUNAMADI");
    expect(de["status.temiz_gorunuyor"]).toBe("KEINE PROBLEMATISCHEN ZUTATEN GEFUNDEN");
    expect(de["status.supheli"]).toBe("ZWEIFELHAFT");
    expect(tr["status.veri_yok"]).toBe("VERİ YOK");
    expect(de["status.veri_yok"]).toBe("KEINE DATEN");
  });
  it("cihaz dili: de -> de, diğerleri -> tr", () => {
    expect(pickLang(["de"])).toBe("de");
    expect(pickLang(["de-AT"])).toBe("de");
    expect(pickLang(["en", "de"])).toBe("tr");
    expect(pickLang([null, undefined])).toBe("tr");
    expect(pickLang([])).toBe("tr");
  });
  it("translate ve pickText", () => {
    expect(translate("de", "tabs.history")).toBe("Verlauf");
    expect(pickText({ tr: "a", de: "b" }, "de")).toBe("b");
    expect(pickText({ tr: "a", de: "" }, "de")).toBe("a");
  });
});
