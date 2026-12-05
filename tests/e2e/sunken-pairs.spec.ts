/**
 * 031a test 13 (decision 1a): no restricted pair is rendered on `sunken`,
 * and text in a well reaches its floor. Every site page and every block's
 * view, at 1280 and 390, in each project's scheme.
 *
 * - Text: each element with its own text whose ground computes to sunken.
 *   Its ground is its own fill if painted, else its nearest painted
 *   ancestor's. Its colour must not be a restricted role's, and it must
 *   reach 4.5:1 on the well (7:1 under `more`, once `031` lands).
 * - Borders: each visible border, against the nearest painted ground
 *   outside the element. An input's own fill is a card's; its edge meets
 *   the well.
 * - Fills and charts: each fill, and each SVG fill or stroke, against the
 *   ground outside the element.
 *
 * What it cannot see: it checks only the states the pages render. And a
 * colour shared by an allowed and a restricted role cannot be told apart
 * by its pixels: light chart-1 is primary's blue, chart-5 is
 * muted-foreground's grey. Those hexes are allowed here; the literal lint
 * (L28) tells the roles apart by name. Today the only wells on the site are
 * the Components index's stages, which hold pictures, so each test reports
 * the ground elements it checked.
 *
 * A false positive, such as an icon in destructive (4.17, past 3:1 as
 * non-text), is resolved by moving the element onto a surface-plain card,
 * never by an exemption.
 */
import type { Page } from "@playwright/test";
import { readTokens, resolveColor, THEMES } from "../../scripts/tokens.ts";
import { expect, test } from "../test.ts";
import { open, openView, PAGES, VIEWS } from "./pages.ts";
import { scheme } from "./scheme.ts";

const tokens = readTokens();
const hexOf = (role: string) =>
  THEMES.map((t) => resolveColor(tokens, t, role).slice(0, 7).toLowerCase());
const ALLOWED_TEXT = ["foreground", "muted-foreground", "primary"];
const ALLOWED_NON_TEXT = ["ring"];
const restricted = tokens.contrast.restricted.filter(
  (r) => r.pair[1] === "sunken",
);

/** Each restricted hex and the roles that write it, less any an allowed role shares. */
function roleMap(allowed: string[]): Record<string, string[]> {
  const shared = new Set(allowed.flatMap(hexOf));
  const out: Record<string, string[]> = {};
  for (const { pair } of restricted)
    for (const hex of hexOf(pair[0]))
      if (!shared.has(hex)) (out[hex] ??= []).push(pair[0]);
  return out;
}

const SPEC = {
  sunken: hexOf("sunken"),
  text: roleMap(ALLOWED_TEXT),
  nonText: roleMap([...ALLOWED_TEXT, ...ALLOWED_NON_TEXT]),
  floor: 4.5,
};

type Found = { grounds: number; checked: number; failures: string[] };

