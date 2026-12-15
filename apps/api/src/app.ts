import { Hono, type Context } from "hono";
import { cors } from "hono/cors";
import type { ZodTypeAny, z } from "zod";
import {
  AnalyzeRequest,
  Barcode,
  ContributionRequest,
  ReportRequest,
  SettingsQuery,
  type VerdictT,
} from "@helal/contracts";
import type { AnalyzeInput, AnalyzeSettings } from "@helal/engine";
import type { Env, Variables } from "./env";
import { accessAuth } from "./access";
import { deviceAuth, registerDevice } from "./devices";
import { fetchOffRaw, OffError } from "./off";
import { submitContribution } from "./consensus";
import { getProduct } from "./products";
import { imprintHtml, operatorFrom, privacyHtml } from "./legal";
import type { Repos } from "./repos";

export interface AppDeps {
  makeRepos: (env: Env) => Repos;
  analyze: (input: AnalyzeInput, settings: AnalyzeSettings) => VerdictT;
  rulesVersion: string;
  engineVersion: string;
  /** Ham OFF getirici; testte sahtesi verilir. */
  fetchOff?: (env: Env, barcode: string) => Promise<unknown>;
  fetch?: typeof fetch;
  now?: () => number;
}

type AppEnv = { Bindings: Env; Variables: Variables };
type Ctx = Context<AppEnv>;

const LEGAL_UPDATED = "15.12.2026";

const err = (error: string, message?: string) => ({ error, ...(message ? { message } : {}) });

async function parseBody<T extends ZodTypeAny>(c: Ctx, schema: T): Promise<z.infer<T> | Response> {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json(err("gecersiz_istek", "gecersiz JSON"), 400);
  }
  const r = schema.safeParse(body);
  if (!r.success) return c.json(err("gecersiz_istek", r.error.issues[0]?.message ?? "gecersiz"), 400);
  return r.data;
}

