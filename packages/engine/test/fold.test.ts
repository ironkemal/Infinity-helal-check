import { describe, expect, it } from "vitest";
import { fold, isWordChar } from "../src/fold";
import { itemContext } from "../src/segment";

describe("fold", () => {
  it("keeps exact length", () => {
    for (const s of ["İstanbul ISIRGAN ıspanak", "Süßwaren Größe ẞ", "Crème brûlée ŞĞÇÖÜ", "áb", "😀x", ""]) {
      expect(fold(s).length).toBe(s.length);
    }
  });
  it("Turkish dotted/dotless i", () => {
    expect(fold("İSTANBUL")).toBe("istanbul");
    expect(fold("ISIRGAN ıspanak")).toBe("isirgan ispanak");
    expect(fold("JELATİNİ")).toBe("jelatini");
  });
  it("German and diacritics", () => {
    expect(fold("Weinsäure Süßes Größe")).toBe("weinsaure suses grose");
    expect(fold("ü ö ş ç ğ ä é")).toBe("u o s c g a e");
  });
  it("isWordChar", () => {
    expect(isWordChar("ş")).toBe(true);
    expect(isWordChar("7")).toBe(true);
    expect(isWordChar(",")).toBe(false);
  });
});

describe("itemContext", () => {
  const ctx = (t: string, w: string) => {
    const p = t.indexOf(w);
    const [a, b] = itemContext(t, p, p + w.length);
    return t.slice(a, b);
  };
  it("stops at commas", () => {
    expect(ctx("zucker, gelatine, salz", "gelatine")).toBe("gelatine");
  });
  it("includes nested group", () => {
    expect(ctx("zucker, gelatine (rind), salz", "gelatine")).toBe("gelatine (rind)");
  });
  it("stops at enclosing bracket", () => {
    expect(ctx("fullung (rindfleisch, gelatine), salz", "gelatine")).toBe("gelatine");
    expect(ctx("fullung (rindfleisch, gelatine), salz", "rindfleisch")).toBe("rindfleisch");
  });
  it("commas inside nested group do not stop", () => {
    expect(ctx("gelatine (rind, halal), salz", "gelatine")).toBe("gelatine (rind, halal)");
  });
  it("period only when followed by whitespace/end", () => {
    expect(ctx("kakao 1.5 gelatine 2.0 g. salz", "gelatine")).toBe("kakao 1.5 gelatine 2.0 g");
  });
  it("semicolon and colon", () => {
    expect(ctx("a; b: gelatine; c", "gelatine")).toBe("gelatine");
  });
  it("unbalanced brackets do not throw", () => {
    expect(() => ctx("a ((gelatine, b", "gelatine")).not.toThrow();
    expect(() => ctx("a gelatine)) b (", "gelatine")).not.toThrow();
  });
});
