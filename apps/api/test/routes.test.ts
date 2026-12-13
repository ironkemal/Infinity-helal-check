import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { clearDeviceCache } from "../src/devices";
import type { Env } from "../src/env";
import { SettingsQuery } from "@helal/contracts";
import { fakeAnalyze, fakeRepos } from "./helpers";

const { repos, state } = fakeRepos();
const app = createApp({ makeRepos: () => repos, analyze: fakeAnalyze, rulesVersion: "r", engineVersion: "e", fetchOff: async () => ({ status: 0 }) });
const env = { DB: {} as any, OFF_BASE_URL: "", OFF_USER_AGENT: "", ACCESS_TEAM_DOMAIN: "", ACCESS_AUD: "" } as Env;
let H: Record<string, string>;

beforeEach(async () => {
  clearDeviceCache();
  const { deviceKey } = (await (await app.request("/v1/devices", { method: "POST" }, env)).json()) as any;
  H = { "x-device-key": deviceKey, "content-type": "application/json" };
});

const post = (path: string, body: unknown) =>
  app.request(path, { method: "POST", headers: H, body: typeof body === "string" ? body : JSON.stringify(body) }, env);

describe("dogrulama", () => {
  it("gecersiz barkod 400", async () => {
    for (const b of ["abc", "123", "1234567890123456"]) {
      const res = await app.request(`/v1/products/${b}`, { headers: H }, env);
      expect(res.status).toBe(400);
      expect(((await res.json()) as any).error).toBe("gecersiz_barkod");
    }
  });
  it("gecersiz ayar 400", async () => {
    expect((await app.request("/v1/products/12345678?madhab=xyz", { headers: H }, env)).status).toBe(400);
  });
  it("gecerli barkod 404 NotFoundResponse", async () => {
    const res = await app.request("/v1/products/12345678", { headers: H }, env);
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ barcode: "12345678", canContribute: true });
  });
  it("analyze", async () => {
    expect((await post("/v1/analyze", { text: "ab" })).status).toBe(400);
    expect((await post("/v1/analyze", "{bozuk")).status).toBe(400);
    const res = await post("/v1/analyze", { text: "Schweinefett, Zucker" });
    expect(res.status).toBe(200);
    expect(((await res.json()) as any).status).toBe("haram");
  });
  it("strict varsayilan acik, strict=0 ile kapanir", async () => {
    const seen: boolean[] = [];
    const spy = createApp({
      makeRepos: () => repos,
      analyze: (i, st) => { seen.push(st.strict); return fakeAnalyze(i, st); },
      rulesVersion: "r", engineVersion: "e", fetchOff: async () => ({ status: 0 }),
    });
    const postSpy = (body: unknown) => spy.request("/v1/analyze", { method: "POST", headers: H, body: JSON.stringify(body) }, env);
    await postSpy({ text: "Zucker, Aroma" });
    await postSpy({ text: "Zucker, Aroma", strict: false });
    await postSpy({ text: "Zucker, Aroma", strict: true });
    expect(seen).toEqual([true, false, true]);
  });
  it("SettingsQuery strict varsayilan true", () => {
    expect(SettingsQuery.parse({}).strict).toBe(true);
    expect(SettingsQuery.parse({ strict: "0" }).strict).toBe(false);
    expect(SettingsQuery.parse({ strict: "1" }).strict).toBe(true);
  });
  it("contributions ve reports 202", async () => {
    expect((await post("/v1/contributions", { barcode: "bad", ingredientsText: "xyz abc" })).status).toBe(400);
    const c = await post("/v1/contributions", { barcode: "12345678", ingredientsText: "Zucker, Wasser, Salz", lang: "de" });
    expect(c.status).toBe(202);
    expect(await c.json()).toEqual({ id: 1, status: "bekliyor", confirmations: 1, needed: 2 });
    expect(state.contributions[0].deviceId).toBeTruthy();
    const r = await post("/v1/reports", { barcode: "12345678", expected: "haram" });
    expect(r.status).toBe(202);
    expect((await post("/v1/reports", { barcode: "12345678", expected: "nope" })).status).toBe(400);
  });
  it("CORS", async () => {
    const res = await app.request("/v1/rules/meta", { headers: { Origin: "https://x" } }, env);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });
  it("admin yapilandirilmamis 503", async () => {
    expect((await app.request("/admin/v1/reports", {}, env)).status).toBe(503);
  });
});
