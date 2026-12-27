import { test, expect } from "@playwright/test";
import path from "node:path";
import { DIST, SRC, allHtmlFiles, read, visibleText, walk } from "./helpers";

const isTest = (f: string) => /\.(test|spec)\.[jt]sx?$/.test(f) || f.includes(`${path.sep}__tests__${path.sep}`);
const srcFiles = () => walk(SRC, (f) => /\.(astro|ts|tsx|js|mjs|css|md|mdx|html|svg|json)$/.test(f) && !isTest(f));
const distFiles = () => walk(DIST, (f) => /\.(html|css|js|mjs)$/.test(f));
const isGsapVendor = (txt: string) => /GreenSock|_gsap|gsap\.registerPlugin|CSSPlugin/.test(txt);

function scan(files: string[], re: RegExp, skipVendorJs = false): string[] {
  const out: string[] = [];
  for (const f of files) {
    const txt = read(f);
    if (skipVendorJs && /\.m?js$/.test(f) && (isGsapVendor(txt) || txt.length > 40000)) continue;
    const m = txt.match(re);
    if (m) out.push(`${path.relative(process.cwd(), f)}: ${m[0]}`);
  }
  return out;
}

function parseColor(s: string): [number, number, number] | null {
  let m = s.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.split("").map((c) => c + c).join("");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  if (m) return [Math.round(+m[1]), Math.round(+m[2]), Math.round(+m[3])];
  return null;
}
const COLOR_RE = /#[0-9a-f]{8}\b|#[0-9a-f]{6}\b|#[0-9a-f]{3,4}\b|rgba?\([^)]*\)/gi;
const isGrey = (c: [number, number, number]) => Math.max(...c) - Math.min(...c) <= 24;
function nonGreyColors(s: string): Set<string> {
  const set = new Set<string>();
  for (const c of s.match(COLOR_RE) || []) {
    const p = parseColor(c);
    if (p && !isGrey(p)) set.add(p.join(","));
  }
  return set;
}

function balanced(txt: string, start: number): string {
  let depth = 0;
  for (let i = start; i < txt.length; i++) {
    if (txt[i] === "(") depth++;
    else if (txt[i] === ")") {
      depth--;
      if (depth === 0) return txt.slice(start, i + 1);
    }
  }
  return txt.slice(start);
}

test("ac_8 no purple or violet", () => {
  const re = /purple|violet|#9333ea|#9E00FF|rgba\(\s*147\s*,\s*51\s*,\s*234/i;
  expect([...scan(srcFiles(), re), ...scan(distFiles(), re, true)]).toEqual([]);
});

test("ac_8 no gradients between two different hues", () => {
  const bad: string[] = [];
  for (const f of [...srcFiles(), ...distFiles()]) {
    const txt = read(f);
    const re = /(?:linear|radial|conic)-gradient\(/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(txt))) {
      const body = balanced(txt, m.index + m[0].length - 1);
      const cols = nonGreyColors(body);
      if (cols.size > 1) bad.push(`${path.relative(process.cwd(), f)}: ${body.slice(0, 100)}`);
    }
    // tailwind from-/via-/to- with different named colors
    const tw = txt.match(/\b(?:from|via|to)-(?:\[#[0-9a-f]{3,8}\]|(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})/gi);
    if (tw && new Set(tw.map((s) => s.replace(/^(from|via|to)-/i, ""))).size > 1) bad.push(`${path.relative(process.cwd(), f)}: tailwind gradient ${tw.join(" ")}`);
  }
  expect(bad).toEqual([]);
});

test("ac_8 no colored glow shadows", () => {
  const bad: string[] = [];
  const decl = /(box-shadow|drop-shadow|text-shadow)\s*[:(]([^;}]*)/gi;
  for (const f of [...srcFiles(), ...distFiles()]) {
    const txt = read(f);
    let m: RegExpExecArray | null;
    while ((m = decl.exec(txt))) {
      const val = m[2];
      // split on commas outside parens
      const parts: string[] = [];
      let depth = 0, cur = "";
      for (const ch of val) {
        if (ch === "(") depth++;
        if (ch === ")") depth--;
        if (ch === "," && depth === 0) { parts.push(cur); cur = ""; } else cur += ch;
      }
      parts.push(cur);
      for (const part of parts) {
        const withoutColors = part.replace(COLOR_RE, " ");
        const nums = [...withoutColors.matchAll(/(-?[\d.]+)(px|rem)?/g)].map((n) => (n[2] === "rem" ? +n[1] * 16 : +n[1]));
        const blur = nums.length >= 3 ? nums[2] : 0;
        if (blur >= 8 && nonGreyColors(part).size > 0) bad.push(`${path.relative(process.cwd(), f)}: ${m[0].slice(0, 100)}`);
      }
    }
    for (const t of txt.match(/shadow-\[[^\]]+\]/g) || []) {
      const v = t.replace(/_/g, " ");
      const nums = [...v.replace(COLOR_RE, " ").matchAll(/(-?[\d.]+)px/g)].map((n) => +n[1]);
      if (nums.length >= 3 && nums[2] >= 8 && nonGreyColors(v).size > 0) bad.push(`${path.relative(process.cwd(), f)}: ${t}`);
    }
  }
  expect(bad).toEqual([]);
});

test("ac_8 backdrop blur only in the Liquid Glass nav", () => {
  const re = /backdrop-filter|backdrop-blur|-webkit-backdrop/i;
  const nav = ["Nav.astro", "nav.ts"].map((f) => path.sep + f);
  expect(scan(srcFiles().filter((f) => !nav.some((n) => f.endsWith(n))), re)).toEqual([]);
});

test("ac_8 no emoji and no exclamation marks in visible built text", () => {
  const bad: string[] = [];
  for (const f of allHtmlFiles()) {
    const t = visibleText(read(f));
    const emoji = t.replace(/[©®™←-⇿]/g, "").match(/\p{Extended_Pictographic}/u);
    if (emoji) bad.push(`${path.relative(process.cwd(), f)}: emoji ${emoji[0]}`);
    if (t.includes("!")) bad.push(`${path.relative(process.cwd(), f)}: exclamation near "${t.slice(Math.max(0, t.indexOf("!") - 30), t.indexOf("!") + 5)}"`);
  }
  expect(bad).toEqual([]);
});

test("ac_8 no uppercase text-transform", () => {
  const bad = [
    ...scan(srcFiles(), /text-transform\s*:\s*uppercase/i),
    ...scan(distFiles().filter((f) => /\.(css|html)$/.test(f)), /text-transform\s*:\s*uppercase/i),
    ...scan(srcFiles(), /class(?:Name)?\s*=\s*["'{`][^"'`]*\buppercase\b/),
    ...scan(srcFiles(), /class:list=\{[^}]*["']uppercase["']/),
  ];
  expect(bad).toEqual([]);
});

test("ac_8 no Northstar tokens", () => {
  const re = /#f4efe6|#c2410c|Newsreader/i;
  expect([...scan(srcFiles(), re), ...scan(distFiles(), re)]).toEqual([]);
});

test("ac_8 no banned marketing words", () => {
  const re = /AI-powered|supercharge|seamless|\bunlock|cutting-edge|revolutionize/i;
  expect([...scan(srcFiles(), re), ...scan(distFiles(), re, true)]).toEqual([]);
});

test("ac_8 no animate-pulse / animate-ping", () => {
  const re = /animate-pulse|animate-ping/;
  expect([...scan(srcFiles(), re), ...scan(distFiles(), re, true)]).toEqual([]);
});
