/**
 * 009: expressive mode and the brand slots, in the browser. Both projects run
 * every test, so each holds in the light and the dark theme.
 */
import type { Page } from "@playwright/test";
import { expect, test } from "../test.ts";
import { scheme } from "./scheme.ts";
import { hexToRgb, ITEMS, open, componentPath } from "./pages.ts";
import { readTokens, resolveColor } from "../../scripts/tokens.ts";

const tokens = readTokens();

/**
 * Criterion 3: `v0.8.0`'s computed faces and button radius, read from its
 * preview before 009 changed anything (6fbdf99, Chromium, both themes).
 */
const V080 = {
  heading: '"IBM Plex Sans Variable", system-ui, sans-serif',
  paragraph: '"Geist Variable", system-ui, sans-serif',
  code: '"JetBrains Mono Variable", ui-monospace, monospace',
  button: "8px",
};

/** A computed font-family as a list of names, quotes dropped. */
const families = (s: string | null) =>
  (s ?? "").split(",").map((f) => f.trim().replace(/^["']|["']$/g, ""));

/** `button`'s own radius class: the action radius, 8 px when it is unset. */
const BUTTON_RADIUS = "rounded-[var(--radius-action,var(--radius))]";

/**
 * The page's first heading, body paragraph and code line, as computed, and
 * the radius of every element `buttonVariants` styles (its base class starts
 * `group/button`) outside an expressive subtree, but for one that passes its
 * own `rounded-*`. Every page has one: the site's theme toggle.
 */
async function productiveFaces(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate((own) => {
    const family = (selector: string) => {
      const el = document.querySelector(selector);
      return el ? getComputedStyle(el).fontFamily : null;
    };
    const buttons = [...document.querySelectorAll('[class*="group/button"]')]
      .filter((el) => !el.closest('[data-mode="expressive"]'))
      // 027a decision 5: an attached button group squares its children's
      // inner corners. The first child keeps this corner, so only a child
      // with a neighbour before it is exempt.
      .filter(
        (el) =>
          !(
            el.parentElement?.matches(
              '[data-slot="button-group"][data-variant="attached"]',
            ) && el.previousElementSibling
          ),
      )
      .filter(
        (el) =>
          ![...el.classList].some((c) => /^rounded(-|$)/.test(c) && c !== own),
      );
    return {
      heading: family("main h1"),
      paragraph: family("main h1 ~ p"),
      code: family("main code"),
      buttons: buttons.map((el) => getComputedStyle(el).borderTopLeftRadius),
    };
  }, BUTTON_RADIUS);
}

test.describe("criterion 3: a productive page looks as it did in v0.8.0", () => {
  for (const name of ITEMS) {
    test(`/components/${name}/ keeps v0.8.0's faces and button radius`, async ({
      page,
    }) => {
      await open(page, componentPath(name));
      const faces = await productiveFaces(page);
      // 022: the family list, compared without quotes. Chromium quotes a
      // family name with a space; Firefox serialises it as it is written.
      expect(families(faces.heading)).toEqual(families(V080.heading));
      expect(families(faces.paragraph)).toEqual(families(V080.paragraph));
      expect(families(faces.code)).toEqual(families(V080.code));
      expect(faces.buttons.length).toBeGreaterThan(0);
      expect(faces.buttons.filter((r) => r !== V080.button)).toEqual([]);
    });
  }
});

/** Nested mode subtrees, each holding an element with the given class. */
async function plantModes(page: Page, cls: string) {
  await page.evaluate((cls) => {
    const host = document.createElement("div");
    host.dataset.testid = "modes";
    host.innerHTML = `
      <span data-probe="root" class="${cls}"></span>
      <div data-mode="expressive">
        <span data-probe="expressive" class="${cls}"></span>
        <div data-mode="productive">
          <span data-probe="island" class="${cls}"></span>
        </div>
      </div>`;
    document.querySelector("main")!.append(host);
  }, cls);
}

const radius = (page: Page, probe: string) =>
  page
    .locator(`[data-probe="${probe}"]`)
    .evaluate((el) => getComputedStyle(el).borderTopLeftRadius);

/**
 * 011 decision 5 (H1, "one 8 px case radius; round only for dot shapes"):
 * the expressive mode's action radius is the case radius. The mode rule
 * stays, so a later decision can move a value into it.
 */
test.describe("criterion 7: the action radius follows the nearest mode", () => {
  test("rounded-action is 8 px productive, 8 px expressive, 8 px in a nested productive island", async ({
    page,
  }) => {
    await open(page, componentPath("button"));
    await plantModes(page, "rounded-action");
    expect(await radius(page, "root")).toBe("8px");
    expect(await radius(page, "expressive")).toBe("8px");
    expect(await radius(page, "island")).toBe("8px");
  });

  test("a default button is 8 px under data-mode=expressive and outside it", async ({
    page,
  }) => {
    await open(page, componentPath("button"));
    const button = page.locator('main [data-slot="button"]').first();
    expect(
      await button.evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
    ).toBe("8px");
    await button.evaluate((el) =>
      el.parentElement!.setAttribute("data-mode", "expressive"),
    );
    expect(
      await button.evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
    ).toBe("8px");
  });
});

const THEME = componentPath("kuiper-theme");
const READ_TOKEN = componentPath("read-token");

const computed = (page: Page, testid: string, property: string) =>
  page
    .getByTestId(testid)
    .evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);

/** A time as Chromium writes a custom property: the minifier may write 0ms as 0s. */
function toMs(value: string): number {
  const match = /^(-?[\d.]+)(ms|s)$/.exec(value.trim());
  if (!match) throw new Error(`not a time: "${value}"`);
  return parseFloat(match[1]) * (match[2] === "s" ? 1000 : 1);
}

// 012 decision 1: 009's criterion 8, the stage, is retired with the stage.

test.describe("criterion 9: reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the seven durations read 0ms and --press-scale reads 1", async ({
    page,
  }) => {
    await open(page, THEME);
    const values = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return [
        "--motion-entrance",
        "--motion-micro",
        "--motion-press",
        "--motion-slide",
        "--motion-busy",
        "--motion-reveal",
        "--motion-fill",
        "--press-scale",
      ].map((n) => root.getPropertyValue(n).trim());
    });
    expect(values.slice(0, 7).map(toMs)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    expect(values[7]).toBe("1");
  });
});

