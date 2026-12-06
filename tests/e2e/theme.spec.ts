import type { Page } from "@playwright/test";
import { expect, test } from "../test.ts";
import { scheme } from "./scheme.ts";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  COMPOSITION_VIEW_LIST,
  GROUND,
  open,
  openView,
  PAGES,
  TEST_VIEWS,
  VIEWS,
  type ThemeName,
} from "./pages.ts";

async function expectTheme(page: Page, theme: ThemeName): Promise<void> {
  const html = page.locator("html");
  if (theme === "dark") await expect(html).toHaveClass(/(^|\s)dark(\s|$)/);
  else await expect(html).not.toHaveClass(/(^|\s)dark(\s|$)/);
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    GROUND[theme],
  );
}

// 003 decision 20: 001's two checks on the 64 site pages and the 28 views.
for (const path of PAGES) {
  test(`${path} takes the theme from the system`, async ({ page }, info) => {
    await open(page, path);
    await expectTheme(page, scheme(info));
  });
}

for (const view of VIEWS) {
  test(`${view.path} takes the theme from the system`, async ({
    page,
  }, info) => {
    await openView(page, view.path);
    await expectTheme(page, scheme(info));
  });
}

// 013 decision 21: the test views.
for (const path of TEST_VIEWS) {
  test(`${path} takes the theme from the system`, async ({ page }, info) => {
    await openView(page, path);
    await expectTheme(page, scheme(info));
  });
}

/**
 * 005 decision 6: the theme item's head script. The preview app renders
 * `ThemeScript` in its root layout, so every prerendered page's <head> holds
 * one inline script that reads the key and sets the class before paint, and
 * `app.html` holds no script of its own.
 */
test.describe("the head script", () => {
  const inlineScripts = (html: string) =>
    [
      ...html
        .slice(0, html.indexOf("</head>"))
        .matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g),
    ].map((m) => m[1]);

  test("the home page's raw <head> holds the theme script exactly once, reading kuiper-theme and toggling the dark class", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text();
    const scripts = inlineScripts(html).filter((s) =>
      s.includes("kuiper-theme"),
    );
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toContain('localStorage.getItem("kuiper-theme")');
    expect(scripts[0]).toContain("(prefers-color-scheme: dark)");
    expect(scripts[0]).toContain('classList.toggle("dark"');
  });

  // The (site), (view) and (shell) layouts each render it; a page holds
  // exactly one (015 criterion 6: every page and every view in pages.ts).
  const ALL = [
    ...PAGES,
    ...VIEWS.map((v) => v.path),
    ...COMPOSITION_VIEW_LIST.map((v) => v.path),
    ...TEST_VIEWS,
  ];
  test(`every one of the ${ALL.length} prerendered pages and views holds the script exactly once`, async ({
    request,
  }) => {
    const counts: Record<string, number> = {};
    for (const path of ALL) {
      const html = await (await request.get(path)).text();
      counts[path] = inlineScripts(html).filter((s) =>
        s.includes('localStorage.getItem("kuiper-theme")'),
      ).length;
    }
    expect(Object.values(counts).filter((n) => n !== 1)).toEqual([]);
    expect(Object.keys(counts)).toHaveLength(ALL.length);
  });

  // 015 criterion 6: an example view holds the frame's head script once,
  // and no ThemeScript.
  for (const item of [
    "button",
    "alert",
    "dropdown-menu",
    "chart",
    "code-block",
  ]) {
    test(`${item}'s first example view: 1 example head script, 0 ThemeScript`, async ({
      request,
    }) => {
      const pageHtml = await (await request.get(`/components/${item}/`)).text();
      const id =
        /data-slot="frame"[^>]*\bid="([^"]+)"|\bid="([^"]+)"[^>]*data-slot="frame"/.exec(
          pageHtml,
        );
      const example = id?.[1] ?? id?.[2];
      expect(example).toBeTruthy();
      const html = await (
        await request.get(`/example/${item}/${example}/`)
      ).text();
      const scripts = inlineScripts(html);
      expect(
        scripts.filter((s) => s.includes("URLSearchParams(location.search)")),
      ).toHaveLength(1);
      expect(
        scripts.filter((s) =>
          s.includes('localStorage.getItem("kuiper-theme")'),
        ),
      ).toHaveLength(0);
    });
  }

  test("app.html holds no script of its own", () => {
    const appHtml = readFileSync("src/app.html", "utf8");
    expect(appHtml).not.toMatch(/<script/);
    expect(appHtml).not.toContain("pluto-preview-theme");
  });

  // An app with a Content Security Policy passes `nonce`. The item is
  // rendered on the server here, outside the preview site, since the site
  // passes none.
  test("a nonce passed to ThemeScript is written once onto the script in the rendered head", async () => {
    const { compile } = await import("svelte/compiler");
    const source = readFileSync(
      "src/lib/registry/ui/theme/theme-script.svelte",
      "utf8",
    );
    const { js } = compile(source, {
      generate: "server",
      filename: "theme-script.svelte",
    });
    const dir = path.resolve(".svelte-kit", "kuiper-tests");
    mkdirSync(dir, { recursive: true });
    const file = path.join(dir, "theme-script.svelte.js");
    writeFileSync(file, js.code);
    const component = (await import(file)).default;
    const { render } = await import("svelte/server");
    const { head } = render(component, { props: { nonce: "n0nce" } });
    expect(head.match(/<script/g)).toHaveLength(1);
    expect(head.match(/nonce="n0nce"/g)).toHaveLength(1);
    expect(head).toContain('localStorage.getItem("kuiper-theme")');
    const bare = render(component, { props: {} });
    expect(bare.head).not.toContain("nonce");
  });
});

