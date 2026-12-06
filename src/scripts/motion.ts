/* Site-wide motion: scroll reveals below the hero and a two-part cursor.
   No library, so it stays tiny on pages without GSAP. The hidden starting state
   only applies under html.motion, which the inline head script sets and removes
   again if this file never runs, so content is never stuck invisible. */

const html = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Scroll reveals ---------- */
const CANDIDATES =
  "main :is([data-head], h2, h3, p, li, dl > div, aside > div, form > *, nav, [data-reveal])";

function setupReveals() {
  const all = Array.from(document.querySelectorAll<HTMLElement>(CANDIDATES)).filter(
    (el) => !el.closest("#hero") && !el.closest("[data-no-reveal]"),
  );
  const set = new Set(all);
  const roots: HTMLElement[] = [];
  for (const el of all) {
    let p = el.parentElement;
    let nested = false;
    while (p && p !== document.body) {
      if (set.has(p)) { nested = true; break; }
      p = p.parentElement;
    }
    if (nested) el.classList.add("in"); // the outer block carries the motion
    else roots.push(el);
  }

  // Split statements marked data-words into words that rise one after another
  for (const el of document.querySelectorAll<HTMLElement>("[data-words]")) {
    const words = (el.textContent ?? "").trim().split(/\s+/);
    el.setAttribute("aria-label", words.join(" "));
    el.textContent = "";
    words.forEach((w, i) => {
      const outer = document.createElement("span");
      outer.className = "w";
      outer.setAttribute("aria-hidden", "true");
      const inner = document.createElement("span");
      inner.textContent = w;
      inner.style.setProperty("--wi", String(i));
      outer.append(inner);
      el.append(outer, " ");
    });
  }

  if (reduce || !("IntersectionObserver" in window)) {
    roots.forEach((el) => el.classList.add("in"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      // Items that arrive together get a short stagger, in reading order
      const shown = entries.filter((e) => e.isIntersecting).map((e) => e.target as HTMLElement);
      shown.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
      shown.forEach((el, i) => {
        el.style.setProperty("--d", `${Math.min(i, 6) * 70}ms`);
        el.classList.add("in");
        io.unobserve(el);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
  );
  roots.forEach((el) => io.observe(el));
}

/* ---------- Cursor ---------- */
function setupCursor() {
  if (reduce || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const dot = document.createElement("div");
  const ring = document.createElement("div");
  const label = document.createElement("span");
  dot.className = "cur-dot";
  ring.className = "cur-ring";
  label.className = "cur-label";
  ring.append(label);
  for (const el of [dot, ring]) el.setAttribute("aria-hidden", "true");
  document.body.append(ring, dot);

  let x = -100, y = -100, rx = -100, ry = -100;
  let raf = 0;
  let seen = false;

  const tick = () => {
    rx += (x - rx) * 0.2;
    ry += (y - ry) * 0.2;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    raf = Math.abs(x - rx) + Math.abs(y - ry) > 0.1 ? requestAnimationFrame(tick) : 0;
  };

  const INTERACTIVE = "a, button, summary, label, select, [role='button']";
  const TEXT = "input:not([type=checkbox]):not([type=radio]), textarea";

  addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      x = e.clientX;
      y = e.clientY;
      dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (!seen) {
        seen = true;
        rx = x; ry = y;
        html.classList.add("cur-on");
      }
      if (!raf) raf = requestAnimationFrame(tick);

      const t = e.target as Element;
      const textField = t.closest?.(TEXT);
      const hit = !textField && t.closest?.(INTERACTIVE);
      const named = hit ? hit.closest<HTMLElement>("[data-cursor]") : null;
      html.classList.toggle("cur-text", !!textField);
      html.classList.toggle("cur-link", !!hit);
      html.classList.toggle("cur-named", !!named);
      if (named) label.textContent = named.dataset.cursor ?? "";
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
