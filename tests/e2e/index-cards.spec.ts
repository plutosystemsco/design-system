/**
 * 031a tests 5 to 8: the Components index as card B, the matted well. Each
 * project's scheme (022 decision 2). Grounds are read as computed colours,
 * never sampled from pixels; the pictures are read as the page decodes
 * them, at their own 480 × 300.
 *
 *   5. B's grounds, edges and geometry: stage against mat and mat against
 *      page at 1440, the stage inset 8 px with the one radius; the row's
 *      picture box against the page at 390.
 *   6. every picture's frame is sunken, and not the page.
 *  6a. a view keeps its own page: a share of it, and no long run of the
 *      stage across its middle.
 *   7. white examples keep their white.
 *   8. nothing translucent, at rest or hovered; edged under forced colours.
 */
import type { Locator, Page } from "@playwright/test";
import { deltaE2000 } from "../../scripts/contrast.ts";
import { firstStage } from "../../src/lib/site/example-order.ts";
import { isListed } from "../../src/lib/site/items.ts";
import { expect, test } from "../test.ts";
import { notIn } from "./engines.ts";
import { colourToHex, cssColour, open } from "./pages.ts";
import { scheme } from "./scheme.ts";
import { readFileSync } from "node:fs";

const FLOOR = 2.5;
const TILE = '[data-slot="component-tile"]';
const STAGE = '[data-slot="tile-stage"]';

/** Every listed item, in the registry's order. */
const ITEMS = (
  JSON.parse(readFileSync("registry.json", "utf8")) as {
    items: { name: string; meta?: { deprecated?: unknown } }[];
  }
).items
  .filter(isListed)
  .map((i) => i.name);
/** The 17 items whose picture is a view, a page photographed (018 decision 13). */
const VIEW_ITEMS = ITEMS.filter((n) => firstStage(n)?.kind === "view");
/** Decision 6's white examples. */
const WHITE = ["card", "utils", "collapsible", "input", "skeleton"];

const tile = (page: Page, name: string) =>
  page.locator(`${TILE}[href="/components/${name}/"]`);

/** A computed colour, opaque, as #rrggbb; its alpha, 0 to 1. */
function opaque(colour: string): { hex: string; alpha: number } {
  const hex = colourToHex(colour);
  const alpha = hex.length === 9 ? parseInt(hex.slice(7), 16) / 255 : 1;
  return { hex: hex.slice(0, 7), alpha };
}

/** The painted ground behind an element: its nearest ancestor (not itself) with a fill. */
const groundBehind = (el: Locator) =>
  el.evaluate((e) => {
    for (let p = e.parentElement; p; p = p.parentElement) {
      const c = getComputedStyle(p).backgroundColor;
      if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c;
    }
    return getComputedStyle(document.documentElement).backgroundColor;
  });

const bg = (el: Locator) =>
  el.evaluate((e) => getComputedStyle(e).backgroundColor);

/** Pictures are set as their tile nears the screen: scroll through, then wait for each. */
async function loadAll(page: Page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    scrollTo(0, 0);
  });
}

type Pixels = { w: number; h: number; data: string };

/**
 * A tile's displayed picture, decoded at 480 × 300, as base64 RGBA. The
 * first row's is the span's CSS background; the rest, the `<img>` the
 * scheme displays.
 */
async function picture(page: Page, name: string): Promise<Pixels> {
  const t = tile(page, name);
  await t.scrollIntoViewIfNeeded();
  return t.evaluate(async (a) => {
    const span = a.querySelector('[data-slot="tile-picture"]');
    let src = "";
    if (span) {
      const m = /url\("?([^")]+)"?\)/.exec(
        getComputedStyle(span).backgroundImage,
      );
      src = m?.[1] ?? "";
    } else {
      const img = [...a.querySelectorAll("img[data-thumb-scheme]")].find(
        (i) => getComputedStyle(i).display !== "none",
      ) as HTMLImageElement | undefined;
      for (let i = 0; img && !img.getAttribute("src") && i < 100; i++)
        await new Promise((r) => setTimeout(r, 50));
      src = img?.getAttribute("src") ?? "";
    }
    if (!src) throw new Error("no picture displayed");
    const im = new Image();
    im.src = src;
    await im.decode();
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 300;
    const g = c.getContext("2d")!;
    g.drawImage(im, 0, 0, 480, 300);
    const d = g.getImageData(0, 0, 480, 300).data;
    let s = "";
    for (let i = 0; i < d.length; i += 8192)
      s += String.fromCharCode(...d.subarray(i, i + 8192));
    return { w: 480, h: 300, data: btoa(s) };
  });
}

