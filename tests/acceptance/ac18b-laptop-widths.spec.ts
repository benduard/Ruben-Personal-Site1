import { test, expect } from "@playwright/test";

/* Criterion 18 at common laptop widths: figures never overlap the notes, and the spine never crosses text */
for (const vp of [{ width: 1024, height: 768 }, { width: 1280, height: 800 }, { width: 1366, height: 768 }]) {
  test(`ac_18 laptop ${vp.width}: figures stay in the band and the spine avoids text`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: vp });
    const page = await context.newPage();
    await page.goto("/");
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => {
      const inter = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const notes = Array.from(document.querySelectorAll<HTMLElement>("#paper .note :is(h2, h3, p, li, a)")).filter((e) => e.offsetParent !== null).map((e) => e.getBoundingClientRect());
      const figs = Array.from(document.querySelectorAll<HTMLElement>("#paper figure, #paper figcaption")).map((e) => e.getBoundingClientRect());
      const overlaps = figs.filter((f) => notes.some((n) => inter(f, n))).length;
      const svg = document.querySelector<SVGSVGElement>("svg#spine")!;
      const p = svg.querySelector<SVGPathElement>("path.sp-ink")!;
      const s = svg.getBoundingClientRect();
      const heroBottom = document.getElementById("hero")!.getBoundingClientRect().bottom;
      const boxes = Array.from(document.querySelectorAll<HTMLElement>(".note :is(h2, h3, p, li, a), .rail :is(p, li), figcaption"))
        .filter((e) => e.offsetParent !== null)
        .map((e) => e.getBoundingClientRect());
      let hits = 0;
      const L = p.getTotalLength();
      for (let l = 0; l <= L; l += 6) {
        const q = p.getPointAtLength(l);
        const x = s.left + q.x, y = s.top + q.y;
        if (y <= heroBottom) continue;
        if (boxes.some((b) => x > b.left - 2 && x < b.right + 2 && y > b.top - 2 && y < b.bottom + 2)) hits++;
      }
      return { overlaps, hits, overflow: document.documentElement.scrollWidth > innerWidth };
    });
    expect(r.overlaps, "figures overlapping notes").toBe(0);
    expect(r.hits, "spine samples on text").toBe(0);
    expect(r.overflow).toBe(false);
    await context.close();
  });
}
