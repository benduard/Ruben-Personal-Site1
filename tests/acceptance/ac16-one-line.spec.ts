import { test, expect, type Page } from "@playwright/test";
import { VIEWPORTS, read, SLUGS } from "./helpers";
import path from "node:path";

/* Round 2: concept 1 "One Line" (criteria 16-22 in .autobuild/SPEC.md) */

const HOME = path.join(process.cwd(), "dist", "index.html");

async function settle(page: Page, ms = 400) {
  await page.waitForTimeout(ms);
}

/** Scroll through the whole page in steps so scroll-driven drawing can catch up. */
async function scrollAll(page: Page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(4500);
}

/** Spine samples in viewport coordinates, every `step` px of length. */
async function samples(page: Page, step = 8) {
  return page.evaluate((st) => {
    const svg = document.querySelector<SVGSVGElement>("svg#spine")!;
    const p = svg.querySelector<SVGPathElement>("path.sp-ink")!;
    const r = svg.getBoundingClientRect();
    const L = p.getTotalLength();
    const out: { x: number; y: number }[] = [];
    for (let l = 0; l <= L; l += st) {
      const q = p.getPointAtLength(l);
      out.push({ x: r.left + q.x, y: r.top + q.y });
    }
    return out;
  }, step);
}

function reversals(pts: { x: number }[]) {
  let n = 0, sign = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    if (Math.abs(dx) < 0.4) continue;
    const s = Math.sign(dx);
    if (sign && s !== sign) n++;
    sign = s;
  }
  return n;
}

test("ac_16 home structure: contents, numbered sections, figures 2-8 in order", () => {
  const html = read(HOME);
  const after = html.slice(html.indexOf('id="hero"'));
  const order = ['id="contents"', 'id="introduction"', 'id="method"', 'id="projects"', 'id="limitations"', 'id="future-work"'];
  let last = -1;
  for (const o of order) {
    const i = after.indexOf(o);
    expect(i, o).toBeGreaterThan(last);
    last = i;
  }
  for (const t of ["Learning how markets decide", "Putting models to work", "Building a company on it", "Limitations", "Future work", "Correspondence", "References"]) {
    expect(html, t).toContain(t);
  }
  let pos = -1;
  for (let n = 2; n <= 8; n++) {
    const i = html.indexOf(`Figure ${n}.`);
    expect(i, `Figure ${n}.`).toBeGreaterThan(pos);
    pos = i;
  }
  const caps = html.match(/<figcaption[\s\S]*?<\/figcaption>/g) ?? [];
  const paper = caps.filter((c) => /Figure [2-8]\./.test(c));
  expect(paper.length).toBe(7);
  for (const c of paper) expect(c.replace(/<[^>]+>/g, "")).toMatch(/Source: own work\s*$/);
  expect(html).toMatch(/Illustrative/);
  for (const f of ["finance", "AI strategy", "analytics", "consulting"]) expect(html).toContain(f);
});

test("ac_16 contents list, correspondence and references", async ({ page }) => {
  await page.goto("/");
  for (const s of SLUGS) {
    expect(await page.locator(`#contents ol a[href^="/projects/${s}"]`).count(), s).toBeGreaterThanOrEqual(1);
  }
  for (const a of ["#introduction", "#limitations", "#future-work"]) {
    expect(await page.locator(`#contents ol a[href="${a}"]`).count(), a).toBe(1);
  }
  expect(await page.locator('#future-work a[href^="/contact"]').count()).toBeGreaterThanOrEqual(1);
  for (const u of ["https://github.com/benduard", "https://www.linkedin.com/in/ruben-valderrama-27b956328/", "https://www.instagram.com/rubsxen/"]) {
    expect(await page.locator(`#future-work a[href="${u}"]`).count(), u).toBeGreaterThanOrEqual(1);
  }
});

test("ac_17 one continuous spine starting at the hero's final dot", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const page = await context.newPage();
  await page.goto("/");
  await settle(page, 1200);
  const d = await page.locator("svg#spine path.sp-ink").getAttribute("d");
  expect(d).toBeTruthy();
  expect((d!.match(/M/gi) ?? []).length).toBe(1);
  await expect(page.locator("svg#spine circle.sp-head")).toHaveCount(1);
  await page.evaluate(() => {
    const h = document.getElementById("hero")!;
    window.scrollTo(0, h.offsetTop + h.offsetHeight - innerHeight + 4);
  });
  await settle(page, 2500);
  const r = await page.evaluate(() => {
    const dot = document.getElementById("h-dot")!.getBoundingClientRect();
    const svg = document.querySelector<SVGSVGElement>("svg#spine")!;
    const p = svg.querySelector<SVGPathElement>("path.sp-ink")!;
    const s = svg.getBoundingClientRect();
    const q = p.getPointAtLength(0);
    const head = getComputedStyle(svg.querySelector("circle.sp-head")!).fill;
    return {
      dx: Math.abs(s.left + q.x - (dot.left + dot.width / 2)),
      dy: Math.abs(s.top + q.y - (dot.top + dot.height / 2)),
      ink: getComputedStyle(p).stroke,
      hero: getComputedStyle(document.getElementById("h-trail")!).stroke,
      head,
    };
  });
  expect(r.dx, "x gap to #h-dot").toBeLessThanOrEqual(6);
  expect(r.dy, "y gap to #h-dot").toBeLessThanOrEqual(6);
  expect(r.ink).toBe(r.hero);
  expect(r.head).toBe("rgb(204, 100, 116)");
  await context.close();
});

