import {
  AnalyzeRequest,
  ContributionRequest,
  ContributionResponse,
  DEVICE_HEADER,
  DeviceResponse,
  NotFoundResponse,
  ProductResponse,
  ReportRequest,
  Verdict,
  type VerdictT,
} from "@helal/contracts";
import type { ApiSettings } from "../lib/settings";
import type { DeclaredLabel } from "../lib/localAnalyze";
import type { ResultData } from "../lib/cache";

export type ApiErrorKind = "offline" | "not_found" | "rate_limited" | "server";

export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message?: string,
    public readonly status?: number,
  ) {
    super(message ?? kind);
    this.name = "ApiError";
  }
}

export interface DeviceKeyStore {
  get(): Promise<string | null>;
  set(key: string): Promise<void>;
  clear?(): Promise<void>;
}

export interface ClientOptions {
  baseUrl: string;
  deviceKeyStore: DeviceKeyStore;
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export const DEFAULT_TIMEOUT_MS = 8000;

export function settingsQuery(s: ApiSettings): string {
  const p = new URLSearchParams({ madhab: s.madhab, meat: s.meatPolicy, strict: s.strict ? "1" : "0" });
  return p.toString();
}

export function createApiClient(opts: ClientOptions) {
  const doFetch = opts.fetch ?? fetch;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const base = opts.baseUrl.replace(/\/+$/, "");
  let registering: Promise<string> | null = null;

  async function rawRequest(path: string, init: RequestInit = {}, deviceKey?: string): Promise<Response> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const headers: Record<string, string> = { accept: "application/json" };
      if (init.body) headers["content-type"] = "application/json";
      if (deviceKey) headers[DEVICE_HEADER] = deviceKey;
      return await doFetch(`${base}${path}`, { ...init, headers, signal: ctrl.signal });
    } catch {
      // Ağ hatası, DNS, zaman aşımı: hepsi "çevrimdışı".
      throw new ApiError("offline");
    } finally {
      clearTimeout(timer);
    }
  }

  async function readJson(res: Response): Promise<unknown> {
    try {
      return await res.json();
    } catch {
      return undefined;
    }
  }

  async function registerDevice(): Promise<string> {
    const res = await rawRequest("/v1/devices", { method: "POST", body: "{}" });
    if (res.status === 429) throw new ApiError("rate_limited", undefined, 429);
    if (!res.ok) throw new ApiError("server", `devices ${res.status}`, res.status);
    const parsed = DeviceResponse.safeParse(await readJson(res));
    if (!parsed.success) throw new ApiError("server", "invalid device response", res.status);
    await opts.deviceKeyStore.set(parsed.data.deviceKey);
    return parsed.data.deviceKey;
  }

  async function ensureDeviceKey(): Promise<string> {
    const existing = await opts.deviceKeyStore.get();
    if (existing) return existing;
    registering ??= registerDevice().finally(() => {
      registering = null;
    });
    return registering;
  }

  /** İstek gönderir; 401/403'te anahtarı yenileyip bir kez tekrar dener. */
  async function request(path: string, init: RequestInit = {}): Promise<Response> {
    let key = await ensureDeviceKey();
    let res = await rawRequest(path, init, key);
    if (res.status === 401 || res.status === 403) {
      await opts.deviceKeyStore.clear?.();
      key = await ensureDeviceKey();
      res = await rawRequest(path, init, key);
    }
    return res;
  }

  function failFor(res: Response): ApiError {
    if (res.status === 404) return new ApiError("not_found", undefined, 404);
    if (res.status === 429) return new ApiError("rate_limited", undefined, 429);
    return new ApiError("server", `HTTP ${res.status}`, res.status);
  }

  async function parseOrThrow<T>(
    res: Response,
    schema: { safeParse(v: unknown): { success: true; data: T } | { success: false } },
  ): Promise<T> {
    const parsed = schema.safeParse(await readJson(res));
    if (!parsed.success) throw new ApiError("server", "invalid response", res.status);
    return parsed.data;
  }

  return {
    ensureDeviceKey,

    /** 404 + gövde (veri yok, katkı yapılabilir) normal sonuçtur; ağ/sunucu sorunları ApiError fırlatır. */
    async getProduct(barcode: string, settings: ApiSettings): Promise<ResultData> {
      const res = await request(`/v1/products/${encodeURIComponent(barcode)}?${settingsQuery(settings)}`);
      if (res.status === 404) {
        const parsed = NotFoundResponse.safeParse(await readJson(res));
        if (parsed.success) return { kind: "not_found", data: parsed.data };
        throw new ApiError("not_found", undefined, 404);
      }
      if (!res.ok) throw failFor(res);
      return { kind: "found", product: await parseOrThrow(res, ProductResponse) };
    },

    async analyze(text: string, settings: ApiSettings, barcode?: string, declared?: DeclaredLabel): Promise<VerdictT> {
      const body = AnalyzeRequest.parse({
        text,
        barcode,
        madhab: settings.madhab,
        meat: settings.meatPolicy,
        strict: settings.strict,
        ...(declared && declared !== "none" ? { declaredLabels: [declared] } : {}),
      });
      const res = await request("/v1/analyze", { method: "POST", body: JSON.stringify(body) });
      if (!res.ok) throw failFor(res);
      return parseOrThrow(res, Verdict);
    },

    async contribute(input: ContributionRequest): Promise<ContributionResponse> {
      const body = ContributionRequest.parse(input);
      const res = await request("/v1/contributions", { method: "POST", body: JSON.stringify(body) });
      if (!res.ok) throw failFor(res);
      // Eski sunucular yalnız { id } döner; gövde okunamazsa "bekliyor" varsay.
      const parsed = ContributionResponse.safeParse(await res.json().catch(() => null));
      return parsed.success ? parsed.data : { id: 0, status: "bekliyor" };
    },

    async report(input: ReportRequest): Promise<void> {
      const body = ReportRequest.parse(input);
      const res = await request("/v1/reports", { method: "POST", body: JSON.stringify(body) });
      if (!res.ok) throw failFor(res);
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
