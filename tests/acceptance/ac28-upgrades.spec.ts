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

test("ac_28 the form says it is not connected before the first field, and never demands texting consent", async ({ page }) => {
  await page.goto("/contact");
  const noteFirst = await page.evaluate(() => {
    const note = document.querySelector("[data-offline-note]");
    const live = document.querySelector<HTMLFormElement>('form[name="contact"]')!.dataset.live === "true";
    if (live || !note) return live;
    return note.getBoundingClientRect().height > 0 && !!(note.compareDocumentPosition(document.querySelector("#cf-name")!) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(noteFirst).toBe(true);
  await page.fill("#cf-name", "Test Person");
  await page.fill("#cf-email", "test@example.com");
  await page.selectOption("#cf-inquiry", "hiring-inquiry");
  await page.fill("#cf-message", "This is a test message only.");
  expect(await page.locator('form[name="contact"]').evaluate((f) => (f as HTMLFormElement).checkValidity())).toBe(true);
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
