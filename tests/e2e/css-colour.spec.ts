/**
 * 022ar: the suites' one colour reader. `cssColour` resolves a colour token
 * where it is read, as `029` decision 11 resolves `readToken`, so a token
 * written as a `light-dark()` pair reads as the colour the element's scheme
 * picks. These cases hold on today's tokens (hexes) and on `029`'s (pairs),
 * because the fixture writes both forms itself. Every case sets its own
 * system scheme, so it holds in every project.
 */
import { expect, test } from "../test.ts";
import { colourToHex, cssColour, hexToRgb } from "./pages.ts";

const FIXTURE = `<!doctype html>
<html><head><style>
  :root {
    color-scheme: light dark;
    --pair: light-dark(#2d48d4, #93b0ff);
    --via: var(--pair);
    --hex: #F3F0E8;
    --short: #fff;
    --alpha: light-dark(#0b0f1780, #0b0f1799);
    --clear: #0000;
    --size: 4px;
    --shadow: 0 0 0 1px #000;
  }
  [data-scheme="light"] { color-scheme: light; }
  [data-scheme="dark"] { color-scheme: dark; }
  .dark { --hex: #16140f; }
</style></head><body>
  <div id="dark" data-scheme="dark">
    <p id="in-dark">dark</p>
    <div id="light" data-scheme="light"><span id="in-light">light</span></div>
  </div>
  <div id="legacy" class="dark"></div>
  <input id="field" aria-label="field">
</body></html>`;

const SYSTEMS = ["light", "dark"] as const;
const ARM = { light: "#2d48d4", dark: "#93b0ff" } as const;

test.describe("022ar: cssColour resolves a colour token where it is read", () => {
  for (const system of SYSTEMS) {
    test(`a light-dark() pair on the page reads as the ${system} system's arm`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: system });
      await page.setContent(FIXTURE);
      expect(await cssColour(page, "--pair")).toBe(ARM[system]);
      expect(await cssColour(page, "--via")).toBe(ARM[system]);
      expect(await cssColour(page, "--alpha")).toBe(
        system === "light" ? "#0b0f1780" : "#0b0f1799",
      );
      // The defect: the raw text is the pair, which no hex parser reads.
      const raw = await page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue("--pair")
          .trim(),
      );
      expect(raw).toMatch(/^light-dark\(/);
      expect(() => hexToRgb(raw)).toThrow(/not a hex colour/);
    });

    test(`a data-scheme scope decides the pair, on a ${system} system`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: system });
      await page.setContent(FIXTURE);
      for (const [id, want] of [
        ["dark", ARM.dark],
        ["in-dark", ARM.dark],
        ["light", ARM.light],
        ["in-light", ARM.light],
      ] as const)
        expect(await cssColour(page.locator(`#${id}`), "--pair"), id).toBe(
          want,
        );
      // An element handle reads the same as its locator.
      const handle = await page.locator("#in-dark").elementHandle();
      expect(await cssColour(handle!, "--pair")).toBe(ARM.dark);
    });
  }

  test("a hex comes back lower-case and long, and a scope's own value wins", async ({
    page,
  }) => {
    await page.setContent(FIXTURE);
    expect(await cssColour(page, "--hex")).toBe("#f3f0e8");
    expect(await cssColour(page, "--short")).toBe("#ffffff");
    expect(await cssColour(page, "--clear")).toBe("#00000000");
    expect(await cssColour(page.locator("#legacy"), "--hex")).toBe("#16140f");
    // The old reads parsed the text with hexToRgb; the new read agrees.
    expect(hexToRgb(await cssColour(page, "--hex"))).toBe(hexToRgb("#F3F0E8"));
    expect(hexToRgb(await cssColour(page, "--short"))).toBe(hexToRgb("#fff"));
  });

  test("every alpha byte round-trips", async ({ page }) => {
    await page.setContent(FIXTURE);
    const hex = (n: number) => n.toString(16).padStart(2, "0");
    await page.evaluate(() => {
      for (let a = 0; a < 256; a++)
        document.documentElement.style.setProperty(
          `--a${a}`,
          `#0b0f17${a.toString(16).padStart(2, "0")}`,
        );
    });
    const wrong: string[] = [];
    for (let a = 0; a < 256; a++) {
      const want = a === 255 ? "#0b0f17" : `#0b0f17${hex(a)}`;
      const got = await cssColour(page, `--a${a}`);
      if (got !== want) wrong.push(`${a}: ${got}`);
    }
    expect(wrong).toEqual([]);
  });

  test("it reads inside a frame's own document, with the frame's scheme", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setContent(
      `<iframe srcdoc='<style>:root{color-scheme:dark;--pair:light-dark(#2d48d4, #93b0ff)}</style><p id="p">x</p>'></iframe>`,
    );
    const p = page.frameLocator("iframe").locator("#p");
    await p.waitFor();
    expect(await cssColour(p, "--pair")).toBe(ARM.dark);
  });

  test("it leaves the element's subtree and the document as they were", async ({
    page,
  }) => {
    await page.setContent(FIXTURE);
    await page.evaluate(() => {
      const w = window as unknown as { __records: number };
      w.__records = 0;
      new MutationObserver((r) => (w.__records += r.length)).observe(
        document.body,
        { childList: true, subtree: true, attributes: true },
      );
    });
    const before = await page.evaluate(
      () => document.querySelectorAll("*").length,
    );
    await cssColour(page.locator("#in-dark"), "--pair");
    await cssColour(page.locator("#field"), "--pair");
    await cssColour(page, "--pair");
    const [after, records] = await page.evaluate(() => [
      document.querySelectorAll("*").length,
      (window as unknown as { __records: number }).__records,
    ]);
    expect(after).toBe(before);
    expect(records).toBe(0);
  });

  // Forced colours also force each element's computed `color-scheme` (in
  // Chromium to the palette's, in Firefox to `normal`), so a scope's arm is
  // not knowable then: the suites read tokens before they emulate forced
  // colours. What holds is that a system colour never comes back.
  test("forced colours do not replace the token's colour with a system colour", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light", forcedColors: "active" });
    await page.setContent(FIXTURE);
    expect(await cssColour(page, "--pair")).toBe(ARM.light);
    expect(await cssColour(page, "--hex")).toBe("#f3f0e8");
  });

  test("a missing token, or one that is not one colour, throws", async ({
    page,
  }) => {
    await page.setContent(FIXTURE);
    await expect(cssColour(page, "--nope")).rejects.toThrow(/no value/);
    await expect(cssColour(page, "--size")).rejects.toThrow(/not one colour/);
    await expect(cssColour(page, "--shadow")).rejects.toThrow(/not one colour/);
  });
});

test.describe("022ar: colourToHex reads the engines' computed forms", () => {
  test("rgb(), rgba() and color(srgb …), with and without alpha", () => {
    expect(colourToHex("rgb(45, 72, 212)")).toBe("#2d48d4");
    expect(colourToHex("rgba(11, 15, 23, 0.5)")).toBe("#0b0f1780");
    expect(colourToHex("rgba(0, 0, 0, 0)")).toBe("#00000000");
    expect(colourToHex("rgb(45 72 212 / 0.6)")).toBe("#2d48d499");
    expect(colourToHex("color(srgb 1 0 0.5)")).toBe("#ff0080");
    expect(colourToHex("color(srgb 0 0 0 / 0.6)")).toBe("#00000099");
    expect(() => colourToHex("oklch(0.5 0.1 200)")).toThrow(
      /not an sRGB colour/,
    );
  });
});