const bytes = (p: Pixels) => Buffer.from(p.data, "base64");
const hexAt = (d: Buffer, k: number) =>
  "#" +
  [d[k], d[k + 1], d[k + 2]]
    .map((n) => n!.toString(16).padStart(2, "0"))
    .join("");

/** The per-channel median of the outer 4 px (031a, Terms: the frame median). */
function frameMedian(p: Pixels): string {
  const d = bytes(p);
  const ch: number[][] = [[], [], []];
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (x >= 4 && x < p.w - 4 && y >= 4 && y < p.h - 4) continue;
      const k = (y * p.w + x) * 4;
      for (let c = 0; c < 3; c++) ch[c]!.push(d[k + c]!);
    }
  const median = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]!;
  return "#" + ch.map((v) => median(v).toString(16).padStart(2, "0")).join("");
}

/** ΔE00 from `ref` of every pixel, memoised by colour. */
function distances(p: Pixels, ref: string): Float64Array {
  const d = bytes(p);
  const out = new Float64Array(p.w * p.h);
  const memo = new Map<string, number>();
  for (let i = 0; i < out.length; i++) {
    const hex = hexAt(d, i * 4);
    let e = memo.get(hex);
    if (e === undefined) memo.set(hex, (e = deltaE2000(hex, ref)));
    out[i] = e;
  }
  return out;
}

test.describe("031a test 5: B's grounds, edges and geometry", () => {
  test("at 1440: stage against mat and mat against page at ΔE 2.5 or more; the stage inset 8 px with the one radius", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/components/");
    const radius = await page.evaluate(() => {
      const p = document.createElement("div");
      p.style.width = "var(--radius)";
      document.body.append(p);
      const w = getComputedStyle(p).width;
      p.remove();
      return w;
    });
    const tiles = [
      ...(await page.locator(TILE).all()).slice(0, 3),
      ...(await page.locator(`#surfaces ${TILE}`).all()).slice(0, 6),
    ];
    expect(tiles).toHaveLength(9);
    for (const t of tiles) {
      const name = await t.getAttribute("href");
      const stage = t.locator(STAGE);
      const [s, m, pg] = [
        opaque(await bg(stage)),
        opaque(await bg(t)),
        opaque(await groundBehind(t)),
      ];
      expect(s.alpha, `${name}: the stage is solid`).toBe(1);
      expect(
        deltaE2000(s.hex, m.hex),
        `${name}: stage ${s.hex} against mat ${m.hex}`,
      ).toBeGreaterThanOrEqual(FLOOR);
      expect(
        deltaE2000(m.hex, pg.hex),
        `${name}: mat ${m.hex} against page ${pg.hex}`,
      ).toBeGreaterThanOrEqual(FLOOR);
      // The stage paints sunken itself.
      expect(s.hex).toBe(await cssColour(stage, "--sunken"));
      const geo = await t.evaluate((a, sel) => {
        const cs = getComputedStyle(a);
        const r = a.getBoundingClientRect();
        const st = a.querySelector(sel)!;
        const sr = st.getBoundingClientRect();
        const inner = {
          left: r.left + parseFloat(cs.borderLeftWidth),
          top: r.top + parseFloat(cs.borderTopWidth),
          right: r.right - parseFloat(cs.borderRightWidth),
        };
        return {
          left: sr.left - inner.left,
          top: sr.top - inner.top,
          right: inner.right - sr.right,
          radius: getComputedStyle(st).borderTopLeftRadius,
        };
      }, STAGE);
      for (const side of ["left", "top", "right"] as const)
        expect(
          Math.abs(geo[side] - 8),
          `${name}: the stage's ${side} inset is ${geo[side]}`,
        ).toBeLessThanOrEqual(0.5);
      expect(geo.radius, `${name}: the one radius`).toBe(radius);
    }
  });

  test("at 390: each row's picture box against the page at ΔE 2.5 or more", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await open(page, "/components/");
    const boxes = [
      ...(await page.locator(`${TILE} ${STAGE}`).all()).slice(0, 3),
      ...(await page.locator(`#surfaces ${TILE} ${STAGE}`).all()).slice(0, 6),
    ];
    expect(boxes).toHaveLength(9);
    for (const box of boxes) {
      const [s, pg] = [opaque(await bg(box)), opaque(await groundBehind(box))];
      expect(s.alpha).toBe(1);
      expect(
        deltaE2000(s.hex, pg.hex),
        `picture box ${s.hex} against page ${pg.hex}`,
      ).toBeGreaterThanOrEqual(FLOOR);
    }
  });
});

