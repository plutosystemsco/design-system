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

/**
 * 029, the lane-T step: alert's `dark:` variant follows `<html>`, not the
 * nearest scope, until its edit in lane I (decision 9). Its grounds are read
 * by their own test, marked to fix, until then.
 */
const ALERT_GROUND = (key: string, prop: string) =>
  key.startsWith("alert-") && prop === "background-color";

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
  skip = ALERT_GROUND,
): string[] {
  return LEVELS.flatMap((level) =>
    mismatches(level, levels[level], refs[LEVEL_SCHEME[level]], skip),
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

  test("axe finds no violation", async ({ page }) => {
    await openFixture(page, "light");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      results.violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
      ),
    ).toEqual([]);
  });

  test("the alerts' grounds follow the nearest scope", async ({ page }) => {
    test.fixme(
      true,
      "029 step 2 (lane I): alert's dark: variant reads <html>, not the scope; decision 9 replaces it with bg-destructive-tint and bg-success-tint",
    );
    const refs = await references(page);
    await openFixture(page, "light");
    expect(levelMismatches(await allLevels(page), refs, () => false)).toEqual(
      [],
    );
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
      expect(
        mismatches("page", await readLevel(page, "page"), want, ALERT_GROUND),
      ).toEqual([]);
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
