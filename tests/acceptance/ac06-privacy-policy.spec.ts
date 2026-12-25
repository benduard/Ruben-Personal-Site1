import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { normText } from "./helpers";

const fixture = JSON.parse(fs.readFileSync(path.join(process.cwd(), "tests", "acceptance", "fixtures", "privacy-policy.json"), "utf8")) as { headings: string[]; paragraphs: string[] };

test("ac_6 fixture sanity", () => {
  expect(fixture.headings.length).toBe(10);
  expect(fixture.paragraphs.length).toBe(9);
});

test("ac_6 privacy policy keeps every original heading and paragraph", async ({ page }) => {
  await page.goto("/privacy-policy");
  const text = normText(await page.locator("body").innerText());
  const headingEls = (await page.locator("h1, h2, h3, h4").allInnerTexts()).map(normText);
  const paraEls = (await page.locator("p, li").allInnerTexts()).map(normText);
  const missingH = fixture.headings.filter((h) => !headingEls.some((x) => x === normText(h)));
  expect(missingH, "missing headings").toEqual([]);
  const missingP = fixture.paragraphs.filter((p) => !text.includes(normText(p)) && !paraEls.some((x) => x.includes(normText(p))));
  expect(missingP, "missing paragraphs").toEqual([]);
});
