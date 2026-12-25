/* Figure 1: a small model that learns from points and forecasts what comes next.
   Shared by Hero.astro (server render, the finished picture) and src/scripts/hero.ts (live).
   Plot coordinates are SVG user units in a 640 x 380 viewBox. Values are unitless (0 low, 1 high). */

export type P = { x: number; v: number };

export const VB = { w: 640, h: 380 };
export const PLOT = { l: 48, r: 616, t: 24, b: 316 };
export const X_NOW = 448; // data lives left of "now"; the model forecasts to the right
export const X_END = 600; // forecast horizon, where the page's line picks up

/* Chapter ticks along the time axis, built from site.ts by the caller */
export const TICK_X = [104, 208, 312, 404, 524];

/* Seed points: an illustrative rising series. Not a measurement of anything. */
export const SEED: P[] = [
  [64, 0.14], [96, 0.1], [130, 0.22], [162, 0.2], [196, 0.31], [232, 0.27],
  [266, 0.39], [300, 0.44], [338, 0.41], [372, 0.55], [410, 0.58], [436, 0.66],
].map(([x, v]) => ({ x, v }));

const T = (x: number) => (x - PLOT.l) / (PLOT.r - PLOT.l);
export const Y = (v: number) => PLOT.b - Math.max(-0.04, Math.min(1.08, v)) * (PLOT.b - PLOT.t);
export const V = (y: number) => (PLOT.b - y) / (PLOT.b - PLOT.t);

export type Model = { c: [number, number, number]; sd: number; n: number; slope: number };

/** Quadratic least squares with a little ridge on the curve term, so a few points never explode it. */
export function fit(pts: P[]): Model {
  const n = pts.length;
  const S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const b = [0, 0, 0];
  for (const p of pts) {
    const t = T(p.x), f = [1, t, t * t];
    for (let i = 0; i < 3; i++) {
      b[i] += f[i] * p.v;
      for (let j = 0; j < 3; j++) S[i][j] += f[i] * f[j];
    }
  }
  S[1][1] += 1e-4;
  S[2][2] += n < 4 ? 1e3 : 0.08; // under four points, stay a straight line
  const c = solve(S, b) as [number, number, number];
  let sse = 0;
  for (const p of pts) { const t = T(p.x); sse += (p.v - (c[0] + c[1] * t + c[2] * t * t)) ** 2; }
  const sd = Math.max(0.035, Math.sqrt(sse / Math.max(1, n - 3)));
  const tn = T(X_NOW);
  return { c, sd, n, slope: c[1] + 2 * c[2] * tn };
}

function solve(A: number[][], b: number[]) {
  const m = A.map((r, i) => [...r, b[i]]);
  for (let i = 0; i < 3; i++) {
    let p = i;
    for (let r = i + 1; r < 3; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    [m[i], m[p]] = [m[p], m[i]];
    const d = m[i][i] || 1e-9;
    for (let r = 0; r < 3; r++) {
      if (r === i) continue;
      const k = m[r][i] / d;
      for (let c = i; c < 4; c++) m[r][c] -= k * m[i][c];
    }
  }
  return m.map((r, i) => r[3] / (r[i] || 1e-9));
}

export const at = (m: Model, x: number) => { const t = T(x); return m.c[0] + m.c[1] * t + m.c[2] * t * t; };

/** Sampled y values of the fit from PLOT.l to X_END, every STEP units. Tweening these is how the curve morphs. */
export const STEP = 8;
export const XS = Array.from({ length: Math.round((X_END - PLOT.l) / STEP) + 1 }, (_, i) => PLOT.l + i * STEP);
export const curve = (m: Model) => XS.map((x) => Y(at(m, x)));
export const spread = (m: Model) =>
  XS.map((x) => (x <= X_NOW ? 0 : Math.min(0.22, m.sd) * (1 + 1.8 * ((x - X_NOW) / (X_END - X_NOW)))) * (PLOT.b - PLOT.t));

const f1 = (n: number) => n.toFixed(1);
/** Path strings for the past fit, the forecast, and the forecast band, from sampled ys and band half-widths. */
export function paths(ys: number[], hw: number[]) {
  const iNow = XS.findIndex((x) => x >= X_NOW);
  const line = (a: number, b: number) => XS.slice(a, b + 1).map((x, k) => `${k ? "L" : "M"}${x} ${f1(ys[a + k])}`).join(" ");
  const up = XS.slice(iNow).map((x, k) => `${k ? "L" : "M"}${x} ${f1(ys[iNow + k] - hw[iNow + k])}`).join(" ");
  const dn = XS.slice(iNow).map((x, k) => [x, ys[iNow + k] + hw[iNow + k]] as const).reverse().map(([x, y]) => `L${x} ${f1(y)}`).join(" ");
  return { past: line(0, iNow), future: line(iNow, XS.length - 1), band: `${up} ${dn} Z`, end: { x: XS[XS.length - 1], y: ys[ys.length - 1] } };
}

export const trendWord = (m: Model) => (m.slope > 0.12 ? "rising" : m.slope < -0.12 ? "falling" : "flat");
