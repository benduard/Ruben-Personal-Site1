import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { DIST, builtPages, read, getTitle, metaContent, getCanonical, jsonLdBlocks, flattenLd } from "./helpers";

test("ac_3 every built page has unique title, description, canonical, og tags, one h1", () => {
  const pages = builtPages().filter((p) => !/^\/404/.test(p.url));
  expect(pages.length).toBeGreaterThanOrEqual(8);
  const titles = new Map<string, string>();
  const problems: string[] = [];
  for (const p of pages) {
    const html = read(p.file);
    const title = getTitle(html);
    if (!title) problems.push(`${p.url}: no title`);
    else if (titles.has(title)) problems.push(`${p.url}: duplicate title with ${titles.get(title)}`);
    else titles.set(title, p.url);
    if (!metaContent(html, "name", "description")) problems.push(`${p.url}: no meta description`);
    const canon = getCanonical(html);
    if (!canon || !canon.startsWith("https://rubenvalderrama.com")) problems.push(`${p.url}: bad canonical ${canon}`);
    if (!metaContent(html, "property", "og:title")) problems.push(`${p.url}: no og:title`);
    if (!metaContent(html, "property", "og:description")) problems.push(`${p.url}: no og:description`);
    const h1s = (html.match(/<h1[\s>]/gi) || []).length;
    if (h1s !== 1) problems.push(`${p.url}: ${h1s} h1 elements`);
  }
  expect(problems).toEqual([]);
});

test("ac_3 home page has JSON-LD Person", () => {
  const nodes = flattenLd(jsonLdBlocks(read(path.join(DIST, "index.html"))));
  const person = nodes.find((n) => n["@type"] === "Person" || (Array.isArray(n["@type"]) && n["@type"].includes("Person")));
  expect(person, "Person node").toBeTruthy();
  expect(person.name).toBe("Ruben Valderrama");
  expect(JSON.stringify(person.alumniOf)).toContain("Texas A&M");
  const same: string[] = [].concat(person.sameAs || []);
  for (const u of ["https://github.com/benduard", "https://www.linkedin.com/in/ruben-valderrama-27b956328/", "https://www.instagram.com/rubsxen/"]) {
    expect(same.map((s) => s.replace(/\/$/, ""))).toContain(u.replace(/\/$/, ""));
  }
});

test("ac_3 sitemap, robots and llms files exist", () => {
  expect(fs.existsSync(path.join(DIST, "sitemap-index.xml"))).toBe(true);
  const robots = path.join(DIST, "robots.txt");
  expect(fs.existsSync(robots)).toBe(true);
  expect(read(robots)).toMatch(/^Sitemap:\s*\S+/im);
  expect(fs.existsSync(path.join(DIST, "llms.txt"))).toBe(true);
});
