import { test, expect } from "@playwright/test";
import { VIEWPORTS, visibleStops } from "./helpers";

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

test("ac_11 desktop hero scrub reaches the finished figure and moves the camera", async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForSelector("svg#w", { state: "attached" });
  await page.waitForTimeout(1500);
  const heroEnd = await page.evaluate(() => {
    const h = document.querySelector("#hero") as HTMLElement;
    const top = h.getBoundingClientRect().top + window.scrollY;
    return Math.max(0, top + h.offsetHeight - window.innerHeight);
  });
  expect(heroEnd).toBeGreaterThan(300); // scrubbed hero must be a tall track
  const boxes = new Set<string>();
  boxes.add((await page.locator("svg#w").getAttribute("viewBox")) || "");
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round((heroEnd * i) / steps));
    await page.waitForTimeout(150);
    boxes.add((await page.locator("svg#w").getAttribute("viewBox")) || "");
  }
  await page.waitForTimeout(2000);
  boxes.add((await page.locator("svg#w").getAttribute("viewBox")) || "");
  expect(boxes.size, `viewBox values seen: ${[...boxes].join(" | ")}`).toBeGreaterThan(1);
  await expect(page.locator("#fnum")).toHaveText("05");
  await expect(page.locator("#fstate")).toHaveText("Next, your team");
  expect(await visibleStops(page)).toEqual([1, 2, 3, 4, 5]);
  await context.close();
});
