/**
 * 015 decision 12, criterion 14: an example in either theme, in a frame of
 * its own document.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../test.ts";
import { scheme } from "./scheme.ts";
import {
  activate,
  componentPath,
  cssColour,
  GROUND,
  hexToRgb,
  open,
  type ThemeName,
} from "./pages.ts";

const other = (t: ThemeName): ThemeName => (t === "dark" ? "light" : "dark");

async function pageTheme(page: Page): Promise<ThemeName> {
  return (await page.locator("html").getAttribute("class"))
    ?.split(/\s+/)
    .includes("dark")
    ? "dark"
    : "light";
}

function firstFrame(page: Page): Locator {
  return page.locator('[data-slot="frame"]').first();
}

/** Picks a theme on the frame's switch, and returns the frame's iframe once ready. */
async function pick(page: Page, frame: Locator, theme: ThemeName) {
  const option = frame.getByRole("button", {
    name: theme === "dark" ? "Dark" : "Light",
    exact: true,
  });
  await activate(option);
  await expect(option).toBeFocused();
  await expect(option).toHaveAttribute("aria-pressed", "true");
}

async function expectFramed(frame: Locator, theme: ThemeName) {
  const iframe = frame.locator("iframe");
  await expect(iframe).toHaveCount(1);
  await expect(iframe).toHaveAttribute("src", new RegExp(`\\?theme=${theme}$`));
  const doc = frame.frameLocator("iframe");
  await expect(doc.locator("body")).toHaveAttribute("data-view-ready", "");
  await expect(iframe).toBeVisible();
  const html = doc.locator("html");
  if (theme === "dark") await expect(html).toHaveClass(/(^|\s)dark(\s|$)/);
  else await expect(html).not.toHaveClass(/(^|\s)dark(\s|$)/);
  await expect(doc.locator("main")).toHaveCSS(
    "background-color",
    GROUND[theme],
  );
}

