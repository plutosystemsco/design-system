/**
 * 029 T10 to T14: light and dark on any element, read in the production
 * preview in every engine (decision 8: never under `vite dev`). The fixture
 * is `/view/scoped-schemes/`: a sampler at the page's level, then two nests
 * three deep, each level's scheme written on it. A level's readings must
 * equal the page level's readings on a page in that level's scheme.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page, Route } from "@playwright/test";
import { readTokens, resolveColor, type Theme } from "../../scripts/tokens.ts";
import { expect, test } from "../test.ts";
import { hexToRgb, VIEW_READY } from "./pages.ts";
import { scheme } from "./scheme.ts";

const VIEW = "/view/scoped-schemes/";
const tokens = readTokens();
const rgb = (theme: Theme, role: string) =>
  hexToRgb(resolveColor(tokens, theme, role));

type Reading = Record<string, string>;
type Readings = Record<string, Reading>;

/** Opens the fixture on a system of `scheme`, with a stored choice if given. */
async function openFixture(
  page: Page,
  system: Theme,
  options: { stored?: Theme; alias?: boolean } = {},
): Promise<void> {
  await page.emulateMedia({ colorScheme: system });
  await page.addInitScript((stored) => {
    if (stored) localStorage.setItem("kuiper-theme", stored);
    else localStorage.removeItem("kuiper-theme");
  }, options.stored ?? null);
  await page.goto(options.alias ? `${VIEW}?alias=1` : VIEW);
  await page.locator(VIEW_READY).waitFor();
  await page
    .locator(`[data-fixture-way="${options.alias ? "alias" : "attribute"}"]`)
    .waitFor();
}

/** Each sample's colours in a level's own sampler, the dots of each mark included. */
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
        fill: s.fill,
      };
      el.querySelectorAll('[data-slot="four-dot-dot"]').forEach((dot, i) => {
        out[el.dataset.s!][`dot-${i + 1}`] =
          getComputedStyle(dot).backgroundColor;
      });
    }
    return out;
  }, level);
}

const LEVELS = ["A1", "A2", "A3", "B1", "B2", "B3"] as const;
const LEVEL_SCHEME: Record<(typeof LEVELS)[number], Theme> = {
  A1: "dark",
  A2: "light",
  A3: "dark",
  B1: "light",
  B2: "dark",
  B3: "light",
};

/** Every reading that differs from the reference, as one line each. */
function mismatches(
  label: string,
  got: Readings,
  want: Readings,
  skip: (key: string, prop: string) => boolean = () => false,
): string[] {
  const out: string[] = [];
  for (const [key, props] of Object.entries(want))
    for (const [prop, value] of Object.entries(props)) {
      if (skip(key, prop)) continue;
      const actual = got[key]?.[prop];
      if (actual !== value)
        out.push(`${label} ${key} ${prop}: ${actual} (want ${value})`);
    }
  return out;
}

/** The page level's readings on a page of each scheme: the references. */
async function references(page: Page): Promise<Record<Theme, Readings>> {
  const out = {} as Record<Theme, Readings>;
  for (const scheme of ["light", "dark"] as const) {
    await openFixture(page, scheme);
    out[scheme] = await readLevel(page, "page");
  }
  return out;
}

async function allLevels(page: Page): Promise<Record<string, Readings>> {
  const out: Record<string, Readings> = {};
  for (const level of LEVELS) out[level] = await readLevel(page, level);
  return out;
}

function levelMismatches(
  levels: Record<string, Readings>,
  refs: Record<Theme, Readings>,
): string[] {
  return LEVELS.flatMap((level) =>
    mismatches(level, levels[level], refs[LEVEL_SCHEME[level]]),
  );
}

const PAGES: { name: string; system: Theme; stored?: Theme }[] = [
  { name: "a light system", system: "light" },
  { name: "a dark system", system: "dark" },
  { name: 'data-scheme="dark" on <html>', system: "light", stored: "dark" },
];

