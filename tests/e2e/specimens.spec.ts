/**
 * 018 decision 12, criterion 17: the Foundations Type and Colour pages as
 * specimens, read from the token file. Both projects. `017`'s token-page
 * checks (`tokens-pages.test.ts`, `build-output.spec.ts`) stay as they are.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../test.ts";
import { adaptsIn } from "./engines.ts";
import { contrastTable } from "../../scripts/contrast.ts";
import { readTokens, resolveColor } from "../../scripts/tokens.ts";
import { open } from "./pages.ts";

const tokens = readTokens();

/** A token file colour (#RGB, #RRGGBB or #RRGGBBAA) as channels and alpha. */
function channels(hex: string): [number, number, number, number] {
  let d = hex.trim().replace("#", "");
  if (d.length === 3 || d.length === 4) d = [...d].map((c) => c + c).join("");
  const n = (i: number) => parseInt(d.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), d.length === 8 ? n(6) / 255 : 1];
}

/** A computed `rgb()` or `rgba()` as channels and alpha. */
function computed(css: string): [number, number, number, number] {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(css);
  if (!m) throw new Error(`not an rgb colour: "${css}"`);
  return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
}

function sameColour(css: string, hex: string, what: string) {
  const [a, b] = [computed(css), channels(hex)];
  expect(a.slice(0, 3), what).toEqual(b.slice(0, 3));
  expect(Math.abs(a[3] - b[3]), what).toBeLessThan(0.01);
}

const px = (v: string) => parseFloat(v);

const style = (l: Locator) =>
  l.evaluate((e) => {
    const s = getComputedStyle(e);
    return {
      family: s.fontFamily,
      size: s.fontSize,
      leading: s.lineHeight,
      colour: s.color,
      ground: s.backgroundColor,
      // 022: WebKit has no forced-colours mode and no such property;
      // there nothing repaints, so the swatch keeps its colour as `none` asks.
      adjust: s.forcedColorAdjust ?? "none (no forced colours)",
      border: s.borderTopWidth,
    };
  });

