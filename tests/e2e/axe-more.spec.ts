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
import { SITEMAP, settled, VIEW_READY } from "./pages.ts";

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