test.describe("029 T10: nested schemes", () => {
  for (const { name, system, stored } of PAGES)
    test(`each level reads as a page of its scheme, on ${name}`, async ({
      page,
    }) => {
      const refs = await references(page);
      // The references differ, or the test proves nothing.
      expect(refs.light.text.color).not.toBe(refs.dark.text.color);
      await openFixture(page, system, { stored });
      if (stored)
        await expect(page.locator("html")).toHaveAttribute(
          "data-scheme",
          stored,
        );
      expect(levelMismatches(await allLevels(page), refs)).toEqual([]);
    });

  // Criterion 10: 0 axe violations with the system light and dark, and on a
  // dark page (the change review, Low 2).
  for (const { name, system, stored } of PAGES)
    test(`axe finds no violation, on ${name}`, async ({ page }) => {
      await openFixture(page, system, { stored });
      expect(await violations(page)).toEqual([]);
    });

  /**
   * The visual review's major 2: a focus ring inside a scope. Decision 2
   * restores `--ring` on every scope, so the ring of a focused button at each
   * level is that level's scheme's ring, and meets 3:1 against the level's
   * own ground (WCAG 1.4.11, 2.4.11).
   */
  for (const { name, system, stored } of PAGES)
    test(`a focused button's ring meets 3:1 on its level's ground, at every level, on ${name}`, async ({
      page,
    }) => {
      await openFixture(page, system, { stored });
      const refs = {
        light: rgb("light", "ring"),
        dark: rgb("dark", "ring"),
      };
      // A keypress first, so a programmatic focus shows :focus-visible.
      await page.keyboard.press("Shift");
      const found: string[] = [];
      for (const level of ["page", ...LEVELS]) {
        const button = page.locator(
          `[data-level="${level}"] > [data-sampler] [data-s="button"]`,
        );
        await button.focus();
        const r = await button.evaluate((el) => {
          const s = getComputedStyle(el);
          // The ground the ring is drawn over: the nearest painted ancestor.
          let g: Element | null = el.parentElement;
          let ground = "rgba(0, 0, 0, 0)";
          while (g) {
            const bg = getComputedStyle(g).backgroundColor;
            if (!/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(bg)) {
              ground = bg;
              break;
            }
            g = g.parentElement;
          }
          return {
            style: s.outlineStyle,
            colour: s.outlineColor,
            ground,
          };
        });
        const scheme =
          level === "page"
            ? ((stored ?? system) as Theme)
            : LEVEL_SCHEME[level as (typeof LEVELS)[number]];
        const ratio = contrast(r.colour, r.ground);
        if (r.style === "none" || r.colour !== refs[scheme] || ratio < 3)
          found.push(
            `${level} (${scheme}): ${r.style} ${r.colour} on ${r.ground}, ${ratio.toFixed(2)}:1`,
          );
      }
      expect(found).toEqual([]);
    });
});