for (const item of [
  "button",
  "alert",
  "dropdown-menu",
  "four-dot",
  "chart",
  "code-block",
]) {
  test(`${item}: the other theme in a frame, held through the page's toggle and a system flip, and back inline`, async ({
    page,
  }, info) => {
    await open(page, componentPath(item));
    const start = scheme(info);
    const frame = firstFrame(page);
    await expect(frame.locator("iframe")).toHaveCount(0);
    await pick(page, frame, other(start));
    await expectFramed(frame, other(start));

    // The system flips: the page now matches the pick, and the frame keeps it.
    await page.emulateMedia({ colorScheme: other(start) });
    await expect.poll(() => pageTheme(page)).toBe(other(start));
    await expect(
      frame.getByRole("button", {
        name: other(start) === "dark" ? "Dark" : "Light",
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await page.emulateMedia({ colorScheme: start });
    await expect.poll(() => pageTheme(page)).toBe(start);
    await expectFramed(frame, other(start));

    // The page's own toggle: the frame keeps the pick.
    await page
      .locator('[data-slot="site-bar"] [data-slot="theme-toggle"]')
      .click();
    await expect.poll(() => pageTheme(page)).toBe(other(start));
    await expect(
      frame.getByRole("button", {
        name: other(start) === "dark" ? "Dark" : "Light",
        exact: true,
      }),
    ).toHaveAttribute("aria-pressed", "true");
    await page
      .locator('[data-slot="site-bar"] [data-slot="theme-toggle"]')
      .click();
    await expect.poll(() => pageTheme(page)).toBe(start);
    await expectFramed(frame, other(start));

    // Choosing back shows the example inline again.
    await pick(page, frame, start);
    await expect(frame.locator("iframe")).toHaveCount(0);
  });
}

test("alert: the framed alert takes the other theme's card", async ({
  page,
}, info) => {
  await open(page, componentPath("alert"));
  const start = scheme(info);
  const frame = firstFrame(page);
  await pick(page, frame, other(start));
  await expectFramed(frame, other(start));
  const doc = frame.frameLocator("iframe");
  const bg = await doc
    .locator('[data-slot="alert"]')
    .first()
    .evaluate((el) => getComputedStyle(el).backgroundColor);
  // 022ar: the frame document's own --card, resolved on its root.
  const card = await cssColour(doc.locator(":root"), "--card");
  expect(bg).toBe(hexToRgb(card));
});

test("dropdown-menu: the open menu in a frame takes the frame's theme and stays inside it", async ({
  page,
}, info) => {
  await open(page, componentPath("dropdown-menu"));
  const start = scheme(info);
  const frame = firstFrame(page);
  await pick(page, frame, other(start));
  await expectFramed(frame, other(start));
  const doc = frame.frameLocator("iframe");
  await doc.getByTestId("menu-account").click();
  const menu = doc.locator('[data-slot="dropdown-menu-content"]');
  await menu.waitFor();
  const [bg, bottom, height] = await menu.evaluate((el) => [
    getComputedStyle(el).backgroundColor,
    el.getBoundingClientRect().bottom,
    window.innerHeight,
  ]);
  // 022ar: the frame document's own --popover, resolved on its root.
  const popover = await cssColour(doc.locator(":root"), "--popover");
  expect(bg).toBe(hexToRgb(popover));
  expect(bottom as number).toBeLessThanOrEqual(height as number);
});

test("four-dot: the framed marks are the four in light and paper in dark", async ({
  page,
}, info) => {
  await open(page, componentPath("four-dot"));
  const start = scheme(info);
  const frame = firstFrame(page);
  await pick(page, frame, other(start));
  await expectFramed(frame, other(start));
  const doc = frame.frameLocator("iframe");
  const colours = await doc
    .locator('[data-slot="four-dot"]')
    .first()
    .locator('[data-slot="four-dot-dot"]')
    .evaluateAll((ds) => ds.map((d) => getComputedStyle(d).backgroundColor));
  expect(new Set(colours).size).toBe(other(start) === "light" ? 4 : 1);
});

test("theme: the example has no switch, and says why", async ({ page }) => {
  await open(page, componentPath("theme"));
  const frame = firstFrame(page);
  await expect(
    frame.locator('[role="group"] button[aria-pressed]'),
  ).toHaveCount(0);
  await expect(frame).toContainText(
    "This example changes the page's theme, so it shows in the page's theme. Use the theme switch in the bar to see the other.",
  );
  // 031, the visual review's m2: ContrastToggle's example says what it changes.
  const contrast = page.locator(
    '[data-slot="frame"][data-example="contrast"] [data-slot="frame-note"]',
  );
  await expect(contrast).toHaveText(
    "This example changes the page's contrast, so it shows at the page's contrast. Use the contrast toggle in the bar to see the other.",
    { useInnerText: true },
  );
});

/**
 * 029 T22, decision 15: the site's two frame scripts write the scheme as the
 * theme item does, `data-scheme` always and the class while the alias
 * lives. Without it, under the root's `color-scheme: light dark`, a light
 * frame follows a dark system.
 */
test.describe("029 T22: the frames write the scheme", () => {
  const read = (page: Page) =>
    page.evaluate(() => ({
      scheme: document.documentElement.getAttribute("data-scheme"),
      dark: document.documentElement.classList.contains("dark"),
      colorScheme: getComputedStyle(document.documentElement).colorScheme,
      body: getComputedStyle(document.body).backgroundColor,
    }));

  test("an example frame takes the theme its address names, whatever the system", async ({
    page,
  }) => {
    for (const [system, theme] of [
      ["dark", "light"],
      ["light", "dark"],
    ] as const) {
      await page.emulateMedia({ colorScheme: system });
      await page.goto(`/example/button/states/?theme=${theme}`);
      expect(await read(page), `${theme} on a ${system} system`).toEqual({
        scheme: theme,
        dark: theme === "dark",
        colorScheme: theme,
        body: GROUND[theme],
      });
    }
  });

  test("a block view's frame takes the page's scheme, attribute and class, at load and after the toggle", async ({
    page,
  }) => {
    // Inside the frame only, the system reads the other way and storage is
    // blocked, so the frame's own head script picks the other scheme; only
    // the viewer's copy can make the two agree (viewer.spec.ts test 4's
    // method).
    await page.addInitScript(() => {
      if (window === window.top) return;
      const query = "(prefers-color-scheme: dark)";
      const real = window.matchMedia.bind(window);
      window.matchMedia = (q: string) => {
        const list = real(q);
        if (q === query) {
          const actual = list.matches;
          Object.defineProperty(list, "matches", { get: () => !actual });
        }
        return list;
      };
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("storage blocked in the frame");
        },
      });
    });
    await open(page, componentPath("settings"));
    const iframe = page.locator('[data-testid="viewer"] iframe');
    const doc = page.frameLocator('[data-testid="viewer"] iframe');
    await doc.locator("main[data-view-ready], body[data-view-ready]").waitFor();
    const frameState = () =>
      iframe.evaluate((f) => {
        const d = (f as HTMLIFrameElement).contentDocument!;
        return {
          scheme: d.documentElement.getAttribute("data-scheme"),
          dark: d.documentElement.classList.contains("dark"),
        };
      });
    const parent = () =>
      page.evaluate(() => ({
        scheme: document.documentElement.getAttribute("data-scheme"),
        dark: document.documentElement.classList.contains("dark"),
      }));
    for (let i = 0; i < 3; i++) {
      const want = await parent();
      await expect.poll(frameState, { message: `round ${i}` }).toEqual(want);
      await expect(doc.locator("body")).toHaveCSS(
        "background-color",
        GROUND[want.scheme as ThemeName],
      );
      if (i < 2) await page.getByRole("button", { name: "Dark theme" }).click();
    }
  });
});