/**
 * 020 test 9, decision 5: the head script carries an old choice over, before
 * first paint. Every module is stopped, so only the inline head script runs.
 */
test.describe("020: the head script carries an old choice over", () => {
  type Stored = Record<string, string>;
  const CASES: [
    label: string,
    before: Stored,
    system: ThemeName | null,
    dark: boolean | "system",
    after: Stored,
  ][] = [
    [
      "an old dark, no new key",
      { "pluto-theme": "dark" },
      null,
      true,
      { "kuiper-theme": "dark" },
    ],
    [
      "an old light, under a dark system",
      { "pluto-theme": "light" },
      "dark",
      false,
      { "kuiper-theme": "light" },
    ],
    ["an old blue", { "pluto-theme": "blue" }, null, "system", {}],
    [
      "a new light beside an old dark",
      { "kuiper-theme": "light", "pluto-theme": "dark" },
      null,
      false,
      { "kuiper-theme": "light" },
    ],
    [
      "a new blue, no old key",
      { "kuiper-theme": "blue" },
      null,
      "system",
      { "kuiper-theme": "blue" },
    ],
    [
      "a new blue beside an old dark",
      { "kuiper-theme": "blue", "pluto-theme": "dark" },
      null,
      true,
      { "kuiper-theme": "dark" },
    ],
    ["neither", {}, null, "system", {}],
  ];

  for (const [label, before, system, dark, after] of CASES) {
    test(`${label}`, async ({ page }, info) => {
      if (system) await page.emulateMedia({ colorScheme: system });
      await page.route("**/_app/**", (r) => r.abort());
      await page.goto("/");
      await page.evaluate((stored) => {
        localStorage.clear();
        for (const [k, v] of Object.entries(stored)) localStorage.setItem(k, v);
      }, before);
      await page.reload();
      const want =
        dark === "system" ? (system ?? scheme(info)) === "dark" : dark;
      expect(
        await page.evaluate(() =>
          document.documentElement.classList.contains("dark"),
        ),
      ).toBe(want);
      const stored = await page.evaluate(() =>
        Object.fromEntries(
          ["kuiper-theme", "pluto-theme"]
            .filter((k) => localStorage.getItem(k) !== null)
            .map((k) => [k, localStorage.getItem(k)]),
        ),
      );
      expect(stored).toEqual(after);
    });
  }

  test("with modules allowed, the switch after a carry-over writes kuiper-theme only", async ({
    page,
  }) => {
    await page.goto("/");
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem("pluto-theme", "dark");
    });
    await open(page, "/components/theme/");
    const read = () =>
      page.evaluate(() => [
        localStorage.getItem("kuiper-theme"),
        localStorage.getItem("pluto-theme"),
      ]);
    expect(await read()).toEqual(["dark", null]);
    await page
      .getByTestId("keyboard-fixture")
      .getByRole("button", { name: "Dark theme" })
      .click();
    expect(await read()).toEqual(["light", null]);
  });

  test("the prerendered head holds one inline script that reads kuiper-theme; its only pluto is the old key, read and removed", async ({
    request,
  }) => {
    const html = await (await request.get("/")).text();
    const head = html.slice(0, html.indexOf("</head>"));
    const scripts = [
      ...head.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g),
    ]
      .map((m) => m[1]!)
      .filter((s) => s.includes("kuiper-theme"));
    expect(scripts).toHaveLength(1);
    const script = scripts[0]!;
    expect(script).toContain('localStorage.getItem("kuiper-theme")');
    expect(script).toContain('localStorage.getItem("pluto-theme")');
    expect(script).toContain('localStorage.removeItem("pluto-theme")');
    expect(script.match(/pluto/gi)?.length).toBe(
      script.match(/"pluto-theme"/g)?.length,
    );
  });
});