/** WCAG's contrast ratio of two computed rgb() colours. */
function contrast(a: string, b: string): number {
  const lum = (c: string) => {
    const [r, g, bl] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((n) => {
      const v = Number(n) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

async function violations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // 031: a frame scanned at its own URL (031 T15).
    .exclude("iframe[data-own-url]")
    .analyze();
  return results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
  );
}

/**
 * Criterion 16: the theme page, which shows "A part of the page in the other
 * scheme" inline, scanned at 1440 and 390 in each scheme (the change
 * review, Low 2; `axe.spec.ts` scans it at 360, 768 and 1280).
 */
test.describe("029 criterion 16: the new example's page at 1440 and 390", () => {
  for (const width of [1440, 390])
    test(`axe finds no violation on the theme page at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/components/kuiper-theme/");
      await page.locator("button[aria-pressed][data-ready]").first().waitFor();
      expect(await violations(page)).toEqual([]);
    });
});

/**
 * 029 T20, decision 10: the destructive and success alerts paint their
 * solid tint, alpha 1, on the page's ground and on a card, in the page's
 * scheme.
 */
test.describe("029 T20: the alert's tints, solid", () => {
  test("each tinted alert's ground is its tint token, opaque, on the ground and on a card", async ({
    page,
  }, info) => {
    const here = scheme(info);
    await openFixture(page, here);
    const ground = (key: string) =>
      page
        .locator(`[data-level="page"] [data-s="${key}"]`)
        .evaluate((e) => getComputedStyle(e).backgroundColor);
    for (const [key, role] of [
      ["alert-destructive", "destructive-tint"],
      ["card-alert-destructive", "destructive-tint"],
      ["alert-success", "success-tint"],
      ["card-alert-success", "success-tint"],
    ] as const)
      expect([key, await ground(key)]).toEqual([key, rgb(here, role)]);
  });
});

test.describe("029 T11: the alias reads the same", () => {
  test("with class=dark for each dark level, every level reads as T10's", async ({
    page,
  }) => {
    const refs = await references(page);
    for (const system of ["light", "dark"] as const) {
      await openFixture(page, system, { alias: true });
      await expect(page.locator('[data-level="A1"]')).toHaveClass(/\bdark\b/);
      expect(levelMismatches(await allLevels(page), refs)).toEqual([]);
    }
  });

  test("a bare .dark element paints the dark ground and text", async ({
    page,
  }) => {
    await openFixture(page, "light", { alias: true });
    const a1 = page.locator('[data-level="A1"]');
    await expect(a1).toHaveCSS("background-color", rgb("dark", "background"));
    await expect(a1).toHaveCSS("color", rgb("dark", "foreground"));
  });

  test("inside an expressive stage, .dark shows the productive dots and data-scheme the lifted ones, by design", async ({
    page,
  }) => {
    const dot = (key: string) =>
      page
        .locator(`[data-s="${key}"] [data-slot="four-dot-dot"]`)
        .first()
        .evaluate((el) => getComputedStyle(el).backgroundColor);
    const paper = rgb("dark", "mark-1");
    const lifted = hexToRgb(tokens.primitives[tokens.expressiveDarkMarks[0]]);
    expect(paper).toBe("rgb(243, 240, 232)");
    expect(lifted).toBe("rgb(147, 176, 255)");
    await openFixture(page, "light");
    expect([
      await dot("stage-scope-mark"),
      await dot("stage-ink-mark"),
    ]).toEqual([lifted, lifted]);
    await openFixture(page, "light", { alias: true });
    expect([
      await dot("stage-scope-mark"),
      await dot("stage-ink-mark"),
    ]).toEqual([paper, paper]);
  });
});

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

test.describe("029 T12: the fallback, emulated", () => {
  for (const system of ["light", "dark"] as const)
    test(`on a ${system} system, the @supports not block gives every level T10's readings`, async ({
      page,
    }) => {
      const refs = await references(page);
      await withoutLightDark(page);
      await openFixture(page, system);
      const root = await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue("--background")
          .trim(),
      );
      expect(root.startsWith("light-dark")).toBe(false);
      const want = refs[system];
      expect(mismatches("page", await readLevel(page, "page"), want)).toEqual(
        [],
      );
      expect(levelMismatches(await allLevels(page), refs)).toEqual([]);
    });

  test("with scripts off and a dark system, the root is light and ink reads the dark background", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      colorScheme: "dark",
    });
    const page = await context.newPage();
    await withoutLightDark(page);
    await page.goto(VIEW);
    await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
    await expect(page.locator('[data-level="page"] [data-s="ink"]')).toHaveCSS(
      "background-color",
      rgb("dark", "background"),
    );
    await context.close();
  });
});

test.describe("029 T13: portals follow when routed", () => {
  test("in a dark scope on a light page, the routed popover and the configured menu are dark; the unrouted popover is light", async ({
    page,
  }) => {
    await openFixture(page, "light");
    const reads = async (content: string) => {
      const el = page.locator(`[data-s="${content}"]`);
      await el.waitFor();
      return el.evaluate((e) => {
        const s = getComputedStyle(e);
        return [s.backgroundColor, s.color];
      });
    };
    const dark = [rgb("dark", "popover"), rgb("dark", "popover-foreground")];
    const light = [rgb("light", "popover"), rgb("light", "popover-foreground")];

    await page.locator('[data-s="routed-trigger"]').click();
    expect(
      await page
        .locator('[data-s="routed-content"]')
        .evaluate((e) => !!e.closest("#portal-scope")),
    ).toBe(true);
    expect(await reads("routed-content")).toEqual(dark);
    await page.keyboard.press("Escape");

    await page.locator('[data-s="unrouted-trigger"]').click();
    expect(
      await page
        .locator('[data-s="unrouted-content"]')
        .evaluate((e) => !!e.closest("#portal-scope")),
    ).toBe(false);
    expect(await reads("unrouted-content")).toEqual(light);
    await page.keyboard.press("Escape");

    await page.locator('[data-s="config-trigger"]').click();
    expect(
      await page
        .locator('[data-s="config-content"]')
        .evaluate((e) => !!e.closest("#portal-config")),
    ).toBe(true);
    expect(await reads("config-content")).toEqual(dark);
  });
});