/** The scan, in the page. */
function scan(spec: typeof SPEC): Found {
  const rgba = (c: string): [number, number, number, number] | null => {
    const m = /^(rgba?|color)\((.*)\)$/.exec(c.trim());
    if (!m) return null;
    const parts = m[2]!.split(/[\s,/]+/).filter(Boolean);
    const srgb = m[1] === "color";
    if (srgb && parts.shift() !== "srgb") return null;
    const n = (p: string, scale: number) =>
      p.endsWith("%") ? (parseFloat(p) / 100) * 255 : parseFloat(p) * scale;
    const [r, g, b] = parts.slice(0, 3).map((p) => n(p, srgb ? 255 : 1));
    const a = parts[3];
    const alpha =
      a === undefined
        ? 1
        : a.endsWith("%")
          ? parseFloat(a) / 100
          : parseFloat(a);
    return [r!, g!, b!, alpha];
  };
  const hex = ([r, g, b]: number[]) =>
    "#" +
    [r, g, b].map((v) => Math.round(v!).toString(16).padStart(2, "0")).join("");
  const over = (
    top: [number, number, number, number],
    under: number[],
  ): number[] =>
    [0, 1, 2].map((i) => top[i]! * top[3] + under[i]! * (1 - top[3]));
  /** The opaque ground an element sits on, from `from` upward. */
  const ground = (from: Element | null): number[] => {
    const layers: [number, number, number, number][] = [];
    for (let e = from; e; e = e.parentElement) {
      const c = rgba(getComputedStyle(e).backgroundColor);
      if (c && c[3] > 0) {
        layers.push(c);
        if (c[3] >= 1) break;
      }
    }
    let base = [255, 255, 255];
    const root = rgba(
      getComputedStyle(document.documentElement).backgroundColor,
    );
    if (root && root[3] >= 1 && (layers.at(-1)?.[3] ?? 0) < 1) base = root;
    for (const l of layers.reverse()) base = over(l, base);
    return base;
  };
  const lum = (c: number[]) => {
    const [r, g, b] = c.map((v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const ratio = (a: number[], b: number[]) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return Math.floor(((hi! + 0.05) / (lo! + 0.05)) * 100 + 1e-9) / 100;
  };
  const sunken = new Set(spec.sunken);
  const label = (e: Element) => {
    const slot = e.getAttribute("data-slot") ?? e.getAttribute("data-fixture");
    const text = (e.textContent ?? "").trim().slice(0, 24);
    return `<${e.tagName.toLowerCase()}${slot ? ` ${slot}` : ""}>${text ? ` "${text}"` : ""}`;
  };
  const visible = (e: Element) => {
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const cs = getComputedStyle(e);
    return (
      cs.visibility !== "hidden" && cs.clip === "auto" && !e.closest(".sr-only")
    );
  };
  const out: Found = { grounds: 0, checked: 0, failures: [] };
  for (const e of document.body.querySelectorAll("*")) {
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|HEAD|META|LINK)$/.test(e.tagName))
      continue;
    if (!visible(e)) continue;
    const cs = getComputedStyle(e);
    const own = rgba(cs.backgroundColor);
    if (own && own[3] >= 1 && sunken.has(hex(own))) out.grounds++;
    const outside = ground(e.parentElement);
    const outsideSunken = sunken.has(hex(outside));
    // Text, on its own ground.
    const hasText = [...e.childNodes].some(
      (n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim(),
    );
    if (hasText) {
      const g = ground(e);
      if (sunken.has(hex(g))) {
        out.checked++;
        const c = rgba(cs.color);
        if (c) {
          const fg = over(c, g);
          const roles = spec.text[hex(fg)];
          if (roles)
            out.failures.push(
              `${label(e)}: text ${hex(fg)} (${roles.join(", ")}) on sunken ${hex(g)}`,
            );
          const r = ratio(fg, g);
          if (r < spec.floor)
            out.failures.push(
              `${label(e)}: text ${hex(fg)} on sunken ${hex(g)} reads ${r}, below ${spec.floor}`,
            );
        }
      }
    }
    if (!outsideSunken) continue;
    // Borders, against the ground outside.
    for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
      const w = parseFloat(cs[`border${side}Width`]);
      const style = cs[`border${side}Style`];
      const c = rgba(cs[`border${side}Color`]);
      if (
        !(w > 0) ||
        style === "none" ||
        style === "hidden" ||
        !c ||
        c[3] === 0
      )
        continue;
      out.checked++;
      const h = hex(over(c, outside));
      const roles = spec.nonText[h];
      if (roles)
        out.failures.push(
          `${label(e)}: border ${h} (${roles.join(", ")}) on sunken ${hex(outside)}`,
        );
      break;
    }
    // Fills, and an SVG's fill and stroke, against the ground outside.
    const paints: [string, string][] = [["fill", cs.backgroundColor]];
    if (e instanceof SVGElement && !(e instanceof SVGSVGElement))
      paints.push(["svg fill", cs.fill], ["svg stroke", cs.stroke]);
    for (const [kind, value] of paints) {
      const c = rgba(value);
      if (!c || c[3] === 0) continue;
      out.checked++;
      const h = hex(over(c, outside));
      const roles = spec.nonText[h];
      if (roles)
        out.failures.push(
          `${label(e)}: ${kind} ${h} (${roles.join(", ")}) on sunken ${hex(outside)}`,
        );
    }
  }
  return out;
}

async function measure(page: Page): Promise<Found> {
  return page.evaluate(scan, SPEC);
}

const TARGETS = [
  ...PAGES.map((path) => ({ path, view: false })),
  ...VIEWS.map((v) => ({ path: v.path, view: true })),
];

test.describe("031a test 13: nothing restricted on sunken", () => {
  for (const { path, view } of TARGETS)
    test(`${path}: no restricted pair on sunken, and text in a well reaches its floor, at 1280 and 390`, async ({
      page,
    }, info) => {
      const report: string[] = [];
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 900 });
        if (width === 1280) await (view ? openView : open)(page, path);
        else await page.waitForTimeout(150);
        const found = await measure(page);
        report.push(
          `${width}: ${found.grounds} sunken grounds, ${found.checked} parts on them`,
        );
        expect(found.failures, `${path} at ${width}`).toEqual([]);
        // The index's stages are the site's wells: every tile's.
        if (path === "/components/")
          expect(found.grounds, "the index's stages").toBeGreaterThanOrEqual(
            82,
          );
      }
      info.annotations.push({
        type: "sunken grounds",
        description: `${scheme(info)}: ${report.join("; ")}`,
      });
    });

  // The mutations the lint cannot see: each fixture's own file holds no
  // restricted class, and each must fail here, naming the element and
  // the pair.
  for (const [fixture, expected] of [
    [
      "badge-in-well",
      /<span badge> "Failed": text #[0-9a-f]{6} \(destructive\) on sunken/,
    ],
    ["input-in-well", /<input input>: border #[0-9a-f]{6} \(input\) on sunken/],
    [
      "field-well",
      /<p> "Words on the well[^"]*": text #[0-9a-f]{6} on sunken #[0-9a-f]{6} reads [\d.]+, below 4.5/,
    ],
  ] as const)
    test(`the mutation ${fixture} fails, naming the element and the pair`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await openView(page, `/view/sunken-fixtures/?fixture=${fixture}`);
      await page.locator(`[data-fixture="${fixture}"]`).waitFor();
      const found = await measure(page);
      expect(
        found.failures.some((f) => expected.test(f)),
        found.failures.join("\n"),
      ).toBe(true);
    });
});
