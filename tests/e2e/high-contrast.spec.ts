/**
 * 031 T6: the axis in three engines, on the production preview. The
 * fixture is `/view/high-contrast/`: 029's sampler at the page's level, in
 * two nests three deep, in a `.dark` alias with a light scope inside it,
 * and under an element that asks for more itself. Every level's colours,
 * read on a page at a contrast, must equal the page level's readings on a
 * page of that level's scheme at that contrast; and the page level's must
 * equal the token files' values. High contrast is set on <html> alone.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Browser, Page, Route } from "@playwright/test";
import {
  contrastRatio,
  contrastTable,
  swatchRows,
} from "../../scripts/contrast.ts";
import { readTokens, resolveColor, type Theme } from "../../scripts/tokens.ts";
import { expect, test } from "../test.ts";
import { hexToRgb } from "./pages.ts";

const VIEW = "/view/high-contrast/";
const tokens = readTokens();
type Contrast = "standard" | "more";
const rgb = (theme: Theme, role: string, contrast: Contrast) =>
  hexToRgb(resolveColor(tokens, theme, role, contrast));

type Readings = Record<string, Record<string, string>>;
const LEVELS: Record<string, Theme | "page"> = {
  page: "page",
  A1: "dark",
  A2: "light",
  A3: "dark",
  B1: "light",
  B2: "dark",
  B3: "light",
  alias: "dark",
  "alias-light": "light",
  subtree: "page",
};

/** Each sample's colours in a level's own sampler. */
function readLevel(page: Page, level: string): Promise<Readings> {
  return page.evaluate((level) => {
    const root = document.querySelector(`[data-level="${level}"]`)!;
    const sampler = root.querySelector(":scope > [data-sampler]")!;
    const out: Record<string, Record<string, string>> = {};
    for (const el of sampler.querySelectorAll<HTMLElement>("[data-s]")) {
      const s = getComputedStyle(el);
      out[el.dataset.s!] = {
        color: s.color,
        "background-color": s.backgroundColor,
        "border-top-color": s.borderTopColor,
        "border-right-color": s.borderRightColor,
        "border-bottom-color": s.borderBottomColor,
        "border-left-color": s.borderLeftColor,
      };
    }
    return out;
  }, level);
}

async function allLevels(page: Page): Promise<Record<string, Readings>> {
  const out: Record<string, Readings> = {};
  for (const level of Object.keys(LEVELS))
    out[level] = await readLevel(page, level);
  return out;
}

/** Opens the fixture with the scheme stored, the contrast stored or not, and the system's contrast. */
async function openAt(
  page: Page,
  scheme: Theme,
  options: { stored?: Contrast | null; system: "more" | "no-preference" },
): Promise<void> {
  await page.emulateMedia({ colorScheme: scheme, contrast: options.system });
  await page.addInitScript(
    ([s, c]) => {
      localStorage.setItem("kuiper-theme", s);
      if (c) localStorage.setItem("kuiper-contrast", c);
      else localStorage.removeItem("kuiper-contrast");
    },
    [scheme, options.stored ?? null] as const,
  );
  await page.goto(VIEW);
  await page.locator('[data-fixture="high-contrast"]').waitFor();
}

function mismatches(label: string, got: Readings, want: Readings): string[] {
  const out: string[] = [];
  for (const [key, props] of Object.entries(want))
    for (const [prop, value] of Object.entries(props))
      if (got[key]?.[prop] !== value)
        out.push(
          `${label} ${key} ${prop}: ${got[key]?.[prop]} (want ${value})`,
        );
  return out;
}

/** The page level's readings on a page of each scheme at a contrast: the references. */
async function references(
  page: Page,
  contrast: Contrast,
): Promise<Record<Theme, Readings>> {
  const out = {} as Record<Theme, Readings>;
  for (const scheme of ["light", "dark"] as const) {
    await openAt(page, scheme, { stored: contrast, system: "no-preference" });
    out[scheme] = await readLevel(page, "page");
  }
  return out;
}

/** Every level against the references, the page's scheme standing for "page". */
function levelMismatches(
  levels: Record<string, Readings>,
  refs: Record<Theme, Readings>,
  pageScheme: Theme,
): string[] {
  return Object.entries(LEVELS).flatMap(([level, s]) =>
    mismatches(level, levels[level], refs[s === "page" ? pageScheme : s]),
  );
}

