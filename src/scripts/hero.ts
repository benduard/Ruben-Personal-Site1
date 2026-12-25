/**
 * Hero (Figure 1): plays the finished server picture in once, then lets the visitor add points.
 * Each tap or click adds a point left of "now"; the model refits and the fit, forecast, band and
 * end dot morph to the new answer. When the morph ends it fires `fit:change` so the page's line
 * (spine.ts) can re-anchor to the moved end dot. No library.
 * Reduced motion: no play-in and no morphs, but adding points still works.
 */
import { tokenise, stream } from "./stream";
import { SEED, PLOT, X_NOW, XS, STEP, fit, curve, spread, paths, trendWord, Y, V, type P } from "../lib/fit";

const NS = "http://www.w3.org/2000/svg";
const MAX_ADDED = 30;
const outBack = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const outExpo = "cubic-bezier(0.16, 1, 0.3, 1)";

export function initHero(): void {
  const html = document.documentElement;
  const svg = document.getElementById("w") as SVGSVGElement | null;
  // Name, intro and caption: split into tokens now, stream them in once the hero is shown
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const texts = reduce ? [] : Array.from(document.querySelectorAll<HTMLElement & { _tokens?: HTMLElement[] }>("#hero .hs"));
  try {
    texts.forEach((el) => (el._tokens = tokenise(el)));
    if (texts.length) html.classList.add("hero-stream");
  } catch (err) {
    console.warn("hero: text stream skipped", err);
  }
  const done = () => {
    html.classList.remove("hero-js");
    texts.reduce<Promise<void>>((p, el, i) => p.then(() => stream(el, i === 0 ? 250 : 120)), Promise.resolve());
  };
  if (!svg) return done();
  try {
    run(svg);
  } catch (err) {
    console.warn("hero: interaction skipped", err);
  }
  html.classList.add("hero-boot");
  // settle the hidden starting state first, or the fades have nothing to start from and just appear
  void document.body.offsetWidth;
  done();
}

