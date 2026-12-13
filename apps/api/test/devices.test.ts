import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { clearDeviceCache, hashKey } from "../src/devices";
import type { Env } from "../src/env";
import { fakeAnalyze, fakeRepos } from "./helpers";

function setup(extraEnv: Partial<Env> = {}) {
  const { repos, state } = fakeRepos();
  const app = createApp({
    makeRepos: () => repos,
    analyze: fakeAnalyze,
    rulesVersion: "r1",
    engineVersion: "e1",
    fetchOff: async () => ({ status: 0 }),
  });
  const env = { DB: {} as any, OFF_BASE_URL: "", OFF_USER_AGENT: "", ACCESS_TEAM_DOMAIN: "", ACCESS_AUD: "", ...extraEnv } as Env;
  return { app, env, state };
}

beforeEach(() => clearDeviceCache());

describe("cihazlar", () => {
  it("sha256 hex", async () => {
    expect(await hashKey("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("POST /v1/devices anahtar verir, yalniz hash saklanir", async () => {
    const { app, env, state } = setup();
    const res = await app.request("/v1/devices", { method: "POST" }, env);
    expect(res.status).toBe(201);
    const { deviceKey } = (await res.json()) as { deviceKey: string };
    expect(deviceKey).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(state.devices[0]!.keyHash).toBe(await hashKey(deviceKey));
    expect(JSON.stringify(state.devices)).not.toContain(deviceKey);
  });

  it("anahtarsiz / bilinmeyen / engelli 401, gecerli gecer", async () => {
    const { app, env, state } = setup();
    expect((await app.request("/v1/products/12345678", {}, env)).status).toBe(401);
    expect((await app.request("/v1/products/12345678", { headers: { "x-device-key": "nope" } }, env)).status).toBe(401);

    const { deviceKey } = (await (await app.request("/v1/devices", { method: "POST" }, env)).json()) as any;
    const ok = await app.request("/v1/products/12345678", { headers: { "x-device-key": deviceKey } }, env);
    expect(ok.status).toBe(404); // urun yok, ama yetki gecti

    clearDeviceCache();
    state.devices[0]!.blocked = true;
    expect((await app.request("/v1/products/12345678", { headers: { "x-device-key": deviceKey } }, env)).status).toBe(401);
  });

  it("hiz siniri 429", async () => {
    const limiter = { limit: async () => ({ success: false }) } as unknown as RateLimit;
    const { app, env } = setup({ RATE_LIMITER: limiter });
    const { deviceKey } = (await (await app.request("/v1/devices", { method: "POST" }, env)).json()) as any;
    const res = await app.request("/v1/products/12345678", { headers: { "x-device-key": deviceKey } }, env);
    expect(res.status).toBe(429);
  });

  it("rules/meta ve health anahtarsiz", async () => {
    const { app, env } = setup();
    expect(await (await app.request("/v1/rules/meta", {}, env)).json()).toEqual({ rulesVersion: "r1", engineVersion: "e1" });
    expect((await app.request("/health", {}, env)).status).toBe(200);
  });
});