/** The page level's readings equal the token files' values at the contrast. */
function tokenMismatches(
  refs: Record<Theme, Readings>,
  contrast: Contrast,
): string[] {
  const out: string[] = [];
  for (const scheme of ["light", "dark"] as const) {
    const r = refs[scheme];
    const want: [string, string, string][] = [
      ["text", "color", rgb(scheme, "foreground", contrast)],
      ["muted", "color", rgb(scheme, "muted-foreground", contrast)],
      ["card", "background-color", rgb(scheme, "card", contrast)],
      ["button", "background-color", rgb(scheme, "primary", contrast)],
      ["input", "border-top-color", rgb(scheme, "input", contrast)],
      [
        "alert-destructive",
        "background-color",
        rgb(scheme, "destructive-tint", contrast),
      ],
      ["alert-success", "color", rgb(scheme, "success", contrast)],
      ["code-keyword", "color", rgb(scheme, "syntax-violet", contrast)],
    ];
    for (const [key, prop, value] of want)
      if (r[key]?.[prop] !== value)
        out.push(`${scheme} ${key} ${prop}: ${r[key]?.[prop]} (want ${value})`);
  }
  return out;
}

const SCHEMES = ["light", "dark"] as const;

test.describe("031 T6: the axis", () => {
  test("the references differ by contrast, and each equals the token files", async ({
    page,
  }) => {
    const standard = await references(page, "standard");
    const more = await references(page, "more");
    expect(more.light.muted.color).not.toBe(standard.light.muted.color);
    expect(more.dark.muted.color).not.toBe(standard.dark.muted.color);
    expect(tokenMismatches(standard, "standard")).toEqual([]);
    expect(tokenMismatches(more, "more")).toEqual([]);
  });

  for (const scheme of SCHEMES) {
    test(`data-contrast="more" with no system preference, on a ${scheme} root: every level reads high contrast`, async ({
      page,
    }) => {
      const refs = await references(page, "more");
      await openAt(page, scheme, { stored: "more", system: "no-preference" });
      await expect(page.locator("html")).toHaveAttribute(
        "data-contrast",
        "more",
      );
      expect(levelMismatches(await allLevels(page), refs, scheme)).toEqual([]);
    });

    test(`data-contrast="standard" on a system that asks for more, on a ${scheme} root: every level reads standard`, async ({
      page,
    }) => {
      const refs = await references(page, "standard");
      await openAt(page, scheme, { stored: "standard", system: "more" });
      await expect(page.locator("html")).toHaveAttribute(
        "data-contrast",
        "standard",
      );
      expect(levelMismatches(await allLevels(page), refs, scheme)).toEqual([]);
    });

    test(`the attribute on a subtree only changes nothing, on a ${scheme} root`, async ({
      page,
    }) => {
      const refs = await references(page, "standard");
      await openAt(page, scheme, {
        stored: "standard",
        system: "no-preference",
      });
      const levels = await allLevels(page);
      expect(mismatches("subtree", levels.subtree, refs[scheme])).toEqual([]);
    });

    test(`prefers-contrast: more with no attribute and scripts off, on a ${scheme} system: every level reads high contrast`, async ({
      page,
      browser,
    }) => {
      const refs = await references(page, "more");
      const levels = await scriptsOff(browser, scheme);
      expect(levels.html).toBeNull();
      expect(levelMismatches(levels.readings, refs, scheme)).toEqual([]);
    });
  }

  test("the glass is opaque with no backdrop filter under high contrast, and translucent at standard", async ({
    page,
  }) => {
    const glass = () =>
      page.locator('[data-level="page"] [data-s="glass"]').evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          background: s.backgroundColor,
          filter:
            s.backdropFilter || s.getPropertyValue("-webkit-backdrop-filter"),
        };
      });
    for (const scheme of SCHEMES) {
      await openAt(page, scheme, { stored: "more", system: "no-preference" });
      const more = await glass();
      expect(alpha(more.background), `${scheme} more`).toBe(1);
      expect(more.filter, `${scheme} more`).toBe("none");
      expect(more.background).toBe(
        hexToRgb(
          tokens.primitives[tokens.expressive.glass[scheme].fallback] ??
            tokens.expressive.glass[scheme].fallback,
        ),
      );
      await openAt(page, scheme, {
        stored: "standard",
        system: "no-preference",
      });
      const standard = await glass();
      expect(alpha(standard.background), `${scheme} standard`).toBeLessThan(1);
    }
  });
});

/** The alpha of a computed colour: 1 for rgb(), the fourth number for rgba(). */
function alpha(colour: string): number {
  const n = colour.match(/[\d.]+/g) ?? [];
  return colour.startsWith("rgba") ? Number(n[3]) : 1;
}