/**
 * 029 T15, decision 5: the head script and the store write the scheme in
 * force as `data-scheme` on <html>, always, and the alias class while it
 * lives. Modules stopped first (020 test 9's method), so the head script
 * alone is read; then with modules on.
 */
test.describe("029 T15: the head script and the store write data-scheme", () => {
  const html = (page: Page) =>
    page.evaluate(() => ({
      scheme: document.documentElement.getAttribute("data-scheme"),
      dark: document.documentElement.classList.contains("dark"),
      body: getComputedStyle(document.body).backgroundColor,
    }));
  const CASES: [label: string, stored: ThemeName | null, system: ThemeName][] =
    [
      ["a stored light on a dark system", "light", "dark"],
      ["a stored dark on a light system", "dark", "light"],
      ["no choice on a light system", null, "light"],
      ["no choice on a dark system", null, "dark"],
    ];

  for (const [label, stored, system] of CASES)
    test(`the head script alone: ${label}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: system });
      // Every module stopped, the stylesheets kept, so the body's ground
      // shows what the head script wrote.
      await page.route(/\/_app\/.*\.js(\?|$)/, (r) => r.abort());
      await page.goto("/");
      await page.evaluate((s) => {
        localStorage.clear();
        if (s) localStorage.setItem("kuiper-theme", s);
      }, stored);
      await page.reload();
      const want = stored ?? system;
      expect(await html(page)).toEqual({
        scheme: want,
        dark: want === "dark",
        body: GROUND[want],
      });
    });

  test("with modules on, a toggle writes both, and a change of the system writes both while no choice is stored", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await open(page, "/components/theme/");
    expect(await html(page)).toMatchObject({ scheme: "light", dark: false });
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-scheme", "dark");
    expect(await html(page)).toMatchObject({ scheme: "dark", dark: true });
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-scheme", "light");
    await page
      .getByTestId("keyboard-fixture")
      .getByRole("button", { name: "Dark theme" })
      .click();
    await expect(page.locator("html")).toHaveAttribute("data-scheme", "dark");
    expect(await html(page)).toMatchObject({ scheme: "dark", dark: true });
  });
});

/**
 * 029 T16, decision 1: `:root` is `color-scheme: light dark`, so with scripts
 * off a page follows the reader's system.
 */
test.describe("029 T16: scripts off follow the system", () => {
  for (const system of ["light", "dark"] as const)
    test(`a ${system} system gives the ${system} ground`, async ({
      browser,
    }) => {
      const context = await browser.newContext({
        javaScriptEnabled: false,
        colorScheme: system,
      });
      const page = await context.newPage();
      await page.goto("/");
      await expect(page.locator("body")).toHaveCSS(
        "background-color",
        GROUND[system],
      );
      await context.close();
    });
});

/**
 * 031 T7, decision 4: the contrast. The head script writes `data-contrast`
 * on <html> always, before first paint: a stored `more` or `standard`, else
 * the system's `prefers-contrast: more`. Modules stopped first (020 test
 * 9's method), then with modules on, through the bar's `ContrastToggle`.
 */
test.describe("031 T7: the head script, the store, the toggle and the opt-out", () => {
  type Contrast = "more" | "no-preference";
  const attribute = (page: Page) =>
    page.evaluate(() => document.documentElement.getAttribute("data-contrast"));
  /** `--primary` as the page paints it, on a probe at the page's level. */
  const primary = (page: Page) =>
    page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--primary)";
      document.body.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return colour;
    });
  const CASES: [
    label: string,
    stored: string | null,
    system: Contrast,
    want: "more" | "standard",
  ][] = [
    [
      "a stored more on a system with no preference",
      "more",
      "no-preference",
      "more",
    ],
    [
      "a stored standard on a system that asks for more",
      "standard",
      "more",
      "standard",
    ],
    ["no key on a system that asks for more", null, "more", "more"],
    [
      "no key on a system with no preference",
      null,
      "no-preference",
      "standard",
    ],
    [
      "a stored banana on a system that asks for more",
      "banana",
      "more",
      "more",
    ],
  ];

  for (const [label, stored, system, want] of CASES)
    test(`the head script alone: ${label}`, async ({ page }) => {
      await page.emulateMedia({ contrast: system });
      await page.route(/\/_app\/.*\.js(\?|$)/, (r) => r.abort());
      await page.goto("/");
      await page.evaluate((s) => {
        localStorage.clear();
        if (s) localStorage.setItem("kuiper-contrast", s);
      }, stored);
      await page.reload();
      expect(await attribute(page)).toBe(want);
    });

  test('a server-rendered data-contrast="standard" with no key, on a system that asks for more, becomes more: the reader wins', async ({
    page,
  }) => {
    await page.emulateMedia({ contrast: "more" });
    await page.route(/\/_app\/.*\.js(\?|$)/, (r) => r.abort());
    await page.route(
      (url) => url.pathname === "/",
      async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
          /<html\b/,
          '<html data-contrast="standard"',
        );
        await route.fulfill({ response, body });
      },
    );
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    expect(await attribute(page)).toBe("more");
  });

  test("a page without the theme item's script, standard in its markup, reads standard on a system that asks for more", async ({
    page,
  }) => {
    await page.emulateMedia({ contrast: "no-preference" });
    await page.goto("/");
    const standard = await primary(page);
    await page.emulateMedia({ contrast: "more" });
    await page.route(/\/_app\/.*\.js(\?|$)/, (r) => r.abort());
    await page.route(
      (url) => url.pathname === "/",
      async (route) => {
        const response = await route.fetch();
        const body = (await response.text())
          .replace(/<script>\(function \(\) \{[\s\S]*?<\/script>/, "")
          .replace(/<html\b/, '<html data-contrast="standard"');
        await route.fulfill({ response, body });
      },
    );
    await page.goto("/");
    expect(await attribute(page)).toBe("standard");
    expect(await primary(page)).toBe(standard);
  });

  const toggle = (page: Page) =>
    page
      .locator('[data-slot="site-bar"]')
      .getByRole("button", { name: "More contrast" });

  test("the bar's ContrastToggle is a button named More contrast; aria-pressed follows; Enter and Space toggle it, writing the attribute and the key", async ({
    page,
  }) => {
    await page.emulateMedia({ contrast: "no-preference" });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await open(page, "/components/theme/");
    const button = toggle(page);
    await expect(button).toHaveAttribute("aria-pressed", "false");
    const standard = await primary(page);
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
    expect(
      await page.evaluate(() => localStorage.getItem("kuiper-contrast")),
    ).toBe("more");
    expect(await primary(page)).not.toBe(standard);
    await page.keyboard.press("Space");
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("html")).toHaveAttribute(
      "data-contrast",
      "standard",
    );
    expect(
      await page.evaluate(() => localStorage.getItem("kuiper-contrast")),
    ).toBe("standard");
    expect(await primary(page)).toBe(standard);
  });

  test('contrast.set("standard") holds standard across a reload on a system that asks for more', async ({
    page,
  }) => {
    await page.emulateMedia({ contrast: "more" });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await open(page, "/components/theme/");
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
    await toggle(page).click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-contrast",
      "standard",
    );
    await page.reload();
    expect(await attribute(page)).toBe("standard");
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "false");
  });

  test("a change of the system's contrast writes the attribute while no key is stored", async ({
    page,
  }) => {
    await page.emulateMedia({ contrast: "no-preference" });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await open(page, "/components/theme/");
    await expect(page.locator("html")).toHaveAttribute(
      "data-contrast",
      "standard",
    );
    await page.emulateMedia({ contrast: "more" });
    // Playwright's Firefox holds the `change` of a contrast emulated alone
    // until the next media emulation (the change review's probe), so one
    // more, of reduced motion, there and back, releases it in every engine.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
    await expect(toggle(page)).toHaveAttribute("aria-pressed", "true");
  });

  test("a choice made in another page follows through the storage event", async ({
    page,
    context,
  }) => {
    await page.emulateMedia({ contrast: "no-preference" });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await open(page, "/components/theme/");
    const other = await context.newPage();
    await other.emulateMedia({ contrast: "no-preference" });
    await open(other, "/components/button/");
    await toggle(other).click();
    await expect(other.locator("html")).toHaveAttribute(
      "data-contrast",
      "more",
    );
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "more");
    await other.close();
  });
});