test.describe("031a tests 6, 6a and 7: the pictures", () => {
  test.describe.configure({ timeout: 240_000 });
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/components/");
    await loadAll(page);
  });

  test("6. every picture's frame is within ΔE 1.5 of sunken, and at least 2.5 from the page", async ({
    page,
  }, info) => {
    const sunken = await cssColour(page, "--sunken");
    const ground = await cssColour(page, "--background");
    const off: string[] = [];
    let worst = 0;
    let nearest = Infinity;
    for (const name of ITEMS) {
      const frame = frameMedian(await picture(page, name));
      const toSunken = deltaE2000(frame, sunken);
      const toPage = deltaE2000(frame, ground);
      worst = Math.max(worst, toSunken);
      nearest = Math.min(nearest, toPage);
      if (toSunken > 1.5 || toPage < FLOOR)
        off.push(
          `${name}: frame ${frame}, ΔE ${toSunken.toFixed(2)} from sunken, ${toPage.toFixed(2)} from the page`,
        );
    }
    info.annotations.push({
      type: "figures",
      description: `${scheme(info)}: ${ITEMS.length} frames, at most ΔE ${worst.toFixed(2)} from sunken, at least ${nearest.toFixed(2)} from the page`,
    });
    expect(off).toEqual([]);
  });

  test("6a. each of the 17 views keeps its own page: 5% or more of it, and no run of the stage over 16 px across its middle", async ({
    page,
  }, info) => {
    expect(VIEW_ITEMS).toHaveLength(17);
    const sunken = await cssColour(page, "--sunken");
    const ground = await cssColour(page, "--background");
    const off: string[] = [];
    const figures: string[] = [];
    for (const name of VIEW_ITEMS) {
      const p = await picture(page, name);
      const toPage = distances(p, ground);
      const toStage = distances(p, sunken);
      let share = 0;
      for (const e of toPage) if (e <= 1.5) share++;
      const pct = (100 * share) / toPage.length;
      // Along the middle row and the middle column, between the first and
      // last pixel that is not the stage, the longest run of the stage.
      const run = (at: (i: number) => number, n: number) => {
        const isStage = (i: number) => toStage[at(i)]! <= 1.5;
        let first = 0;
        while (first < n && isStage(first)) first++;
        let last = n - 1;
        while (last >= 0 && isStage(last)) last--;
        let longest = 0;
        for (let i = first, r = 0; i <= last; i++) {
          r = isStage(i) ? r + 1 : 0;
          longest = Math.max(longest, r);
        }
        return longest;
      };
      const row = run((x) => (p.h >> 1) * p.w + x, p.w);
      const col = run((y) => y * p.w + (p.w >> 1), p.h);
      figures.push(`${name} ${pct.toFixed(1)}% ${Math.max(row, col)} px`);
      if (pct < 5) off.push(`${name}: ${pct.toFixed(1)}% of the page`);
      if (Math.max(row, col) > 16)
        off.push(`${name}: a run of the stage of ${Math.max(row, col)} px`);
    }
    info.annotations.push({
      type: "figures",
      description: `${scheme(info)}: ${figures.join("; ")}`,
    });
    expect(off).toEqual([]);
  });

  test("7. white examples: 2% or more of their pixels within ΔE 1 of card, and the frame at least 2.5 from card", async ({
    page,
  }) => {
    const card = await cssColour(page, "--card");
    const off: string[] = [];
    for (const name of WHITE) {
      const p = await picture(page, name);
      let near = 0;
      const d = distances(p, card);
      for (const e of d) if (e <= 1) near++;
      const pct = (100 * near) / d.length;
      const frame = deltaE2000(frameMedian(p), card);
      if (pct < 2) off.push(`${name}: ${pct.toFixed(2)}% within ΔE 1 of card`);
      if (frame < FLOOR)
        off.push(`${name}: frame ΔE ${frame.toFixed(2)} from card`);
    }
    expect(off).toEqual([]);
  });
});

