/**
 * Hero (Figure 1) motion. The server HTML is the finished picture; this script
 * decides a mode first and only then loads GSAP:
 *  - "off"  prefers-reduced-motion: reduce (or the boot fallback fired): leave the finished picture.
 *  - "on"   >= 64rem: ScrollTrigger scrub over the tall #hero track.
 *  - "lite" < 64rem: a paused timeline that plays once (~11 s) when the figure is half in view.
 */
import { BOXES, CHAPTER_NAMES, FULL_VIEW, INTRO_STATE, LEAD_LOOP, camScale } from "../lib/hero-geometry";

export type HeroMode = "off" | "on" | "lite";

const DESKTOP = "(min-width: 64rem)";
const LITE_SECONDS = 11;

export function heroMode(): HeroMode {
  if (typeof window === "undefined" || !window.matchMedia) return "off";
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "off";
  if (document.documentElement.hasAttribute("data-hero-fallback")) return "off";
  return window.matchMedia(DESKTOP).matches ? "on" : "lite";
}

type GSAP = typeof import("gsap").gsap;

function byId<T extends Element>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`hero: missing #${id}`);
  return el as unknown as T;
}

function all<T extends Element>(root: ParentNode, sel: string): T[] {
  return Array.from(root.querySelectorAll<T>(sel));
}

/** Collect every element the timelines need, or throw before anything is changed. */
function collect() {
  const root = byId<HTMLElement>("hero");
  const svg = byId<SVGSVGElement>("w");
  const q = <T extends Element>(sel: string) => all<T>(root, sel);
  const els = {
    root,
    svg,
    figure: root.querySelector<HTMLElement>(".hero-fig"),
    lines: q<HTMLElement>("h1 .ln > span"),
    ins: q<HTMLElement>(".in"),
    fnum: byId<HTMLElement>("fnum"),
    fstate: byId<HTMLElement>("fstate"),
    fdetail: byId<HTMLElement>("fdetail"),
    steps: q<HTMLElement>("#steps i"),
    gridLines: q<SVGLineElement>("#h-grid line"),
    axis: byId<SVGPathElement>("h-axis"),
    ticks: byId<SVGGElement>("h-ticks"),
    timeL: byId<SVGTextElement>("h-timeL"),
    xh: byId<SVGGElement>("h-xh"),
    xhV: byId<SVGPathElement>("h-xhV"),
    xhH: byId<SVGPathElement>("h-xhH"),
    xhTx: byId<SVGRectElement>("h-xhTx"),
    xhTy: byId<SVGRectElement>("h-xhTy"),
    xhL: byId<SVGTextElement>("h-xhL"),
    revealR: byId<SVGRectElement>("h-revealR"),
    trail: byId<SVGPathElement>("h-trail"),
    dotG: byId<SVGGElement>("h-dotg"),
    dot: byId<SVGCircleElement>("h-dot"),
    stops: q<SVGGElement>("[data-stop]"),
    marks: q<SVGCircleElement>("[data-stop] .mk"),
    fulls: q<SVGTextElement>("[data-stop] text.big"),
    smallLabels: q<SVGTextElement>("#h-v1 text, #h-v2 text, #h-v3 text, #h-v4 text, #h-v5 text"),
    v1ax: byId<SVGPathElement>("h-v1ax"),
    dem: byId<SVGPathElement>("h-dem"),
    sup: byId<SVGPathElement>("h-sup"),
    v1l: byId<SVGGElement>("h-v1l"),
    eqDot: byId<SVGCircleElement>("h-eqDot"),
    eqG: byId<SVGGElement>("h-eqG"),
    link: byId<SVGPathElement>("h-link"),
    netEdges: q<SVGPathElement>(".h-v2e"),
    netNodes: q<SVGCircleElement>(".h-v2n"),
    v2l: byId<SVGGElement>("h-v2l"),
    flowPaths: q<SVGPathElement>(".h-v3p"),
    v3marks: q<SVGGElement>(".h-v3m"),
    v3dots: byId<SVGGElement>("h-v3dots"),
    ring: byId<SVGCircleElement>("h-ring"),
    leads: q<SVGCircleElement>(".h-lead"),
    v4box: byId<SVGPathElement>("h-v4box"),
    price: byId<SVGPathElement>("h-price"),
    equity: byId<SVGPathElement>("h-equity"),
    v4a: byId<SVGGElement>("h-v4a"),
    pins: q<SVGGElement>(".h-pin"),
    v4b: byId<SVGGElement>("h-v4b"),
    agEdges: q<SVGPathElement>(".h-agE"),
    agNodes: q<SVGCircleElement>(".h-agN"),
    v4c: byId<SVGGElement>("h-v4c"),
    film: byId<SVGGElement>("h-film"),
    fut: byId<SVGPathElement>("h-fut"),
    band: byId<SVGPathElement>("h-band"),
    v5l: byId<SVGGElement>("h-v5l"),
  };
  if (!els.figure || els.stops.length !== 5 || els.lines.length === 0) throw new Error("hero: unexpected markup");
  return els as typeof els & { figure: HTMLElement };
}

