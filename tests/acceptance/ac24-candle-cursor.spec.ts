import { test, expect, type Page } from "@playwright/test";

/* Round 4, criteria 24-29: the cursor leaves a candle chart behind it (criterion 26 revised to page-wide at the user's request).
   Contract: .cur .cur-candles holds .cur-c candles; each has a .cur-c-body and .cur-c-wick and a class up or dn. */

type Candle = { x: number; y: number; r: number; b: number; w: number; op: number; up: boolean; dn: boolean; color: string };

const read = (page: Page) =>
  page.evaluate(() => {
    const wrap = document.querySelector<HTMLElement>(".cur .cur-candles");
    if (!wrap) return null;
    const vis = (el: Element) => {
      let n: Element | null = el, op = 1;
      while (n && n !== document.body) { op *= parseFloat(getComputedStyle(n).opacity); n = n.parentElement; }
      return op;
    };
    const candles = Array.from(wrap.querySelectorAll<HTMLElement>(".cur-c")).map((c) => {
      const body = c.querySelector<HTMLElement>(".cur-c-body")!;
      const br = body.getBoundingClientRect();
      const wr = c.querySelector<HTMLElement>(".cur-c-wick")!.getBoundingClientRect();
      // the candle's drawn extent: its body and wick together
      return { x: Math.min(br.left, wr.left), y: Math.min(br.top, wr.top), r: Math.max(br.right, wr.right), b: Math.max(br.bottom, wr.bottom), w: br.width, op: vis(c), up: c.classList.contains("up"), dn: c.classList.contains("dn"), color: getComputedStyle(body).backgroundColor };
    });
    return { trail: vis(wrap), candles, snapshot: wrap.innerHTML + "|" + wrap.getAttribute("style") + "|" + candles.map((c) => c.op.toFixed(3)).join(",") };
  });

async function move(page: Page, x: number, from: number, to: number, steps = 14) {
  for (let i = 0; i <= steps; i++) {
    await page.mouse.move(x + i * 3, from + ((to - from) * i) / steps);
    await page.waitForTimeout(70);
  }
}

const visible = (cs: Candle[]) => cs.filter((c) => c.op > 0.1);
const newest = (cs: Candle[]) => visible(cs).sort((a, b) => b.r - a.r)[0];

function hsl(rgb: string) {
  const [r, g, b] = (rgb.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => +v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = mx === r ? 60 * (((g - b) / d) % 6) : mx === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return { h: (h + 360) % 360, s: s * 100, l: l * 100 };
}

async function open(browser: import("@playwright/test").Browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/");
  await page.waitForTimeout(3500); // hero play-in done
  return { context, page };
}

// empty space under the hero copy, left column
const X = 120, LOW = 880, HIGH = 760;

test("ac_24 moving up forms candles, newest one is up; moving down makes it down", async ({ browser }) => {
  const { context, page } = await open(browser);
  await page.mouse.move(X, LOW);
  await page.waitForTimeout(100);
  await move(page, X, LOW, HIGH);
  const up = (await read(page))!;
  expect(up, ".cur-candles exists").toBeTruthy();
  expect(visible(up.candles).length, "visible candles").toBeGreaterThanOrEqual(3);
  expect(newest(up.candles).up, "newest is up after moving up").toBe(true);
  await move(page, X + 60, HIGH, LOW);
  const dn = (await read(page))!;
  expect(newest(dn.candles).dn, "newest is down after moving down").toBe(true);
  await context.close();
});

test("ac_25 colours: down is the site maroon, up is a muted green", async ({ browser }) => {
  const { context, page } = await open(browser);
  await page.mouse.move(X, LOW);
  await move(page, X, LOW, HIGH);
  await move(page, X + 60, HIGH, LOW);
  const r = (await read(page))!;
  const ups = r.candles.filter((c) => c.up), dns = r.candles.filter((c) => c.dn);
  expect(ups.length).toBeGreaterThan(0);
  expect(dns.length).toBeGreaterThan(0);
  for (const c of dns) expect(c.color.replace(/rgba?\(([^)]*)\)/, "$1").split(",").slice(0, 3).map((v) => Math.round(+v)).join(",")).toBe("204,100,116");
  const g = hsl(ups[0].color);
  expect(g.h, "hue").toBeGreaterThanOrEqual(100);
  expect(g.h, "hue").toBeLessThanOrEqual(170);
  expect(g.s, "saturation").toBeLessThanOrEqual(35);
  expect(g.l, "lightness").toBeGreaterThanOrEqual(40);
  expect(g.l, "lightness").toBeLessThanOrEqual(70);
  await context.close();
});

