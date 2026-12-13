/** Cloudflare Access JWT (RS256) doğrulaması, yalnız WebCrypto. */
import type { MiddlewareHandler } from "hono";
import type { Env, Variables } from "./env";

export interface AccessClaims {
  email?: string;
  aud: string | string[];
  exp: number;
  iss?: string;
  [k: string]: unknown;
}

export interface Jwk {
  kid?: string;
  kty: string;
  n?: string;
  e?: string;
  alg?: string;
  [k: string]: unknown;
}

export class AccessError extends Error {}

function b64urlToBytes(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function parseJson(bytes: Uint8Array): any {
  return JSON.parse(new TextDecoder().decode(bytes));
}

export interface VerifyOptions {
  teamDomain: string;
  aud: string;
  /** unix saniye */
  now?: number;
  getKeys: () => Promise<Jwk[]>;
}

export async function verifyAccessJwt(token: string, opts: VerifyOptions): Promise<AccessClaims> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new AccessError("bicim");
  const [h, p, s] = parts as [string, string, string];

  let header: { alg?: string; kid?: string };
  let claims: AccessClaims;
  try {
    header = parseJson(b64urlToBytes(h));
    claims = parseJson(b64urlToBytes(p));
  } catch {
    throw new AccessError("bicim");
  }
  if (header.alg !== "RS256") throw new AccessError("alg");

  const keys = (await opts.getKeys()).filter((k) => k.kty === "RSA" && (!header.kid || k.kid === header.kid));
  let ok = false;
  for (const jwk of keys) {
    const key = await crypto.subtle.importKey(
      "jwk",
      { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["verify"],
    );
    ok = await crypto.subtle.verify(
      "RSASSA-PKCS1-v1_5",
      key,
      b64urlToBytes(s),
      new TextEncoder().encode(`${h}.${p}`),
    );
    if (ok) break;
  }
  if (!ok) throw new AccessError("imza");

  const now = opts.now ?? Math.floor(Date.now() / 1000);
  if (typeof claims.exp !== "number" || claims.exp <= now) throw new AccessError("suresi_dolmus");
  if (typeof claims.nbf === "number" && claims.nbf > now + 60) throw new AccessError("nbf");
  const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!opts.aud || !auds.includes(opts.aud)) throw new AccessError("aud");
  if (claims.iss && claims.iss !== `https://${opts.teamDomain}`) throw new AccessError("iss");
  return claims;
}

const JWKS_TTL_MS = 60 * 60 * 1000;
const jwksCache = new Map<string, { keys: Jwk[]; expires: number }>();

export function clearJwksCache(): void {
  jwksCache.clear();
}

export function jwksLoader(teamDomain: string, f: typeof fetch = fetch, nowMs: () => number = Date.now) {
  return async (): Promise<Jwk[]> => {
    const hit = jwksCache.get(teamDomain);
    if (hit && hit.expires > nowMs()) return hit.keys;
    const res = await f(`https://${teamDomain}/cdn-cgi/access/certs`);
    if (!res.ok) throw new AccessError("jwks");
    const body = (await res.json()) as { keys?: Jwk[] };
    const keys = body.keys ?? [];
    jwksCache.set(teamDomain, { keys, expires: nowMs() + JWKS_TTL_MS });
    return keys;
  };
}

export function accessAuth(
  opts: { fetch?: typeof fetch; now?: () => number } = {},
): MiddlewareHandler<{ Bindings: Env; Variables: Variables }> {
  return async (c, next) => {
    const team = c.env.ACCESS_TEAM_DOMAIN;
    if (!team) return c.json({ error: "yapilandirilmamis", message: "admin not configured" }, 503);
    const token = c.req.header("Cf-Access-Jwt-Assertion");
    if (!token) return c.json({ error: "yetkisiz", message: "Access belirteci yok" }, 401);
    try {
      const claims = await verifyAccessJwt(token, {
        teamDomain: team,
        aud: c.env.ACCESS_AUD,
        now: opts.now?.(),
        getKeys: jwksLoader(team, opts.fetch),
      });
      c.set("adminEmail", claims.email ?? "bilinmiyor");
    } catch {
      return c.json({ error: "yetkisiz", message: "gecersiz Access belirteci" }, 401);
    }
    await next();
  };
}