test.describe("031a test 8: solid, and edged under forced colours", () => {
  /**
   * Every tile's, mat's and stage's fill and border colours whose alpha is
   * strictly between 0 and 1; `only`, one tile's. Below md the row's picture
   * box keeps the hairline, `--border` (the design lead's checkpoint,
   * 2026-12-05), which is 10% ink until `031b` makes the line solid: that
   * one border, and only as exactly the hairline, is allowed.
   */
  const translucent = (page: Page, hairline: string | null, only?: number) =>
    page.locator(TILE).evaluateAll(
      (tiles, [sel, hairline, only]) => {
        const out: string[] = [];
        const alpha = (c: string) => {
          const m = /rgba?\(([^)]*)\)/.exec(c);
          if (!m) return 1;
          const parts = m[1]!.split(/[\s,/]+/).filter(Boolean);
          return parts.length === 4 ? parseFloat(parts[3]!) : 1;
        };
        const which = only === null ? tiles : [tiles[only as number]!];
        for (const t of which)
          for (const [part, el] of [
            ["tile", t],
            ["stage", t.querySelector(sel as string)!],
          ] as const) {
            const cs = getComputedStyle(el);
            for (const prop of [
              "backgroundColor",
              "borderTopColor",
              "borderRightColor",
              "borderBottomColor",
              "borderLeftColor",
            ] as const) {
              // A border of no width paints nothing, whatever its colour.
              const side = prop.slice("border".length, -"Color".length);
              if (
                prop !== "backgroundColor" &&
                parseFloat(cs[`border${side}Width` as "borderTopWidth"]) === 0
              )
                continue;
              const a = alpha(cs[prop]);
              if (
                part === "stage" &&
                prop !== "backgroundColor" &&
                hairline !== null &&
                cs[prop] === hairline
              )
                continue;
              if (a > 0 && a < 1)
                out.push(
                  `${t.getAttribute("href")} ${part} ${prop} ${cs[prop]}`,
                );
            }
          }
        return out;
      },
      [STAGE, hairline, only ?? null] as const,
    );

  /** The hairline as the page computes a border in it. */
  const hairlineOf = (page: Page) =>
    page.evaluate(() => {
      const p = document.createElement("div");
      p.style.border = "1px solid var(--border)";
      document.body.append(p);
      const c = getComputedStyle(p).borderTopColor;
      p.remove();
      return c;
    });

  for (const width of [1440, 390])
    test(`at ${width}: no tile, mat or stage is translucent, at rest or with any tile hovered across its padding`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/components/");
      const hairline = width < 768 ? await hairlineOf(page) : null;
      expect(await translucent(page, hairline)).toEqual([]);
      const tiles = await page.locator(TILE).all();
      expect(tiles).toHaveLength(82);
      for (const [i, t] of tiles.entries()) {
        await t.hover({ position: { x: 4, y: 4 } });
        expect(await translucent(page, hairline, i)).toEqual([]);
      }
      if (hairline !== null)
        expect(
          await page
            .locator(`${TILE} ${STAGE}`)
            .first()
            .evaluate((e) => getComputedStyle(e).borderTopColor),
          "the row's picture box keeps the hairline",
        ).toBe(hairline);
    });

  test("under forced colours: each tile at 1440 and each row's box at 390 paints a 1 px edge; the inset stage paints none", async ({
    page,
  }) => {
    notIn(
      "webkit",
      "no Safari platform has a forced-colours mode; Kuiper's rules are checked to compute there",
    );
    await page.emulateMedia({ forcedColors: "active" });
    const edges = (sel: string) =>
      page.locator(sel).evaluateAll((els) =>
        els.map((e) => {
          const cs = getComputedStyle(e);
          return {
            width: cs.borderTopWidth,
            style: cs.borderTopStyle,
            colour: cs.borderTopColor,
          };
        }),
      );
    const painted = (e: { width: string; style: string; colour: string }) =>
      e.width === "1px" &&
      e.style === "solid" &&
      !/rgba\(0, 0, 0, 0\)|transparent/.test(e.colour);

    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/components/");
    const tiles = await edges(TILE);
    expect(tiles.length).toBeGreaterThan(0);
    for (const e of tiles) expect(painted(e), JSON.stringify(e)).toBe(true);
    for (const e of await edges(`${TILE} ${STAGE}`))
      expect(e.width, "the inset stage draws no edge").toBe("0px");

    await page.setViewportSize({ width: 390, height: 900 });
    await page.waitForTimeout(100);
    const boxes = await edges(`${TILE} ${STAGE}`);
    expect(boxes.length).toBeGreaterThan(0);
    for (const e of boxes) expect(painted(e), JSON.stringify(e)).toBe(true);
  });
});
