import { test, expect } from "@playwright/test";
import { configEmail } from "./helpers";

test("ac_4 the contact page gives the email address and has no form", async ({ page }) => {
  await page.goto("/contact");
  const email = configEmail();
  await expect(page.locator(`main a[href="mailto:${email}"]`)).toHaveText(email);
  await expect(page.locator("form")).toHaveCount(0);
});

test("ac_4 home links to /contact", async ({ page }) => {
  await page.goto("/");
  const n = await page.locator('a[href="/contact"], a[href="/contact/"]').count();
  expect(n).toBeGreaterThanOrEqual(1);
});