/** The fixture with scripts off, on a system of `scheme` that asks for more. */
async function scriptsOff(
  browser: Browser,
  scheme: Theme,
): Promise<{ html: string | null; readings: Record<string, Readings> }> {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    colorScheme: scheme,
    contrast: "more",
  });
  const page = await context.newPage();
  await page.goto(VIEW);
  await page.locator('[data-fixture="high-contrast"]').waitFor();
  const html = await page.evaluate(() =>
    document.documentElement.getAttribute("data-contrast"),
  );
  const readings = await allLevelsRaw(page);
  await context.close();
  return { html, readings };
}

/** `allLevels` without page.evaluate's script: a context with scripts off still evaluates. */
const allLevelsRaw = allLevels;

/** Rewrites every `light-dark(` in the served CSS, so an engine reads it as one without the function. */
async function withoutLightDark(page: Page): Promise<void> {
  await page.route("**/*.css", async (route: Route) => {
    const response = await route.fetch();
    const body = (await response.text()).replaceAll(
      "light-dark(",
      "light-dark-x(",
    );
    await route.fulfill({ response, body });
  });
}

test.describe("031 T6: the fallback, emulated", () => {
  for (const scheme of SCHEMES)
    for (const contrast of ["more", "standard"] as const)
      test(`without light-dark(), data-contrast="${contrast}" on a ${scheme} root reads as the modern engine does`, async ({
        page,
      }) => {
        const refs = await references(page, contrast);
        await withoutLightDark(page);
        await openAt(page, scheme, {
          stored: contrast,
          system: "no-preference",
        });
        const levels = await allLevels(page);
        // The subtree's own attribute changes nothing in the fallback too.
        expect(levelMismatches(levels, refs, scheme)).toEqual([]);
      });
});

/**
 * 031 T15, decision 17: the docs show it, each from the token files.
 */
test.describe("031 T15: the docs show it", () => {
  test("/start/light-and-dark/'s More contrast section: its role table equals the override files", async ({
    page,
  }) => {
    await page.goto("/start/light-and-dark/");
    await expect(
      page.getByRole("heading", { level: 2, name: "More contrast" }),
    ).toBeVisible();
    const rows = await page
      .locator("[data-more-row]")
      .evaluateAll((trs) =>
        trs.map((tr) => [
          tr.getAttribute("data-more-row")!,
          ...[...tr.querySelectorAll("td")]
            .slice(1)
            .map((td) => td.textContent!.replace(/\s+/g, " ").trim()),
        ]),
      );
    const order = Object.keys(tokens.themes.light);
    const roles = [
      ...new Set([
        ...Object.keys(tokens.more.light),
        ...Object.keys(tokens.more.dark),
      ]),
    ].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    const cell = (theme: Theme, role: string) => {
      const standard = tokens.themes[theme][role];
      const more = tokens.more[theme][role] ?? standard;
      return standard === more
        ? `${standard}, unchanged`
        : `${standard} to ${more}`;
    };
    expect(rows).toEqual(
      roles.map((r) => [r, cell("light", r), cell("dark", r)]),
    );
  });

  test('/foundations/colour/ shows four contrast tables, the two high-contrast ones from contrastTable(…, "more")', async ({
    page,
  }) => {
    await page.goto("/foundations/colour/");
    for (const name of [
      "Contrast, light, table",
      "Contrast, dark, table",
      "Contrast, light, more contrast, table",
      "Contrast, dark, more contrast, table",
    ])
      await expect(page.getByRole("region", { name, exact: true })).toHaveCount(
        1,
      );
    for (const theme of ["light", "dark"] as const) {
      const want = contrastTable(tokens, theme, "more").map(
        (r) => `${theme}-more:${r.label} ${r.ratio.toFixed(2)}:1`,
      );
      const got = await page
        .locator(`[data-contrast-row^="${theme}-more:"]`)
        .evaluateAll((trs) =>
          trs.map(
            (tr) =>
              `${tr.getAttribute("data-contrast-row")} ${tr.querySelectorAll("td")[2]!.textContent!.trim()}`,
          ),
        );
      expect(got.slice(0, want.length)).toEqual(want);
    }
  });

  test("/brand/colour/ shows the 15 brand and neutral swatches, each ratio equal to contrastRatio's", async ({
    page,
  }) => {
    await page.goto("/brand/colour/");
    const items = page.locator("[data-more-swatch]");
    await expect(items).toHaveCount(15);
    const shown = await items.evaluateAll((lis) =>
      lis.map((li) => [
        li.getAttribute("data-more-swatch")!,
        li.querySelector("[data-ratio]")!.textContent!.trim(),
      ]),
    );
    const named = (theme: Theme) =>
      new Set([
        ...Object.values(tokens.more[theme]),
        ...Object.values(tokens.more.field[theme]),
        ...Object.values(tokens.more.glass[theme]),
      ]);
    for (const [name, ratio] of shown) {
      expect(name.startsWith("code-"), name).toBe(false);
      const theme: Theme = named("light").has(name) ? "light" : "dark";
      const hex = tokens.primitives[name]!;
      const rows = swatchRows(tokens, theme, name).map((r) => ({
        min: r.min,
        ratio: contrastRatio(hex, r.against(hex)),
      }));
      const binding = rows.reduce((a, b) =>
        b.ratio - b.min < a.ratio - a.min ? b : a,
      );
      expect([name, ratio]).toEqual([name, binding.ratio.toFixed(2)]);
    }
  });

  test("the theme page's More contrast example: two frames, light and dark, each with 0 axe violations", async ({
    page,
  }) => {
    await page.goto("/components/kuiper-theme/");
    const srcs = await page
      .locator('iframe[src*="contrast=more"]')
      .evaluateAll((fs) => fs.map((f) => f.getAttribute("src")!));
    expect(srcs.map((s) => /theme=(\w+)/.exec(s)?.[1]).sort()).toEqual([
      "dark",
      "light",
    ]);
    for (const src of srcs) {
      await page.goto(src);
      await page
        .locator("body[data-view-ready], main[data-view-ready]")
        .first()
        .waitFor();
      await expect(page.locator("html")).toHaveAttribute(
        "data-contrast",
        "more",
      );
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => `${src} ${v.id}`)).toEqual([]);
    }
  });
});