export function createApp(deps: AppDeps) {
  const now = deps.now ?? (() => Math.floor(Date.now() / 1000));
  const app = new Hono<AppEnv>();
  const repos = (env: Env) => deps.makeRepos(env);

  app.get("/health", (c) => c.json({ ok: true }));

  // Yasal sayfalar (Play mağaza kaydı ve uygulama içi bağlantılar bunları gösterir).
  const notConfigured = (c: Ctx) => c.text("Noch nicht verfügbar / Henüz yayında değil", 503);
  app.get("/privacy", (c) => {
    const o = operatorFrom(c.env);
    return o ? c.html(privacyHtml(o, LEGAL_UPDATED)) : notConfigured(c);
  });
  app.get("/impressum", (c) => {
    const o = operatorFrom(c.env);
    return o ? c.html(imprintHtml(o)) : notConfigured(c);
  });

  app.use("/v1/*", cors({ origin: "*", allowMethods: ["GET", "POST", "OPTIONS"], allowHeaders: ["content-type", "x-device-key"] }));

  app.get("/v1/rules/meta", (c) =>
    c.json({ rulesVersion: deps.rulesVersion, engineVersion: deps.engineVersion }),
  );

  app.post("/v1/devices", async (c) => {
    const deviceKey = await registerDevice(repos(c.env), now());
    return c.json({ deviceKey }, 201);
  });

  const auth = deviceAuth((env) => repos(env));
  app.use("/v1/products/*", auth);
  app.use("/v1/analyze", auth);
  app.use("/v1/contributions", auth);
  app.use("/v1/reports", auth);

  app.get("/v1/products/:barcode", async (c) => {
    const bc = Barcode.safeParse(c.req.param("barcode"));
    if (!bc.success) return c.json(err("gecersiz_barkod", "gecersiz barkod"), 400);
    const q = SettingsQuery.safeParse(c.req.query());
    if (!q.success) return c.json(err("gecersiz_istek", q.error.issues[0]?.message), 400);
    const settings: AnalyzeSettings = { madhab: q.data.madhab, meatPolicy: q.data.meat, strict: q.data.strict };

    const f = deps.fetchOff ?? ((env, b) =>
      fetchOffRaw({ baseUrl: env.OFF_BASE_URL, userAgent: env.OFF_USER_AGENT, fetch: deps.fetch }, b));
    const result = await getProduct(
      {
        repo: repos(c.env),
        fetchOff: (b) => f(c.env, b),
        analyze: deps.analyze,
        now,
      },
      bc.data,
      settings,
    );
    if (!result.found) return c.json(result.body, 404);
    c.header("Cache-Control", `private, max-age=${result.body.source === "provisional" ? 30 : 300}`);
    return c.json(result.body);
  });

  app.post("/v1/analyze", async (c) => {
    const body = await parseBody(c, AnalyzeRequest);
    if (body instanceof Response) return body;
    const verdict = deps.analyze(
      { ingredientsText: body.text, declaredLabels: body.declaredLabels },
      { madhab: body.madhab, meatPolicy: body.meat, strict: body.strict },
    );
    return c.json(verdict);
  });

  app.post("/v1/contributions", async (c) => {
    const body = await parseBody(c, ContributionRequest);
    if (body instanceof Response) return body;
    const r = await submitContribution(repos(c.env), { ...body, deviceId: c.get("deviceId") }, now());
    if (!r.ok) return c.json(err(r.error, r.message), r.error === "cok_fazla_katki" ? 429 : 400);
    const { ok: _ok, ...out } = r;
    return c.json(out, 202);
  });

  app.post("/v1/reports", async (c) => {
    const body = await parseBody(c, ReportRequest);
    if (body instanceof Response) return body;
    const id = await repos(c.env).addReport({ ...body, deviceId: c.get("deviceId"), createdAt: now() });
    return c.json({ id }, 202);
  });

  // ---- Yönetim (Cloudflare Access) ----
  const admin = new Hono<AppEnv>();
  admin.use("*", accessAuth({ fetch: deps.fetch, now: deps.now }));

  const idParam = (c: Ctx): number | null => {
    const n = Number(c.req.param("id"));
    return Number.isInteger(n) && n > 0 ? n : null;
  };

  admin.get("/contributions", async (c) => {
    const s = c.req.query("status") ?? "bekliyor";
    if (!["bekliyor", "onaylandi", "reddedildi"].includes(s)) return c.json(err("gecersiz_istek", "status"), 400);
    return c.json(await repos(c.env).listContributions(s as "bekliyor"));
  });
  admin.post("/contributions/:id/approve", async (c) => {
    const id = idParam(c);
    if (id === null) return c.json(err("gecersiz_istek", "id"), 400);
    const r = await repos(c.env).approveContribution(id, c.get("adminEmail"), now());
    return r ? c.json({ ok: true }) : c.json(err("bulunamadi", "bekleyen katki yok"), 404);
  });
  admin.post("/contributions/:id/reject", async (c) => {
    const id = idParam(c);
    if (id === null) return c.json(err("gecersiz_istek", "id"), 400);
    const ok = await repos(c.env).rejectContribution(id, c.get("adminEmail"), now());
    return ok ? c.json({ ok: true }) : c.json(err("bulunamadi", "bekleyen katki yok"), 404);
  });
  admin.get("/reports", async (c) => {
    const s = c.req.query("status") ?? "acik";
    if (!["acik", "kapali"].includes(s)) return c.json(err("gecersiz_istek", "status"), 400);
    return c.json(await repos(c.env).listReports(s as "acik"));
  });
  admin.post("/reports/:id/close", async (c) => {
    const id = idParam(c);
    if (id === null) return c.json(err("gecersiz_istek", "id"), 400);
    const ok = await repos(c.env).closeReport(id);
    return ok ? c.json({ ok: true }) : c.json(err("bulunamadi", "bildirim yok"), 404);
  });
  app.route("/admin/v1", admin);

  app.notFound((c) => c.json(err("bulunamadi"), 404));
  app.onError((e, c) => {
    if (e instanceof OffError) return c.json(err("kaynak_hatasi", "Open Food Facts su an erisilemiyor"), 502);
    // Yalnız hata türü ve iletisi loglanır; IP/anahtar asla.
    console.error("hata:", e instanceof Error ? e.message : "bilinmeyen");
    return c.json(err("sunucu_hatasi"), 500);
  });

  return app;
}
