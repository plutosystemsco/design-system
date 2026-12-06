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
    // 031: the two high-contrast tables follow the two standard ones.
    expect(tables).toHaveLength(4);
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

test.describe("028e: the lane-I batch's polish", () => {
  test("button: no link-variant button is icon-only, and the page says what an icon-only action is", async ({
    page,
  }) => {
    await open(page, "/components/button/");
    // The link variant is the one with an underline offset (028b's mark).
    const bare = await page
      .locator('main [data-slot="button"].underline-offset-4')
      .evaluateAll((els) =>
        els
          .filter((el) => !(el as HTMLElement).innerText.trim())
          .map((el) => el.getAttribute("aria-label") ?? el.outerHTML),
      );
    expect(bare, "link-variant buttons with no text").toEqual([]);
    await expect(page.locator("main")).toContainText(
      "an icon-only action is ghost or secondary",
    );
  });

  test("the install guide does not say Firefox and Safari are unchecked", async ({
    page,
  }) => {
    await open(page, "/start/install/");
    const text = (await page.locator("main").innerText()).replace(/\s+/g, " ");
    expect(text).not.toContain("not checked yet");
  });

  test("every component page's Accessibility note says what is checked, not that it is not", async ({
    page,
  }) => {
    for (const path of ["/components/button/", "/components/dialog/"]) {
      await open(page, path);
      const note = page.locator('section[aria-labelledby="accessibility"] > p');
      await expect(note).toHaveCount(1);
      const text = (await note.innerText()).replace(/\s+/g, " ");
      expect(text, path).not.toContain("not checked yet");
      for (const name of ["Chromium", "Firefox", "WebKit", "VoiceOver", "NVDA"])
        expect(text, `${path}: ${name}`).toContain(name);
    }
  });

  test("status: the repeat's reason comes first", async ({ page }) => {
    await open(page, "/components/status/");
    const item = page
      .locator('section[aria-labelledby="accessibility"] li')
      .filter({ hasText: "New text replaces the old" });
    const text = (await item.innerText()).replace(/\s+/g, " ");
    expect(text).toContain(
      "VoiceOver with Chrome is silent for text it last read in the region, so the region ends every other repeat with a no-break space.",
    );
  });

  test("spinner: the third example's intro reads plainly", async ({ page }) => {
    await open(page, "/components/spinner/");
    const main = (await page.locator("main").innerText()).replace(/\s+/g, " ");
    expect(main).not.toContain("is in the page empty");
    expect(main).toContain(
      "Its status region enters the page empty and takes the label two frames later",
    );
  });

  test("search-field: the disabled field's label is disabled with it, in the disabled colour", async ({
    page,
  }) => {
    await open(page, "/components/search-field/");
    const label = page.getByText("Search the archive", { exact: true });
    await expect(label).toHaveCount(1);
    await expect(page.getByLabel("Search the archive")).toBeDisabled();
    // 028f: since 031b a disabled Field's label is drawn in the disabled
    // text role at full opacity, not faded: in `disabled-foreground` in each
    // scheme, and in `GrayText` under forced colours. Each is read against a
    // probe painted beside the label, so the colour is resolved where the
    // label is, and the label's colour must differ from its enabled one.
    const read = () =>
      label.evaluate((el) => {
        const probe = (color: string) => {
          const p = document.createElement("span");
          p.style.color = color;
          el.parentElement!.append(p);
          const c = getComputedStyle(p).color;
          p.remove();
          return c;
        };
        const s = getComputedStyle(el);
        return {
          colour: s.color,
          opacity: s.opacity,
          disabled: probe("var(--disabled-foreground)"),
          enabled: probe("var(--foreground)"),
          grayText: probe("GrayText"),
        };
      });
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, forcedColors: "none" });
      // The change review's finding 7: read only once the page is in it.
      await expect(page.locator("html")).toHaveAttribute(
        "data-scheme",
        colorScheme,
      );
      const r = await read();
      expect([colorScheme, r.opacity]).toEqual([colorScheme, "1"]);
      expect([colorScheme, r.colour]).toEqual([colorScheme, r.disabled]);
      expect(r.colour, colorScheme).not.toBe(r.enabled);
      await page.emulateMedia({ colorScheme, forcedColors: "active" });
      const f = await read();
      expect([colorScheme, "forced", f.colour]).toEqual([
        colorScheme,
        "forced",
        f.grayText,
      ]);
    }
  });
});

test.describe("028a: two examples overflow at 390", () => {
  test.use({ viewport: { width: 390, height: 900 } });

  test("toggle-group: no example's stage scrolls sideways, and no strip passes its edge", async ({
    page,
  }) => {
    await open(page, "/components/toggle-group/");
    await page.evaluate(() => document.fonts.ready);
    const wide = await page
      .locator('[data-slot="frame-stage"]')
      .evaluateAll((stages) =>
        stages.flatMap((stage) => {
          const out: string[] = [];
          const name = stage
            .closest("[data-example]")
            ?.getAttribute("data-example");
          if (stage.scrollWidth > stage.clientWidth + 1)
            out.push(
              `${name}: scrolls ${stage.scrollWidth} > ${stage.clientWidth}`,
            );
          const edge = stage.getBoundingClientRect().right;
          for (const el of stage.querySelectorAll(
            '[data-slot="toggle-group"]',
          )) {
            const r = el.getBoundingClientRect();
            if (r.width && r.right > edge + 1)
              out.push(
                `${name}: a strip ends ${Math.round(r.right - edge)} px past the stage`,
              );
          }
          return out;
        }),
      );
    expect(wide).toEqual([]);
  });
});
