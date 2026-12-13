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
    addContribution: async (c) => state.contributions.push(c),
    addReport: async (r) => state.reports.push(r),
    listContributions: async () => [],
    approveContribution: async () => null,
    rejectContribution: async () => false,
    listReports: async () => [],
    closeReport: async () => false,
  };
  return { repos, state };
}
