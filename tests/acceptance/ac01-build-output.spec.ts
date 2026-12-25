import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { DIST, SLUGS, blogPostUrls } from "./helpers";

test("ac_1 build output has all required pages", () => {
  const required = ["index.html", "contact/index.html", "privacy-policy/index.html", "blog/index.html", ...SLUGS.map((s) => `projects/${s}/index.html`)];
  const missing = required.filter((f) => !fs.existsSync(path.join(DIST, f)));
  expect(missing, "missing dist files").toEqual([]);
});

test("ac_1 build output has at least one blog post page", () => {
  expect(blogPostUrls().length).toBeGreaterThanOrEqual(1);
});

test("ac_1 build is Astro (generator or astro assets present)", () => {
  const html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
  const astro = /name="generator"\s+content="Astro/i.test(html) || fs.existsSync(path.join(DIST, "_astro"));
  expect(astro).toBeTruthy();
});
