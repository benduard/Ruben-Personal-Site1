import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { DIST, VIEWPORTS, allHtmlFiles, builtPages, expectedUrls, hrefs, read } from "./helpers";

function resolves(href: string): boolean {
  const clean = href.split("#")[0].split("?")[0];
  if (clean === "") return true;
  const rel = decodeURIComponent(clean).replace(/^\//, "");
  const cands = [path.join(DIST, rel, "index.html"), path.join(DIST, rel), path.join(DIST, rel + ".html")];
  return cands.some((c) => fs.existsSync(c) && fs.statSync(c).isFile());
}

test("ac_14 every internal href in dist resolves to a built file", () => {
  const bad: string[] = [];
  for (const f of allHtmlFiles()) {
    for (const h of hrefs(read(f))) {
      if (!h.startsWith("/") || h.startsWith("//")) continue;
      if (!resolves(h)) bad.push(`${path.relative(DIST, f)}: ${h}`);
    }
  }
  expect(bad).toEqual([]);
  expect(builtPages().length).toBeGreaterThan(0);
});

test("ac_14 external links use rel noopener", () => {
  const bad: string[] = [];
  for (const f of allHtmlFiles()) {
    const tags = read(f).match(/<a\b[^>]*>/gi) || [];
    for (const t of tags) {
      const href = (t.match(/\shref\s*=\s*"([^"]*)"/i) || [])[1] || "";
      const external = /^https?:\/\//i.test(href) && !/^https:\/\/rubenvalderrama\.com/i.test(href);
      const blank = /target\s*=\s*"_blank"/i.test(t);
      if (external || blank) {
        const rel = (t.match(/\srel\s*=\s*"([^"]*)"/i) || [])[1] || "";
        if (!/noopener/.test(rel)) bad.push(`${path.relative(DIST, f)}: ${t.slice(0, 120)}`);
      }
    }
  }
  expect(bad).toEqual([]);
});

test("ac_14 /, /contact, /privacy-policy return 200", async ({ request }) => {
  for (const u of ["/", "/contact", "/privacy-policy"]) {
    const r = await request.get(u);
    expect(r.status(), u).toBe(200);
  }
});

test("ac_14 nav on every page has Projects, Writing, Contact and Get in touch", async ({ browser }) => {
  test.setTimeout(120_000);
  const context = await browser.newContext({ viewport: VIEWPORTS.desktop });
  const problems: string[] = [];
  for (const url of expectedUrls()) {
    const page = await context.newPage();
    await page.goto(url);
    const nav = page.locator("nav").first();
    for (const label of ["Projects", "Writing", "Contact"]) {
      const n = await page.locator("nav a, header a").filter({ hasText: new RegExp(`^\s*${label}\s*$`) }).count();
      if (n < 1) problems.push(`${url}: nav missing ${label}`);
    }
    if ((await nav.count()) < 1) problems.push(`${url}: no nav element`);
    const cta = await page.getByText("Get in touch").count();
    if (cta < 1) problems.push(`${url}: no "Get in touch"`);
    await page.close();
  }
  await context.close();
  expect(problems).toEqual([]);
});
