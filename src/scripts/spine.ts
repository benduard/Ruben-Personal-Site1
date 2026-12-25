/* The spine: the hero's forecast carried on down the whole home page.
   It leaves the end of Figure 1's forecast (#h-dot), runs down the right margin past the figure,
   sweeps across into the chart band, then bends in wide S-curves through the key point
   of each figure. On phones it runs down the left gutter with small bends.
   Scroll draws it. Each figure builds piece by piece as the line approaches it, scrubbed
   by scroll, while its plot settles from a close-up to the full view (the hero's old camera).
   A chapter index in the margin rolls to the section the line is in.
   No library. Reduced motion: everything drawn in full at once. */

type Pt = { x: number; y: number };

const html = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const desk = matchMedia("(min-width: 64rem)");
const NS = "http://www.w3.org/2000/svg";

const paper = document.getElementById("paper");
const hero = document.getElementById("hero");
const heroSvg = document.getElementById("w") as SVGSVGElement | null;

if (paper && hero && heroSvg) init(paper, hero, heroSvg);

function init(paper: HTMLElement, hero: HTMLElement, heroSvg: SVGSVGElement) {
  html.classList.add("spine");

  const svg = document.createElementNS(NS, "svg");
  svg.id = "spine";
  svg.setAttribute("aria-hidden", "true");
  const ghost = document.createElementNS(NS, "path");
  ghost.setAttribute("class", "sp-ghost");
  const ink = document.createElementNS(NS, "path");
  ink.setAttribute("class", "sp-ink");
  const stops = document.createElementNS(NS, "g");
  const head = document.createElementNS(NS, "circle");
  head.setAttribute("class", "sp-head idle");
  head.setAttribute("r", "5");
  svg.append(ghost, ink, stops, head);
  paper.prepend(svg);

  const sections = Array.from(paper.querySelectorAll<HTMLElement>(".ch"));
  let samples: Pt[] = [];
  let headPt: Pt = { x: 0, y: -1 };
  let heroEnd = 0;
  let lens: number[] = [];
  let L = 0, drawn = 0, target = 0;
  let anchorL: { l: number; el: SVGCircleElement }[] = [];
  let secTops: { el: HTMLElement; y: number }[] = [];
  let secBounds: { el: HTMLElement; top: number; bottom: number }[] = [];
  /* Figures and text the cursor readout must not cover, relative to #paper */
  let obstacles: { l: number; r: number; t: number; b: number }[] = [];

  const rel = (r: DOMRect, base: DOMRect) => ({ x: r.left - base.left, y: r.top - base.top });

  /* Where the forecast ends in Figure 1, and the space the line must keep clear of on its way down */
  function heroOrigin(base: DOMRect) {
    const dot = heroSvg.querySelector("#h-dot")!.getBoundingClientRect();
    const fig = hero.querySelector("figure") as HTMLElement;
    const figR = fig.getBoundingClientRect();
    return {
      dot: { x: dot.left + dot.width / 2 - base.left, y: dot.top + dot.height / 2 - base.top },
      figRight: figR.right - base.left,
      capBottom: figR.bottom - base.top,
    };
  }

  /* ---------- Figures: built piece by piece, scrubbed by the line ---------- */
  type Part = { el: SVGElement; kind: "stroke" | "pop" | "fade" };
  type Scene = { sec: HTMLElement; svg: SVGSVGElement; parts: Part[]; leads: { el: SVGCircleElement; route: SVGPathElement; L: number; k: number }[]; from: number; to: number; p: number };
  const scenes: Scene[] = sections.flatMap((sec) => {
    const fsvg = sec.querySelector<SVGSVGElement>(".fig .plot svg");
    if (!fsvg) return [];
    const parts: Part[] = Array.from(fsvg.querySelectorAll<SVGElement>("path, circle, rect, text"))
      .filter((el) => !el.matches(".route, .lead"))
      .map((el) => ({ el, kind: el.hasAttribute("pathLength") ? "stroke" : el.tagName === "circle" ? "pop" : "fade" }));
    const routes = Array.from(fsvg.querySelectorAll<SVGPathElement>(".route"));
    const leads = Array.from(fsvg.querySelectorAll<SVGCircleElement>(".lead")).map((el, k) => {
      const route = routes[Number(el.dataset.route) || 0];
      return { el, route, L: route ? route.getTotalLength() : 0, k };
    }).filter((l) => l.route);
    const pt = sec.querySelector<HTMLElement>(".pt");
    if (pt) fsvg.style.transformOrigin = `${pt.style.left} ${pt.style.top}`;
    return [{ sec, svg: fsvg, parts, leads, from: 0, to: 1, p: -1 }];
  });
  const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const smooth = (v: number) => v * v * (3 - 2 * v);
  function scrub(sc: Scene, p: number) {
    if (Math.abs(p - sc.p) < 0.001) return;
    sc.p = p;
    const n = sc.parts.length, g = 0.38, span = 1 / (1 + (n - 1) * g);
    // the scene builds over the first 80% of the approach; the camera settles over all of it
    const build = clamp01(p / 0.8);
    sc.parts.forEach((pt, i) => {
      const q = clamp01((build - i * g * span) / span);
      const s = pt.el.style;
      if (pt.kind === "stroke") s.strokeDashoffset = (1 - q).toFixed(3);
      else {
        s.opacity = q.toFixed(3);
        if (pt.kind === "pop") s.transform = q >= 1 ? "" : `scale(${(0.2 + 0.8 * smooth(q)).toFixed(3)})`;
      }
    });
    const cam = 1 - smooth(p);
    sc.svg.style.transform = cam > 0.001 ? `scale(${(1 + 0.22 * cam).toFixed(4)})` : "";
    // leads (Figure 4): travel from their source, through capture and scoring, into a bin
    for (const ld of sc.leads) {
      const q = clamp01((p - 0.5 - ld.k * 0.05) / 0.32);
      const s = ld.el.style;
      if (q <= 0 || q >= 1) { s.opacity = "0"; continue; }
      const pt = ld.route.getPointAtLength(ld.L * q);
      ld.el.setAttribute("cx", pt.x.toFixed(1));
      ld.el.setAttribute("cy", pt.y.toFixed(1));
      s.opacity = q > 0.9 ? ((1 - q) * 10).toFixed(2) : "1";
    }
  }

  /* ---------- Chapter index in the margin (the hero's old 01 / 05 counter) ---------- */
  const chapters = sections.filter((s) => s.id !== "contents");
  const idx = document.createElement("div");
  idx.className = "sp-index";
  idx.setAttribute("aria-hidden", "true");
  idx.innerHTML = `<span class="sp-steps">${chapters.map(() => "<i></i>").join("")}</span><span class="sp-num"><span>00</span></span>`;
  document.body.append(idx);
  const idxSteps = Array.from(idx.querySelectorAll("i"));
  const idxMask = idx.querySelector<HTMLElement>(".sp-num")!;
  let curCh = -2;
  function setChapter(c: number) {
    if (c === curCh) return;
    const dir = c > curCh ? 1 : -1;
    curCh = c;
    html.classList.toggle("sp-index-on", c >= 0);
    idxSteps.forEach((s, j) => s.classList.toggle("on", j <= c));
    if (c < 0) return;
    const old = idxMask.firstElementChild as HTMLElement | null;
    const nu = document.createElement("span");
    nu.textContent = String(c + 1).padStart(2, "0");
    idxMask.append(nu);
    if (reduce || !old) { old?.remove(); return; }
    old.animate([{ transform: "translateY(0)" }, { transform: `translateY(${-105 * dir}%)` }], { duration: 220, easing: "cubic-bezier(0.55, 0, 1, 0.45)" }).finished.then(() => old.remove(), () => old.remove());
    nu.animate([{ transform: `translateY(${105 * dir}%)` }, { transform: "translateY(0)" }], { duration: 500, delay: 120, fill: "backwards", easing: "cubic-bezier(0.16, 1, 0.3, 1)" });
  }

  function build() {
    const base = paper.getBoundingClientRect();
    const W = base.width, H = paper.offsetHeight; // not scrollHeight: that counts this drawing's own old height
    svg.setAttribute("width", String(W));
    svg.setAttribute("height", String(H));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const o = heroOrigin(base);
    heroEnd = hero.getBoundingClientRect().bottom - base.top;
    const isDesk = desk.matches;
    const contents = paper.querySelector<HTMLElement>("#contents");
    const cTop = contents ? contents.getBoundingClientRect().top - base.top : o.capBottom + 200;

    // Control points: each has the curve style that leads INTO it
    const pts: (Pt & { kind: "start" | "turn" | "s" ; anchor?: boolean })[] = [];
    pts.push({ ...o.dot, kind: "start" });
    if (isDesk) {
      const mx = Math.min(o.figRight + 24, W - 12);
      pts.push({ x: mx, y: o.capBottom + 56, kind: "turn" });
      const band0 = contents?.querySelector(".band")?.getBoundingClientRect();
      const bx = band0 ? band0.left - base.left + band0.width * 0.55 : W * 0.4;
      pts.push({ x: bx, y: cTop + 230, kind: "s" });
    } else {
      pts.push({ x: W - 10, y: o.capBottom + 28, kind: "turn" });
      pts.push({ x: 26, y: cTop + 80, kind: "s" });
    }

    let lastSide: "left" | "right" = "left";
    let leftDrift = 0;
    for (const sec of sections) {
      const a = Array.from(sec.querySelectorAll<HTMLElement>(isDesk ? ".pt" : ".pt-m")).find((e) => e.offsetParent !== null);
      if (!a) continue;
      const ar = rel(a.getBoundingClientRect(), base);
      const top = sec.getBoundingClientRect().top - base.top;
      if (isDesk) {
        const band = sec.querySelector(".band")!.getBoundingClientRect();
        const bl = band.left - base.left, br = band.right - base.left;
        const cap = (sec.querySelector(".fig") as HTMLElement | null)?.dataset.cap ?? "below";
        // swing to the side the caption is not on; alternate when the caption sits below
        const side: "left" | "right" = cap === "right" ? "left" : cap === "left" ? "right" : lastSide === "left" ? "right" : "left";
        const sx = side === "left" ? bl + 16 + leftDrift : br - 16;
        if (side === "left") leftDrift += 14;
        lastSide = side;
        pts.push({ x: sx, y: top, kind: "s" });
      } else {
        lastSide = lastSide === "left" ? "right" : "left";
        pts.push({ x: lastSide === "left" ? 18 : 34, y: top, kind: "s" });
      }
      pts.push({ x: ar.x, y: ar.y, kind: "s", anchor: true });
    }

    // Path: the first turn leaves the dot sideways; every other step is an S with vertical tangents
    let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    const curves: [Pt, Pt, Pt, Pt][] = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (b.y <= a.y) b.y = a.y + 1; // keep the line moving down the page
      if (b.kind === "turn") {
        curves.push([a, { x: b.x, y: a.y }, { x: b.x, y: a.y + (b.y - a.y) * 0.35 }, b]);
        d += ` C${b.x.toFixed(1)} ${a.y.toFixed(1)} ${b.x.toFixed(1)} ${(a.y + (b.y - a.y) * 0.35).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      } else {
        const k = (b.y - a.y) * 0.55;
        curves.push([a, { x: a.x, y: a.y + k }, { x: b.x, y: b.y - k }, b]);
        d += ` C${a.x.toFixed(1)} ${(a.y + k).toFixed(1)} ${b.x.toFixed(1)} ${(b.y - k).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
    }
    ink.setAttribute("d", d);
    ghost.setAttribute("d", d);
    L = ink.getTotalLength();
    ink.style.strokeDasharray = `${L} ${L}`;

    // Points along the line, about 4px apart, worked out from the curves themselves:
    // asking the browser with getPointAtLength for thousands of points froze the page
    samples = [{ x: pts[0].x, y: pts[0].y }];
    lens = [0];
    let run = 0;
    for (const [p0, p1, p2, p3] of curves) {
      const n = Math.max(1, Math.ceil((Math.hypot(p1.x - p0.x, p1.y - p0.y) + Math.hypot(p2.x - p1.x, p2.y - p1.y) + Math.hypot(p3.x - p2.x, p3.y - p2.y)) / 4));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
        const q = { x: a * p0.x + b * p1.x + c * p2.x + e * p3.x, y: a * p0.y + b * p1.y + c * p2.y + e * p3.y };
        const prev = samples[samples.length - 1];
        run += Math.hypot(q.x - prev.x, q.y - prev.y);
        samples.push(q);
        lens.push(run);
      }
    }
    // match the browser's own length exactly, so the line and its head never drift apart
    if (run > 0) lens = lens.map((l) => (l * L) / run);

    stops.replaceChildren();
    anchorL = pts.filter((p) => p.anchor).map((p) => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("class", "sp-stop");
      c.setAttribute("cx", p.x.toFixed(1));
      c.setAttribute("cy", p.y.toFixed(1));
      c.setAttribute("r", "4.5");
      stops.append(c);
      return { l: lenAtY(p.y), el: c };
    });
    // the plot box, not its svg: the svg is scaled up while a figure's camera settles
    obstacles = Array.from(paper.querySelectorAll<HTMLElement>(".fig .plot, figcaption, .rail p, .note :is(h2, h3, p, li, a)"))
      .filter((el) => el.offsetParent !== null)
      .map((el) => { const r = el.getBoundingClientRect(); const m = el.classList.contains("plot") ? 10 : 0; return { l: r.left - base.left - m, r: r.right - base.left + m, t: r.top - base.top - m, b: r.bottom - base.top + m }; })
      .filter((o) => o.r > o.l && o.b > o.t);
    secBounds = sections.map((el) => { const r = el.getBoundingClientRect(); return { el, top: r.top - base.top, bottom: r.bottom - base.top }; });
    secTops = sections.map((el) => ({ el, y: el.getBoundingClientRect().top - base.top + (isDesk ? 100 : 60) }));
    // each scene runs from its section's top entering the screen to the line reaching its key point
    const vh = innerHeight;
    for (const sc of scenes) {
      const top = sc.sec.getBoundingClientRect().top - base.top;
      const a = Array.from(sc.sec.querySelectorAll<HTMLElement>(isDesk ? ".pt" : ".pt-m")).find((e) => e.offsetParent !== null);
      const ay = a ? a.getBoundingClientRect().top - base.top : top + 200;
      sc.from = top - vh * 0.38;
      sc.to = Math.max(sc.from + 120, ay + 20);
      sc.p = -1;
    }

    if (reduce) drawn = L;
    else drawn = Math.min(drawn, L);
    onScroll();
    if (reduce) drawn = target = L;
    paint();
  }

  function idxAtY(y: number) {
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (samples[m].y < y) lo = m + 1;
      else hi = m;
    }
    return lo;
  }
  const lenAtY = (y: number) => lens[idxAtY(y)] ?? 0;

  function paint() {
    ink.style.strokeDashoffset = String(Math.max(0, L - drawn));
    const p = drawn > 0 ? ink.getPointAtLength(drawn) : samples[0] ?? { x: 0, y: 0 };
    headPt = drawn > 0 ? { x: p.x, y: p.y } : { x: 0, y: -1 };
    head.setAttribute("cx", p.x.toFixed(1));
    head.setAttribute("cy", p.y.toFixed(1));
    head.classList.toggle("idle", drawn < 1);
    for (const a of anchorL) a.el.classList.toggle("hit", drawn >= a.l - 2);
    for (const s of secTops) if (p.y >= s.y || drawn >= L - 1) s.el.classList.add("on");
    const hy = drawn >= L - 1 ? Infinity : p.y;
    for (const sc of scenes) scrub(sc, reduce ? 1 : clamp01((hy - sc.from) / (sc.to - sc.from)));
    // reduced motion draws the whole line at once, so there the index follows the scroll position
    const at = reduce ? innerHeight * 0.62 - paper.getBoundingClientRect().top : p.y;
    let c = -1;
    if (drawn > 0 && at > heroEnd) chapters.forEach((s, i) => { const b = secBounds.find((x) => x.el === s); if (b && at >= b.top - 40) c = i; });
    setChapter(c);
  }

  function onScroll() {
    if (!samples.length) return;
    const base = paper.getBoundingClientRect();
    svg.classList.add("released");
    const y = innerHeight * 0.62 - base.top;
    target = y <= samples[0].y ? 0 : y >= samples[samples.length - 1].y ? L : lenAtY(y);
    if (reduce) target = L;
  }

  let raf = 0;
  function loop() {
    raf = 0;
    if (Math.abs(target - drawn) > 0.5) {
      drawn += (target - drawn) * 0.14;
      if (Math.abs(target - drawn) <= 0.5) drawn = target;
      paint();
      raf = requestAnimationFrame(loop);
    }
  }
  const kick = () => { onScroll(); if (!raf) raf = requestAnimationFrame(reduce ? () => { raf = 0; paint(); } : loop); };

  /* ---------- Cursor guide: a dashed line from the pointer back to the spine ---------- */
  function setupGuide() {
    if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const guide = document.createElement("div");
    guide.className = "sp-guide";
    const ro = document.createElement("div");
    ro.className = "sp-readout";
    for (const el of [guide, ro]) el.setAttribute("aria-hidden", "true");
    document.body.append(guide, ro);
    const SKIP = "a, button, input, select, textarea, label, summary, #hero";
    let guideOn = false;
    let roLabel = "", roW = 0;
    let last: { clientX: number; clientY: number; target: EventTarget | null } | null = null;
    // The page can scroll under a still pointer: follow it so the guide and readout never go stale
    addEventListener("scroll", () => {
      if (!last) return;
      const t = document.elementFromPoint(last.clientX, last.clientY);
      update({ clientX: last.clientX, clientY: last.clientY, target: t });
    }, { passive: true });
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      last = { clientX: e.clientX, clientY: e.clientY, target: e.target };
      update(last);
    }, { passive: true });
    function update(e: { clientX: number; clientY: number; target: EventTarget | null }) {
      if (!samples.length) return;
      const base = paper.getBoundingClientRect();
      const y = e.clientY - base.top;
      const t = e.target as Element;
      const ok = y > heroEnd && y <= headPt.y && !t.closest?.(SKIP);
      if (ok !== guideOn) { guideOn = ok; html.classList.toggle("sp-guide-on", ok); }
      if (!ok) return;
      const p = samples[idxAtY(y)];
      const lx = base.left + p.x;
      const w = Math.max(0, Math.abs(e.clientX - lx) - 14);
      const left = lx < e.clientX ? lx : e.clientX + 14;
      guide.style.transform = `translate3d(${left}px, ${e.clientY}px, 0)`;
      guide.style.width = `${w}px`;
      const sec = secBounds.find((b) => y >= b.top && y < b.bottom);
      const label = sec?.el.dataset.label ?? "";
      if (label !== roLabel) { roLabel = label; ro.textContent = label; roW = ro.offsetWidth; } // measure only when the label changes
      // Try beside the line, pointer side first, above then below the guide; skip any spot on a figure or text
      const side = lx < e.clientX ? 1 : -1;
      const spots = [side, -side].flatMap((sd) => [-16, 8].map((dy) => ({ x: sd > 0 ? p.x + 10 : p.x - 10 - roW, y: y + dy })));
      const free = spots.find((c) => !obstacles.some((o) => c.x < o.r + 4 && c.x + roW > o.l - 4 && c.y < o.b + 3 && c.y + 12 > o.t - 3));
      ro.style.opacity = free ? "" : "0";
      if (free) ro.style.transform = `translate3d(${base.left + free.x}px, ${base.top + free.y}px, 0)`;
    }
    document.addEventListener("mouseleave", () => { guideOn = false; html.classList.remove("sp-guide-on"); });
  }

  const start = () => { build(); kick(); };
  (document.fonts?.ready ?? Promise.resolve()).then(start);
  start();
  setupGuide();
  addEventListener("scroll", kick, { passive: true });
  let rt = 0;
  const rebuild = () => { clearTimeout(rt); rt = window.setTimeout(() => { build(); kick(); }, 120); };
  addEventListener("resize", rebuild);
  // the observer also fires once on observe; only a real change of size is worth a rebuild
  const size = () => `${paper.offsetWidth}x${paper.offsetHeight} ${heroSvg.clientWidth}x${heroSvg.clientHeight}`;
  let lastSize = size();
  const ro2 = new ResizeObserver(() => { const s = size(); if (s !== lastSize) { lastSize = s; rebuild(); } });
  ro2.observe(paper);
  ro2.observe(heroSvg);
  // a new point in Figure 1 moves the forecast's end, and the line follows it
  addEventListener("fit:change", rebuild);
}
export {};
