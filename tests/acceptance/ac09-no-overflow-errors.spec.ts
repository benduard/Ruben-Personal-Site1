import { test, expect } from "@playwright/test";
import { VIEWPORTS, expectedUrls } from "./helpers";

for (const [vpName, vp] of Object.entries(VIEWPORTS)) {
  test(`ac_9 no overflow, no console or page errors at ${vp.width}x${vp.height}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const context = await browser.newContext({ viewport: vp });
    const problems: string[] = [];
    for (const url of expectedUrls()) {
      const page = await context.newPage();
      page.on("pageerror", (e) => problems.push(`${vpName} ${url}: pageerror ${e.message}`));
      page.on("console", (m) => {
        if (m.type() === "error") problems.push(`${vpName} ${url}: console.error ${m.text()}`);
      });
      page.on("response", (r) => {
        if (r.status() >= 400 && r.url().startsWith("http://127.0.0.1:4333")) problems.push(`${vpName} ${url}: HTTP ${r.status()} ${r.url()}`);
      });
      const resp = await page.goto(url);
      if (!resp || resp.status() !== 200) problems.push(`${vpName} ${url}: status ${resp?.status()}`);
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(500);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, bw: document.body.scrollWidth, iw: window.innerWidth }));
      if (m.sw > m.iw || m.bw > m.iw) problems.push(`${vpName} ${url}: overflow scrollWidth=${m.sw} body=${m.bw} innerWidth=${m.iw}`);
      await page.close();
    }
    await context.close();
    expect(problems).toEqual([]);
  });
}
