import { test, expect, type Page } from "@playwright/test";
import { VIEWPORTS } from "./helpers";

/* Criterion 11 (round 3): the hero is one screen with an interactive Figure 1, never a scroll track */

test("ac_11 server HTML has Ruben Valderrama in the h1", async ({ request }) => {
  const res = await request.get("/");
  expect(res.status()).toBe(200);
  const html = await res.text();
  const h1 = html.match(/<h1[\s\S]*?<\/h1>/i);
  expect(h1).toBeTruthy();
  const text = h1![0].replace(/<[^>]+>/g, " ");
  expect(text).toContain("Ruben");
  expect(text).toContain("Valderrama");
});

const fig = (page: Page) =>
  page.evaluate(() => {
    const dot = document.getElementById("h-dot")!;
    const svg = document.getElementById("w")!.getBoundingClientRect();
    return {
      n: document.querySelectorAll("#h-pts .dpt").length,
      label: document.getElementById("h-n")!.textContent,
      cy: Number(dot.getAttribute("cy")),
      svgTop: svg.top,
      svgBottom: svg.bottom,
      heroH: document.getElementById("hero")!.offsetHeight,
    };
  });

for (const [name, vp] of [["desktop", VIEWPORTS.desktop], ["laptop", { width: 1280, height: 720 }], ["phone", VIEWPORTS.mobile]] as const) {
  test(`ac_11 ${name}: the whole figure is on the first screen and the hero is no taller than the screen`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: vp, ...(name === "phone" ? { hasTouch: true, isMobile: true } : {}) });
    const page = await context.newPage();
    await page.goto("/");
    await page.waitForTimeout(800);
    const r = await fig(page);
    expect(r.svgTop).toBeGreaterThan(0);
    expect(r.svgBottom, "plot bottom within the first screen").toBeLessThanOrEqual(vp.height);
    expect(r.heroH, "no scroll track").toBeLessThanOrEqual(vp.height + 4);
    await context.close();
  });
}

test("ac_11 clicking the plot adds a point, refits, and the page's line follows the forecast", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(4000); // play-in done
  const a = await fig(page);
  expect(a.n).toBe(12);
  expect(a.label).toBe("12");
  // a low point near "now" should pull the forecast down
  const box = (await page.locator("#w").boundingBox())!;
  for (const fx of [0.6, 0.64, 0.66]) await page.mouse.click(box.x + box.width * fx, box.y + box.height * 0.8);
  await page.waitForTimeout(1300);
  const b = await fig(page);
  expect(b.n).toBe(15);
  expect(b.label).toBe("15");
  expect(b.cy - a.cy, "forecast end moved down").toBeGreaterThan(8);
  const gap = await page.evaluate(() => {
    const d = document.getElementById("h-dot")!.getBoundingClientRect();
    const svg = document.querySelector<SVGSVGElement>("svg#spine")!;
    const q = svg.querySelector<SVGPathElement>("path.sp-ink")!.getPointAtLength(0);
    const s = svg.getBoundingClientRect();
    return Math.hypot(s.left + q.x - (d.left + d.width / 2), s.top + q.y - (d.top + d.height / 2));
  });
  expect(gap, "spine starts at the moved dot").toBeLessThanOrEqual(6);
  await expect(page.locator("#h-reset")).toBeVisible();
  await page.locator("#h-reset").click();
  await page.waitForTimeout(1000);
  const c = await fig(page);
  expect(c.n).toBe(12);
  expect(Math.abs(c.cy - a.cy)).toBeLessThan(1);
  await context.close();
});

test("ac_11 phone: a tap adds a point, and a scroll does not", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.mobile, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(3500);
  const box = (await page.locator("#w").boundingBox())!;
  await page.touchscreen.tap(box.x + box.width * 0.4, box.y + box.height * 0.3);
  await page.waitForTimeout(900);
  expect((await fig(page)).n).toBe(13);
  await page.evaluate(() => window.scrollBy(0, 300));
  await page.waitForTimeout(300);
  expect((await fig(page)).n).toBe(13);
  await context.close();
});
