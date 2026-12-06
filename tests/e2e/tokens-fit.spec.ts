/**
 * 031a's visual re-check, R1: Foundations › Tokens' tables fit their
 * words. No cell is narrower than its longest word, so no word is cut into
 * letters, and no column is pushed past the table's scrolling region, where
 * only its first letters would show. At 1440, 1024 and 390, in each
 * project's scheme.
 *
 * 031d: the page is read in one `evaluate`, in three passes, so the browser
 * lays it out twice, not once a word. First every read of the page as it
 * stands. Then one write: each word, set unbroken in a hidden span inside its
 * own parent, so it takes that parent's face, size, weight, spacing and
 * case. Then one read of every span. The old probe wrote and read once a
 * word, laying the page out each time, and took 22 s a run in WebKit.
 */
import { expect, test } from "../test.ts";
import { open } from "./pages.ts";

for (const width of [1440, 1024, 390])
  test(`at ${width}: no cell on Tokens is narrower than its longest word`, async ({
    page,
  }) => {
    // 031b: the page holds ten more token rows; WebKit reads every cell's
    // words in about 28 s of the default 30, and timed out under load.
    test.slow();
    await page.setViewportSize({ width, height: 900 });
    await open(page, "/foundations/tokens/");
    const { count, narrow, split, wide } = await page.evaluate(() => {
      const texts = (root: Element) => {
        const out: Text[] = [];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode())
          out.push(n as Text);
        return out;
      };

      // Pass 1, reads only. The cell as the reader sees it: clipped by the
      // table's scrolling region, so a column pushed past the region's edge
      // reads as narrow.
      const cells = [...document.querySelectorAll("table td")].map((td) => {
        const cs = getComputedStyle(td);
        const rc = td.getBoundingClientRect();
        const region = td.closest('[data-slot="site-scroll"]');
        const rr = region?.getBoundingClientRect() ?? rc;
        const inner =
          Math.min(rc.right, rr.right) -
          Math.max(rc.left, rr.left) -
          parseFloat(cs.paddingLeft) -
          parseFloat(cs.paddingRight);
        return { td, inner, words: [] as HTMLSpanElement[] };
      });

      // 031a's second visual re-check, S3: a role's leading "--" never
      // stands alone on a line; it stays with the first word of the name.
      const range = document.createRange();
      const split: string[] = [];
      for (const c of document.querySelectorAll("table td code")) {
        const n = texts(c)[0];
        if (!(c.textContent ?? "").startsWith("--") || !n || n.length < 3)
          continue;
        range.setStart(n, 0);
        range.setEnd(n, 3);
        const tops = [...range.getClientRects()]
          .filter((x) => x.width > 0)
          .map((x) => Math.round(x.top));
        if (new Set(tops).size > 1) split.push(c.textContent ?? "");
      }

      // From md each table fits its scrolling region: no column sits past it.
      const wide = [...document.querySelectorAll("table")]
        .filter((t) => t.scrollWidth > t.parentElement!.clientWidth + 1)
        .map((t) => t.closest("section")?.getAttribute("aria-labelledby"));

      // Pass 2, writes only: every word of every cell, each in its own
      // measurer, inside the word's parent so it takes that parent's font.
      // Nothing on the page is read after this: in Firefox the measurers
      // widen the table's columns while they stand. In a hidden parent a
      // measurer renders nothing, as the reader sees nothing.
      for (const cell of cells)
        for (const n of texts(cell.td))
          for (const m of n.data.matchAll(/[^\s-]+-?/g)) {
            const s = document.createElement("span");
            s.style.cssText =
              "position:absolute;left:0;top:0;visibility:hidden;" +
              "white-space:nowrap;width:max-content;margin:0;padding:0;border:0";
            s.textContent = m[0];
            n.parentElement!.append(s);
            cell.words.push(s);
          }

      // Pass 3, reads only: one layout, then every measurer's width.
      const narrow: string[] = [];
      for (const { td, inner, words } of cells) {
        let longest = 0;
        let word = "";
        for (const s of words) {
          const w = s.getBoundingClientRect().width;
          if (w > longest) [longest, word] = [w, s.textContent ?? ""];
        }
        if (longest > inner + 0.5)
          narrow.push(
            `${td.closest("tr")?.id ?? "?"}: "${word}" is ${longest.toFixed(1)} px in a ${inner.toFixed(1)} px cell`,
          );
      }
      for (const { words } of cells) for (const s of words) s.remove();

      return { count: cells.length, narrow, split, wide };
    });
    expect(count).toBeGreaterThan(0);
    expect(narrow).toEqual([]);
    expect(split).toEqual([]);
    if (width >= 768) expect(wide).toEqual([]);
  });

/**
 * 031b's visual review, m5: a role name of two words (`--disabled-edge`,
 * `disabled-foreground`) stays whole at 1440, on Tokens and on Colour; a
 * longer name may still break at its inner hyphens (031a's R1).
 */
test.describe("031b: a two-word role name is not broken at 1440", () => {
  for (const [path, names] of [
    ["/foundations/tokens/", "table td:first-child code"],
    ["/foundations/colour/", "tr[data-role-row] > td:first-child code"],
  ] as const)
    test(`${path}: every two-word role name is on one line`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const broken = await page.locator(names).evaluateAll((codes) =>
        codes
          .filter((c) =>
            /^(?:--)?[a-z0-9]+-[a-z0-9]+$/.test((c.textContent ?? "").trim()),
          )
          .filter((c) => {
            // An inline chip has one box per line it spans; an inline-block
            // one is taller than a line.
            const s = getComputedStyle(c);
            const line =
              parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.5;
            return (
              c.getClientRects().length > 1 ||
              c.getBoundingClientRect().height > line * 1.5
            );
          })
          .map((c) => (c.textContent ?? "").trim()),
      );
      expect(broken).toEqual([]);
    });
});
