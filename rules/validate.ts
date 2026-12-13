import { validateRules } from "./validation";

export { validateRules } from "./validation";

const r = validateRules();
for (const w of r.warnings) console.warn(`UYARI ${w}`);
for (const e of r.errors) console.error(`HATA ${e}`);
console.log(
  `katkı: ${r.counts.additives}, içerik: ${r.counts.ingredients}, toplam: ${r.counts.total}, ` +
    `hata: ${r.errors.length}, uyarı: ${r.warnings.length}`,
);
if (r.errors.length > 0) process.exit(1);