/**
 * 031 T15, the visual review's M1 and M2: what changes beyond the roles is
 * named where the brand and the guide show it.
 */
test.describe("031 T15: the fields and the glass under more are named", () => {
  test("Brand › Colour: each band whose fill changes under more names that fill and its legend's ratio; the lede names the fields that change", async ({
    page,
  }) => {
    await page.goto("/brand/colour/");
    for (const [i, field] of (
      ["field-1", "field-2", "field-3", "field-4"] as const
    ).entries()) {
      const band = page.locator('[data-slot="colour-band"]').nth(i);
      const text = (await band.innerText()).replace(/\s+/g, " ");
      for (const theme of ["light", "dark"] as const) {
        const name = tokens.more.field[theme][field];
        if (!name) continue;
        const fill = tokens.primitives[name]!;
        const legend =
          tokens.primitives[tokens.expressive.field[theme][field][1]]!;
        expect(text, `${field} ${theme}`).toContain(
          `More contrast, ${theme}: ${fill}, text ${legend}, ${contrastRatio(legend, fill).toFixed(2)}:1`,
        );
      }
    }
    const section = (
      await page.locator("#more-contrast").locator("..").innerText()
    ).replace(/\s+/g, " ");
    expect(section).not.toContain(
      "The fills, the canvas and graphite do not change",
    );
    for (const name of ["red-more", "green-more"])
      expect(section).toContain(name);
  });

  test("/start/light-and-dark/ names the fields and the glass that change under more, from the override files", async ({
    page,
  }) => {
    await page.goto("/start/light-and-dark/");
    const rows = await page
      .locator("[data-more-variable]")
      .evaluateAll((els) =>
        els.map((e) => e.getAttribute("data-more-variable")),
      );
    const want = [
      ...["light", "dark"].flatMap((t) =>
        Object.keys(tokens.more.field[t as Theme]).map((f) => `--${f}`),
      ),
      "--glass-tint",
      "--glass-edge",
    ];
    expect([...new Set(rows)].sort()).toEqual([...new Set(want)].sort());
  });
});

/**
 * 031, the visual re-check's n2 and n3: Brand › Colour's four bands are one
 * height at standard and at more, and every caption keeps each fact whole.
 */
test.describe("031: Brand › Colour's bands even, their facts whole", () => {
  for (const width of [1440, 390])
    for (const contrast of ["no-preference", "more"] as const)
      test(`at ${width}, ${contrast}: the four bands are one height, and no fact breaks across a line`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ contrast });
        await page.goto("/brand/colour/");
        const bands = page.locator('[data-slot="colour-band"]');
        await expect(bands).toHaveCount(4);
        const heights = await bands.evaluateAll((els) =>
          els.map((e) => Math.round(e.getBoundingClientRect().height)),
        );
        expect(new Set(heights).size, heights.join(", ")).toBe(1);
        const facts = bands.locator("[data-fact]");
        expect(await facts.count()).toBeGreaterThanOrEqual(4 * 3 * 3);
        const broken = await facts.evaluateAll((els) =>
          els
            .filter((e) => e.getClientRects().length !== 1)
            .map((e) => e.textContent),
        );
        expect(broken).toEqual([]);
      });
});
