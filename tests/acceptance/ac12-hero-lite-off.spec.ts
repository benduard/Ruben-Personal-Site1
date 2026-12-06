import { test, expect } from "@playwright/test";
import { VIEWPORTS, visibleStops } from "./helpers";

test("ac_12 mobile hero plays once and finishes", async ({ browser }) => {
  test.setTimeout(60_000);
  const context = await browser.newContext({ viewport: VIEWPORTS.mobile });
  const page = await context.newPage();
  await page.goto("/");
  await page.locator("figure:has(svg#w)").first().scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelector("svg#w")?.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(14_000);
  await expect(page.locator("#fstate")).toHaveText("Next, your team");
  expect(await visibleStops(page)).toEqual([1, 2, 3, 4, 5]);
  await context.close();
});

test("ac_12 reduced motion shows the finished figure on load", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(1500);
  await expect(page.locator("#fstate")).toHaveText("Next, your team");
  expect(await visibleStops(page)).toEqual([1, 2, 3, 4, 5]);
  await context.close();
});

test("ac_12 javascript disabled shows the finished figure", async ({ browser }) => {
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(1500);
  await expect(page.locator("#fstate")).toHaveText("Next, your team");
  expect(await visibleStops(page)).toEqual([1, 2, 3, 4, 5]);
  await context.close();
});
