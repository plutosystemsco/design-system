/**
 * 020f: prose inline code does not break after a hyphen. A chip in running
 * text (a paragraph, list item or definition in `main`, outside tables,
 * frames, examples and code blocks, with no class of its own) sits on one
 * line, unless it is wider than its column; then it wraps inside its own
 * box. Either way no piece passes its column, and a paragraph that holds
 * code keeps whole lines of its own line height.
 */
import { expect, test } from "../test.ts";

const PAGES = [
  "/changelog/",
  "/changelog/0.13.0/upgrade/",
  "/start/light-and-dark/",
  "/start/theme/",
  "/start/install/",
  "/start/modes/",
  "/foundations/tokens/",
  "/foundations/colour/",
  "/components/button/",
];

for (const width of [1440, 390]) {
  test.describe(`020f: prose inline code at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const path of PAGES) {
      test(`${path}: each chip stays whole, inside its column`, async ({
        page,
      }) => {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const found = await page.evaluate(() => {
          const OUTSIDE =
            "pre, table, h1, h2, h3, h4, h5, h6, [data-slot=frame], [data-testid=viewer], [data-slot=code-block]";
          const chips = [
            ...document.querySelectorAll<HTMLElement>("main code"),
          ].filter(
            (c) =>
              !c.hasAttribute("class") &&
              !c.closest(OUTSIDE) &&
              c.closest("p, li, dd") &&
              c.getClientRects().length,
          );
          const name = (c: Element) =>
            `"${(c.textContent ?? "").slice(0, 40)}"`;
          const broken: string[] = [];
          const past: string[] = [];
          for (const c of chips) {
            const block = c.closest("p, li, dd")!.getBoundingClientRect();
            // The chip's width on one line: a twin that cannot wrap.
            const twin = c.cloneNode(true) as HTMLElement;
            twin.style.cssText =
              "position: absolute; display: inline-block; white-space: nowrap; max-width: none; visibility: hidden";
            c.parentElement!.append(twin);
            const whole = twin.getBoundingClientRect().width;
            twin.remove();
            const pieces = [...c.getClientRects()].filter((r) => r.width > 0);
            const lines = new Set(pieces.map((r) => Math.round(r.top)));
            if (lines.size > 1 && whole <= block.width + 0.5)
              broken.push(
                `${name(c)} (${Math.round(whole)} px, column ${Math.round(block.width)})`,
              );
            if (pieces.some((r) => r.right > block.right + 1))
              past.push(`${name(c)} past its column`);
          }
          const uneven = [...document.querySelectorAll("main p")]
            .filter(
              (p) =>
                [...p.querySelectorAll("code")].some((c) =>
                  chips.includes(c as HTMLElement),
                ) && !p.closest(OUTSIDE),
            )
            .map((p) => {
              const line = parseFloat(getComputedStyle(p).lineHeight);
              const lines = p.getBoundingClientRect().height / line;
              return Math.abs(lines - Math.round(lines)) < 0.02
                ? null
                : `${(p.textContent ?? "").trim().slice(0, 32)}…: ${lines.toFixed(2)} lines`;
            })
            .filter(Boolean);
          return { count: chips.length, broken, past, uneven };
        });
        expect(found.count, "chips on the page").toBeGreaterThan(0);
        expect.soft(found.broken, "chips broken across lines").toEqual([]);
        expect.soft(found.past, "chips past their column").toEqual([]);
        // 020h: in every engine. Aligned on its baseline, a monospace chip
        // sat a fraction of a pixel past the sans line around it in Firefox
        // and WebKit (Button's "In a SvelteKit 2 app" 22.1 px for 21.6 in
        // Firefox; Tokens' "The tokens live" 8.02 lines in WebKit); aligned
        // to its line's bottom, it cannot.
        expect(found.uneven, "paragraphs off their line grid").toEqual([]);
      });
    }
  });
}
