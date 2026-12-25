import { test, expect } from "@playwright/test";
import { VIEWPORTS, expectedUrls } from "./helpers";

test("ac_10 tap targets are at least 44px tall at 390 wide", async ({ browser }) => {
  test.setTimeout(180_000);
  const context = await browser.newContext({ viewport: VIEWPORTS.mobile });
  const problems: string[] = [];
  for (const url of expectedUrls()) {
    const page = await context.newPage();
    await page.goto(url);
    await page.waitForTimeout(800);
    const res: string[] = await page.evaluate(() => {
      const sel = 'header a, header button, nav a, button, input:not([type=hidden]):not([tabindex="-1"]), select, textarea, footer a, a.btn';
      const out: string[] = [];
      for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) {
        if (el.closest('[aria-hidden="true"]') || el.closest("p")) continue;
        if (el.closest('[hidden], [inert]')) continue;
        const name = (el.getAttribute("name") || "").toLowerCase();
        if (/bot|honey/.test(name)) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        let r = el.getBoundingClientRect();
        const type = (el as HTMLInputElement).type;
        let h = r.height;
        if (el.tagName === "INPUT" && (type === "checkbox" || type === "radio")) {
          const wrap = el.closest("label") || (el.id ? document.querySelector(`label[for="${el.id}"]`) : null) || el.parentElement;
          if (wrap) h = Math.max(h, wrap.getBoundingClientRect().height);
        }
        if (r.width === 0 && r.height === 0) continue;
        if (r.right <= 0 || r.left >= window.innerWidth) continue;
        if (h < 43.5) out.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("name") || el.getAttribute("href") || "").trim().slice(0, 30)}" h=${h.toFixed(1)}`);
      }
      return out;
    });
    for (const r of res) problems.push(`${url}: ${r}`);
    await page.close();
  }
  await context.close();
  expect(problems).toEqual([]);
});
