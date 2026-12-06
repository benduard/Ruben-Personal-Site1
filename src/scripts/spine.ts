/* The spine: the hero's chart line carried on down the whole home page.
   It leaves the hero's final dot (#h-dot), runs down the right margin past Figure 1,
   sweeps across into the chart band, then bends in wide S-curves through the key point
   of each figure. On phones it runs down the left gutter with small bends.
   Scroll draws it; a section's figure draws when the line reaches that section.
   No library. Reduced motion: drawn in full at once. */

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
  let L = 0, drawn = 0, target = 0, releaseY = 0;
  let anchorL: { l: number; el: SVGCircleElement }[] = [];
  let secTops: { el: HTMLElement; y: number }[] = [];
  let secBounds: { el: HTMLElement; top: number; bottom: number }[] = [];
  /* Figures and text the cursor readout must not cover, relative to #paper */
  let obstacles: { l: number; r: number; t: number; b: number }[] = [];

  const rel = (r: DOMRect, base: DOMRect) => ({ x: r.left - base.left, y: r.top - base.top });

  /* Where the hero's final dot sits once the hero has finished and scrolls away with the page */
  function heroOrigin(base: DOMRect) {
    const full = (heroSvg.dataset.full ?? "0 0 1600 1000").split(" ").map(Number);
    const end = (heroSvg.dataset.end ?? "0 0").split(" ").map(Number);
    const sr = heroSvg.getBoundingClientRect();
    const k = Math.min(sr.width / full[2], sr.height / full[3]);
    const ox = (sr.width - full[2] * k) / 2, oy = (sr.height - full[3] * k) / 2;
    const frame = (hero.querySelector(".hero-frame") as HTMLElement) ?? hero;
    const fr = frame.getBoundingClientRect();
    const pinned = getComputedStyle(frame).position === "sticky" && html.classList.contains("hero-on");
    // the frame's top (relative to #paper) once the hero track has ended
    const hr = hero.getBoundingClientRect();
    const frameTop = pinned ? hr.bottom - base.top - fr.height : fr.top - base.top;
    const inFrame = (r: DOMRect) => r.top - fr.top;
    const fig = hero.querySelector("figure") as HTMLElement;
    const cap = fig?.querySelector("figcaption")?.getBoundingClientRect();
    const figR = fig.getBoundingClientRect();
    return {
      dot: { x: sr.left - base.left + ox + (end[0] - full[0]) * k, y: frameTop + inFrame(sr) + oy + (end[1] - full[1]) * k },
      figRight: figR.right - base.left,
      capBottom: frameTop + (cap ? inFrame(cap) + cap.height : inFrame(figR) + figR.height),
      release: frameTop,
    };
  }

  function build() {
    const base = paper.getBoundingClientRect();
    const W = base.width, H = paper.scrollHeight;
    svg.setAttribute("width", String(W));
    svg.setAttribute("height", String(H));
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);

    const o = heroOrigin(base);
    releaseY = o.release;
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
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      if (b.y <= a.y) b.y = a.y + 1; // keep the line moving down the page
      if (b.kind === "turn") {
        d += ` C${b.x.toFixed(1)} ${a.y.toFixed(1)} ${b.x.toFixed(1)} ${(a.y + (b.y - a.y) * 0.35).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      } else {
        const k = (b.y - a.y) * 0.55;
        d += ` C${a.x.toFixed(1)} ${(a.y + k).toFixed(1)} ${b.x.toFixed(1)} ${(b.y - k).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
    }
    ink.setAttribute("d", d);
    ghost.setAttribute("d", d);
    L = ink.getTotalLength();
    ink.style.strokeDasharray = `${L} ${L}`;

    samples = [];
    lens = [];
    const n = Math.ceil(L / 4);
    for (let i = 0; i <= n; i++) {
      const l = (L * i) / n;
      const p = ink.getPointAtLength(l);
      samples.push({ x: p.x, y: p.y });
      lens.push(l);
    }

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
    obstacles = Array.from(paper.querySelectorAll<HTMLElement>(".fig .plot svg, figcaption, .rail p, .note :is(h2, h3, p, li, a)"))
      .filter((el) => el.offsetParent !== null || el instanceof SVGElement)
      .map((el) => { const r = el.getBoundingClientRect(); return { l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top }; })
      .filter((o) => o.r > o.l && o.b > o.t);
    secBounds = sections.map((el) => { const r = el.getBoundingClientRect(); return { el, top: r.top - base.top, bottom: r.bottom - base.top }; });
    secTops = sections.map((el) => ({ el, y: el.getBoundingClientRect().top - base.top + (isDesk ? 100 : 60) }));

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
  }

  function onScroll() {
    if (!samples.length) return;
    const base = paper.getBoundingClientRect();
    svg.classList.toggle("released", reduce || -base.top >= releaseY - 2);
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
  const kick = () => { onScroll(); if (!raf && !reduce) raf = requestAnimationFrame(loop); };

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
  const ro2 = new ResizeObserver(rebuild);
  ro2.observe(paper);
  const fhead = hero.querySelector(".fhead");
  if (fhead) ro2.observe(fhead);
  ro2.observe(heroSvg);
  // the hero switches modes (and its track height) after it boots
  const heroState = () => ["hero-on", "hero-js", "hero-boot"].map((c) => html.classList.contains(c)).join();
  let hs = heroState();
  new MutationObserver(() => { const now = heroState(); if (now !== hs) { hs = now; rebuild(); } }).observe(html, { attributes: true, attributeFilter: ["class"] });
}
export {};
