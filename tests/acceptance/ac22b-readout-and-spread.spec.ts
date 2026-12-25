import { test, expect } from "@playwright/test";

/* Criterion 22: the cursor readout never sits on a figure or on text.
   Criterion 18: on laptops the figures use the band instead of leaving a wide empty gap before the notes. */
for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
  test(`ac_22 readout stays off figures and text at ${vp.width}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const context = await browser.newContext({ viewport: vp });
    const page = await context.newPage();
    await page.goto("/");
    await page.waitForTimeout(800);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 500) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(40); }
    await page.waitForTimeout(3000);
    const bad: string[] = [];
    let shown = 0;
    for (const id of ["introduction", "models", "method", "lead-scraper-note", "backtester-note", "openclips-note", "future-work"]) {
      await page.evaluate((i) => window.scrollTo({ top: document.getElementById(i)!.getBoundingClientRect().top + scrollY, behavior: "instant" }), id);
      await page.waitForTimeout(600);
      for (let y = 60; y < vp.height - 40; y += 70) {
        for (let x = 30; x < vp.width * 0.62; x += 60) {
          await page.mouse.move(x, y);
          const r = await page.evaluate(() => {
            const ro = document.querySelector<HTMLElement>(".sp-readout");
            if (!ro || parseFloat(getComputedStyle(ro).opacity) < 0.5 || !document.documentElement.classList.contains("sp-guide-on")) return null;
            const a = ro.getBoundingClientRect();
            const boxes = Array.from(document.querySelectorAll<HTMLElement>("#paper .fig .plot svg, #paper figcaption, #paper .rail p, #paper .note :is(h2, h3, p, li, a)"))
              .map((e) => ({ r: e.getBoundingClientRect(), w: e.tagName + " " + (e.textContent || "").trim().slice(0, 20) }));
            const hit = boxes.find(({ r: b }) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top);
            return { hit: hit ? hit.w : "", text: ro.textContent };
          });
          if (r) { shown++; if (r.hit) bad.push(`${id} (${x},${y}) "${r.text}" on ${r.hit}`); }
        }
      }
    }
    expect(shown, "readout shown at some positions").toBeGreaterThan(10);
    expect(bad.slice(0, 8)).toEqual([]);
    await context.close();
  });
}

for (const vp of [{ width: 1366, height: 768 }, { width: 1280, height: 800 }]) {
  test(`ac_18 laptop ${vp.width}: figures spread across the band`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: vp });
    const page = await context.newPage();
    await page.goto("/");
    await page.waitForTimeout(1000);
    const r = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll<HTMLElement>("#paper .ch")).filter((s) => s.querySelector(".fig:not(.cap-below)"));
      return rows.map((s) => {
        const band = s.querySelector(".band")!.getBoundingClientRect();
        const fig = s.querySelector(".fig")!.getBoundingClientRect();
        return { fill: fig.width / band.width, rightGap: band.right - fig.right, plot: s.querySelector(".plot")!.getBoundingClientRect().width };
      });
    });
    // figures are large enough, and together they reach across the band rather than all hugging its left edge
    for (const row of r) expect(row.fill, "figure share of band").toBeGreaterThan(0.6);
    expect(Math.min(...r.map((x) => x.rightGap)), "some figure reaches the right side").toBeLessThan(40);
    await context.close();
  });
}
