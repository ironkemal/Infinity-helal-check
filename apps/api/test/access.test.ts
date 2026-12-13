import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { accessAuth, AccessError, clearJwksCache, verifyAccessJwt } from "../src/access";
import { createApp } from "../src/app";
import type { Env } from "../src/env";
import { toBase64Url } from "../src/devices";
import { fakeAnalyze, fakeRepos } from "./helpers";

const TEAM = "team.cloudflareaccess.com";
const AUD = "aud-123";
const NOW = 2_000_000_000;
let privateKey: CryptoKey;
let jwk: any;

const enc = (o: unknown) => toBase64Url(new TextEncoder().encode(JSON.stringify(o)));

async function sign(claims: Record<string, unknown>, key = privateKey) {
  const h = enc({ alg: "RS256", kid: "k1", typ: "JWT" });
  const p = enc(claims);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${toBase64Url(new Uint8Array(sig))}`;
}

beforeAll(async () => {
  const kp = (await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  privateKey = kp.privateKey;
  jwk = { ...(await crypto.subtle.exportKey("jwk", kp.publicKey)), kid: "k1" };
});
beforeEach(() => clearJwksCache());

const opts = () => ({ teamDomain: TEAM, aud: AUD, now: NOW, getKeys: async () => [jwk] });
const good = () => ({ aud: [AUD], exp: NOW + 600, iss: `https://${TEAM}`, email: "admin@example.com" });

describe("verifyAccessJwt", () => {
  it("gecerli", async () => {
    const c = await verifyAccessJwt(await sign(good()), opts());
    expect(c.email).toBe("admin@example.com");
  });
  it("yanlis aud", async () => {
    await expect(verifyAccessJwt(await sign({ ...good(), aud: ["baska"] }), opts())).rejects.toBeInstanceOf(AccessError);
  });
  it("suresi dolmus", async () => {
    await expect(verifyAccessJwt(await sign({ ...good(), exp: NOW - 1 }), opts())).rejects.toThrow("suresi_dolmus");
  });
  it("yanlis anahtar imzasi", async () => {
    const other = (await crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true, ["sign", "verify"],
    )) as CryptoKeyPair;
    await expect(verifyAccessJwt(await sign(good(), other.privateKey), opts())).rejects.toThrow("imza");
  });
  it("degistirilmis yuk", async () => {
    const t = (await sign(good())).split(".");
    t[1] = enc({ ...good(), email: "evil@example.com" });
    await expect(verifyAccessJwt(t.join("."), opts())).rejects.toThrow("imza");
  });
});

describe("admin rotalari", () => {
  it("JWKS getirir; gecerli token ile gecer, tokensiz 401", async () => {
    const { repos } = fakeRepos();
    const fetchCalls: string[] = [];
    const f = (async (url: string) => {
      fetchCalls.push(url);
      return new Response(JSON.stringify({ keys: [jwk] }));
    }) as unknown as typeof fetch;
    const app = createApp({ makeRepos: () => repos, analyze: fakeAnalyze, rulesVersion: "r", engineVersion: "e", fetch: f, now: () => NOW });
    const env = { DB: {} as any, ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD } as Env;

    expect((await app.request("/admin/v1/reports", {}, env)).status).toBe(401);
    const token = await sign(good());
    const ok = await app.request("/admin/v1/reports", { headers: { "Cf-Access-Jwt-Assertion": token } }, env);
    expect(ok.status).toBe(200);
    expect(fetchCalls).toEqual([`https://${TEAM}/cdn-cgi/access/certs`]);
    const bad = await sign({ ...good(), aud: ["x"] });
    expect((await app.request("/admin/v1/reports", { headers: { "Cf-Access-Jwt-Assertion": bad } }, env)).status).toBe(401);
  });
});

void accessAuth;
