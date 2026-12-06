import { test, expect } from "@playwright/test";
import { ORIGIN, configEmail } from "./helpers";

test("ac_5 form never fakes success and sends nothing", async ({ page }) => {
  const email = configEmail();
  const requests: { url: string; method: string }[] = [];
  await page.route("**/*", (route) => {
    const req = route.request();
    requests.push({ url: req.url(), method: req.method() });
    if (!req.url().startsWith(ORIGIN)) return route.abort();
    return route.continue();
  });
  await page.goto("/contact");
  const form = page.locator('form[name="contact"]');
  await form.locator('input[name="name"]').fill("Test Person");
  await form.locator('input[name="email"]').fill("test@example.com");
  await form.locator('input[name="smsConsent"]').check();
  await form.locator('select[name="inquiryType"]').selectOption("hiring-inquiry");
  await form.locator('textarea[name="message"]').fill("This is a test message only.");
  const before = requests.length;
  await form.locator('button[type="submit"], input[type="submit"]').first().click();
  await page.waitForTimeout(1500);
  const after = requests.slice(before);
  const posts = requests.filter((r) => r.method === "POST");
  expect(posts, "no POST requests at all").toEqual([]);
  expect(after.filter((r) => !r.url.startsWith(ORIGIN))).toEqual([]);
  const body = await page.locator("body").innerText();
  expect(body).not.toMatch(/sent successfully|message sent|thank you for your message/i);
  const note = page.locator("body").getByText(/not (connected|live)/i).first();
  await expect(note).toBeVisible();
  const noteText = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll("body *")).filter((e) => /not (connected|live)/i.test(e.textContent || "") && !Array.from(e.children).some((c) => /not (connected|live)/i.test(c.textContent || "")));
    return els.map((e) => (e.parentElement?.textContent || "") + " " + (e as HTMLElement).innerHTML).join(" ");
  });
  expect(noteText).toContain(email);
});
