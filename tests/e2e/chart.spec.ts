/**
 * 029a: the chart's surfaces are roles. LayerChart paints its halos, marker
 * strokes and neutral lines from `--color-surface-100` and
 * `--color-surface-content`, which Kuiper's `chart` did not set, so each
 * fell back to LayerChart's own `light-dark(white, black)` or
 * `currentColor`; and its highlight point is ringed by a literal
 * `--stroke-color: white`. The figure now sets each to a role.
 *
 * On the chart's example views, in the project's scheme, at 1440 × 900. The
 * examples draw no highlight point (LayerChart's `Highlight` draws points
 * only when asked), so the ring is read from a probe point laid in each
 * chart's SVG, which takes the same rules a drawn one would.
 */
import type { Locator, Page, Route } from "@playwright/test";
import { expect, test } from "../test.ts";
import { cssColour } from "./pages.ts";
import { openExample } from "./batch-a.ts";

const ITEM = "chart";
const EXAMPLES = ["variants", "two-series"];

/** Rewrites every `light-dark(` in the served CSS, as `029` T12 does, so an engine reads it as one without the function. */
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

/** The raw text of a custom property on the element. */
const raw = (el: Locator, name: string) =>
  el.evaluate((e, n) => getComputedStyle(e).getPropertyValue(n).trim(), name);

/** The ring a highlight point in this chart takes: a probe laid in its SVG. */
async function ring(chart: Locator): Promise<string> {
  // LayerChart draws in the browser only: wait for its SVG.
  const svg = chart.locator('[data-slot="chart-box"] svg').first();
  await svg.waitFor();
  await svg.evaluate((el) => {
    const probe = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle",
    );
    probe.setAttribute("class", "lc-highlight-point");
    probe.setAttribute("data-probe", "");
    el.append(probe);
  });
  const probe = chart.locator("circle[data-probe]");
  try {
    return await cssColour(probe, "--stroke-color");
  } finally {
    await probe.evaluate((el) => el.remove());
  }
}

async function check(page: Page) {
  const charts = page.locator('[data-slot="chart"]');
  expect(await charts.count()).toBeGreaterThan(0);
  for (const chart of await charts.all()) {
    for (const [layerchart, role] of [
      ["--color-surface-100", "--card"],
      ["--color-surface-200", "--muted"],
      ["--color-surface-content", "--card-foreground"],
    ] as const) {
      expect(await raw(chart, layerchart), `${layerchart} is set`).not.toBe("");
      expect(
        await cssColour(chart, layerchart),
        `${layerchart} is ${role}`,
      ).toBe(await cssColour(chart, role));
    }
    expect(await ring(chart), "a highlight point's ring is the card").toBe(
      await cssColour(chart, "--card"),
    );
  }
}

test.describe(
  "029a: the chart's surfaces are roles",
  { annotation: { type: "item", description: ITEM } },
  () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    for (const id of EXAMPLES) {
      test(`1. in ${id}, LayerChart's surfaces and the highlight point's ring are the card's roles`, async ({
        page,
      }, info) => {
        await openExample(page, info, ITEM, id);
        await check(page);
      });

      test(`2. in ${id}, with light-dark() renamed in the served CSS, the same from the fallback`, async ({
        page,
      }, info) => {
        await withoutLightDark(page);
        await openExample(page, info, ITEM, id);
        const card = await raw(
          page.locator('[data-slot="chart"]').first(),
          "--card",
        );
        expect(card.startsWith("light-dark"), "the fallback is in force").toBe(
          false,
        );
        await check(page);
      });
    }
  },
);
