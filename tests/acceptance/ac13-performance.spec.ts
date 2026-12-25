import { test, expect } from "@playwright/test";
import { expectedUrls, VIEWPORTS } from "./helpers";

test("ac_13 no gsap anywhere, no CDN or Google font requests, small JS off home, graphite body", async ({ browser }) => {
  test.setTimeout(180_000);
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const problems: string[] = [];
  for (const url of expectedUrls()) {
    const page = await context.newPage();
    const urls: string[] = [];
    const sizes: Promise<number>[] = [];
    page.on("request", (r) => urls.push(r.url()));
    page.on("response", (r) => {
      if (r.request().resourceType() === "script") sizes.push(r.body().then((b) => b.length).catch(() => 0));
    });
    await page.goto(url);
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(500);
    for (const u of urls) {
      if (/fonts\.googleapis\.com|gstatic|jsdelivr|unpkg|cdnjs/i.test(u)) problems.push(`${url}: external ${u}`);
      if (/gsap/i.test(u)) problems.push(`${url}: gsap requested ${u}`);
    }
    if (url !== "/") {
      const total = (await Promise.all(sizes)).reduce((a, b) => a + b, 0);
      if (total >= 20_000) problems.push(`${url}: JS total ${total} bytes`);
    }
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    if (bg !== "rgb(20, 20, 21)") problems.push(`${url}: body background ${bg}`);
    await page.close();
  }
  await context.close();
  expect(problems).toEqual([]);
});

test("ac_13 home needs no animation library and keeps its JS small", async ({ page }) => {
  const urls: string[] = [];
  const sizes: Promise<number>[] = [];
  page.on("request", (r) => urls.push(r.url()));
  page.on("response", (r) => {
    if (r.request().resourceType() === "script") sizes.push(r.body().then((b) => b.length).catch(() => 0));
  });
  await page.goto("/");
  await page.waitForTimeout(2500);
  expect(urls.some((u) => u.startsWith("http://127.0.0.1:4333"))).toBe(true);
  expect(urls.some((u) => /gsap|fonts\.googleapis\.com|gstatic|jsdelivr|unpkg|cdnjs/i.test(u))).toBe(false);
  const total = (await Promise.all(sizes)).reduce((a, b) => a + b, 0);
  expect(total, "home JS bytes").toBeLessThan(40_000);
});
