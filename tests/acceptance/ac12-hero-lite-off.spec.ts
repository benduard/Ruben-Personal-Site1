import { test, expect, type Page } from "@playwright/test";
import { VIEWPORTS } from "./helpers";

/* Criterion 12 (round 3): Figure 1 finishes playing in, and is complete without motion or without JS */

const finished = (page: Page) =>
  page.evaluate(() => {
    const vis = (el: Element) => {
      let n: Element | null = el, op = 1;
      while (n && n.tagName.toLowerCase() !== "figure") { op *= parseFloat(getComputedStyle(n).opacity); n = n.parentElement; }
      return op;
    };
    const dot = document.getElementById("h-dot")!;
    const r = dot.getBoundingClientRect();
    return {
      pts: document.querySelectorAll("#h-pts .dpt").length,
      dotSize: r.width,
      dotVis: vis(dot),
      trail: (document.getElementById("h-trail")!.getAttribute("d") || "").length,
      trailVis: vis(document.getElementById("h-trail")!),
      bandVis: vis(document.getElementById("h-band")!),
      running: document.getAnimations().filter((a) => a.playState === "running" && (a as CSSAnimation).effect?.getComputedTiming().endTime !== Infinity).length,
      h1: getComputedStyle(document.querySelector("#hero h1 .ln > span")!).transform,
    };
  });

for (const [name, vp] of [["desktop", VIEWPORTS.desktop], ["phone", VIEWPORTS.mobile]] as const) {
  test(`ac_12 ${name}: Figure 1 plays in once and settles on the finished picture`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: vp });
    const page = await context.newPage();
    await page.goto("/");
    await page.waitForTimeout(4500);
    const r = await finished(page);
    expect(r.pts).toBe(12);
    expect(r.dotSize).toBeGreaterThan(8);
    expect(r.dotVis).toBeGreaterThan(0.99);
    expect(r.trailVis).toBeGreaterThan(0.99);
    expect(r.bandVis).toBeGreaterThan(0.1);
    expect(r.running, "nothing still animating").toBe(0);
    await context.close();
  });
}

test("ac_12 reduced motion shows the finished figure on load", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(300);
  const r = await finished(page);
  expect(r.pts).toBe(12);
  expect(r.dotSize).toBeGreaterThan(8);
  expect(r.dotVis).toBeGreaterThan(0.99);
  expect(r.trail).toBeGreaterThan(20);
  expect(r.h1 === "none" || r.h1 === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
  await context.close();
});

test("ac_12 javascript disabled shows the finished figure", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(500);
  const r = await finished(page);
  expect(r.pts).toBe(12);
  expect(r.dotSize).toBeGreaterThan(8);
  expect(r.dotVis).toBeGreaterThan(0.99);
  expect(r.trailVis).toBeGreaterThan(0.99);
  await expect(page.locator("#hero figcaption")).toContainText("Figure 1.");
  await context.close();
});
