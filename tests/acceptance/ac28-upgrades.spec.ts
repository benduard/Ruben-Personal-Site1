import { test, expect } from "@playwright/test";
import { SLUGS } from "./helpers";

test("ac_28 project numbers on the home page match the project pages", async ({ page }) => {
  await page.goto("/");
  const home: Record<string, string> = {};
  for (const s of SLUGS) {
    const li = page.locator("ol.toc > li", { has: page.locator(`a[href^="/projects/${s}"]`) });
    home[s] = (await li.locator(".n").textContent())!.trim();
  }
  for (const s of SLUGS) {
    await page.goto(`/projects/${s}`);
    const crumb = (await page.locator("article p", { hasText: "Projects" }).first().innerText()).replace(/\s+/g, " ");
    expect(crumb.trim().split("/").pop()!.trim(), s).toBe(home[s]);
  }
});

for (const width of [360, 390, 768, 1024, 1440]) {
  test(`ac_28 project pages fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const s of SLUGS) {
      await page.goto(`/projects/${s}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), s).toBeLessThanOrEqual(0);
    }
  });
}
