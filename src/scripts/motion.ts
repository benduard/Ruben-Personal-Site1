/* Site-wide motion below the hero, no library.
   - Text streams in token by token, like generated output, with a caret that leaves when done.
   - Short mono figures (numbers, labels, statuses) roll like a ticker before they settle.
   - Blocks fade in as they enter the view.
   - Cursor: a small chart crosshair whose centre mark follows the section's subject.
   The hidden starting state only applies under html.motion, which the inline head script
   sets and removes again if this file never runs, so content is never stuck invisible. */

const html = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const inHero = (el: Element) => !!el.closest("#hero") || !!el.closest("[data-no-reveal]");

/* ---------- Units: the blocks that fade in ---------- */
const UNITS = "main :is([data-head], h2, h3, p, li, dl > div, aside > div, form > *, nav, [data-reveal])";
/* Text that streams in */
const STREAM = "main :is(h2, h3, p:not(.font-mono), dd, [data-stream])";
/* Short mono figures that roll */
const TICKER = "main :is(.font-mono, [data-ticker])";

/* ---------- Token stream ---------- */
// Split each word into pieces of about four letters, the way a model emits tokens
function tokenise(el: HTMLElement): HTMLElement[] {
  const tokens: HTMLElement[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const parts = (node.nodeValue ?? "").split(/(\s+)/);
    if (!parts.some((p) => p.trim())) continue;
    const frag = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (!part.trim()) { frag.append(part); continue; }
      const word = document.createElement("span");
      word.className = "tw";
      const pieces = part.length > 6 ? part.match(/.{1,4}/g)! : [part];
      for (const piece of pieces) {
        const t = document.createElement("span");
        t.className = "tk";
        t.textContent = piece;
        word.append(t);
        tokens.push(t);
      }
      frag.append(word);
    }
    node.replaceWith(frag);
  }
  return tokens;
}

function stream(el: HTMLElement & { _tokens?: HTMLElement[] }, delay: number): Promise<void> {
  const tokens = el._tokens ?? [];
  if (!tokens.length) return Promise.resolve();
  const heading = /^H[1-3]$/.test(el.tagName) || el.dataset.stream === "slow";
  const step = heading ? 55 : Math.max(8, Math.min(26, 900 / tokens.length));
  const caret = document.createElement("span");
  caret.className = "caret";
  caret.setAttribute("aria-hidden", "true");
  return new Promise((resolve) => {
    setTimeout(() => {
      const start = performance.now();
      let shown = 0;
      const frame = (now: number) => {
        const n = Math.min(tokens.length, Math.floor((now - start) / step) + 1);
        if (n > shown) {
          for (let i = shown; i < n; i++) tokens[i].classList.add("on");
          tokens[n - 1].after(caret);
          shown = n;
        }
        if (shown < tokens.length) requestAnimationFrame(frame);
        else {
          caret.classList.add("gone");
          setTimeout(() => caret.remove(), 400);
          resolve();
        }
      };
      requestAnimationFrame(frame);
    }, delay);
  });
}

