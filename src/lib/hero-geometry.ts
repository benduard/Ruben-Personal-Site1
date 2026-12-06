import { site } from "../config/site";
/**
 * Build-time geometry for the hero figure (Figure 1).
 *
 * Everything the prototype (design/hero-prototype-c5.html) computed in the
 * browser with getPointAtLength is computed here instead, so the server HTML
 * already contains the finished picture (no-JS and reduced-motion users see it
 * as is). The client script only animates what is already in the markup.
 */

export type Pt = { x: number; y: number };
export type Cubic = [Pt, Pt, Pt, Pt];
export type Box = [number, number, number, number];

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ paths */

/** Parse an absolute SVG path made of M, C, S, L, H and V commands into cubic segments. */
export function parsePath(d: string): Cubic[] {
  const tokens = d.match(/[A-Za-z]|-?\d*\.?\d+(?:[eE]-?\d+)?/g) ?? [];
  const segs: Cubic[] = [];
  let i = 0;
  let cmd = "";
  let cur: Pt = { x: 0, y: 0 };
  let lastCtrl: Pt | null = null;
  const num = () => {
    const t = tokens[i++];
    const n = Number(t);
    if (t === undefined || Number.isNaN(n)) throw new Error(`hero-geometry: bad path data near token ${i}`);
    return n;
  };
  const pt = (): Pt => ({ x: num(), y: num() });
  while (i < tokens.length) {
    if (/^[A-Za-z]$/.test(tokens[i])) cmd = tokens[i++];
    if (cmd === "M") {
      cur = pt();
      lastCtrl = null;
      cmd = "L"; // implicit lineto after moveto
    } else if (cmd === "C") {
      const c1 = pt(), c2 = pt(), p = pt();
      segs.push([cur, c1, c2, p]);
      lastCtrl = c2;
      cur = p;
    } else if (cmd === "S") {
      const c1: Pt = lastCtrl ? { x: 2 * cur.x - lastCtrl.x, y: 2 * cur.y - lastCtrl.y } : cur;
      const c2 = pt(), p = pt();
      segs.push([cur, c1, c2, p]);
      lastCtrl = c2;
      cur = p;
    } else if (cmd === "L" || cmd === "H" || cmd === "V") {
      const p: Pt = cmd === "L" ? pt() : cmd === "H" ? { x: num(), y: cur.y } : { x: cur.x, y: num() };
      segs.push([cur, cur, p, p]);
      lastCtrl = null;
      cur = p;
    } else {
      throw new Error(`hero-geometry: unsupported path command "${cmd}" (absolute M C S L H V only)`);
    }
  }
  return segs;
}

/** Serialise cubic segments back to an absolute "M … C …" path. */
export function cubicsToD(segs: Cubic[]): string {
  if (!segs.length) return "";
  const f = (p: Pt) => `${r2(p.x)} ${r2(p.y)}`;
  return `M${f(segs[0][0])} ` + segs.map((s) => `C ${f(s[1])} ${f(s[2])} ${f(s[3])}`).join(" ");
}

function bez(s: Cubic, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return { x: a * s[0].x + b * s[1].x + c * s[2].x + d * s[3].x, y: a * s[0].y + b * s[1].y + c * s[2].y + d * s[3].y };
}

/** Arc-length sampler over a path, a build-time stand-in for getTotalLength/getPointAtLength. */
export class PathSampler {
  readonly total: number;
  private pts: Pt[] = [];
  private lens: number[] = [];

  constructor(d: string, samplesPerSegment = 256) {
    const segs = parsePath(d);
    let len = 0;
    let prev: Pt | null = null;
    for (const s of segs) {
      for (let k = prev ? 1 : 0; k <= samplesPerSegment; k++) {
        const p = bez(s, k / samplesPerSegment);
        if (prev) len += Math.hypot(p.x - prev.x, p.y - prev.y);
        this.pts.push(p);
        this.lens.push(len);
        prev = p;
      }
    }
    this.total = len;
  }