/** The first face a `font-family` names, without quotes. */
const firstFace = (family: string) =>
  family.split(",")[0].replaceAll(/['"]/g, "").trim();

test.describe("018 criterion 17: Type", () => {
  test("each family's sample computes its own face, at the text-2xl step", async ({
    page,
  }) => {
    await open(page, "/foundations/type/");
    // 24 px is asked; the scale has no 24 px step, so the sample takes the
    // nearest, text-2xl.
    const step = tokens.type.scale["2xl"];
    for (const [id, f] of Object.entries(tokens.type.families)) {
      const sample = page.locator(
        `[data-family-row="${id}"] [data-slot="specimen"]`,
      );
      await expect(sample, id).toHaveCount(1);
      await expect(sample, id).not.toBeEmpty();
      const s = await style(sample);
      expect(firstFace(s.family), id).toBe(firstFace(f.family));
      expect(px(s.size), id).toBe(step.px);
    }
  });

  test("each text-scale step's sample computes that step's size and leading", async ({
    page,
  }) => {
    await open(page, "/foundations/type/");
    for (const [id, step] of Object.entries(tokens.type.scale)) {
      const sample = page.locator(
        `[data-scale-row="${id}"] [data-slot="specimen"]`,
      );
      await expect(sample, id).toHaveCount(1);
      const s = await style(sample);
      expect(px(s.size), id).toBeCloseTo(step.px, 2);
      expect(px(s.leading), id).toBeCloseTo(step.px * step.lineHeight, 1);
    }
  });

  for (const width of [390, 1440]) {
    test(`at ${width}, each display step's "Pluto" computes a size within its clamp, at its leading`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/foundations/type/");
      const heading = firstFace(tokens.type.families.heading.family);
      for (const [id, step] of Object.entries(
        tokens.expressive.display.steps,
      )) {
        const sample = page.locator(
          `[data-step-row="${id}"] [data-slot="specimen"]`,
        );
        await expect(sample, id).toHaveText("Pluto");
        const s = await style(sample);
        const size = px(s.size);
        expect(size, id).toBeGreaterThanOrEqual(step.minPx);
        expect(size, id).toBeLessThanOrEqual(step.maxPx);
        const want = Math.min(
          step.maxPx,
          Math.max(step.minPx, (step.vw * width) / 100),
        );
        expect(Math.abs(size - want), id).toBeLessThan(1);
        expect(px(s.leading), id).toBeCloseTo(size * step.lineHeight, 0);
        expect(firstFace(s.family), id).toBe(heading);
      }
    });
  }
});

test.describe("018 criterion 17: Colour", () => {
  const roles = Object.keys(tokens.themes.light).filter(
    (r) => !r.startsWith("syntax-"),
  );
  // 031b decision 11: a disabled control's text is exempt from contrast,
  // so `disabled-foreground` is no pair of the table: a colour, shown alone.
  const surfaceOf = (role: string) =>
    role === "foreground"
      ? "background"
      : role.endsWith("-foreground") && role !== "disabled-foreground"
        ? role.slice(0, -"-foreground".length)
        : null;

  async function rowSwatches(page: Page, role: string) {
    const row = page.locator(`[data-role-row="${role}"]`);
    await expect(row, role).toHaveCount(1);
    const sw = row.locator('[data-slot="swatch"]');
    await expect(sw, role).toHaveCount(2);
    return { row, sw };
  }

  test("each role row shows 2 swatches of at least 56 px, in the token file's light and dark values, each with its value", async ({
    page,
  }) => {
    adaptsIn(
      "webkit",
      "forced-color-adjust: WebKit has no forced-colours mode and no such property, so a swatch's none holds there vacuously",
    );
    await open(page, "/foundations/colour/");
    for (const role of roles) {
      const { row, sw } = await rowSwatches(page, role);
      const surface = surfaceOf(role);
      for (const [i, theme] of (["light", "dark"] as const).entries()) {
        const one = sw.nth(i);
        const box = (await one.boundingBox())!;
        // 031b: with the page's new rows a swatch can sit at a fractional
        // offset, where Firefox reports 55.9995 px for 56: within 0.01 px.
        expect(box.width, `${role} ${theme}`).toBeGreaterThanOrEqual(55.99);
        expect(box.height, `${role} ${theme}`).toBeGreaterThanOrEqual(55.99);
        const s = await style(one);
        const value = resolveColor(tokens, theme, role);
        if (surface) {
          sameColour(s.colour, value, `${role} ${theme} text`);
          sameColour(
            s.ground,
            resolveColor(tokens, theme, surface),
            `${role} ${theme} on ${surface}`,
          );
          await expect(one, `${role} ${theme}`).toHaveText("Aa");
        } else sameColour(s.ground, value, `${role} ${theme}`);
        expect(s.adjust, `${role} ${theme}`).toMatch(/^none/);
        expect(s.border, `${role} ${theme}`).toBe("1px");
        await expect(row, `${role} ${theme}`).toContainText(value);
      }
    }
  });

  test("each -foreground swatch shows its pair's measured ratio from contrastTable", async ({
    page,
  }) => {
    await open(page, "/foundations/colour/");
    const foregrounds = roles.filter(surfaceOf);
    expect(foregrounds.length).toBeGreaterThan(10);
    for (const role of foregrounds) {
      const { row } = await rowSwatches(page, role);
      const ratios = row.locator("[data-ratio]");
      await expect(ratios, role).toHaveCount(2);
      for (const [i, theme] of (["light", "dark"] as const).entries()) {
        const want = contrastTable(tokens, theme).find(
          (r) => r.label === `${role} on ${surfaceOf(role)}`,
        );
        expect(want, `${role} ${theme} in contrastTable`).toBeDefined();
        await expect(ratios.nth(i), `${role} ${theme}`).toContainText(
          `${want!.ratio.toFixed(2)}:1`,
        );
      }
    }
    // A role that is not a foreground shows no ratio.
    await expect(
      page.locator('[data-role-row="border"] [data-ratio]'),
    ).toHaveCount(0);
  });

  test("the 16 px chips on Tokens are swatches too: forced-color-adjust none and a 1 px border", async ({
    page,
  }) => {
    await open(page, "/foundations/tokens/");
    const chips = await page
      .locator('[data-slot="swatch"]')
      .evaluateAll((els) =>
        els.map((e) => [
          getComputedStyle(e).forcedColorAdjust ?? "none (no forced colours)",
          getComputedStyle(e).borderTopWidth,
        ]),
      );
    expect(chips.length).toBeGreaterThan(100);
    adaptsIn(
      "webkit",
      "forced-color-adjust: WebKit has no forced-colours mode and no such property, so a swatch's none holds there vacuously",
    );
    for (const [adjust, border] of chips) {
      expect(adjust).toMatch(/^none/);
      expect(border).toBe("1px");
    }
  });
});

/**
 * 031b's visual review, m3: the elevation specimen's surface lies over its
 * little page, so a line of that page is either wholly under the surface or
 * wholly clear of it, never cut to a fragment ("Th").
 */
test.describe("031b: the elevation specimen covers whole lines", () => {
  for (const width of [1440, 390])
    test(`at ${width}, no line of the little page is part-covered`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, "/components/kuiper-theme/");
      const surface = page.locator('[data-token="shadow-elevation"]').first();
      await surface.scrollIntoViewIfNeeded();
      const cut = await surface.evaluate((s) => {
        const box = s.getBoundingClientRect();
        const out: string[] = [];
        for (const p of s.parentElement!.querySelectorAll("p")) {
          const range = document.createRange();
          range.selectNodeContents(p);
          for (const r of range.getClientRects()) {
            const overlaps =
              r.right > box.left &&
              r.left < box.right &&
              r.bottom > box.top &&
              r.top < box.bottom;
            const inside =
              r.left >= box.left - 0.5 &&
              r.right <= box.right + 0.5 &&
              r.top >= box.top - 0.5 &&
              r.bottom <= box.bottom + 0.5;
            if (overlaps && !inside)
              out.push(
                `"${(p.textContent ?? "").trim()}" from ${r.left.toFixed(1)} to ${r.right.toFixed(1)}, the surface from ${box.left.toFixed(1)} to ${box.right.toFixed(1)}`,
              );
          }
        }
        return out;
      });
      expect(cut).toEqual([]);
    });
});

/**
 * 031b's visual re-check, M4: at desktop Colour's tables take the full
 * content width, so none scrolls sideways at 1440 with its role names whole.
 */
test("031b: at 1440, no table on Colour scrolls sideways", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "/foundations/colour/");
  const wide = await page
    .locator('[data-slot="site-scroll"]')
    .evaluateAll((regions) =>
      regions
        .filter((r) => r.scrollWidth > r.clientWidth + 1)
        .map(
          (r) =>
            `${r.getAttribute("aria-label")}: ${r.scrollWidth} in ${r.clientWidth}`,
        ),
    );
  expect(wide).toEqual([]);
});
