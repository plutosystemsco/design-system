/**
 * The 0.13.0 polish batch's page checks: small changes found by visual
 * reviews, each in its own describe, named by its ID.
 */
import { expect, test } from "../test.ts";
import { open } from "./pages.ts";

test.describe("031c: the index pictures' polish, on the pages", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("p1: each contrast table sets its restricted pairs under a row of their own, each saying below or by rule", async ({
    page,
  }) => {
    await open(page, "/foundations/colour/");
    const tables = await page
      .locator("main table")
      .filter({ has: page.locator("[data-contrast-row]") })
      .evaluateAll((ts) =>
        ts.map((t) => {
          const rows = [...t.querySelectorAll("tbody tr")];
          const first = rows.findIndex((r) =>
            /^Restricted/.test(r.querySelectorAll("td")[4]?.textContent ?? ""),
          );
          return {
            head:
              first > 0 &&
              rows[first - 1]!.hasAttribute("data-restricted-head"),
            results: rows
              .filter((r) => r.hasAttribute("data-contrast-row"))
              .map((r) => {
                const td = r.querySelectorAll("td");
                return {
                  result: td[4]!.textContent!.trim(),
                  ratio: parseFloat(td[2]!.textContent!),
                  needs: parseFloat(td[3]!.textContent!),
                };
              })
              .filter((x) => x.result.startsWith("Restricted")),
          };
        }),
      );
    expect(tables).toHaveLength(2);
    for (const t of tables) {
      expect(t.head).toBe(true);
      expect(t.results.length).toBeGreaterThan(0);
      for (const r of t.results)
        expect(r.result).toBe(
          r.ratio >= r.needs ? "Restricted, by rule" : "Restricted, below",
        );
    }
    await open(page, "/components/kuiper-theme/");
    await expect(
      page.locator('[data-example="contrast"] [data-restricted-head]:visible'),
    ).toHaveCount(1);
  });

  test("p3: Tokens' well section shows a live well on sunken", async ({
    page,
  }) => {
    await open(page, "/foundations/tokens/");
    const well = page.locator(
      'section[aria-labelledby="well"] [data-slot="well-specimen"]',
    );
    await expect(well).toBeVisible();
    const [fill, sunken] = await well.evaluate((el) => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = "var(--sunken)";
      document.body.append(probe);
      const s = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return [getComputedStyle(el).backgroundColor, s];
    });
    expect(fill).toBe(sunken);
  });

  test("S5: Tokens' role table says Light and Dark beside its swatches at 1440", async ({
    page,
  }) => {
    await open(page, "/foundations/tokens/");
    const row = page.locator("tr[data-token-row]").first();
    await expect(row.getByText("Light", { exact: true })).toBeVisible();
    await expect(row.getByText("Dark", { exact: true })).toBeVisible();
  });
});
