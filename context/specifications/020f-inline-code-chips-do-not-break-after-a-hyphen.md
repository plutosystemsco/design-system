# 020f — Inline code chips do not break after a hyphen

- **Status:** built 2026-12-05; waits for its change review and its visual review. Lane S.
- **Date:** 2026-12-05
- **Author:** the lane-S builder of the 0.13.0 polish batch
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in the site's one stylesheet). No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `020c` (the recipe), `029d`.
- **Found by:** [`029d`'s visual review](../reviews/029d-the-roles-work-inside-a-shadow-root-visual-2026-12-05.md), minor 1 and polish 3; the same fault as [`029`'s visual re-check](../reviews/029-scoped-schemes-visual-2026-12-05.md), R1. The roadmap's `020f` row.

Terms. A _chip_ is inline code in running text: the bordered, tinted `<code>` the theme draws (`src/app.css`, the `code:not(pre code, …)` rule). An _inline-block_ is a box that sits in a line like a word but is laid out as one block, so a line never breaks inside it unless it is wider than its line.

## The defect

The browser may break a line after a hyphen, and it does so inside inline code. At 390 wide, `data-scheme="dark"` reads `data-` / `scheme="dark"`, `kuiper-theme` reads `kuiper-` / `theme`, and `--<name>: initial` leaves a lone `-` chip (`/start/light-and-dark/`, `/start/theme/`, `/changelog/`). It is site-wide and older than `029d`. EXECUTED at `b7654ac`, Chromium, every page in the sitemap at 390: 248 chips break across lines, and 23 broken pieces overhang their column by 1 to 5 px, because a broken chip repeats its padding and border on each piece (`box-decoration-clone`), which line breaking does not count (`020c`'s defect, on other pages).

## The fix

One rule in `src/lib/site/site.css`, lane S. Prose chips (`main :is(p, li, dd) code`) become `020c`'s inline-block:

- `display: inline-block` and `max-width: 100%`. A chip that fits its column moves whole to the next line. A chip wider than its column (the fallback) is as wide as the column and wraps inside its own box, which holds its padding and border, so no piece passes the column.
- `overflow-wrap: anywhere`, so the fallback breaks a long run with no space or hyphen rather than overflow.
- `margin-block: calc(var(--line-width) * -1)`. An inline-block's border counts toward its line's height; a hairline of negative margin keeps each line at its own height (`020c`'s finding 5).
- `text-decoration: inherit`. An inline-block takes no underline from its link, so a link's chip draws the link's own.

It leaves alone: chips with a class of their own (`wrap-anywhere`, `break-all`, `020c`'s guide chips), which choose their own wrap; code in `pre`, tables, frames, example views and code blocks, so an example still shows what the theme gives an app; and headings, which the theme does not chip. `src/app.css`, the theme an app installs, is not touched (lane T). No token and no interface changes.

This also closes `029c`'s R1, the three `data-scheme="dark"` chips, so `029c` needs no `whitespace-nowrap` of its own.

## The check

1. **A browser test,** `tests/e2e/inline-code.spec.ts`: on nine pages (`/changelog/`, the upgrade guide, `/start/light-and-dark/`, `/start/theme/`, `/start/install/`, `/start/modes/`, `/foundations/tokens/`, `/foundations/colour/`, `/components/button/`), at 1440 and 390, every prose chip with no class sits on one line unless its one-line width is wider than its block; no piece passes its block's edge; and, in Chromium, a paragraph that holds a chip is whole lines of its line height. Seen failing first.
2. **A sweep** of every page in the sitemap at 390, Chromium (a scratch probe, not committed): no unclassed chip breaks or passes its column.
3. **The look:** before-and-after shots, below.

## Landing notes

Built 2026-12-05 by the lane-S builder, first of the polish batch, on `release/0.13.0` at `b7654ac`. Runs used `E2E_PREBUILT=1` on a port of their own.

### Seen failing first (EXECUTED)

- `inline-code.spec.ts` on the base build (`b7654ac`), all six projects: **54 failed, 54 passed**. In each project the same 9 of 18 fail: `/changelog/`, `/start/light-and-dark/`, `/start/theme/` and `/components/button/` at both widths, and `/start/modes/` at 390 (`data-mode="expressive"` broken at its hyphen).

### After the fix (EXECUTED)

- `inline-code.spec.ts`: **108 of 108** in all six projects.
- The sitemap sweep at 390: 110 pages, 2,750 chips. Unclassed chips: 0 broken (248 before), 0 past their column (23 before). The 16 that still break are classed and left as they are: three `break-all` font stacks on the type pages, and `wrap-anywhere` URLs and an import line on `/start/install/` and its kin. Five of those URLs still overhang their column by 2 px at 390, as before; a finding for later, not this change's.
- A link's chip (`/changelog/`, `kuiper-theme`) keeps its underline, now drawn by the chip, in the link's colour; its pixels match the base to within a pixel's position.
- **Firefox and WebKit already sat off the line grid** before this change: Firefox sets Button's "In a SvelteKit 2 app, read `$lib`" paragraph 22.1 px tall for a 21.6 px line, and WebKit sets Tokens' "The tokens live in" 8.02 lines tall, with inline chips at `b7654ac`. The test's grid check runs in Chromium only, and says why. For the same reason, `upgrade.spec.ts`'s "a paragraph that holds code keeps its line height" fails in `webkit-light` at `b7654ac` too (five paragraphs, 1.02 to 1.04 lines, all with `020c`'s classed chips, which this change does not reach).
- **Ledgers:** no item's source changes, so `static/r/` and the cost report do not move. `bun scripts/site/thumbnails.ts --hash-only` rewrote every hash (`site.css` is in each picture's hash); a full regeneration (`--no-build`, 164 images) then changed no picture's bytes.

### The look

Shots: [`../reviews/020f-inline-code-chips-do-not-break-after-a-hyphen-visual-2026-12-05/`](../reviews/020f-inline-code-chips-do-not-break-after-a-hyphen-visual-2026-12-05/), `before/` (`b7654ac`) and `after/`, Chromium, full height with the sticky and fixed layers hidden, 1440 and 390, light and dark, lossless WebP (a page taller than 16,000 px in tiles `-t1`, `-t2`, …). `results.json` counts the changed pixels of each pair. Pages: the page set (home, `/components/`, Button, Dialog, Foundations › Type and › Colour) and the three pages the reviews named (`/changelog/`, `/start/light-and-dark/`, `/start/theme/`).

- Every chip that broke now sits whole on one line; a paragraph or list item that held one may take a line more (`/start/theme/`'s Variables and Utilities, +22 px at 1440; `/changelog/`, +384 px at 1440 and +1,056 px at 390 over its 1,123 chips).
- The home page's one chip, `components.json` under the install command, sits a pixel lower and a pixel wider, as the inline-block takes its border into its box.
- `/components/` at 1440 is unchanged; at 390 dark one 14 px square differs, the search icon of the hidden bar, caught in the base capture only: the capture's noise, not the change.
- **The scorecard:** no row moves. Row 16 (fit and finish) is the visual review's to read.
- **Recaptured 2026-12-06** for the batch's visual review, after `release/0.13.0` moved: [`../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/`](../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/), `before/` (`6585883`) and `after/` (the batch's head, all six changes). The home page and Foundations › Type keep their heights; their changed pixels are the chips and the footer's commit. `/changelog/` is 456 px taller at 1440 and 1,152 px at 390. `020e`'s landing notes describe the set.

**The visual review's minor 1 (2026-12-06):** text after a chip can begin a line with its punctuation; queued as `020g`.
