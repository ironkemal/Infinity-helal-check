import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import type { Env } from "../src/env";
import { fakeAnalyze, fakeRepos } from "./helpers";

const { repos } = fakeRepos();
const app = createApp({ makeRepos: () => repos, analyze: fakeAnalyze, rulesVersion: "r", engineVersion: "e" });
const base = { DB: {} as any, OFF_BASE_URL: "", OFF_USER_AGENT: "", ACCESS_TEAM_DOMAIN: "", ACCESS_AUD: "" };

describe("yasal sayfalar", () => {
  it("işletmeci bilgisi yoksa 503 (yer tutucu asla yayımlanmaz)", async () => {
    for (const p of ["/privacy", "/impressum"]) {
      expect((await app.request(p, {}, base as Env)).status).toBe(503);
    }
  });
  it("bilgi varsa TR+DE HTML, kaçışlı", async () => {
    const env = { ...base, OPERATOR_NAME: "Ali <Test>", OPERATOR_ADDRESS: "Str. 1 | 12345 Berlin", OPERATOR_EMAIL: "a@b.de" } as Env;
    const res = await app.request("/privacy", {}, env);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const html = await res.text();
    expect(html).toContain("Datenschutzerklärung");
    expect(html).toContain("Gizlilik politikası");
    expect(html).toContain("Ali &lt;Test&gt;");
    expect(html).toContain("Str. 1<br>12345 Berlin");
    const imp = await (await app.request("/impressum", {}, env)).text();
    expect(imp).toContain("§ 5 DDG");
  });
});