  /** Point at a distance along the path (clamped to the path). */
  pointAtLength(l: number): Pt {
    const { pts, lens } = this;
    if (!pts.length) return { x: 0, y: 0 };
    if (!(l > 0)) return pts[0];
    if (l >= this.total) return pts[pts.length - 1];
    let lo = 0, hi = lens.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (lens[mid] < l) lo = mid;
      else hi = mid;
    }
    const span = lens[hi] - lens[lo] || 1;
    const t = (l - lens[lo]) / span;
    return { x: pts[lo].x + (pts[hi].x - pts[lo].x) * t, y: pts[lo].y + (pts[hi].y - pts[lo].y) * t };
  }

  pointAtFraction(f: number): Pt {
    return this.pointAtLength(this.total * f);
  }

  /** Fraction (0..1) of the path length closest to a point, on an n-step grid. */
  nearestFraction(p: Pt, n = 600): number {
    let best = Infinity, frac = 0;
    for (let i = 0; i <= n; i++) {
      const q = this.pointAtFraction(i / n);
      const dist = Math.hypot(q.x - p.x, q.y - p.y);
      if (dist < best) {
        best = dist;
        frac = i / n;
      }
    }
    return frac;
  }
}

/** Closest approach of two paths (their intersection, if they cross). */
export function intersection(a: PathSampler, b: PathSampler, n = 150): Pt {
  let best = { g: Infinity, x: 0, y: 0 };
  for (let i = 0; i <= n; i++) {
    const p = a.pointAtFraction(i / n);
    for (let j = 0; j <= n; j++) {
      const q = b.pointAtFraction(j / n);
      const g = Math.hypot(p.x - q.x, p.y - q.y);
      if (g < best.g) best = { g, x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
    }
  }
  return { x: r2(best.x), y: r2(best.y) };
}

/** Park-Miller RNG, seeded exactly like the prototype. */
export function seededRandom(seed = 11): () => number {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/* -------------------------------------------------------------- the story */

const ed = site.education;
const listOf = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export const STORY: [string, string][] = [
  ["Learning how markets decide", `${ed.degree} at ${ed.school}`],
  ["Putting models to work", `Minor in ${ed.minor}`],
  ["Building a company on it", `Founded ${site.company.name}: lead generation and follow-up automations for local businesses`],
  ["Tools I use every day", "A GoHighLevel lead scraper, a trading backtester and the automations behind Northstar"],
  ["Next, your team", `Graduating ${ed.graduation}. Open to internships in ${listOf(site.lookingFor)}`],
];
export const GRAD_LABEL = `Graduating ${ed.graduation}`;

export const INTRO_STATE: [string, string] = ["Follow the line", "Five chapters, one scroll"];

/** Short chapter names shown on the crosshair's x-axis label. */
export const CHAPTER_NAMES = ["01 · Economics", "02 · AI", "03 · Northstar", "04 · Built", "05 · Next"];

/** Camera boxes [x, y, w, h], one per stop, then the overview. */
export const BOXES: Box[] = [
  [40, 600, 520, 400],
  [230, 250, 600, 460],
  [640, 540, 660, 490],
  [1060, 250, 540, 415],
  [1080, 30, 520, 400],
  [0, 0, 1600, 1000],
];

/** Seconds one lead dot takes to travel from its source to Booked. */
export const LEAD_LOOP = 3.4;

export const FULL_VIEW: Box = [0, 0, 1600, 1000];

/** Text scale custom properties for a camera width (as in the prototype). */
export function camScale(w: number): { k: number; k2: number } {
  const k = w / 560;
  return { k, k2: Math.pow(k, 0.75) };
}

const TRAIL_SRC = "M80 900 C 150 880 170 800 200 780 S 420 560 520 520 S 800 720 900 700 S 1100 400 1180 360 S 1340 230 1400 200";

export type StopLabel = { text: string; x: number; y: number; anchor: "start" | "end" };

export type HeroGeometry = ReturnType<typeof compute>;

let cache: HeroGeometry | null = null;

/** All geometry for the figure, computed once. */
export function buildHeroGeometry(): HeroGeometry {
  if (!cache) cache = compute();
  return cache;
}

function compute() {
  /* grid */
  const gridV: number[] = [];
  for (let x = 60; x <= 1580; x += 80) gridV.push(x);
  const gridH: number[] = [];
  for (let y = 40; y <= 960; y += 80) gridH.push(y);

  /* trail */
  const trailD = cubicsToD(parsePath(TRAIL_SRC));
  const trail = new PathSampler(trailD);
  const stopPts: Pt[] = [
    { x: 200, y: 780 },
    { x: 520, y: 520 },
    { x: 900, y: 700 },
    { x: 1180, y: 360 },
    { x: 1400, y: 200 },
  ];
  const frac = stopPts.map((p) => trail.nearestFraction(p, 600));
  const end = trail.pointAtFraction(1);
  const areaD = `${trailD} L1400 960 L80 960 Z`;
  const stopLabels: StopLabel[] = [
    { text: "B.S. Economics", x: 90, y: 752, anchor: "start" },
    { text: "AI for Business", x: 548, y: 500, anchor: "start" },
    { text: "Northstar", x: 918, y: 742, anchor: "start" },
    { text: "Built", x: 1160, y: 334, anchor: "end" },
    { text: "Open to internships", x: 1380, y: 172, anchor: "end" },
  ];

  /* V1 supply and demand */
  const demD = "M262 832 C 330 900 380 930 452 940";
  const supD = "M262 942 C 340 930 400 880 452 830";
  const eq = intersection(new PathSampler(demD), new PathSampler(supD), 150);
  const eqGuideD = `M${eq.x} ${eq.y} V950 M${eq.x} ${eq.y} H240`;

  /* V2 network grown from the equilibrium point */
  const layers: [number, number[]][] = [
    [310, [330, 380, 430]],
    [395, [310, 355, 400, 445]],
    [475, [350, 410]],
  ];
  const linkD = `M${eq.x} ${eq.y} C ${eq.x} 640 300 560 310 430`;
  const netEdges: string[] = [];
  for (let l = 0; l < layers.length - 1; l++)
    for (const y1 of layers[l][1]) for (const y2 of layers[l + 1][1]) netEdges.push(`M${layers[l][0]} ${y1} L${layers[l + 1][0]} ${y2}`);
  const netNodes = layers.flatMap(([x, ys], l) => ys.map((y) => ({ x, y, accent: l === 2 })));

  /* V3 Northstar lead flow */
  const sources: { name: string; y: number }[] = [
    { name: "Maps", y: 775 },
    { name: "Forms", y: 840 },
    { name: "Referrals", y: 905 },
  ];
  const flowPaths = sources.map(({ y }) => `M780 ${y} C 840 ${y} 840 840 900 840 H1100`);
  const stages = [
    { name: "Capture", x: 900 },
    { name: "Follow-up", x: 1000 },
    { name: "Booked", x: 1100 },
  ];
  /* Lead dots: two per source path. Static positions = where the loop would
     put them a little after it starts, so the finished picture shows live flow. */
  const LOOP = LEAD_LOOP;
  const leadDots = sources.flatMap((_, i) => {
    const s = new PathSampler(flowPaths[i], 64);
    return [0, 1].map((k) => {
      const delay = i * 0.8 + k * 1.7;
      const v = ((((5 - delay) % LOOP) + LOOP) % LOOP) / LOOP;
      const p = s.pointAtFraction(v);
      return { path: i, delay, x: r1(p.x), y: r1(p.y) };
    });
  });

  /* V4 things built: backtest (price + equity), pins, automations graph, film */
  const rnd = seededRandom(11);
  let y = 480;
  const pricePts: string[] = [];
  for (let i = 0; i <= 28; i++) {
    y += (rnd() - 0.55) * 16;
    y = Math.max(415, Math.min(500, y));
    pricePts.push(`${1230 + i * 6} ${y.toFixed(1)}`);
  }
  let e = 495;
  const equityPts: string[] = [];
  for (let i = 0; i <= 28; i++) {
    e -= rnd() * 3.2;
    equityPts.push(`${1230 + i * 6} ${e.toFixed(1)}`);
  }
  const priceD = "M" + pricePts.join(" L");
  const equityD = "M" + equityPts.join(" L");
  const pins: Pt[] = [
    [1450, 430], [1490, 415], [1520, 455], [1470, 470], [1545, 425], [1505, 490], [1440, 495], [1560, 470],
  ].map(([x, y]) => ({ x, y }));
  const agNodes: Pt[] = [
    [1260, 580], [1310, 555], [1310, 610], [1365, 580], [1410, 560], [1410, 605],
  ].map(([x, y]) => ({ x, y }));
  const agEdges = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5]].map(
    ([a, b]) => `M${agNodes[a].x} ${agNodes[a].y} L${agNodes[b].x} ${agNodes[b].y}`,
  );
  const sprockets = Array.from({ length: 7 }, (_, i) => r2(1455 + i * 15.5));

  return {
    gridV,
    gridH,
    trailD,
    trailLength: trail.total,
    areaD,
    end,
    stopPts,
    frac,
    stopLabels,
    demD,
    supD,
    eq,
    eqGuideD,
    linkD,
    netEdges,
    netNodes,
    sources,
    flowPaths,
    stages,
    leadDots,
    loop: LOOP,
    priceD,
    equityD,
    pins,
    agNodes,
    agEdges,
    sprockets,
  };
}
