import { test, expect } from "@playwright/test";

/* Criterion 17 at laptop widths: the spine still leaves the hero's final dot */
for (const vp of [{ width: 1280, height: 800 }, { width: 1366, height: 768 }]) {
  test(`ac_17 laptop ${vp.width}: spine starts at the hero's final dot`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: vp });
    const page = await context.newPage();
    await page.goto("/");
    await page.waitForTimeout(1200);
    const h = await page.evaluate(() => { const e = document.getElementById("hero")!; return e.offsetTop + e.offsetHeight; });
    for (let y = 0; y < h; y += 400) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(60); }
    await page.evaluate(() => { const e = document.getElementById("hero")!; window.scrollTo(0, e.offsetTop + e.offsetHeight - innerHeight + 4); });
    await page.waitForTimeout(2500);
    const r = await page.evaluate(() => {
      const dot = document.getElementById("h-dot")!.getBoundingClientRect();
      const svg = document.querySelector<SVGSVGElement>("svg#spine")!;
      const q = svg.querySelector<SVGPathElement>("path.sp-ink")!.getPointAtLength(0);
      const s = svg.getBoundingClientRect();
      return Math.hypot(s.left + q.x - (dot.left + dot.width / 2), s.top + q.y - (dot.top + dot.height / 2));
    });
    expect(r).toBeLessThanOrEqual(6);
    await context.close();
  });
}

test("ac_20 reduced motion: figures are drawn on first paint, with no transition", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(100);
  const undrawn = await page.evaluate(() =>
    Array.from(document.querySelectorAll<SVGElement>("#paper figure svg [pathLength]")).filter((s) => parseFloat(getComputedStyle(s).strokeDashoffset || "0") > 0.01).length,
  );
  expect(undrawn).toBe(0);
  await context.close();
});