test("ac_18 the spine bends widely, drifts right and never crosses text (desktop)", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const page = await context.newPage();
  await page.goto("/");
  await settle(page, 1500);
  const heroBottom = await page.evaluate(() => document.getElementById("hero")!.getBoundingClientRect().bottom);
  const pts = (await samples(page)).filter((p) => p.y > heroBottom);
  expect(pts.length).toBeGreaterThan(100);
  expect(reversals(pts), "direction changes").toBeGreaterThanOrEqual(6);

  const info = await page.evaluate(() => {
    const band = document.querySelector<HTMLElement>("#introduction .band")!.getBoundingClientRect();
    const anchors = Array.from(document.querySelectorAll<HTMLElement>("#paper .pt"))
      .filter((e) => e.offsetParent !== null)
      .map((e) => e.getBoundingClientRect())
      .sort((a, b) => a.top - b.top)
      .map((r) => r.left);
    const sel = ".note :is(h2, h3, p, li, a), .rail :is(p, li), figcaption";
    const boxes = Array.from(document.querySelectorAll<HTMLElement>(sel))
      .filter((e) => e.offsetParent !== null && e.getBoundingClientRect().width > 0)
      .map((e) => {
        const r = e.getBoundingClientRect();
        return { l: r.left - 2, r: r.right + 2, t: r.top - 2, b: r.bottom + 2, what: e.tagName + " " + (e.textContent || "").trim().slice(0, 30) };
      });
    return { bandL: band.left, bandW: band.width, anchors, boxes };
  });
  // x-range inside the band area (ignore the opening sweep from the hero, which happens above #introduction)
  const introTop = await page.evaluate(() => document.getElementById("introduction")!.getBoundingClientRect().top);
  const inner = pts.filter((p) => p.y > introTop);
  const xs = inner.map((p) => p.x);
  expect(Math.max(...xs) - Math.min(...xs), "x range").toBeGreaterThanOrEqual(0.45 * info.bandW);
  expect(info.anchors.length).toBeGreaterThanOrEqual(7);
  const a = info.anchors, mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  expect(mean(a.slice(-3)), "drifts right").toBeGreaterThan(mean(a.slice(0, 3)));
  const hits: string[] = [];
  for (const p of pts) {
    for (const b of info.boxes) {
      if (p.x > b.l && p.x < b.r && p.y > b.t && p.y < b.b) { hits.push(`${b.what} @${Math.round(p.x)},${Math.round(p.y)}`); break; }
    }
  }
  expect(Array.from(new Set(hits.map((h) => h.split(" @")[0])))).toEqual([]);
  await context.close();
});

test("ac_19 phones: the spine runs down the left gutter with gentle bends", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.mobile, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/");
  await settle(page, 1500);
  const introTop = await page.evaluate(() => document.getElementById("introduction")!.getBoundingClientRect().top);
  const pts = (await samples(page)).filter((p) => p.y > introTop);
  expect(pts.length).toBeGreaterThan(50);
  expect(Math.max(...pts.map((p) => p.x)), "max x").toBeLessThanOrEqual(36);
  expect(reversals(pts)).toBeGreaterThanOrEqual(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});

test("ac_20 figures and spine draw on scroll; text finishes streaming", async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const page = await context.newPage();
  await page.goto("/");
  await settle(page, 1200);
  const before = await page.evaluate(() => {
    const s = document.getElementById("introduction")!;
    const stroke = s.querySelector<SVGElement>("figure svg [pathLength]")!;
    return { on: s.classList.contains("on"), off: parseFloat(getComputedStyle(stroke).strokeDashoffset) };
  });
  expect(before.on).toBe(false);
  expect(before.off).toBeGreaterThan(0.5);
  await scrollAll(page);
  const after = await page.evaluate(() => {
    const p = document.querySelector<SVGPathElement>("svg#spine path.sp-ink")!;
    return {
      notOn: Array.from(document.querySelectorAll("#paper .ch")).filter((s) => !s.classList.contains("on")).map((s) => s.id || s.className),
      off: Math.abs(parseFloat(getComputedStyle(p).strokeDashoffset || "0")),
      hiddenTokens: document.querySelectorAll(".tk:not(.on)").length,
      carets: document.querySelectorAll(".caret").length,
    };
  });
  expect(after.notOn).toEqual([]);
  expect(after.off).toBeLessThan(4);
  expect(after.hiddenTokens).toBe(0);
  expect(after.carets).toBe(0);
  await context.close();
});

