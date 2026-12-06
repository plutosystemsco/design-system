/**
 * 031 T8, criterion 6: the pages at AAA. Every page in the sitemap, at
 * 1280, in both schemes, with `prefers-contrast: more`: axe, with WCAG
 * 1.4.6's `color-contrast-enhanced` turned on, finds 0 violations. In
 * Chromium every page; in Firefox and WebKit the component pages. It runs
 * in the `<engine>-more` projects alone (`playwright.config.ts`), so CI's
 * engine shards carry it. Each test declares `item` and `check`, as 028's
 * do, so the accessibility status can name it.
 */
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "../test.ts";
import { openView, SITEMAP, settled, VIEW_READY, VIEWS } from "./pages.ts";

const details = (path: string) => ({
  annotation: [
    {
      type: "item",
      description: /^\/components\/([^/]+)\/$/.exec(path)?.[1] ?? path,
    },
    { type: "check", description: "contrast-more" },
  ],
});

async function scan(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    // The AA scan runs in axe.spec.ts; this one reads contrast, at AA and
    // at AAA.
    .withRules(["color-contrast", "color-contrast-enhanced"])
    .exclude('[data-testid="viewer"] iframe')
    .analyze();
  return results.violations.flatMap((v) =>
    v.nodes.map(
      (n) =>
        `${v.id}: ${n.target.join(" ")} — ${(n.any[0]?.message ?? n.failureSummary ?? "").replace(/\s+/g, " ")}`,
    ),
  );
}

test.use({ viewport: { width: 1280, height: 900 }, contrast: "more" });

for (const { path } of SITEMAP)
  for (const scheme of ["light", "dark"] as const)
    test(
      `axe finds 0 AAA violations on ${path}, ${scheme}, under more`,
      details(path),
      async ({ page, browserName }) => {
        test.skip(
          browserName !== "chromium" && !path.startsWith("/components/"),
          "Firefox and WebKit scan the component pages (031 T8)",
        );
        await page.emulateMedia({ colorScheme: scheme, contrast: "more" });
        await page.goto(path);
        await page
          .locator("button[aria-pressed][data-ready]")
          .first()
          .waitFor();
        await expect(page.locator("html")).toHaveAttribute(
          "data-contrast",
          "more",
        );
        if ((await page.locator('[data-testid="viewer"] iframe').count()) > 0)
          await page
            .frameLocator('[data-testid="viewer"] iframe')
            .first()
            .locator(VIEW_READY)
            .waitFor();
        await settled(page);
        expect(await scan(page)).toEqual([]);
      },
    );

/**
 * The change review's finding 6: the block views and the open states that
 * `axe.spec.ts` scans, under more too, in Chromium, at 1280, both schemes.
 */
type Open = {
  name: string;
  path: string;
  view?: boolean;
  open?: (page: Page) => Promise<void>;
};
const click = (testId: string, slot: string) => async (page: Page) => {
  await page.getByTestId(testId).first().click();
  await page.locator(`[data-slot="${slot}"]`).first().waitFor();
};
const OPEN: Open[] = [
  ...VIEWS.map((v) => ({ name: v.path, path: v.path, view: true })),
  {
    name: "the fuel popover open",
    path: "/components/popover/",
    open: click("popover-fuel", "popover-content"),
  },
  {
    name: "the account menu open",
    path: "/components/dropdown-menu/",
    open: click("menu-account", "dropdown-menu-content"),
  },
  {
    name: "the end sheet open",
    path: "/components/sheet/",
    open: click("sheet-end", "sheet-content"),
  },
  {
    name: "the rename dialog open",
    path: "/components/dialog/",
    open: click("dialog-rename", "dialog-content"),
  },
  {
    name: "the alert dialog open",
    path: "/components/alert-dialog/",
    open: click("dialog-trigger", "alert-dialog-content"),
  },
  {
    name: "the ink surface's popover open",
    path: "/components/kuiper-theme/",
    open: click("surface-popover", "popover-content"),
  },
  {
    name: "the ink surface's dialog open",
    path: "/components/kuiper-theme/",
    open: click("surface-dialog", "dialog-content"),
  },
  {
    name: "the shell's account menu open",
    path: "/view/app-shell/signed-in/",
    view: true,
    open: async (page) => {
      await page.getByRole("button", { name: "Account menu" }).click();
      await page.getByRole("menu").waitFor();
    },
  },
  {
    name: "the settings delete dialog open",
    path: "/view/settings/",
    view: true,
    open: async (page) => {
      await page.getByRole("button", { name: "Delete account" }).click();
      await page.locator('[data-slot="alert-dialog-content"]').waitFor();
    },
  },
];

test.describe("031 T8: the views and open states, under more", () => {
  for (const o of OPEN)
    for (const scheme of ["light", "dark"] as const)
      test(
        `axe finds 0 AAA violations on ${o.name}, ${scheme}, under more`,
        details(o.path),
        async ({ page, browserName }) => {
          test.skip(
            browserName !== "chromium",
            "Firefox and WebKit scan the component pages (031 T8)",
          );
          await page.emulateMedia({ colorScheme: scheme, contrast: "more" });
          if (o.view) await openView(page, o.path);
          else {
            await page.goto(o.path);
            await page
              .locator("button[aria-pressed][data-ready]")
              .first()
              .waitFor();
          }
          await expect(page.locator("html")).toHaveAttribute(
            "data-contrast",
            "more",
          );
          if (o.open) await o.open(page);
          await settled(page);
          expect(await scan(page)).toEqual([]);
        },
      );
});
