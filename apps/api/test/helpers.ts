import type { VerdictT } from "@helal/contracts";
import type { AnalyzeInput, AnalyzeSettings } from "@helal/engine";
import type { OffCacheRow, ProductRow } from "../src/products";
import type { Repos } from "../src/repos";

export const settings: AnalyzeSettings = { madhab: "hanefi", meatPolicy: "supheli", strict: false };

export function fakeAnalyze(input: AnalyzeInput, _s: AnalyzeSettings): VerdictT {
  const text = (input.ingredientsText ?? "").toLowerCase();
  const has = text || (input.additivesTags?.length ?? 0) > 0 || (input.labelsTags?.length ?? 0) > 0;
  return {
    status: !has ? "veri_yok" : text.includes("schwein") ? "haram" : "temiz_gorunuyor",
    findings: [],
    certificate: { signal: "yok" },
    rulesVersion: "test",
    engineVersion: "test",
  };
}

export function fakeRepos(init: { product?: ProductRow; off?: OffCacheRow } = {}) {
  const state = {
    products: new Map<string, ProductRow>(),
    off: new Map<string, OffCacheRow>(),
    devices: [] as { id: string; keyHash: string; createdAt: number; blocked: boolean }[],
    contributions: [] as any[],
    reports: [] as any[],
    offWrites: 0,
  };
  if (init.product) state.products.set(init.product.barcode, init.product);
  if (init.off) state.off.set(init.off.barcode, init.off);
  const repos: Repos = {
    getProduct: async (b) => state.products.get(b) ?? null,
    getOffCache: async (b) => state.off.get(b) ?? null,
    putOffCache: async (r) => {
      state.offWrites++;
      state.off.set(r.barcode, r);
    },
    createDevice: async (d) => void state.devices.push({ ...d, blocked: false }),
    findDeviceByHash: async (h) => state.devices.find((d) => d.keyHash === h) ?? null,
    addContribution: async (c) => {
      const id = state.contributions.length + 1;
      state.contributions.push({ ...c, id, status: "bekliyor" });
      return id;
    },
    listPendingContributions: async (b) =>
      state.contributions.filter((c) => c.barcode === b && c.status === "bekliyor"),
    countDeviceContributionsSince: async (b, d, since) =>
      state.contributions.filter((c) => c.barcode === b && c.deviceId === d && c.createdAt >= since).length,
    acceptConsensus: async (a) => {
      const cur = state.products.get(a.barcode);
      if (cur?.source === "admin") return;
      state.products.set(a.barcode, {
        barcode: a.barcode, name: a.name, brand: a.brand, ingredientsText: a.ingredientsText,
        lang: a.lang, source: "community", verifiedBy: a.verifiedBy, updatedAt: a.now,
      });
      for (const c of state.contributions) if (a.contributionIds.includes(c.id)) c.status = "onaylandi";
    },
    addReport: async (r) => state.reports.push(r),
    listContributions: async () => [],
    approveContribution: async () => null,
    rejectContribution: async () => false,
    listReports: async () => [],
    closeReport: async () => false,
  };
  return { repos, state };
}
