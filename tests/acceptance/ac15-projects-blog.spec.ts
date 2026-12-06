import { test, expect } from "@playwright/test";
import { SLUGS, blogPostUrls } from "./helpers";

test("ac_15 home lists the 4 projects in a numbered contents list", async ({ page }) => {
  await page.goto("/");
  for (const s of SLUGS) {
    const n = await page.locator(`ol a[href="/projects/${s}"], ol a[href="/projects/${s}/"]`).count();
    expect(n, `ol link to /projects/${s}`).toBeGreaterThanOrEqual(1);
  }
});

for (const s of SLUGS) {
  test(`ac_15 project page ${s} has h1, abstract, sections, stack and status`, async ({ page }) => {
    await page.goto(`/projects/${s}`);
    await expect(page.locator("h1")).toHaveCount(1);
    expect((await page.locator("h1").innerText()).trim().length).toBeGreaterThan(2);
    expect(await page.locator("main p, article p").count()).toBeGreaterThanOrEqual(1);
    expect(await page.locator("h2").count()).toBeGreaterThanOrEqual(2);
    const text = await page.locator("body").innerText();
    expect(text).toMatch(/stack/i);
    expect(text).toMatch(/status/i);
  });
}

test("ac_15 blog lists exactly one placeholder post and the post is noindex", async ({ page }) => {
  await page.goto("/blog");
  const hrefs = await page.locator("main a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href") || ""));
  const posts = Array.from(new Set(hrefs.filter((h) => /^\/blog\/[^/]+\/?$/.test(h))));
  expect(posts.length).toBe(1);
  expect(await page.locator("body").innerText()).toMatch(/placeholder/i);
  await page.goto(posts[0]);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(blogPostUrls().length).toBe(1);
});