test("ac_20 reduced motion: spine and figures finished on load", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await settle(page, 1500);
  const r = await page.evaluate(() => {
    const p = document.querySelector<SVGPathElement>("svg#spine path.sp-ink")!;
    const strokes = Array.from(document.querySelectorAll<SVGElement>("#paper figure svg [pathLength]"));
    const hidden = Array.from(document.querySelectorAll<HTMLElement>("#paper *")).filter((e) => {
      const cs = getComputedStyle(e);
      return cs.opacity === "0" && e.getBoundingClientRect().width > 0 && !e.closest("[aria-hidden='true']");
    });
    return {
      off: Math.abs(parseFloat(getComputedStyle(p).strokeDashoffset || "0")),
      undrawn: strokes.filter((s) => parseFloat(getComputedStyle(s).strokeDashoffset || "0") > 0.01).length,
      hidden: hidden.map((e) => e.tagName + "." + e.className).slice(0, 5),
    };
  });
  expect(r.off).toBeLessThan(1);
  expect(r.undrawn).toBe(0);
  expect(r.hidden).toEqual([]);
  await context.close();
});

test("ac_21 story pieces and dates are null in config and never reach the built site", async ({ page }) => {
  const cfg = read(path.join(process.cwd(), "src", "config", "site.ts"));
  const story = cfg.slice(cfg.indexOf("story:"), cfg.indexOf("email:"));
  for (const k of ["enrolled", "minor", "founded", "leadScraper", "backtester", "openclips", "whyEconomics", "learningAI", "whyNorthstar", "gotWrong"]) {
    expect(story, k).toMatch(new RegExp(`${k}:\\s*null`));
  }
  await page.goto("/");
  await expect(page.locator("#paper .ph")).toHaveCount(0);
  const text = await page.locator("#paper").innerText();
  expect(text).not.toMatch(/\[[^\]]*\]/);
  // a footnote number shows only when its footnote does
  expect(await page.locator("#paper .fnref").count()).toBe(await page.locator("#paper .fn").count());
  const rail = (await page.locator("#paper .rail").allInnerTexts()).join(" ");
  const years = rail.match(/\b(19|20)\d{2}\b/g) ?? [];
  expect(years.filter((y) => y !== "2027")).toEqual([]);
});

test("ac_22 cursor guide follows the spine; no custom cursor on touch", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const page = await context.newPage();
  await page.goto("/");
  await settle(page, 1000);
  await page.evaluate(() => document.getElementById("method")!.scrollIntoView({ block: "start" }));
  await scrollAllTo(page, "method");
  // find an empty spot in the band at a height where the spine is drawn
  const spot = await page.evaluate(() => {
    const band = document.querySelector<HTMLElement>("#method .band")!.getBoundingClientRect();
    const y = Math.min(innerHeight - 40, Math.max(band.top + 10, 120));
    const x = band.right - 6;
    return { x, y, label: document.getElementById("method")!.dataset.label };
  });
  await page.mouse.move(spot.x - 40, spot.y);
  await page.mouse.move(spot.x, spot.y, { steps: 4 });
  await settle(page, 600);
  const g = await page.evaluate(() => {
    const guide = document.querySelector<HTMLElement>(".sp-guide")!;
    return { op: parseFloat(getComputedStyle(guide).opacity), w: guide.getBoundingClientRect().width, label: document.querySelector(".sp-readout")!.textContent };
  });
  expect(g.op).toBeGreaterThan(0.5);
  expect(g.w).toBeGreaterThan(10);
  expect(g.label).toBe(spot.label);
  const link = page.locator("#method .note a").first();
  await link.scrollIntoViewIfNeeded();
  await link.hover();
  await settle(page, 500);
  expect(parseFloat(await page.evaluate(() => getComputedStyle(document.querySelector(".sp-guide")!).opacity))).toBeLessThan(0.5);
  await context.close();

  const touch = await browser.newContext({ viewport: VIEWPORTS.mobile, hasTouch: true, isMobile: true });
  const tp = await touch.newPage();
  await tp.goto("/");
  await settle(tp, 1000);
  expect(await tp.locator(".cur").count()).toBe(0);
  await touch.close();
});

/** Scroll down in steps until the section's top is near the top of the viewport, so the spine draws past it. */
async function scrollAllTo(page: Page, id: string) {
  const target = await page.evaluate((i) => document.getElementById(i)!.getBoundingClientRect().top + scrollY - 40, id);
  for (let y = 0; y <= target; y += 600) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(50);
  }
  await page.evaluate((v) => window.scrollTo(0, v), target);
  await page.waitForTimeout(2500);
}