function run(svg: SVGSVGElement) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = <T extends Element>(id: string) => {
    const el = document.getElementById(id);
    if (!el) throw new Error(`hero: missing #${id}`);
    return el as unknown as T;
  };
  const trail = $<SVGPathElement>("h-trail"), fut = $<SVGPathElement>("h-fut"), band = $<SVGPathElement>("h-band");
  const dot = $<SVGCircleElement>("h-dot"), ptsG = $<SVGGElement>("h-pts"), resG = $<SVGGElement>("h-res");
  const ghost = $<SVGGElement>("h-ghost"), nEl = $<HTMLElement>("h-n"), trendEl = $<HTMLElement>("h-trend");
  const reset = $<HTMLButtonElement>("h-reset"), addBtn = $<HTMLButtonElement>("h-add");
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;

  let points: P[] = SEED.map((p) => ({ ...p }));
  let model = fit(points);
  let ys = curve(model), hw = spread(model);

  /* ---------- the picture for a given curve ---------- */
  const yAt = (x: number) => {
    const f = (x - PLOT.l) / STEP, i = Math.max(0, Math.min(ys.length - 2, Math.floor(f))), k = f - i;
    return ys[i] + (ys[i + 1] - ys[i]) * k;
  };
  function draw() {
    const p = paths(ys, hw);
    trail.setAttribute("d", p.past);
    fut.setAttribute("d", p.future);
    band.setAttribute("d", p.band);
    dot.setAttribute("cx", String(p.end.x));
    dot.setAttribute("cy", p.end.y.toFixed(1));
    const lines = resG.children;
    points.forEach((pt, i) => {
      const l = lines[i] as SVGLineElement | undefined;
      if (!l) return;
      l.setAttribute("y2", yAt(pt.x).toFixed(1));
    });
  }

  /* ---------- morph to a refit ---------- */
  let anim = 0;
  function refit() {
    model = fit(points);
    nEl.textContent = String(model.n);
    trendEl.textContent = trendWord(model);
    const y0 = ys.slice(), h0 = hw.slice(), y1 = curve(model), h1 = spread(model);
    cancelAnimationFrame(anim);
    if (reduce) { ys = y1; hw = h1; draw(); changed(); return; }
    const t0 = performance.now(), D = 700;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - t, 3);
      ys = y0.map((v, i) => v + (y1[i] - v) * e);
      hw = h0.map((v, i) => v + (h1[i] - v) * e);
      draw();
      if (t < 1) anim = requestAnimationFrame(step);
      else changed();
    };
    anim = requestAnimationFrame(step);
  }
  const changed = () => dispatchEvent(new CustomEvent("fit:change"));

  /* ---------- adding a point ---------- */
  const toSvg = (cx: number, cy: number) => {
    const m = svg.getScreenCTM();
    if (!m) return null;
    const q = new DOMPoint(cx, cy).matrixTransform(m.inverse());
    return { x: q.x, y: q.y };
  };
  const inPlot = (q: { x: number; y: number }) => q.x >= PLOT.l && q.x <= PLOT.r && q.y >= PLOT.t - 12 && q.y <= PLOT.b + 4;
  const clampX = (x: number) => Math.max(PLOT.l + 6, Math.min(X_NOW - 6, x));
  const clampY = (y: number) => Math.max(PLOT.t, Math.min(PLOT.b - 2, y));

  function add(x: number, y: number) {
    const p: P = { x: clampX(x), v: V(clampY(y)) };
    points.push(p);
    const cy = Y(p.v);
    const line = document.createElementNS(NS, "line");
    for (const [k, v] of [["x1", p.x], ["x2", p.x], ["y1", cy], ["y2", yAt(p.x)]] as const) line.setAttribute(k, v.toFixed(1));
    resG.append(line);
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("class", "dpt added");
    c.setAttribute("cx", p.x.toFixed(1));
    c.setAttribute("cy", cy.toFixed(1));
    c.setAttribute("r", "4.5");
    ptsG.append(c);
    if (!reduce) {
      c.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 420, easing: outBack });
      const ring = document.createElementNS(NS, "circle");
      ring.setAttribute("class", "ring");
      ring.setAttribute("cx", p.x.toFixed(1));
      ring.setAttribute("cy", cy.toFixed(1));
      ring.setAttribute("r", "18");
      ring.setAttribute("fill", "none");
      ring.setAttribute("stroke", "var(--color-accent)");
      ring.style.transformBox = "fill-box";
      ring.style.transformOrigin = "center";
      ptsG.append(ring);
      ring.animate([{ transform: "scale(0.25)", opacity: 0.9 }, { transform: "scale(1)", opacity: 0 }], { duration: 650, easing: "ease-out" }).finished.then(() => ring.remove(), () => ring.remove());
    }
    // keep the picture readable: past MAX_ADDED, the oldest added point leaves
    const added = points.length - SEED.length;
    if (added > MAX_ADDED) {
      points.splice(SEED.length, 1);
      resG.children[SEED.length]?.remove();
      ptsG.querySelector(".dpt.added")?.remove();
    }
    reset.hidden = false;
    refit();
  }

  svg.addEventListener("click", (e) => {
    const q = toSvg(e.clientX, e.clientY);
    if (q && inPlot(q)) add(q.x, q.y);
  });

  // The same thing without a mouse: each press drops a point in a new spot, above then below the fit
  let presses = 0;
  addBtn.addEventListener("click", () => {
    const x = PLOT.l + 20 + ((0.35 + presses * 0.618) % 1) * (X_NOW - PLOT.l - 40);
    const lift = (PLOT.b - PLOT.t) * (0.14 + 0.08 * (presses % 3)) * (presses % 2 ? 1 : -1);
    presses++;
    add(x, yAt(x) + lift);
  });

  reset.addEventListener("click", () => {
    if (document.activeElement === reset) addBtn.focus(); // Reset is about to disappear
    points = SEED.map((p) => ({ ...p }));
    ptsG.querySelectorAll(".dpt.added").forEach((c) => c.remove());
    while (resG.children.length > SEED.length) resG.lastElementChild?.remove();
    reset.hidden = true;
    refit();
  });

  /* ---------- hover preview: where a click would land, and its distance to the fit ---------- */
  if (fine) {
    const gc = ghost.querySelector("circle")!, gl = ghost.querySelector("line")!;
    svg.addEventListener("pointermove", (e) => {
      const q = toSvg(e.clientX, e.clientY);
      const ok = !!q && inPlot(q);
      svg.classList.toggle("hover", ok);
      if (!ok || !q) return;
      const x = clampX(q.x), y = clampY(q.y);
      gc.setAttribute("cx", x.toFixed(1));
      gc.setAttribute("cy", y.toFixed(1));
      for (const [k, v] of [["x1", x], ["x2", x], ["y1", y], ["y2", yAt(x)]] as const) gl.setAttribute(k, v.toFixed(1));
    });
    svg.addEventListener("pointerleave", () => svg.classList.remove("hover"));
  }

  /* ---------- play-in, once, on load ---------- */
  if (reduce) return;
  const copy = Array.from(document.querySelectorAll<HTMLElement>("#hero .in"));
  copy.forEach((el, i) => (el.style.transitionDelay = `${1.2 + i * 0.1}s`)); // after the intro has streamed
  const seeds = Array.from(ptsG.querySelectorAll<SVGCircleElement>(".dpt"));
  const T0 = 350, gap = 70;
  const tDraw = T0 + seeds.length * gap;
  const fade = (sel: string, delay: number, duration = 500) =>
    svg.querySelectorAll(sel).forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration, delay, fill: "backwards", easing: "ease-out" }));
  fade(".ticks, .now, .now-l", T0 - 150, 600);
  seeds.forEach((c, i) => c.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 480, delay: T0 + i * gap, fill: "backwards", easing: outBack }));
  fade(".res", tDraw - 150, 500);
  trail.setAttribute("pathLength", "1");
  trail.animate([{ strokeDasharray: "1 1", strokeDashoffset: 1 }, { strokeDasharray: "1 1", strokeDashoffset: 0 }], { duration: 950, delay: tDraw, fill: "backwards", easing: "cubic-bezier(0.65, 0, 0.35, 1)" })
    .finished.then(() => trail.removeAttribute("pathLength"), () => trail.removeAttribute("pathLength"));
  const reveal = [{ clipPath: "inset(-20% 100% -20% 0)" }, { clipPath: "inset(-20% 0% -20% 0)" }];
  fut.animate(reveal, { duration: 700, delay: tDraw + 900, fill: "backwards", easing: outExpo });
  band.animate([...reveal.map((k, i) => ({ ...k, opacity: i ? 0.13 : 0 }))], { duration: 900, delay: tDraw + 950, fill: "backwards", easing: outExpo });
  dot.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 500, delay: tDraw + 1450, fill: "backwards", easing: outBack });
}