test("ac_26 page-wide: candles at true scale run across the page, faint, clear of the pointer", async ({ browser }) => {
  const { context, page } = await open(browser);
  await page.mouse.move(X, LOW);
  // a long wiggle so the trail is at its fullest
  for (let i = 0; i < 40; i++) { await page.mouse.move(X + i * 4, 820 + (i % 2 ? -30 : 30)); await page.waitForTimeout(60); }
  const px = X + 39 * 4, py = 820 - 30;
  const r = (await read(page))!;
  const vis = visible(r.candles);
  expect(vis.length).toBeGreaterThanOrEqual(10);
  expect(vis.length).toBeLessThanOrEqual(36);
  for (const c of vis) {
    expect(c.op).toBeLessThanOrEqual(0.9);
    expect(c.w).toBeGreaterThanOrEqual(4);
    expect(c.w).toBeLessThanOrEqual(6);
    const hitsCentre = c.x < px + 3 && c.r > px - 3 && c.y < py + 3 && c.b > py - 3;
    expect(hitsCentre, "candle on the crosshair centre").toBe(false);
  }
  const l = Math.min(...vis.map((c) => c.x)), rt = Math.max(...vis.map((c) => c.r));
  const t = Math.min(...vis.map((c) => c.y)), b = Math.max(...vis.map((c) => c.b));
  expect(rt - l, "trail width").toBeGreaterThanOrEqual(150);
  // true scale: the wiggle travels 60 px, so the candles span about that much
  expect(b - t, "trail height").toBeGreaterThanOrEqual(50);
  await context.close();
});

test("ac_26 page-wide: hairline crosshair spans the window, level tag on the right edge", async ({ browser }) => {
  const { context, page } = await open(browser);
  await page.mouse.move(300, 700);
  await move(page, 300, 700, 600);
  await page.waitForTimeout(100);
  const a = await page.evaluate(() => {
    const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
    const hl = box(".cur-axes .cur-hl"), vl = box(".cur-axes .cur-vl"), tag = box(".cur-axes .cur-tag");
    const alpha = parseFloat((getComputedStyle(document.querySelector(".cur-axes .cur-hl")!).backgroundColor.match(/[\d.]+/g) ?? [])[3] ?? "1");
    return { hl, vl, tag, alpha, text: document.querySelector(".cur-axes .cur-tag")!.textContent ?? "", w: innerWidth, h: innerHeight };
  });
  const py = 600, px = 300 + 14 * 3;
  expect(a.hl.width).toBeGreaterThanOrEqual(a.w - 1);
  expect(Math.abs(a.hl.top + a.hl.height / 2 - py)).toBeLessThanOrEqual(2);
  expect(a.vl.height).toBeGreaterThanOrEqual(a.h - 1);
  expect(Math.abs(a.vl.left + a.vl.width / 2 - px)).toBeLessThanOrEqual(2);
  expect(a.alpha).toBeLessThanOrEqual(0.1);
  expect(a.tag.right).toBeGreaterThanOrEqual(a.w - 1);
  expect(Math.abs(a.tag.top + a.tag.height / 2 - py)).toBeLessThanOrEqual(3);
  expect(a.text).toMatch(/^\d{1,3}\.\d{2}$/);
  expect(+a.text).toBeCloseTo(100 * (1 - py / a.h), 1);
  await context.close();
});

test("ac_27 the trail fades out and holds still when the mouse stops", async ({ browser }) => {
  const { context, page } = await open(browser);
  await page.mouse.move(X, LOW);
  await move(page, X, LOW, HIGH);
  await page.waitForTimeout(1500);
  const a = (await read(page))!;
  expect(Math.max(0, ...a.candles.map((c) => c.op)), "trail invisible").toBeLessThan(0.05);
  await page.waitForTimeout(600);
  const b = (await read(page))!;
  expect(b.snapshot, "no change while idle").toBe(a.snapshot);
  const infinite = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === "running" && x.effect?.getComputedTiming().endTime === Infinity).length);
  expect(infinite).toBe(0);
  await context.close();
});

test("ac_28 over a link the trail hides and the arms turn maroon; over a text field the cursor hides", async ({ browser }) => {
  const { context, page } = await open(browser);
  await page.mouse.move(X, LOW);
  await move(page, X, LOW, HIGH);
  const link = (await page.locator("#hero .hero-actions .btn").boundingBox())!;
  await page.mouse.move(link.x + 10, link.y + link.height / 2, { steps: 4 });
  await page.waitForTimeout(450);
  const r = (await read(page))!;
  expect(r.trail, "trail hidden over a link").toBeLessThan(0.05);
  const arm = await page.evaluate(() => getComputedStyle(document.querySelector(".cur .cur-arm")!).backgroundColor);
  expect(arm).toBe("rgb(204, 100, 116)");

  await page.goto("/contact");
  await page.waitForTimeout(800);
  const input = page.locator("form input[type=text], form input[type=email], form textarea").first();
  const ib = (await input.boundingBox())!;
  await page.mouse.move(ib.x + 20, ib.y + ib.height / 2, { steps: 4 });
  await page.waitForTimeout(450);
  const t = await page.evaluate(() => {
    const cur = document.querySelector<HTMLElement>(".cur");
    return { op: cur ? parseFloat(getComputedStyle(cur).opacity) : 0 };
  });
  expect(t.op, "custom cursor hidden over a text field").toBeLessThan(0.05);
  expect(await input.evaluate((e) => getComputedStyle(e).cursor)).toBe("text");
  await context.close();
});

test("ac_29 no custom cursor or candles on touch or with reduced motion", async ({ browser }) => {
  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const tp = await touch.newPage();
  await tp.goto("/");
  await tp.waitForTimeout(800);
  expect(await tp.locator(".cur").count()).toBe(0);
  expect(await tp.locator(".cur-candles").count()).toBe(0);
  await touch.close();
  const rm = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const rp = await rm.newPage();
  await rp.goto("/");
  await rp.mouse.move(200, 800);
  await rp.mouse.move(220, 760);
  await rp.waitForTimeout(400);
  expect(await rp.locator(".cur").count()).toBe(0);
  await rm.close();
});