/* ---------- Ticker roll ---------- */
const DIGITS = "0123456789";
const LOWER = "abcdefghijklmnopqrstuvwxyz";
function randomLike(c: string) {
  if (/\d/.test(c)) return DIGITS[(Math.random() * 10) | 0];
  if (/[a-z]/.test(c)) return LOWER[(Math.random() * 26) | 0];
  if (/[A-Z]/.test(c)) return LOWER[(Math.random() * 26) | 0].toUpperCase();
  return c;
}
function roll(el: HTMLElement & { _final?: string }, delay: number) {
  const final = el._final ?? el.textContent ?? "";
  const chars = [...final];
  const total = 380 + Math.min(chars.length, 20) * 14;
  setTimeout(() => {
    const start = performance.now();
    let last = 0;
    const frame = (now: number) => {
      const t = now - start;
      if (t >= total) { el.textContent = final; return; }
      if (now - last > 45) {
        last = now;
        el.textContent = chars
          .map((c, i) => (t > 120 + (i / chars.length) * (total - 120) ? c : randomLike(c)))
          .join("");
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, delay);
}

/* ---------- Reveal wiring ---------- */
function setupReveals() {
  const all = Array.from(document.querySelectorAll<HTMLElement>(UNITS)).filter((el) => !inHero(el));
  const set = new Set(all);
  const units = all.filter((el) => {
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (set.has(p)) { el.classList.add("in"); return false; } // the outer block carries the fade
    }
    return true;
  });

  if (reduce || !("IntersectionObserver" in window)) {
    units.forEach((el) => el.classList.add("in"));
    return;
  }

  // Short leaf mono text rolls; long or nested text is left alone
  const tickers = Array.from(document.querySelectorAll<HTMLElement & { _final?: string }>(TICKER)).filter(
    (el) => !inHero(el) && !el.closest("form, .ph") && el.children.length === 0 && (el.textContent ?? "").trim().length <= 32,
  );
  tickers.forEach((el) => (el._final = el.textContent ?? ""));
  const tickerSet = new Set<HTMLElement>(tickers);

  const streams = Array.from(document.querySelectorAll<HTMLElement & { _tokens?: HTMLElement[] }>(STREAM)).filter(
    (el) => !inHero(el) && !el.closest("form, .sr-only") && !tickerSet.has(el) && !el.parentElement?.closest("[data-stream]"),
  );
  streams.forEach((el) => (el._tokens = tokenise(el)));
  html.classList.add("tokens");

  const io = new IntersectionObserver(
    (entries) => {
      const shown = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
      shown.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      shown.forEach((unit, i) => {
        io.unobserve(unit);
        const d = Math.min(i, 6) * 90;
        unit.style.setProperty("--d", `${d}ms`);
        unit.classList.add("in");
        tickers.filter((t) => unit === t || unit.contains(t)).forEach((t, j) => roll(t, d + j * 60));
        // Streams inside one block run one after another, like a single reply
        const mine = streams.filter((s) => unit === s || unit.contains(s));
        mine.reduce<Promise<void>>((p, s, j) => p.then(() => stream(s, j === 0 ? d + 120 : 60)), Promise.resolve());
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  units.forEach((el) => io.observe(el));
}

/* ---------- Cursor: the page reads as a live trading chart ----------
   Price is the pointer's height. A candle covers up to PERIOD ms of movement (open, high, low,
   close of the pointer's y, at true scale) and a new one starts early when the direction turns.
   Green when it moved up, maroon when it moved down, faint ink when it only moved sideways.
   Candles are laid out by time: the newest sits just left of the crosshair, older ones step away
   to the left and fade, so the history runs across the page like a chart's last few seconds.
   Faint crosshair lines span the whole viewport and a tag on the right edge shows the pointer's
   level, as on a chart's price axis. Drawn only on pointer moves (no loop); after IDLE ms without
   movement the candles fade out. */
const CANDLES = 36, PERIOD = 110, IDLE = 900, TURN = 3, GAP = 9, NEAR = 14;
type Candle = { o: number; h: number; l: number; c: number; t: number; dir: -1 | 0 | 1 };
function setupCursor() {
  if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const cur = document.createElement("div");
  cur.className = "cur";
  cur.setAttribute("aria-hidden", "true");
  cur.innerHTML =
    '<i class="cur-arm a1"></i><i class="cur-arm a2"></i><i class="cur-arm a3"></i><i class="cur-arm a4"></i>' +
    '<i class="cur-mark"></i><span class="cur-label"></span>' +
    '<span class="cur-candles">' + '<i class="cur-c"><i class="cur-c-wick"></i><i class="cur-c-body"></i></i>'.repeat(CANDLES) + "</span>";
  const axes = document.createElement("div");
  axes.className = "cur-axes";
  axes.setAttribute("aria-hidden", "true");
  axes.innerHTML = '<i class="cur-hl"></i><i class="cur-vl"></i><span class="cur-tag"></span>';
  const hl = axes.querySelector<HTMLElement>(".cur-hl")!, vl = axes.querySelector<HTMLElement>(".cur-vl")!;
  const tag = axes.querySelector<HTMLElement>(".cur-tag")!;
  const label = cur.querySelector<HTMLElement>(".cur-label")!;
  const els = Array.from(cur.querySelectorAll<HTMLElement>(".cur-c")).map((el) => ({
    el, wick: el.querySelector<HTMLElement>(".cur-c-wick")!, body: el.querySelector<HTMLElement>(".cur-c-body")!,
  }));
  document.body.append(axes, cur);

  let candles: Candle[] = [];
  let x = 0, y = 0, raf = 0, idleT = 0, lastMove = 0, stale = false;
  const off = (v: number) => v - y; // screen offset of a price level from the pointer
  function tick(px: number, py: number, now: number) {
    x = px;
    y = py;
    // after a pause the old trail has faded with its wrapper: drop it at once so it never flashes back
    if (stale) {
      stale = false;
      candles = [];
      for (const d of els) { d.el.style.transition = "none"; d.el.style.opacity = "0"; }
    }
    const last = candles[candles.length - 1];
    // screen y grows downward, so moving up is a rise (+1)
    const turned = !!last && last.dir !== 0 && Math.sign(last.c - py) === -last.dir && Math.abs(py - last.c) >= TURN;
    if (!last || now - last.t >= PERIOD || turned) {
      const o = last ? last.c : py;
      candles.push({ o, h: Math.min(o, py), l: Math.max(o, py), c: py, t: now, dir: 0 });
      if (candles.length > CANDLES) candles.shift();
    }
    const k = candles[candles.length - 1];
    k.c = py;
    k.h = Math.min(k.h, py);
    k.l = Math.max(k.l, py);
    k.dir = Math.abs(k.c - k.o) < 0.5 ? 0 : k.c < k.o ? 1 : -1;
    if (!raf) raf = requestAnimationFrame(paint);
    lastMove = now;
    if (html.classList.contains("cur-idle")) html.classList.remove("cur-idle");
    if (!idleT) idleT = window.setTimeout(checkIdle, IDLE);
  }
  // one timer per pause, re-armed only while the pointer keeps moving
  function checkIdle() {
    const wait = IDLE - (performance.now() - lastMove);
    if (wait > 16) { idleT = window.setTimeout(checkIdle, wait); return; }
    idleT = 0;
    html.classList.add("cur-idle"); // the wrapper fades out; the candles are cleared on the next move
    stale = true;
  }
  function paint() {
    raf = 0;
    const n = candles.length;
    els.forEach((d, i) => {
      const k = candles[n - 1 - i];
      if (!k) { d.el.style.opacity = "0"; return; }
      if (d.el.style.transition) d.el.style.transition = "";
      const top = off(Math.min(k.o, k.c)), bot = off(Math.max(k.o, k.c));
      const hi = off(k.h), lo = off(k.l);
      d.el.className = k.dir > 0 ? "cur-c up" : k.dir < 0 ? "cur-c dn" : "cur-c eq";
      d.el.style.opacity = (0.8 * (1 - i / CANDLES) + 0.06).toFixed(3);
      d.el.style.transform = `translate3d(${-(NEAR + i * GAP)}px, 0, 0)`;
      d.body.style.transform = `translateY(${top.toFixed(1)}px) scaleY(${Math.max(1, bot - top).toFixed(1)})`;
      d.wick.style.transform = `translateY(${hi.toFixed(1)}px) scaleY(${Math.max(1, lo - hi).toFixed(1)})`;
    });
    hl.style.transform = `translate3d(0, ${y}px, 0)`;
    vl.style.transform = `translate3d(${x}px, 0, 0)`;
    tag.style.transform = `translate3d(0, ${y}px, 0)`;
    // the pointer's level on a 0-100 scale, top of the window high, like a price axis
    tag.textContent = (100 * (1 - y / Math.max(1, innerHeight))).toFixed(2);
    const k = candles[n - 1];
    tag.dataset.dir = k ? (k.dir > 0 ? "up" : k.dir < 0 ? "dn" : "eq") : "eq";
  }

  const INTERACTIVE = "a, button, summary, label, select, input[type=checkbox], input[type=radio], [role='button']";
  const TEXT = "input:not([type=checkbox]):not([type=radio]), textarea";
  let seen = false;

  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      cur.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      if (!seen) { seen = true; html.classList.add("cur-on"); }
      tick(e.clientX, e.clientY, performance.now());

      const t = e.target as Element;
      const textField = t.closest?.(TEXT);
      const hit = !textField && t.closest?.(INTERACTIVE);
      const named = hit ? hit.closest<HTMLElement>("[data-cursor]") : null;
      html.classList.toggle("cur-text", !!textField);
      html.classList.toggle("cur-link", !!hit);
      html.classList.toggle("cur-named", !!named);
      if (named) label.textContent = named.dataset.cursor ?? "";
      const mode = t.closest?.<HTMLElement>("[data-cur]")?.dataset.cur ?? "point";
      if (html.dataset.cur !== mode) html.dataset.cur = mode;
    },
    { passive: true },
  );
  addEventListener("pointerdown", () => html.classList.add("cur-down"));
  addEventListener("pointerup", () => html.classList.remove("cur-down"));
  document.addEventListener("mouseleave", () => html.classList.remove("cur-on"));
  document.addEventListener("mouseenter", () => seen && html.classList.add("cur-on"));
}

setupReveals();
setupCursor();
html.dataset.motionReady = "1";
export {};
