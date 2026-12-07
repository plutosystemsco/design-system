# 020h — The guide's code paragraphs keep whole lines in WebKit

- **Status:** built 2026-12-06; waits for its change review and its visual review. Its two ledger lines are removed in the same change. Lane S (site chrome: the guide's prose code).
- **Date:** 2026-12-06
- **Author:** the `031b` builder, from `031b`'s change review, finding 10
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, on one page). It changes how the upgrade guide's inline code sits in its line in WebKit. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `020b` and `020c`, whose test this is.
- **Found by:** `031a`'s build (its Landing notes saw it on its base) and `031b`'s gate and change review (2026-12-06), on macOS WebKit.

Terms. A _chip_ is the guide's inline `code`: an inline-block box with a 1 px border and a negative block margin, so its border does not add to its line's height (`020c` review, finding 5). A _whole line_ is the paragraph's height divided by its line height, within 0.02 of a whole number.

## The defect

`tests/e2e/upgrade.spec.ts`, "020b: the guide fits its column › a paragraph that holds code keeps its line height", fails in `webkit-light` and `webkit-dark`, on `release/0.13.0` at `6585883` and after. In WebKit five paragraphs of the guide's older steps measure 14.03, 16.04, 13.03, 7.02 and 12.03 lines; `031b`'s section adds a sixth, "Add the updated items…", at 7.02 lines (EXECUTED, both builds). Chromium and Firefox pass. The excess grows with the paragraph's length, about 0.002 of a line per line: WebKit's line box around an inline-block chip comes out a fraction of a pixel taller than the line height, and the fractions add up.

## The fix

To be chosen by the builder, measured in all three engines: the chip's box held to the line (for example `vertical-align` and a block size that do not reach past the line's strut in WebKit), not the test's tolerance widened. The chip must keep its border, its look in Chromium and Firefox, and `020c`'s other checks.

## The check

`upgrade.spec.ts:299` in `webkit-light` and `webkit-dark`, seen failing first (it fails today), then passing, with Chromium and Firefox still passing. The two ledger lines for it are removed in the same change: a ledgered test that passes turns the run red (`tests/ledger.ts`).

## Landing notes

Built 2026-12-06 by the lane-S builder, on `release/0.13.0` at `355cf88`. Runs used `E2E_PREBUILT=1` on a port of their own, on macOS (arm64), Playwright 1.64.1.

### The cause (EXECUTED)

Every chip is one line box tall: 24 px of line, 1 px of border each side, less the 1 px negative margin each side. It sat on its baseline. A JetBrains Mono baseline falls a fraction of a pixel off a Geist line's, so a chip on its baseline reached 3/64 to 1/16 px past the line's strut, and WebKit grew the line by that much. In the guide at 1440, 27 of 79 code paragraphs sat off whole lines; six passed the test's 0.02-line tolerance. Firefox did the same at 13.5 px type (a 21.6 px line): Button's "In a SvelteKit 2 app" paragraph, 22.1 px. Chromium's lines stayed whole.

The fault was not the guide's alone. `020f`'s rule gives every prose chip on the site the same box. A scratch sweep of all 110 sitemap pages counted the paragraphs, list items and definitions holding an inline-block chip that sat at least 0.02 of a line off whole lines:

| | Chromium 1440 / 390 | Firefox 1440 / 390 | WebKit 1440 / 390 |
|---|---|---|---|
| `355cf88` | 0 / 0 | 223 / 223 | 45 / 61 |
| this change | 0 / 0 | 0 / 0 | 0 / 0 |

No chip in those blocks is sized unlike its block (the same sweep), so a chip one line tall is always the line's own height.

### The fix

The chip sits on its line's bottom: `vertical-align: bottom`. A box exactly one line tall, aligned to the line's bottom, cannot reach past it in any engine. Two places carry it:

- `src/lib/site/site.css`, `020f`'s rule for unclassed prose chips: `vertical-align: bottom`, and its comment says why.
- The guide's own classed chips (`020c`'s recipe, which `020f`'s rule leaves alone): `align-bottom` in the class list, beside `-my-(--line-width) inline-block max-w-full wrap-anywhere`. The `dt` rename chips carry no negative margin and sit on lines of their own; they are untouched.