/** Hide a path's stroke so it can be drawn like a pen (stroke-dashoffset). */
function undraw(p: SVGGeometryElement) {
  const L = p.getTotalLength();
  p.style.strokeDasharray = `${L}`;
  p.style.strokeDashoffset = `${L}`;
}

function run(gsap: GSAP, ScrollTrigger: unknown, mode: "on" | "lite") {
  const e = collect();
  const html = document.documentElement;
  const story = JSON.parse(document.getElementById("hero")?.dataset.story ?? "[]") as [string, string][];

  /* ---------- rewind the finished picture to its undrawn start ---------- */
  html.classList.remove("hero-js");
  gsap.set(e.lines, { yPercent: 105 });
  gsap.set(e.ins, { opacity: 0, y: 12 });
  gsap.set(e.figure, { opacity: 0 });

  const TL = e.trail.getTotalLength();
  const frac = [0, 1, 2, 3, 4].map((i) => {
    // nearest fraction of the trail to each stop marker (as in the prototype)
    const c = e.marks[i];
    const x = Number(c.getAttribute("cx")), y = Number(c.getAttribute("cy"));
    let best = Infinity, f = 0;
    for (let s = 0; s <= 600; s++) {
      const p = e.trail.getPointAtLength((TL * s) / 600);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < best) { best = d; f = s / 600; }
    }
    return f;
  });

  e.trail.style.strokeDasharray = `${TL}`;
  [e.axis, e.v1ax, e.dem, e.sup, e.link, ...e.netEdges, ...e.flowPaths, e.v4box, e.price, e.equity, ...e.agEdges].forEach(undraw);
  gsap.set(e.stops, { opacity: 0, y: 8 });
  e.marks.forEach((m) => m.classList.remove("on"));
  gsap.set(e.fulls, { opacity: 1 });
  gsap.set(e.smallLabels, { opacity: 1 });
  gsap.set([e.v1l, e.eqDot, e.eqG, ...e.netNodes, e.v2l, ...e.v3marks, e.v3dots, e.v4a, ...e.pins, e.v4b, ...e.agNodes, e.v4c, e.film, e.band, e.v5l], { opacity: 0 });
  gsap.set(e.fut, { clipPath: "inset(0 100% 0 0)" });
  gsap.set(e.ring, { opacity: 0, svgOrigin: "1100 840" });
  gsap.set(e.xh, { opacity: 0 });
  e.fnum.textContent = "00";
  e.fstate.textContent = INTRO_STATE[0];
  e.fdetail.textContent = mode === "on" ? INTRO_STATE[1] : "Five chapters, from economics to what comes next";
  e.steps.forEach((s) => s.classList.remove("on"));

  /* ---------- camera ---------- */
  const cam = { x: FULL_VIEW[0], y: FULL_VIEW[1], w: FULL_VIEW[2], h: FULL_VIEW[3] };
  const setCam = () => {
    e.svg.setAttribute("viewBox", `${cam.x} ${cam.y} ${cam.w} ${cam.h}`);
    const { k, k2 } = camScale(cam.w);
    e.svg.style.setProperty("--k", k.toFixed(4));
    e.svg.style.setProperty("--k2", k2.toFixed(4));
  };

  /* ---------- chapter heading ---------- */
  let curCh = -1;
  const roll = (el: HTMLElement, text: string, dir: number) => {
    gsap.killTweensOf(el);
    gsap.timeline()
      .to(el, { yPercent: -105 * dir, duration: 0.22, ease: "power2.in" })
      .call(() => { el.textContent = text; })
      .fromTo(el, { yPercent: 105 * dir }, { yPercent: 0, duration: 0.5, ease: "expo.out" });
  };
  const setChapter = (i: number) => {
    const dir = i > curCh ? 1 : -1;
    curCh = i;
    roll(e.fnum, `0${i + 1}`, dir);
    roll(e.fstate, story[i][0], dir);
    gsap.killTweensOf(e.fdetail);
    gsap.timeline()
      .to(e.fdetail, { opacity: 0, y: -4, duration: 0.15 })
      .call(() => { e.fdetail.textContent = story[i][1]; })
      .fromTo(e.fdetail, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.4, ease: "expo.out" });
    e.steps.forEach((s, j) => s.classList.toggle("on", j <= i));
    e.marks.forEach((m, j) => m.classList.toggle("on", j === i));
  };

  /* ---------- the dot, trail, area and crosshair ---------- */
  const st = { v: 0 };
  const chAt = (v: number) => {
    let c = 0;
    frac.forEach((f, i) => { if (v >= f - 0.002) c = i; });
    return c;
  };
  const place = () => {
    const q = e.trail.getPointAtLength(TL * st.v);
    e.dotG.setAttribute("transform", `translate(${q.x} ${q.y})`);
    e.trail.style.strokeDashoffset = `${TL * (1 - st.v)}`;
    e.revealR.setAttribute("width", `${Math.max(0, q.x - 60)}`);
    e.xhV.setAttribute("transform", `translate(${q.x} ${q.y + 10})`);
    e.xhH.setAttribute("transform", `translate(${q.x - 10} ${q.y})`);
    e.xhTx.setAttribute("transform", `translate(${q.x - 1} 954)`);
    e.xhTy.setAttribute("transform", `translate(54 ${q.y - 1})`);
    e.xhL.setAttribute("transform", `translate(${q.x} 988)`);
    const c = chAt(st.v);
    if (e.xhL.textContent !== CHAPTER_NAMES[c]) e.xhL.textContent = CHAPTER_NAMES[c];
    if (st.v > 0.001 && c !== curCh) setChapter(c);
  };
  place();
  setCam();

  /* ---------- ambient: Northstar lead flow (only while the hero is on screen) ---------- */
  const land = () =>
    gsap.fromTo(e.ring, { scale: 1, opacity: 0.9 }, { scale: 24 / 9, opacity: 0, duration: 0.9, ease: "power1.out", overwrite: true });
  const ambient = gsap.timeline({ paused: true });
  e.leads.forEach((c) => {
    const p = e.flowPaths[Number(c.dataset.path) || 0];
    if (!p) return;
    const L = p.getTotalLength();
    const o = { v: 0 };
    ambient.to(o, {
      v: 1, duration: LEAD_LOOP, repeat: -1, ease: "none", onRepeat: land,
      onUpdate: () => {
        const q = p.getPointAtLength(L * o.v);
        c.setAttribute("transform", `translate(${q.x} ${q.y})`);
        c.style.opacity = o.v < 0.97 ? "1" : "0";
      },
    }, Number(c.dataset.delay) || 0);
  });
  new IntersectionObserver((entries) => {
    if (entries[entries.length - 1].isIntersecting) ambient.play();
    else ambient.pause();
  }).observe(e.root);

  /* ---------- load-in: name, copy, then grid and axis draw like a pen ---------- */
  const ease = "expo.out";
  const enter = gsap.timeline({ delay: 0.1 })
    .to(e.lines, { yPercent: 0, duration: 0.9, ease, stagger: 0.08 })
    .to(e.ins, { opacity: 1, y: 0, duration: 0.5, ease, stagger: 0.06 }, "-=.55")
    .to(e.figure, { opacity: 1, duration: 0.6, ease: "power1.out" }, "<");
  const intro = gsap.timeline({ delay: 0.5 })
    .fromTo(e.gridLines, { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: { each: 0.012, from: "start" } })
    .to(e.axis, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, "<.1")
    .fromTo([e.ticks, e.timeL], { opacity: 0 }, { opacity: 1, duration: 0.4 }, "-=.3")
    .fromTo(e.dot, { scale: 0, svgOrigin: "0 0" }, { scale: 1, svgOrigin: "0 0", duration: 0.4, ease: "back.out(1.6)" }, "-=.2")
    .to(e.xh, { opacity: 1, duration: 0.4 });

  /* ---------- the story timeline ---------- */
  const camTo = (b: number[], duration: number) => ({ x: b[0], y: b[1], w: b[2], h: b[3], duration, ease: "power1.inOut", onUpdate: setCam });
  const T = gsap.timeline(
    mode === "on"
      ? { defaults: { ease: "none" }, scrollTrigger: { trigger: e.root, start: "top top", end: "bottom bottom", scrub: 0.6 } }
      : { defaults: { ease: "none" }, paused: true },
  );
  const showStop = (i: number) => [e.stops[i], { opacity: 1, y: 0, duration: 0.1, ease: "power2.out" }] as const;

  T.to(cam, camTo(BOXES[0], 0.35))
    .to(st, { v: frac[0], duration: 0.3, onUpdate: place }, "<.05")
    .to(...showStop(0))
    .to(e.v1ax, { strokeDashoffset: 0, duration: 0.12 })
    .to(e.dem, { strokeDashoffset: 0, duration: 0.18 })
    .to(e.sup, { strokeDashoffset: 0, duration: 0.18 }, "-=.06")
    .to(e.v1l, { opacity: 1, duration: 0.05 })
    .to(e.eqDot, { opacity: 1, duration: 0.04 })
    .to(e.eqG, { opacity: 1, duration: 0.08 })
    .to({}, { duration: 0.15 })
    // to AI
    .to(cam, camTo(BOXES[1], 0.35))
    .to(st, { v: frac[1], duration: 0.35, onUpdate: place }, "<")
    .to(...showStop(1))
    .to(e.link, { strokeDashoffset: 0, duration: 0.15 })
    .to(e.netNodes.slice(0, 3), { opacity: 1, duration: 0.06, stagger: 0.02 })
    .to(e.netEdges, { strokeDashoffset: 0, duration: 0.18, stagger: 0.004 })
    .to(e.netNodes.slice(3), { opacity: 1, duration: 0.06, stagger: 0.02 }, "-=.1")
    .to(e.v2l, { opacity: 1, duration: 0.05 })
    .to({}, { duration: 0.15 })
    // to Northstar
    .to(cam, camTo(BOXES[2], 0.35))
    .to(st, { v: frac[2], duration: 0.35, onUpdate: place }, "<")
    .to(...showStop(2))
    .to(e.flowPaths, { strokeDashoffset: 0, duration: 0.2, stagger: 0.04 })
    .to(e.v3marks, { opacity: 1, duration: 0.05, stagger: 0.02 }, "-=.15")
    .to(e.v3dots, { opacity: 1, duration: 0.06 })
    .to({}, { duration: 0.2 })
    // to built
    .to(cam, camTo(BOXES[3], 0.35))
    .to(st, { v: frac[3], duration: 0.35, onUpdate: place }, "<")
    .to(...showStop(3))
    .to(e.v4box, { strokeDashoffset: 0, duration: 0.08 })
    .to(e.price, { strokeDashoffset: 0, duration: 0.14 })
    .to(e.equity, { strokeDashoffset: 0, duration: 0.14 }, "-=.06")
    .to(e.v4a, { opacity: 1, duration: 0.04 })
    .to(e.pins, { opacity: 1, duration: 0.04, stagger: 0.015 })
    .to(e.v4b, { opacity: 1, duration: 0.04 })
    .to(e.agEdges, { strokeDashoffset: 0, duration: 0.12, stagger: 0.01 })
    .to(e.agNodes, { opacity: 1, duration: 0.04, stagger: 0.01 }, "-=.08")
    .to(e.v4c, { opacity: 1, duration: 0.04 })
    .to(e.film, { opacity: 1, duration: 0.06 })
    .to({}, { duration: 0.15 })
    // to next
    .to(cam, camTo(BOXES[4], 0.3))
    .to(st, { v: 1, duration: 0.3, onUpdate: place }, "<")
    .to(...showStop(4))
    .to(e.fut, { clipPath: "inset(0 0% 0 0)", duration: 0.15 })
    .to(e.band, { opacity: 0.14, duration: 0.15 }, "<")
    .to(e.v5l, { opacity: 1, duration: 0.05 })
    .to({}, { duration: 0.12 })
    // pull back to the whole picture
    .to(cam, camTo(BOXES[5], 0.4))
    .to(e.fulls, { opacity: 0, duration: 0.12 }, "<.1")
    .to(e.smallLabels, { opacity: 0, duration: 0.12 }, "<")
    .to(e.xh, { opacity: 0, duration: 0.1 }, "<")
    .to({}, { duration: 0.15 });

  /* ---------- lite: play once when the figure is half in view ---------- */
  if (mode === "lite") {
    const io = new IntersectionObserver(
      (entries, obs) => {
        if (entries.some((en) => en.isIntersecting)) {
          T.timeScale(T.duration() / LITE_SECONDS).play();
          obs.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    io.observe(e.svg);
  }

  /* ---------- crossing the 64rem breakpoint: settle on the finished picture ---------- */
  const mq = window.matchMedia(DESKTOP);
  const onChange = () => {
    const now: HeroMode = mq.matches ? "on" : "lite";
    if (now === mode) return;
    mq.removeEventListener("change", onChange);
    (T.scrollTrigger as { kill?: () => void } | undefined)?.kill?.();
    enter.progress(1);
    intro.progress(1);
    T.progress(1).pause();
    if (ScrollTrigger) (ScrollTrigger as { refresh?: () => void }).refresh?.();
  };
  mq.addEventListener("change", onChange);
}

export async function initHero(): Promise<void> {
  const html = document.documentElement;
  const reveal = () => html.classList.remove("hero-js", "hero-on");
  if (!document.getElementById("hero") || !document.getElementById("w")) return reveal();

  const mode = heroMode();
  if (mode === "off") return reveal();

  let gsap: GSAP;
  let ScrollTrigger: unknown = null;
  try {
    const g = await import("gsap");
    gsap = g.gsap ?? g.default;
    if (mode === "on") {
      const st = await import("gsap/ScrollTrigger");
      ScrollTrigger = st.ScrollTrigger ?? st.default;
      gsap.registerPlugin(ScrollTrigger as object);
    }
  } catch {
    return reveal(); // GSAP failed to load: keep the finished picture
  }
  /* The 3s fallback already showed the finished picture: leave it there */
  if (html.dataset.heroFallback) return reveal();
  html.classList.add("hero-boot");

  try {
    run(gsap, ScrollTrigger, mode);
  } catch (err) {
    reveal();
    console.warn("hero: animation skipped", err);
  }
}
