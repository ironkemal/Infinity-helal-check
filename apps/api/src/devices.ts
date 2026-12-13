import type { MiddlewareHandler } from "hono";
import { DEVICE_HEADER } from "@helal/contracts";
import type { Env, Variables } from "./env";

export interface DeviceRepo {
  createDevice(d: { id: string; keyHash: string; createdAt: number }): Promise<void>;
  findDeviceByHash(keyHash: string): Promise<{ id: string; blocked: boolean } | null>;
}

export function generateDeviceKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toBase64Url(bytes);
}

export function toBase64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function hashKey(key: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function registerDevice(repo: DeviceRepo, now: number): Promise<string> {
  const key = generateDeviceKey();
  await repo.createDevice({ id: crypto.randomUUID(), keyHash: await hashKey(key), createdAt: now });
  return key;
}

export const DEVICE_CACHE_TTL_MS = 10 * 60 * 1000;
const validKeys = new Map<string, { id: string; expires: number }>();

export function clearDeviceCache(): void {
  validKeys.clear();
}

const unauthorized = (message: string) => ({ error: "yetkisiz", message });

export function deviceAuth(
  getRepo: (env: Env) => DeviceRepo,
  nowMs: () => number = Date.now,
): MiddlewareHandler<{ Bindings: Env; Variables: Variables }> {
  return async (c, next) => {
    const key = c.req.header(DEVICE_HEADER);
    if (!key) return c.json(unauthorized("cihaz anahtari gerekli"), 401);
    const hash = await hashKey(key);

    let id: string | undefined;
    const hit = validKeys.get(hash);
    if (hit && hit.expires > nowMs()) {
      id = hit.id;
    } else {
      validKeys.delete(hash);
      const dev = await getRepo(c.env).findDeviceByHash(hash);
      if (!dev || dev.blocked) return c.json(unauthorized("gecersiz cihaz anahtari"), 401);
      id = dev.id;
      validKeys.set(hash, { id, expires: nowMs() + DEVICE_CACHE_TTL_MS });
    }

    c.set("deviceId", id);

    const limiter = c.env.RATE_LIMITER;
    if (limiter) {
      const { success } = await limiter.limit({ key: id });
      if (!success) return c.json({ error: "cok_istek", message: "hiz siniri asildi" }, 429);
    }
    await next();
  };
}
