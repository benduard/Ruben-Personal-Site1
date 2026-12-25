import { test, expect } from "@playwright/test";

/* Faults found by an independent check of the site, each one fixed: these keep them fixed */

test("ac_29 the page's line is worked out without thousands of slow browser calls", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { calls: number };
    w.calls = 0;
    const real = SVGGeometryElement.prototype.getPointAtLength;
    SVGGeometryElement.prototype.getPointAtLength = function (l) { w.calls++; return real.call(this, l); };
  });
  await page.goto("/");
  await page.waitForTimeout(2500);
  expect(await page.evaluate(() => (window as unknown as { calls: number }).calls)).toBeLessThan(100);
});

test("ac_29 the line's head sits on the line", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForTimeout(800);
  for (const y of [900, 2200, 3600]) {
    await page.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y);
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => {
      const c = document.querySelector("#spine .sp-head")!, base = document.getElementById("paper")!.getBoundingClientRect();
      const ink = document.querySelector<SVGPathElement>("#spine .sp-ink")!;
      const end = ink.getPointAtLength(ink.getTotalLength() - parseFloat(ink.style.strokeDashoffset));
      const x = Number(c.getAttribute("cx")), y = Number(c.getAttribute("cy"));
      return { head: y, want: innerHeight * 0.62 - base.top, off: Math.hypot(x - end.x, y - end.y) };
    });
    expect(Math.abs(r.head - r.want), `at ${y}`).toBeLessThan(8);
    expect(r.off, `head on the drawn end at ${y}`).toBeLessThan(1);
  }
});

for (const width of [320, 360, 390]) {
  test(`ac_29 no sideways scroll at ${width}px, all the way down`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    for (const url of ["/", "/projects/northstar", "/contact"]) {
      await page.goto(url);
      await page.waitForTimeout(500);
      const wide = await page.evaluate(async () => {
        let max = 0;
        for (let y = 0; y < document.documentElement.scrollHeight; y += 700) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 60));
          max = Math.max(max, document.documentElement.scrollWidth - innerWidth);
        }
        return max;
      });
      expect(wide, url).toBeLessThanOrEqual(0);
    }
  });
}

test("ac_29 the hero chart works from the keyboard and keeps focus after a reset", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(800);
  const n = Number(await page.locator("#h-n").textContent());
  await page.locator(".hero-meta a").last().focus();
  await page.keyboard.press("Tab");
  await expect(page.locator("#h-add")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(page.locator("#h-n")).toHaveText(String(n + 2));
  await page.locator("#h-reset").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#h-n")).toHaveText(String(n));
  await expect(page.locator("#h-add")).toBeFocused();
});

test("ac_29 without JavaScript the page does not ask for a click that does nothing", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("#hero .hint")).toBeHidden();
  await context.close();
});

test("ac_29 the email address is never scrambled, even for a moment", async ({ page }) => {
  await page.addInitScript(() => {
    const seen = new Set<string>();
    (window as unknown as { seen: Set<string> }).seen = seen;
    const look = () => { document.querySelectorAll('a[href^="mailto:"]').forEach((a) => seen.add(a.textContent!.trim())); requestAnimationFrame(look); };
    requestAnimationFrame(look);
  });
  await page.goto("/contact");
  await page.waitForTimeout(1800);
  expect(await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen])).toEqual(["rubenvalderrama005@gmail.com"]);
});

test("ac_29 reduced motion: nothing animates and the chapter index follows the scroll", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/about");
  expect(await page.evaluate(() => getComputedStyle(document.querySelector("main h1")!).animationName)).toBe("none");
  await page.goto("/");
  await page.waitForTimeout(500);
  const index = () => page.evaluate(() => ({ on: document.documentElement.classList.contains("sp-index-on"), n: document.querySelector(".sp-num")!.textContent }));
  expect((await index()).on).toBe(false);
  await page.evaluate(() => scrollTo({ top: document.getElementById("backtester-note")!.getBoundingClientRect().top + scrollY - 300, behavior: "instant" }));
  await page.waitForTimeout(300);
  expect(await index()).toEqual({ on: true, n: "05" });
  await context.close();
});

test("ac_29 high-contrast themes: the chart can be seen", async ({ browser }) => {
  for (const colorScheme of ["dark", "light"] as const) {
    const context = await browser.newContext({ forcedColors: "active", colorScheme, reducedMotion: "reduce" });
    const page = await context.newPage();
    const differs = (sel: string, prop: "stroke" | "fill") => page.evaluate(([s, p]) => {
      const lum = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).reduce((a, v) => a + Number(v), 0) / 765;
      const el = document.querySelector(s)!;
      return Math.abs(lum(getComputedStyle(el).getPropertyValue(p)) - lum(getComputedStyle(document.body).backgroundColor));
    }, [sel, prop]);
    await page.goto("/");
    expect(await differs("#h-trail", "stroke"), `${colorScheme} curve`).toBeGreaterThan(0.5);
    for (const s of [".ax", ".s2", ".frame"]) expect(await differs(`#paper .fig ${s}`, "stroke"), `${colorScheme} ${s}`).toBeGreaterThan(0.2);
    await context.close();
  }
});

for (const width of [390, 1280]) {
  test(`ac_29 nothing is cut off at ${width}px when the visitor doubles the text size`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const url of ["/", "/about", "/contact", "/privacy-policy", "/blog", ...["northstar", "lead-scraper", "backtester", "openclips"].map((s) => `/projects/${s}`)]) {
      await page.goto(url);
      await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; document.querySelector("[data-menu]")?.setAttribute("open", ""); });
      await page.waitForTimeout(500);
      const out = await page.evaluate(() => {
        const bad: string[] = document.documentElement.scrollWidth > innerWidth ? [`page is ${document.documentElement.scrollWidth}px wide`] : [];
        for (const el of document.querySelectorAll("h1, h2, h3, p, a, dd, label, summary, input:not([type=checkbox]), textarea")) {
          if (el.closest('svg, .sr-only, [aria-hidden="true"]') || !(el as HTMLElement).offsetParent) continue;
          // the text itself too, since a clipped box hides how wide its words really are
          const text = Array.from(el.childNodes).filter((n) => n.nodeType === 3 || (n as Element).matches?.("span, b, .tw") && !(n as Element).matches(".sr-only")).map((n) => {
            const range = document.createRange();
            range.selectNodeContents(n);
            return range.getBoundingClientRect();
          });
          for (const r of [el.getBoundingClientRect(), ...text]) {
            if (r.width > 1 && (r.right > innerWidth + 1 || r.left < -1) && r.right > 0) bad.push(`${el.tagName} "${el.textContent!.trim().slice(0, 30)}" ${Math.round(r.left)} to ${Math.round(r.right)}`);
          }
        }
        return bad;
      });
      expect(out, url).toEqual([]);
    }
  });
}

test("ac_29 the page ends at the footer after it gets shorter", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForTimeout(800);
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.waitForTimeout(800);
  const gap = await page.evaluate(() => document.documentElement.scrollHeight - (document.querySelector("footer")!.getBoundingClientRect().bottom + scrollY));
  expect(Math.abs(gap)).toBeLessThanOrEqual(2);
});
