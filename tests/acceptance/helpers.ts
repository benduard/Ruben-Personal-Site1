import type { Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

export const ROOT = process.cwd();
export const DIST = path.join(ROOT, "dist");
export const SRC = path.join(ROOT, "src");
export const ORIGIN = "http://127.0.0.1:4333";
export const SLUGS = ["northstar", "lead-scraper", "backtester", "openclips"];

export function read(p: string): string {
  return fs.readFileSync(p, "utf8");
}

export function walk(dir: string, filter: (f: string) => boolean = () => true): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === "node_modules") continue;
      out.push(...walk(full, filter));
    } else if (filter(full)) out.push(full);
  }
  return out;
}

/** All built HTML pages that are real pages (index.html files; 404 skipped). */
export function builtPages(): { file: string; url: string }[] {
  return walk(DIST, (f) => path.basename(f) === "index.html").map((file) => {
    const rel = path.relative(DIST, path.dirname(file)).split(path.sep).join("/");
    return { file, url: rel === "" ? "/" : `/${rel}/` };
  });
}

export function allHtmlFiles(): string[] {
  return walk(DIST, (f) => f.endsWith(".html"));
}

export function blogPostUrls(): string[] {
  return builtPages()
    .map((p) => p.url)
    .filter((u) => /^\/blog\/[^/]+\/$/.test(u));
}

export function expectedUrls(): string[] {
  const urls = ["/", "/contact/", "/privacy-policy/", "/blog/", ...blogPostUrls(), ...SLUGS.map((s) => `/projects/${s}/`)];
  return Array.from(new Set(urls));
}

export function stripScriptsStyles(html: string): string {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
}

/** Visible text approximation of a built HTML file (no scripts, styles, tags; entities decoded). */
export function visibleText(html: string): string {
  const noSvgDefs = stripScriptsStyles(html)
    .replace(/<head\b[\s\S]*?<\/head>/gi, " ")
    .replace(/<noscript\b[\s\S]*?<\/noscript>/gi, " ");
  return decodeEntities(noSvgDefs.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

export function normText(s: string): string {
  return s
    .replace(/‑/g, "-")
    .replace(/ /g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function metaContent(html: string, attr: "name" | "property", key: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const t of tags) {
    const k = t.match(new RegExp(`${attr}\s*=\s*["']${key}["']`, "i"));
    if (k) {
      const c = t.match(/content\s*=\s*"([^"]*)"|content\s*=\s*'([^']*)'/i);
      if (c) return decodeEntities(c[1] ?? c[2] ?? "");
    }
  }
  return null;
}

export function getTitle(html: string): string | null {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m ? decodeEntities(m[1]).trim() : null;
}

export function getCanonical(html: string): string | null {
  const tags = html.match(/<link\b[^>]*>/gi) || [];
  for (const t of tags) {
    if (/rel\s*=\s*["']canonical["']/i.test(t)) {
      const h = t.match(/href\s*=\s*["']([^"']*)["']/i);
      if (h) return h[1];
    }
  }
  return null;
}

export function jsonLdBlocks(html: string): any[] {
  const out: any[] = [];
  const re = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      out.push(JSON.parse(m[1]));
    } catch {
      /* ignore */
    }
  }
  return out;
}

export function flattenLd(blocks: any[]): any[] {
  const out: any[] = [];
  const visit = (n: any) => {
    if (Array.isArray(n)) return n.forEach(visit);
    if (n && typeof n === "object") {
      out.push(n);
      if (n["@graph"]) visit(n["@graph"]);
    }
  };
  blocks.forEach(visit);
  return out;
}

export function hrefs(html: string): string[] {
  const out: string[] = [];
  const re = /<a\b[^>]*?\shref\s*=\s*"([^"]*)"/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) out.push(decodeEntities(m[1]));
  return out;
}

/** Read the email string out of src/config/site.ts. */
export function configEmail(): string {
  const p = path.join(SRC, "config", "site.ts");
  if (!fs.existsSync(p)) throw new Error("src/config/site.ts does not exist");
  const m = read(p).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (!m) throw new Error("no email found in src/config/site.ts");
  return m[0];
}

export const VIEWPORTS = {
  mobile: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
};

export async function visibleStops(page: Page): Promise<number[]> {
  return page.evaluate(() => {
    const out: number[] = [];
    for (let i = 1; i <= 5; i++) {
      const el = document.querySelector(`[data-stop="${i}"]`);
      if (!el) continue;
      let op = 1;
      let ok = true;
      let n: Element | null = el;
      while (n && n.tagName.toLowerCase() !== "svg" && n !== document.body) {
        const cs = getComputedStyle(n);
        op *= parseFloat(cs.opacity);
        if (cs.display === "none" || cs.visibility === "hidden") ok = false;
        n = n.parentElement;
      }
      if (ok && op > 0.5) out.push(i);
    }
    return out;
  });
}