/**
 * 031 T10, decision 17: the frames carry the contrast. A frame reads the
 * reader's setting as the page does and follows the bar's toggle without a
 * reload; a frame opened with `?contrast=more` reads high contrast on a
 * standard page; a block view copies the attribute.
 */
test.describe("031 T10: the frames carry the contrast", () => {
  test("a framed example follows the bar's contrast toggle within one second", async ({
    page,
  }, info) => {
    await page.emulateMedia({ contrast: "no-preference" });
    await open(page, componentPath("button"));
    await page.evaluate(() => localStorage.removeItem("kuiper-contrast"));
    const start = scheme(info);
    const frame = firstFrame(page);
    await pick(page, frame, other(start));
    await expectFramed(frame, other(start));
    const html = frame.frameLocator("iframe").locator("html");
    await expect(html).toHaveAttribute("data-contrast", "standard");
    await page
      .locator('[data-slot="site-bar"] [data-slot="contrast-toggle"]')
      .click();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
    await expect(html).toHaveAttribute("data-contrast", "more", {
      timeout: 1000,
    });
    await page
      .locator('[data-slot="site-bar"] [data-slot="contrast-toggle"]')
      .click();
    await expect(html).toHaveAttribute("data-contrast", "standard", {
      timeout: 1000,
    });
  });

  test("the theme page's More contrast frames read high contrast on a standard page", async ({
    page,
  }) => {
    await page.emulateMedia({ contrast: "no-preference" });
    await open(page, componentPath("kuiper-theme"));
    await expect(page.locator("html")).toHaveAttribute(
      "data-contrast",
      "standard",
    );
    const frames = page.locator('iframe[src*="contrast=more"]');
    await expect(frames).toHaveCount(2);
    for (const i of [0, 1]) {
      await frames.nth(i).scrollIntoViewIfNeeded();
      const doc = frames.nth(i).contentFrame();
      await expect(doc.locator("html")).toHaveAttribute(
        "data-contrast",
        "more",
      );
      // The visual review's m1: each frame shows its whole example, with no
      // scroll area inside it.
      await expect
        .poll(() =>
          frames.nth(i).evaluate((f: HTMLIFrameElement) => {
            const d = f.contentDocument!.documentElement;
            return d.scrollHeight - f.clientHeight;
          }),
        )
        .toBeLessThanOrEqual(1);
    }
  });

  test("a block view copies data-contrast onto its frame", async ({ page }) => {
    await page.emulateMedia({ contrast: "no-preference" });
    await open(page, componentPath("sign-in"));
    const view = page.locator('iframe[title$=" preview"]').first();
    await expect(view).toHaveCount(1);
    const html = view.contentFrame().locator("html");
    await expect(html).toHaveAttribute("data-contrast", "standard");
    await page
      .locator('[data-slot="site-bar"] [data-slot="contrast-toggle"]')
      .click();
    await expect(html).toHaveAttribute("data-contrast", "more", {
      timeout: 1000,
    });
  });
});
