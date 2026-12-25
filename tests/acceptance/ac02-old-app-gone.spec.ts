import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { ROOT, SRC, read, walk } from "./helpers";

test("ac_2 old React app and deps are gone", () => {
  expect(fs.existsSync(path.join(SRC, "App.tsx"))).toBe(false);
  expect(walk(path.join(SRC, "components", "ui"), (f) => /\.tsx$/.test(f))).toEqual([]);
  const pkg = JSON.parse(read(path.join(ROOT, "package.json")));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const banned = Object.keys(deps).filter((d) => d === "react" || d === "react-dom" || d === "@supabase/supabase-js" || d === "framer-motion" || d.startsWith("@radix-ui/"));
  expect(banned).toEqual([]);
  expect(deps["astro"]).toBeTruthy();
});

test("ac_2 netlify config builds with npm run build and publishes dist, no SPA catch-all", () => {
  const toml = read(path.join(ROOT, "netlify.toml"));
  expect(toml).toMatch(/command\s*=\s*"npm run build"/);
  expect(toml).toMatch(/publish\s*=\s*"dist"/);
  expect(toml).not.toMatch(/\/\*\s+\/index\.html\s+200/);
  expect(toml).not.toMatch(/from\s*=\s*"\/\*"[\s\S]{0,80}to\s*=\s*"\/index\.html"/);
  const redir = path.join(ROOT, "public", "_redirects");
  if (fs.existsSync(redir)) expect(read(redir)).not.toMatch(/^\s*\/\*\s+\/index\.html/m);
  const rootRedir = path.join(ROOT, "_redirects");
  if (fs.existsSync(rootRedir)) expect(read(rootRedir)).not.toMatch(/^s*/*s+/index.html/m);
});

test("ac_2 .npmrc has no pnpm-only keys", () => {
  const f = path.join(ROOT, ".npmrc");
  if (fs.existsSync(f)) expect(read(f)).not.toMatch(/strict-peer-dependencies|auto-install-peers|resolution-mode/);
});