test.describe("029 T14: the ink ground", () => {
  const ink = (page: Page, level: string) =>
    page
      .locator(`[data-level="${level}"] > [data-sampler] [data-s="ink"]`)
      .evaluate((e) => getComputedStyle(e).backgroundColor);

  for (const system of ["light", "dark"] as const)
    test(`on a ${system} page, ink is the dark background in a light scope and the dark card in a dark one, at every depth`, async ({
      page,
    }) => {
      await openFixture(page, system);
      const want = (s: Theme) =>
        s === "light" ? rgb("dark", "background") : rgb("dark", "card");
      expect(await ink(page, "page")).toBe(want(system));
      for (const level of LEVELS)
        expect([level, await ink(page, level)]).toEqual([
          level,
          want(LEVEL_SCHEME[level]),
        ]);
      // Inside ink: a light scope is light again; a dark scope is the dark ground.
      const inside = (key: string) =>
        page
          .locator(`[data-level="page"] [data-s="${key}"]`)
          .evaluate((e) => getComputedStyle(e).backgroundColor);
      expect(await inside("ink-light")).toBe(rgb("light", "background"));
      expect(await inside("ink-dark")).toBe(rgb("dark", "background"));
    });

  for (const system of ["light", "dark"] as const)
    test(`with scripts off, ink follows a ${system} system`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        javaScriptEnabled: false,
        colorScheme: system,
      });
      const page = await context.newPage();
      await page.goto(VIEW);
      await expect(
        page.locator('[data-level="page"] [data-s="ink"]'),
      ).toHaveCSS(
        "background-color",
        system === "light" ? rgb("dark", "background") : rgb("dark", "card"),
      );
      await context.close();
    });
});

/**
 * The visual review's minors 3 and 4: two fit faults the change made.
 */
test.describe("029: the visual review's fit findings", () => {
  test('at 390, the example\'s readToken("mark-1") stays on one line', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/components/kuiper-theme/");
    await page.locator("button[aria-pressed][data-ready]").first().waitFor();
    const lines = await page
      .locator('[data-example="scopes"] [data-slot="frame-stage"] code', {
        hasText: 'readToken("mark-1")',
      })
      .evaluateAll((codes) =>
        codes.map((c) => {
          const r = document.createRange();
          r.selectNodeContents(c);
          return new Set([...r.getClientRects()].map((x) => Math.round(x.top)))
            .size;
        }),
      );
    expect(lines.length).toBe(5);
    expect(lines).toEqual([1, 1, 1, 1, 1]);
  });

  test("the read-token thumbnail's crop holds the dark part's label whole", async ({
    page,
  }) => {
    // scripts/site/thumbnails.ts crops a stage to its painted content, and
    // with this stage's 12 px text at the 9 px floor shows at most 360 CSS
    // px of it across (480 less two 24 px pads, at 1.2×). So the content,
    // from the first canvas to the dark part's label, must fit in 360.
    await page.setViewportSize({ width: 1000, height: 900 });
    await page.goto("/components/read-token/");
    await page.locator("button[aria-pressed][data-ready]").first().waitFor();
    const left = (await page.getByTestId("dots-page").boundingBox())!.x;
    const right = await page
      .getByTestId("dots-dark")
      .locator("xpath=../..")
      .getByText(/^Inside a/)
      .evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return Math.max(...[...range.getClientRects()].map((x) => x.right));
      });
    expect(right - left).toBeLessThanOrEqual(360);
  });
});
