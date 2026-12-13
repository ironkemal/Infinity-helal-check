// Generates assets/icon.png, adaptive-icon.png, splash-icon.png (Halal seal + check).
// Usage: node scripts/make-icons.mjs [previewPath]   (needs playwright + network for fonts on first run)
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(require("node:child_process").execSync("npm root -g").toString().trim() + "/playwright")); }
const here = path.dirname(fileURLToPath(import.meta.url));
const assets = path.resolve(here, "../assets");
const fontDir = process.env.FONT_DIR || path.join(os.tmpdir(), "helal-icon-fonts");
const FONT_URL = "https://fonts.gstatic.com/s/reemkufi/v28/2sDPZGJLip7W2J7v7wQZZE1I0yCmYzzQtgFgEGE.ttf";
const fontFile = path.join(fontDir, "reem.ttf");
fs.mkdirSync(fontDir, { recursive: true });
if (!fs.existsSync(fontFile)) fs.writeFileSync(fontFile, Buffer.from(await (await fetch(FONT_URL)).arrayBuffer()));
const fontB64 = fs.readFileSync(fontFile).toString("base64");

const G1 = "#34C759", G2 = "#0B8A3E";

// Seal centered at (512,512), outer radius R. Word + check badge scale with R.
function seal(R, { fill = "#fff", ink = G2, badgeFill = G2, shadow = true } = {}) {
  const sc = [];
  const n = 24, rr = R * 0.97;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI;
    sc.push(`<circle cx="${512 + rr * Math.cos(a) * 0.955}" cy="${512 + rr * Math.sin(a) * 0.955}" r="${R * 0.085}"/>`);
  }
  const bx = 512 + R * 0.70, by = 512 + R * 0.70, br = R * 0.27;
  return `
  <g ${shadow ? 'filter="url(#sh)"' : ""}>
    <g fill="${fill}">${sc.join("")}<circle cx="512" cy="512" r="${R * 0.93}"/></g>
  </g>
  <circle cx="512" cy="512" r="${R * 0.80}" fill="none" stroke="${ink}" stroke-width="${R * 0.022}" opacity=".9"/>
  <circle cx="512" cy="512" r="${R * 0.745}" fill="none" stroke="${ink}" stroke-width="${R * 0.008}" opacity=".6"/>
  <text x="512" y="${512 + R * 0.02}" text-anchor="middle" dominant-baseline="central" font-family="RK" font-weight="700"
        font-size="${R * 0.80}" fill="${ink}" direction="rtl">حلال</text>
  <g filter="url(#sh)">
    <circle cx="${bx}" cy="${by}" r="${br * 1.16}" fill="#fff"/>
    <circle cx="${bx}" cy="${by}" r="${br}" fill="url(#g)"/>
    <path d="M${bx - br * .42} ${by + br * .02} L${bx - br * .1} ${by + br * .34} L${bx + br * .46} ${by - br * .32}"
      fill="none" stroke="#fff" stroke-width="${br * .27}" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

const defs = `<defs>
 <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${G1}"/><stop offset="1" stop-color="${G2}"/></linearGradient>
 <linearGradient id="gl" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="14" flood-color="#04401c" flood-opacity=".28"/></filter>
</defs>`;

const svgs = {
  // seal outer diameter ~ 800 -> fills nicely
  "icon.png": `<rect width="1024" height="1024" fill="url(#g)"/><rect width="1024" height="1024" fill="url(#gl)"/>${seal(380)}`,
  // safe zone: whole emblem (incl. badge) inside ~634px circle => R ~ 235
  "adaptive-icon.png": seal(248),
  // green disc w/ white emblem on transparent, works on light and dark splash bg
  "splash-icon.png": `<circle cx="512" cy="512" r="470" fill="url(#g)"/><circle cx="512" cy="512" r="470" fill="url(#gl)"/>${seal(300, { shadow: true })}`,
};

const page = (body, px) => `<html><head><style>@font-face{font-family:RK;font-weight:700;src:url(data:font/ttf;base64,${fontB64})}
html,body{margin:0;background:transparent}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 1024 1024">${defs}${body}</svg></body></html>`;

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1024, height: 1024 } });
const p = await ctx.newPage();
for (const [name, body] of Object.entries(svgs)) {
  await p.setContent(page(body, 1024));
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.join(assets, name), omitBackground: true, clip: { x: 0, y: 0, width: 1024, height: 1024 } });
  console.log("wrote", name);
}

// Preview sheet
const preview = process.argv[2];
if (preview) {
  const b64 = (n) => "data:image/png;base64," + fs.readFileSync(path.join(assets, n)).toString("base64");
  const html = `<body style="margin:0;background:#ddd;font:14px sans-serif"><div style="display:flex;gap:24px;align-items:flex-end;padding:24px">
  <img src="${b64("icon.png")}" width=512 style="border-radius:112px">
  <img src="${b64("icon.png")}" width=96 style="border-radius:21px"><img src="${b64("icon.png")}" width=48 style="border-radius:11px">
  <div style="width:288px;height:288px;border-radius:50%;background:#1E9E4F;overflow:hidden"><img src="${b64("adaptive-icon.png")}" width=288></div>
  <div style="width:160px;height:160px;border-radius:50%;background:#000"><img src="${b64("splash-icon.png")}" width=160></div></div></body>`;
  const pp = await ctx.newPage();
  await pp.setViewportSize({ width: 1300, height: 580 });
  await pp.setContent(html);
  await pp.screenshot({ path: preview });
}
await browser.close();
