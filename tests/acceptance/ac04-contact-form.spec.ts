import { test, expect } from "@playwright/test";

test("ac_4 contact form structure", async ({ page }) => {
  await page.goto("/contact");
  const form = page.locator('form[name="contact"][data-netlify="true"]');
  await expect(form).toHaveCount(1);
  await expect(form.locator('input[type="hidden"][name="form-name"]')).toHaveCount(1);
  // honeypot: some field with name containing "bot" or a data-netlify-honeypot attribute
  const honeypot = await page.evaluate(() => {
    const f = document.querySelector('form[name="contact"]') as HTMLFormElement;
    const attr = f.getAttribute("data-netlify-honeypot");
    if (attr && f.querySelector(`[name="${attr}"]`)) return true;
    return !!f.querySelector('input[name*="bot" i], input[name*="honey" i]');
  });
  expect(honeypot).toBe(true);

  const name = form.locator('input[name="name"]');
  await expect(name).toHaveAttribute("required", /.*/);
  await expect(name).toHaveAttribute("minlength", "2");
  const email = form.locator('input[name="email"]');
  await expect(email).toHaveAttribute("type", "email");
  await expect(email).toHaveAttribute("required", /.*/);
  const phone = form.locator('input[name="phone"]');
  await expect(phone).toHaveAttribute("type", "tel");
  expect(await phone.getAttribute("required")).toBeNull();
  const consent = form.locator('input[name="smsConsent"]');
  await expect(consent).toHaveAttribute("type", "checkbox");
  // Texting consent is a choice, never a condition of sending a message
  expect(await consent.getAttribute("required")).toBeNull();
  await expect(consent).not.toBeChecked();
  const select = form.locator('select[name="inquiryType"]');
  await expect(select).toHaveAttribute("required", /.*/);
  const values = await select.locator("option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value).filter((v) => v !== ""));
  expect(values).toEqual(["project-collaboration", "hiring-inquiry", "ai-solutions", "just-saying-hi", "other"]);
  const msg = form.locator('textarea[name="message"]');
  await expect(msg).toHaveAttribute("required", /.*/);
  await expect(msg).toHaveAttribute("minlength", "10");
  await expect(page.locator('form[name="contact"] a[href*="privacy-policy"]').first()).toBeVisible();
  expect(await page.locator('form[name="contact"] a[href*="privacy-policy"]').count()).toBeGreaterThanOrEqual(1);
});

test("ac_4 form links to SMS terms and privacy policy", async ({ page }) => {
  await page.goto("/contact");
  const links = await page.locator('form[name="contact"] a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute("href") || ""));
  expect(links.some((h) => /privacy-policy/.test(h))).toBe(true);
  expect(links.filter((h) => /privacy-policy|sms/i.test(h)).length).toBeGreaterThanOrEqual(2);
});

test("ac_4 home links to /contact", async ({ page }) => {
  await page.goto("/");
  const n = await page.locator('a[href="/contact"], a[href="/contact/"]').count();
  expect(n).toBeGreaterThanOrEqual(1);
});
