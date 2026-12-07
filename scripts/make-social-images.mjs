// Renders public/og.png (1200x630 link preview) and public/apple-touch-icon.png (180x180)
// with the site's own fonts and colours. Run: node scripts/make-social-images.mjs
import { chromium } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

const root = path.resolve(import.meta.dirname, "..");
const font = (pkg, file) => "data:font/woff2;base64," + fs.readFileSync(path.join(root, "node_modules/@fontsource", pkg, "files", file)).toString("base64");
const faces = `
@font-face { font-family: "Instrument Serif"; src: url(${font("instrument-serif", "instrument-serif-latin-400-normal.woff2")}); }
@font-face { font-family: "IBM Plex Sans"; src: url(${font("ibm-plex-sans", "ibm-plex-sans-latin-400-normal.woff2")}); }
@font-face { font-family: "IBM Plex Mono"; src: url(${font("ibm-plex-mono", "ibm-plex-mono-latin-400-normal.woff2")}); }
* { margin: 0; box-sizing: border-box; }
body { background: #141415; color: #ededed; }`;

// A rising line with a few points, like the hero's Figure 1
const pts = [[700, 480], [770, 462], [830, 470], [900, 390], [970, 402], [1030, 318], [1090, 330], [1150, 230], [1200, 200]];
const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
const dots = pts.slice(1, -1).filter((_, i) => i % 2 === 0).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#141415" stroke="#cc6474" stroke-width="2"/>`).join("");

const og = `<!doctype html><html><head><style>${faces}
.card { width: 1200px; height: 630px; position: relative; overflow: hidden; padding: 72px 80px; }
svg { position: absolute; inset: 0; }
.label { font: 22px "IBM Plex Mono"; color: #85858b; }
h1 { font: 400 124px/0.98 "Instrument Serif"; letter-spacing: -0.02em; margin-top: 28px; }
p { font: 30px/1.35 "IBM Plex Sans"; color: #a1a1a6; margin-top: 28px; max-width: 600px; }
.foot { position: absolute; left: 80px; right: 80px; bottom: 60px; display: flex; justify-content: space-between; font: 22px "IBM Plex Mono"; color: #85858b; }
.foot b { font-weight: 400; color: #ededed; }
</style></head><body><div class="card">
<svg width="1200" height="630" viewBox="0 0 1200 630">
  <g stroke="rgba(237,237,237,0.06)" stroke-width="1">${[150, 270, 390, 510].filter(() => false).map((y) => `<line x1="0" x2="1200" y1="${y}" y2="${y}"/>`).join("")}</g>
  <path d="${line}" fill="none" stroke="#cc6474" stroke-width="2.5" opacity="0.9"/>${dots}
</svg>
<div style="position:relative">
  <div class="label">Figure 1. Source: own work</div>
  <h1>Ruben<br>Valderrama</h1>
  <p>Economics at Texas A&amp;M. I build lead generation and follow-up automations.</p>
</div>
<div class="foot"><b>rubenvalderrama.com</b><span>Founder, Northstar Client Acquisitions</span></div>
</div></body></html>`;

const icon = `<!doctype html><html><head><style>${faces}
.i { width: 180px; height: 180px; display: grid; place-items: center; font: 400 92px/1 "Instrument Serif"; padding-top: 10px; }
</style></head><body><div class="i">RV</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const [html, out, w, h] of [[og, "og.png", 1200, 630], [icon, "apple-touch-icon.png", 180, 180]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, "public", out), clip: { x: 0, y: 0, width: w, height: h } });
  console.log("wrote public/" + out);
}
await browser.close();
