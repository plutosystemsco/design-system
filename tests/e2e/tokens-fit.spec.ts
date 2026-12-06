/**
 * 031a's visual re-check, R1: Foundations › Tokens' tables fit their
 * words. No cell is narrower than its longest word, so no word is cut into
 * letters, and no column is pushed past the table's scrolling region, where
 * only its first letters would show. At 1440 and 390, in
 * each project's scheme.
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
    const narrow = await page.locator("table td").evaluateAll((cells) => {
      const out: string[] = [];
      for (const td of cells) {
        // The cell as the reader sees it: clipped by the table's scrolling
        // region, so a column pushed past the region's edge reads as narrow.
        const cs = getComputedStyle(td);
        const rc = td.getBoundingClientRect();
        const region = td.closest('[data-slot="site-scroll"]');
        const rr = region?.getBoundingClientRect() ?? rc;
        const inner =
          Math.min(rc.right, rr.right) -
          Math.max(rc.left, rr.left) -
          parseFloat(cs.paddingLeft) -
          parseFloat(cs.paddingRight);
        let longest = 0;
        let word = "";
        // Each word's own width, set unbroken in its own font: a word the
        // cell has already broken into letters measures as the cell.
        const probe = document.createElement("span");
        probe.style.cssText =
          "position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0";
        document.body.append(probe);
        const walker = document.createTreeWalker(td, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const font = getComputedStyle(n.parentElement!);
          probe.style.font = font.font;
          probe.style.letterSpacing = font.letterSpacing;
          for (const m of (n.textContent ?? "").matchAll(/[^\s-]+-?/g)) {
            probe.textContent = m[0];
            const w = probe.getBoundingClientRect().width;
            if (w > longest) [longest, word] = [w, m[0]];
          }
        }
        probe.remove();
        if (longest > inner + 0.5)
          out.push(
            `${td.closest("tr")?.id ?? "?"}: "${word}" is ${longest.toFixed(1)} px in a ${inner.toFixed(1)} px cell`,
          );
      }
      return out;
    });
    expect(narrow).toEqual([]);
    // 031a's second visual re-check, S3: a role's leading "--" never stands
    // alone on a line; it stays with the first word of the name.
    const split = await page.locator("table td code").evaluateAll((codes) =>
      codes
        .filter((c) => (c.textContent ?? "").startsWith("--"))
        .filter((c) => {
          const n = document
            .createTreeWalker(c, NodeFilter.SHOW_TEXT)
            .nextNode();
          if (!n || (n.textContent ?? "").length < 3) return false;
          const r = document.createRange();
          r.setStart(n, 0);
          r.setEnd(n, 3);
          const rects = [...r.getClientRects()].filter((x) => x.width > 0);
          return new Set(rects.map((x) => Math.round(x.top))).size > 1;
        })
        .map((c) => c.textContent),
    );
    expect(split).toEqual([]);
    // From md each table fits its scrolling region: no column sits past it.
    if (width >= 768)
      expect(
        await page
          .locator("table")
          .evaluateAll((ts) =>
            ts
              .filter((t) => t.scrollWidth > t.parentElement!.clientWidth + 1)
              .map((t) =>
                t.closest("section")?.getAttribute("aria-labelledby"),
              ),
          ),
      ).toEqual([]);
  });