test.describe("criterion 10: the display steps are fluid", () => {
  for (const [width, sizes] of [
    [1440, ["86.4px", "56px", "86.4px"]],
    [390, ["48px", "36px", "56px"]],
  ] as const) {
    test(`at ${width} px: type-display, type-section, type-proof are ${sizes.join(", ")}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page, THEME);
      const measured = [];
      for (const step of ["display", "section", "proof"])
        measured.push(await computed(page, `type-${step}`, "font-size"));
      // 022: within 0.05 px. Firefox keeps font sizes in 1/64 px, so
      // 86.4px computes 86.375px there.
      expect(measured).toHaveLength(sizes.length);
      measured.forEach((m, i) =>
        expect(parseFloat(m)).toBeCloseTo(parseFloat(sizes[i]!), 1),
      );
    });
  }

  test("each step is 600, and type-proof has tabular figures", async ({
    page,
  }) => {
    await open(page, THEME);
    for (const step of ["display", "section", "proof"])
      expect(await computed(page, `type-${step}`, "font-weight")).toBe("600");
    expect(await computed(page, "type-proof", "font-variant-numeric")).toBe(
      "tabular-nums",
    );
  });
});

// 012 decision 1: 009's criterion 11 keeps the press; the bloom, the rim,
// energized and the veil are retired with the stage.
test.describe("criterion 11: the press", () => {
  test("action-press carries a transform transition of --motion-press", async ({
    page,
  }) => {
    await open(page, THEME);
    expect(await computed(page, "press", "transition-property")).toBe(
      "transform",
    );
    expect(toMs(await computed(page, "press", "transition-duration"))).toBe(
      160,
    );
  });

  test("a button in an expressive subtree is 8 px, as its productive twin is (011 decision 5)", async ({
    page,
  }) => {
    await open(page, THEME);
    const radius = (id: string) =>
      page
        .getByTestId(id)
        .locator('[data-slot="button"]')
        .evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
    expect(await radius("mode-productive")).toBe("8px");
    expect(await radius("mode-expressive")).toBe("8px");
    expect(await radius("mode-island")).toBe("8px");
  });
});

test.describe("criterion 12: read-token in the browser", () => {
  /** Chromium's rgb() for a hex, whatever case or length the minifier wrote. */
  const rgb = (hex: string) => hexToRgb(hex);

  // 029 T19, decision 11: the second canvas sits in a data-scheme="dark"
  // part, not a stage, so it reads the dark theme's paper marks in both
  // page themes; readToken returns the colour resolved there, lower case.
  test('readToken("mark-1") reads the page\'s mark-1, and paper inside a data-scheme="dark" part, as lower-case hex', async ({
    page,
  }, info) => {
    await open(page, READ_TOKEN);
    await expect(
      page.getByTestId("dots-dark").locator("xpath=.."),
    ).toHaveAttribute("data-scheme", "dark");
    const onPage = await page.getByTestId("read-page-mark-1").textContent();
    const inDark = await page.getByTestId("read-dark-mark-1").textContent();
    expect(onPage).toBe(scheme(info) === "light" ? "#2d48d4" : "#f3f0e8");
    expect(inDark).toBe("#f3f0e8");
  });

  test("the canvases are images named by the four colours they paint, and repaint when the theme changes", async ({
    page,
  }, info) => {
    await open(page, READ_TOKEN);
    const canvas = page.getByTestId("dots-page");
    await expect(canvas).toHaveAttribute("role", "img");
    await expect(page.getByTestId("dots-dark")).toHaveAttribute(
      "aria-label",
      "Four dots painted from mark-1 to mark-4: #f3f0e8, #f3f0e8, #f3f0e8, #f3f0e8",
    );
    const pixel = (id: string) =>
      page.getByTestId(id).evaluate((el: HTMLCanvasElement) => {
        const ctx = el.getContext("2d")!;
        const [x, y] = (el.dataset.firstDot ?? "0,0").split(",").map(Number);
        const [r, g, b] = ctx.getImageData(x, y, 1, 1).data;
        return `rgb(${r}, ${g}, ${b})`;
      });
    const light = scheme(info) === "light";
    expect(await pixel("dots-page")).toBe(
      light ? "rgb(45, 72, 212)" : "rgb(243, 240, 232)",
    );
    expect(await pixel("dots-dark")).toBe("rgb(243, 240, 232)");
    await page.locator("button[aria-pressed][data-ready]").first().click();
    await expect
      .poll(() => pixel("dots-page"))
      .toBe(light ? "rgb(243, 240, 232)" : "rgb(45, 72, 212)");
    expect(await pixel("dots-dark")).toBe("rgb(243, 240, 232)");
    expect(rgb("#f3f0e8")).toBe("rgb(243, 240, 232)");
  });

  // 029 T19: every colour role, read on <html> and inside a part in the
  // other scheme, equals the token file's hex for that scheme, lower case.
  // 029 T19, the change review's M2: under forced colours the engines
  // force a probe's `color` to the user's text colour, so readToken would
  // return CanvasText for every token in Chromium and Firefox. The probe
  // opts out, and readToken returns the token's own colour; a canvas under
  // forced colours is the app's to adapt. WebKit has no forced colours and
  // reads the tokens either way.
  test("under forced colours, readToken returns a token's colour, never the reader's palette", async ({
    page,
    browserName,
  }, info) => {
    await page.emulateMedia({ forcedColors: "active" });
    await open(page, READ_TOKEN);
    // 029c, the change re-check's R1: each engine gives one arm, so each is
    // held to it. Chromium and WebKit keep each part's scheme: the page
    // reads its own scheme's arm, the dark part paper. Firefox forces
    // color-scheme under the mode, so light-dark() resolves by its forced
    // palette's scheme, light under Playwright's emulation, on the page and
    // in the dark part alike: the brand marks in both. Without the probe's
    // opt-out both engines read the reader's text colour, black or white,
    // for every one.
    const BRAND = "#2d48d4, #c92035, #e2b000, #008058";
    const PAPER = "#f3f0e8, #f3f0e8, #f3f0e8, #f3f0e8";
    const firefox = browserName === "firefox";
    const light = scheme(info) === "light";
    const label = (id: string) =>
      page
        .getByTestId(id)
        .getAttribute("aria-label")
        .then((l) =>
          l?.replace("Four dots painted from mark-1 to mark-4: ", ""),
        );
    await expect.poll(() => label("dots-page")).not.toBe("");
    expect(await label("dots-page")).toBe(firefox || light ? BRAND : PAPER);
    expect(await label("dots-dark")).toBe(firefox ? BRAND : PAPER);
    expect(await page.getByTestId("read-page-mark-1").textContent()).toBe(
      firefox || light ? "#2d48d4" : "#f3f0e8",
    );
  });

  test("readToken resolves every colour role on the page and inside a part in the other scheme", async ({
    page,
  }, info) => {
    await page.goto("/view/scoped-schemes/");
    await page.locator("main[data-view-ready]").waitFor();
    await page.waitForFunction(() => "readToken" in window);
    const here = scheme(info);
    const other = here === "light" ? "dark" : "light";
    // A1 is dark, B1 is light: the level in the other scheme.
    const level = other === "dark" ? "A1" : "B1";
    const roles = Object.keys(tokens.themes.light);
    // 031b: sunken-line and the three disabled roles, 68.
    expect(roles).toHaveLength(68);
    const read = await page.evaluate(
      ([roles, level]) => {
        const r = (
          window as unknown as {
            readToken: (n: string, e?: Element) => string;
          }
        ).readToken;
        const el = document.querySelector(`[data-level="${level}"]`)!;
        return roles.map((n) => [n, r(n), r(n, el)]);
      },
      [roles, level] as const,
    );
    const want = (theme: "light" | "dark", role: string) =>
      resolveColor(tokens, theme, role).toLowerCase();
    expect(read.filter(([n, a]) => a !== want(here, n))).toEqual([]);
    expect(read.filter(([n, , b]) => b !== want(other, n))).toEqual([]);
  });
});

test.describe("criterion 13: the display slot", () => {
  test("setting --font-face-display on a wrapper changes a type-display line inside it", async ({
    page,
  }) => {
    await open(page, THEME);
    const line = page.getByTestId("type-display");
    expect(
      families(await line.evaluate((el) => getComputedStyle(el).fontFamily)),
    ).toEqual(families('"IBM Plex Sans Variable", system-ui, sans-serif'));
    await line.evaluate((el) =>
      el.parentElement!.style.setProperty("--font-face-display", "serif"),
    );
    expect(await line.evaluate((el) => getComputedStyle(el).fontFamily)).toBe(
      "serif",
    );
  });
});
