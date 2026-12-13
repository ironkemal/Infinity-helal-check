import { describe, expect, it } from "vitest";
import { ApiError, createApiClient, settingsQuery, type DeviceKeyStore } from "../src/api/client";

const verdict = {
  status: "supheli",
  findings: [
    {
      ruleId: "gelatine", name: { tr: "Jelatin", de: "Gelatine" }, matchedText: "Gelatine", span: [0, 8],
      status: "supheli", category: "hayvansal_kaynak", reason: { tr: "r", de: "r" }, sources: [], reviewed: false,
    },
  ],
  certificate: { signal: "yok" },
  rulesVersion: "1", engineVersion: "1",
};
const product = {
  barcode: "4000417025005", name: "Gummibärchen", brand: null, imageUrl: null,
  ingredientsText: "Gelatine", ingredientsLang: "de", source: "off", dataQuality: "tam",
  verdict, attribution: "Open Food Facts (ODbL)", updatedAt: null,
};
const settings = { madhab: "hanefi", meatPolicy: "supheli", strict: true } as const;

function memStore(initial: string | null = null): DeviceKeyStore & { value: string | null } {
  const st = {
    value: initial,
    get: async () => st.value,
    set: async (k: string) => { st.value = k; },
    clear: async () => { st.value = null; },
  };
  return st;
}
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function mk(handler: (url: string, init: RequestInit) => Response | Promise<Response>, store = memStore()) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchMock = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return handler(url, init);
  }) as unknown as typeof fetch;
  return { calls, store, client: createApiClient({ baseUrl: "https://api.test/", deviceKeyStore: store, fetch: fetchMock, timeoutMs: 50 }) };
}

describe("api client", () => {
  it("ilk istekte cihaz kaydı yapar, anahtarı saklar ve başlıkta gönderir", async () => {
    const { client, calls, store } = mk((url) =>
      url.endsWith("/v1/devices") ? json(201, { deviceKey: "k1" }) : json(200, product));
    const r = await client.getProduct("4000417025005", settings);
    expect(r.kind).toBe("found");
    expect(store.value).toBe("k1");
    expect(calls[0]!.url).toBe("https://api.test/v1/devices");
    expect(calls[1]!.url).toBe("https://api.test/v1/products/4000417025005?madhab=hanefi&meat=supheli&strict=1");
    expect((calls[1]!.init.headers as Record<string, string>)["x-device-key"]).toBe("k1");
    await client.getProduct("4000417025005", settings);
    expect(calls.filter((c) => c.url.endsWith("/v1/devices"))).toHaveLength(1);
  });

  it("404 gövdesini not_found sonucu olarak döner", async () => {
    const body = { barcode: "4000417025005", verdict: { ...verdict, status: "veri_yok", findings: [] }, canContribute: true };
    const { client } = mk(() => json(404, body), memStore("k"));
    const r = await client.getProduct("4000417025005", settings);
    expect(r.kind).toBe("not_found");
  });

  it("gövdesiz 404 ApiError(not_found) fırlatır", async () => {
    const { client } = mk(() => json(404, { error: "x" }), memStore("k"));
    await expect(client.getProduct("4000417025005", settings)).rejects.toMatchObject({ kind: "not_found" });
  });

  it("429 -> rate_limited, 500 -> server, geçersiz gövde -> server", async () => {
    await expect(mk(() => json(429, {}), memStore("k")).client.getProduct("4000417025005", settings))
      .rejects.toMatchObject({ kind: "rate_limited" });
    await expect(mk(() => json(500, {}), memStore("k")).client.getProduct("4000417025005", settings))
      .rejects.toMatchObject({ kind: "server" });
    await expect(mk(() => json(200, { foo: 1 }), memStore("k")).client.getProduct("4000417025005", settings))
      .rejects.toMatchObject({ kind: "server" });
  });

  it("ağ hatası ve zaman aşımı -> offline", async () => {
    const a = mk(() => { throw new TypeError("Network request failed"); }, memStore("k"));
    await expect(a.client.getProduct("4000417025005", settings)).rejects.toBeInstanceOf(ApiError);
    await expect(a.client.getProduct("4000417025005", settings)).rejects.toMatchObject({ kind: "offline" });
    const b = mk((_u, init) => new Promise<Response>((_res, rej) => {
      init.signal!.addEventListener("abort", () => rej(new Error("aborted")));
    }), memStore("k"));
    await expect(b.client.getProduct("4000417025005", settings)).rejects.toMatchObject({ kind: "offline" });
  });

  it("401'de anahtarı yeniler ve bir kez tekrar dener", async () => {
    let n = 0;
    const { client, store } = mk((url) => {
      if (url.endsWith("/v1/devices")) return json(201, { deviceKey: "yeni" });
      return n++ === 0 ? json(401, { error: "x" }) : json(200, product);
    }, memStore("eski"));
    const r = await client.getProduct("4000417025005", settings);
    expect(r.kind).toBe("found");
    expect(store.value).toBe("yeni");
  });

  it("analyze gövdeyi sözleşmeye göre kurar ve Verdict'i ayrıştırır", async () => {
    const { client, calls } = mk(() => json(200, verdict), memStore("k"));
    const v = await client.analyze("Gelatine, Zucker", settings, "4000417025005");
    expect(v.status).toBe("supheli");
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({
      text: "Gelatine, Zucker", barcode: "4000417025005", madhab: "hanefi", meat: "supheli", strict: true,
    });
  });

  it("contribute ve report 202 kabul eder; yerel doğrulama başarısızsa istek atmaz", async () => {
    const { client, calls } = mk(() => json(202, { ok: true }), memStore("k"));
    expect(await client.contribute({ barcode: "4000417025005", ingredientsText: "Zucker", lang: "de" })).toEqual({ id: 0, status: "bekliyor" });
    await client.report({ barcode: "4000417025005", expected: "haram", message: "m" });
    expect(calls.map((c) => c.url)).toEqual(["https://api.test/v1/contributions", "https://api.test/v1/reports"]);
    await expect(client.report({ barcode: "abc", expected: "haram" })).rejects.toThrow();
    expect(calls).toHaveLength(2);
  });

  it("settingsQuery", () => {
    expect(settingsQuery({ madhab: "safii", meatPolicy: "kabul", strict: false })).toBe("madhab=safii&meat=kabul&strict=0");
  });
});
