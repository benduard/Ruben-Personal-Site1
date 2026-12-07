import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { allHtmlFiles, read, visibleText, stripScriptsStyles, walk, DIST, SRC } from "./helpers";

const FAB = ["300%", "95% prediction", "75%", "40% increase", "AI Sales Assistant", "Economic Forecasting Platform", "Smart CRM Integration", "How AI Can Boost Sales", "Read More"];

test("ac_7 no fabricated strings or unsplash in built HTML", () => {
  const files = allHtmlFiles();
  expect(files.length).toBeGreaterThan(0);
  const bad: string[] = [];
  for (const f of files) {
    const html = read(f);
    for (const s of FAB) if (html.includes(s)) bad.push(`${f}: ${s}`);
    if (html.includes("images.unsplash.com")) bad.push(`${f}: unsplash`);
  }
  expect(bad).toEqual([]);
});

test("ac_7 no testimonials/reviews headings and no percentage figures in visible text", () => {
  const bad: string[] = [];
  for (const f of allHtmlFiles()) {
    const html = read(f);
    const heads = html.match(/<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>/gi) || [];
    for (const h of heads) if (/testimonial|review/i.test(h.replace(/<[^>]+>/g, ""))) bad.push(`${f}: heading ${h.replace(/<[^>]+>/g, "")}`);
    const t = visibleText(html);
    const m = t.match(/\d+\s?%/g);
    if (m) bad.push(`${f}: percentages ${m.join(",")}`);
    if (/client logos?|trusted by/i.test(t)) bad.push(`${f}: client logos`);
  }
  expect(bad).toEqual([]);
});

test("ac_7 no unsplash anywhere in src", () => {
  const bad = walk(SRC, (f) => /\.(astro|ts|tsx|css|md|mdx|json)$/.test(f)).filter((f) => read(f).includes("images.unsplash.com"));
  expect(bad).toEqual([]);
  expect(fs.existsSync(DIST)).toBe(true);
  void stripScriptsStyles;
});
