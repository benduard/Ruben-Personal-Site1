import { test, expect, type Page } from "@playwright/test";

/* Criterion 23: figures build piece by piece with scroll while their close-up settles, and a margin index follows the chapter */

const state = (page: Page, id: string) =>
  page.evaluate((i) => {
    const sec = document.getElementById(i)!;
    const svg = sec.querySelector<SVGSVGElement>(".fig .plot svg")!;
    const parts = Array.from(svg.querySelectorAll<SVGElement>("path[pathLength]")).map((p) => parseFloat(getComputedStyle(p).strokeDashoffset));
    const idx = document.querySelector<HTMLElement>(".sp-index")!;
    return {
      drawn: parts.filter((o) => o < 0.02).length,
      undrawn: parts.filter((o) => o > 0.98).length,
      total: parts.length,
      scale: new DOMMatrix(getComputedStyle(svg).transform === "none" ? undefined : getComputedStyle(svg).transform).a,
      index: idx.querySelector(".sp-num")!.lastElementChild?.textContent,
      indexOn: parseFloat(getComputedStyle(idx).opacity),
    };
  }, id);

async function walkTo(page: Page, y: number) {
  const now = await page.evaluate(() => scrollY);
  for (let v = now; v < y; v += 250) { await page.evaluate((t) => scrollTo(0, t), v); await page.waitForTimeout(40); }
  await page.evaluate((t) => scrollTo(0, t), y);
  await page.waitForTimeout(1200);
}

test("ac_23 desktop: Figure 6 is half built and zoomed in mid-approach, then complete at full view", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(800);
  const top = await page.evaluate(() => document.getElementById("backtester-note")!.getBoundingClientRect().top + scrollY);
  await walkTo(page, top - 900 * 0.75);
  const mid = await state(page, "backtester-note");
  expect(mid.drawn, "some pieces drawn").toBeGreaterThan(0);
  expect(mid.undrawn, "some pieces still to come").toBeGreaterThan(0);
  expect(mid.scale, "close-up").toBeGreaterThan(1.01);
  // the line is inside 3.2 (chapter 05) once its head, 62% down the screen, passes the section top
  await walkTo(page, top - 900 * 0.62 + 120);
  expect((await state(page, "backtester-note")).index).toBe("05");
  await walkTo(page, top + 200);
  const end = await state(page, "backtester-note");
  expect(end.undrawn).toBe(0);
  expect(end.drawn).toBe(end.total);
  expect(end.scale).toBeCloseTo(1, 3);
  expect(end.indexOn).toBeGreaterThan(0.9);
  await context.close();
});

test("ac_23 the index is hidden over the hero and not announced", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(800);
  const r = await page.evaluate(() => {
    const idx = document.querySelector<HTMLElement>(".sp-index")!;
    return { op: parseFloat(getComputedStyle(idx).opacity), hidden: idx.getAttribute("aria-hidden") };
  });
  expect(r.op).toBeLessThan(0.1);
  expect(r.hidden).toBe("true");
});