Bottom, not top: for a single-line chip the two are the same. For a chip wider than its column (`020f`'s fallback), which wraps inside its box, bottom keeps the text beside it on the chip's last line, as the baseline did; top would lift it to the first.

Kept: `020f`'s whole-chip wrap, the border, padding, radius, tint and underline. No token, no interface, no `src/app.css`. Measured where a chip sits against the text before it: Chromium, 0 px moved; Firefox, 0.5 px up where the line is 21.6 px (13.5 px type), 0 at 16 px type; WebKit, 1/16 px.

### Seen failing first (EXECUTED)

With the two ledger lines removed and `inline-code.spec.ts`'s grid check opened to every engine, on the base build (`355cf88`), `upgrade.spec.ts` and `inline-code.spec.ts`, six projects: **14 failed, 196 passed**.

- `upgrade.spec.ts:301`, "a paragraph that holds code keeps its line height", in `webkit-light` and `webkit-dark`: "Before you update anything, rena…: 14.03 lines", "Update the theme with add kuiper…: 16.04", "Before step 3 deletes them, find…: 13.03", "Replace the removed and renamed …: 7.02", "On Vite 8, keep light-dark() in …: 12.03", "Add the updated items your app h…: 7.02". The six the ledger named.
- `inline-code.spec.ts`, its grid check: `/changelog/` and `/foundations/tokens/` at 1440 and 390 in `webkit-light` and `webkit-dark` (8); `/components/button/` at 1440 and 390 in `firefox-light` and `firefox-dark` (4).

### The check (EXECUTED)

After the fix: `upgrade.spec.ts`, `inline-code.spec.ts` and `polish.spec.ts`, six projects: **270 passed, 0 failed**. The scratch sweep: 0 off-grid blocks in every engine at both widths (the table above).

`inline-code.spec.ts`'s paragraph-grid check ran in Chromium only, because Firefox and WebKit sat off the grid before `020f` (its landing notes). It now runs in every engine, so the site-wide half of this fix has a check of its own.

### The ledger, and the push run (EXECUTED, READ)

The two Kuiper lines for `upgrade.spec.ts`'s "a paragraph that holds code keeps its line height" (`webkit-light`, `webkit-dark`) are removed. On this machine they still matched at `355cf88`: the guide's text has changed since they were written, but the six failing paragraphs are the six their finding names, and each message holds `" lines"`. On push run 47711279904 (`4ab9a2d`) they did not: `browsers (webkit, 4)` and `(webkit, 8)` report the test "Expected to fail, but passed", twice with the retry, in `webkit-light` and `webkit-dark`. CI's WebKit runs on Linux, whose font metrics put the chip's baseline on the line; the fault is macOS WebKit's. So the lines turned that run red on their own, and with this change the test passes in both places.

### The gate (EXECUTED)

- `bun run check`: 0 errors, 0 warnings. `bun run lint`: clean. `bun scripts/lint-literals.ts`: 0 literals, 2 allowances (unchanged).
- `bun run test:unit`: 2,921 pass, 0 fail.
- `bun scripts/site/release-check.ts --before-ci`: exit 0.
- `bun run build`, then `bun run test:smoke`: 172 pass, 0 fail.
- **Ledgers:** no item's source changes, so `static/r/` and the cost report do not move. `bun scripts/site/thumbnails.ts --no-build` regenerated all 164 pictures: none changed a byte; the manifest's hashes moved (`site.css` is an input of every picture).

### The look

Shots: [`../reviews/020h-the-guides-code-paragraphs-keep-whole-lines-in-webkit-visual-2026-12-06/`](../reviews/020h-the-guides-code-paragraphs-keep-whole-lines-in-webkit-visual-2026-12-06/), `before/` (`355cf88`) and `after/`, named `<engine>-<page>-<width>-<scheme>`, full height with the sticky and fixed layers hidden, lossless WebP (a page taller than 16,000 px in tiles `-t1`, `-t2`, …). `results.json` counts the changed pixels of each pair. Pages: the page set (home, `/components/`, Button, Dialog, Foundations › Type and › Colour) and the three this change touches most (the upgrade guide, `/start/light-and-dark/`, `/changelog/`). Chromium, WebKit and Firefox, 1440 and 390, light and dark: 108 pairs. Firefox's `before/` was built from `355cf88`'s copies of the two changed source files in this worktree; the change was then restored and rebuilt.

- **Chromium:** 36 of 36 pairs identical, 0 changed pixels.
- **WebKit:** the drift goes, but for one case (the visual review's m1: a link chip that starts a list item still adds 0.078 px to its line, so `/changelog/` stays 14 and 15 px taller than Chromium; queued as `020i`). Pages with many chips grow shorter: the guide by 14 px at 1440 and 18 at 390, now Chromium's height to the pixel (15,874 and 21,507); `/changelog/` by 45 and 61; `/start/light-and-dark/` by 2; Button, Dialog at 390 and Colour at 390 by 1. Dialog and Colour at 1440 and Type keep their heights; their changed pixels are text below the first chip moved by a fraction of a pixel, re-antialiased. The home page at 1440 and `/components/` are unchanged; the home page at 390 differs in one 129 × 21 px box. Read side by side at 2×, a chip, its border and its text look the same before and after.
- **Firefox:** 26 of 36 pairs identical. Where the line is 21.6 px, the chip rises half a pixel onto the line grid, and the page loses its drift: Button by 1 px at 1440 and 2 at 390, Dialog by 2 and 1, the home page at 390 by 1. The home page at 1440 differs in one 131 × 19 px box, its `components.json` chip.
- **The scorecard:** no row moves. Row 16 (fit and finish) is the visual review's to read.

**The reviews** ([change](../reviews/020h-the-guides-code-paragraphs-keep-whole-lines-in-webkit-pr-2026-12-06.md): lands, 4 Lows; [visual](../reviews/020h-the-guides-code-paragraphs-keep-whole-lines-in-webkit-visual-review-2026-12-06.md): lands, 2 minors, 3 polish). Applied at landing by the design lead, 2026-12-06: change Low 1 (the comment's reason for `bottom` was a case that cannot happen; reworded), Low 4 (the roadmap row in the past tense), visual m1 (the "drift goes" claim corrected). To `020i`: change Low 2 (the grid check reads `li` and `dd` too), visual m1's cause, m2 (a link chip's focus ring draws around the text box), p2, p3. Change Low 3: the next push run's Linux Firefox and WebKit results are recorded here when read.

