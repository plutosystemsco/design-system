# 031d — tokens-fit runs inside its time on Linux WebKit

- **Status:** built 2026-12-05; awaiting its change review. Lane E (a test).
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It rewrites one browser test, `tests/e2e/tokens-fit.spec.ts`, and changes no item, token or site chrome. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `031a`, whose test this is.
- **Found by:** push run 47582789563 (2026-12-05).

Terms. A _layout_ is the browser working out every box's size and place. A _forced layout_ is one a script causes by reading a size after it has changed the page. A _measurer_ is a hidden span that holds one word, set without breaks.

## The defect

`031a`'s `tokens-fit.spec.ts` timed out at 30 s inside `evaluateAll`, in both WebKit projects on CI's Linux runners, at 1440, 1024 and 390, with its retry. At 390 the first `evaluateAll` (each cell's longest word) ran out of time. At 1440 and 1024 that one finished, and the second (a role name's first three characters) ran out (EXECUTED: the run's log).

It is not only Linux. On macOS WebKit the test passed, but took 23.1 to 24.7 s of its 30 s (EXECUTED, below). Its first `evaluateAll` alone took 21.2 to 22.3 s, against 0.54 s in Chromium.

The cause: for each of the page's 1557 words, the test wrote the word into one probe span, then read the probe's width. Each read after a write forces a layout of the page. WebKit lays the Tokens page out slowly, so 1557 forced layouts eat the test's time.

A second, smaller fault was found while measuring. The probe copied each word's font from `getComputedStyle(parent).font`. For `<code>` that value is empty in all three engines, because the font shorthand cannot express its longhands. So all 406 code words (the role names and the hex values) were measured in Geist at 16 px, not JetBrains Mono at 13.5 px. A hex value measured 93.6 px against the 72.9 px the reader sees. The probe also measured hidden text, such as the swatch's "Light" label above `md`, which the reader does not see.

## The fix

The test judges the same rules, read in one `page.evaluate` instead of three `evaluateAll` calls:

1. No cell is narrower than its longest word, as the reader sees the cell inside its scrolling region (0.5 px tolerance, as before).
2. A role name's first three characters sit on one line.
3. From 768 px, no table is wider than its scrolling region.

The evaluate runs in three passes, so the page is laid out twice, not once a word.

- **Pass 1, reads only.** Each cell's visible inner width, the role-name check and the table-width check, all on the page as it stands.
- **Pass 2, writes only.** One measurer per word, appended to the word's own parent element. It is out of flow (`position: absolute`), hidden, and set with `white-space: nowrap`. Inside its parent, it inherits the face, size, weight, letter spacing and case the reader sees. In a hidden parent it renders nothing, so hidden text no longer counts.
- **Pass 3, reads only.** Every measurer's width, then each cell's longest word against its width from pass 1. Then the measurers are removed.

A word is split as before: runs of non-space, non-hyphen characters, each keeping a trailing hyphen.

A Range per word, read in place, was tried first and refused. WebKit rounds a text Range's rectangle out to whole pixels, so it read words up to 1.95 px wider than they are, against the 0.5 px tolerance (EXECUTED below).

## The check

1. The test finishes well inside its 30 s in all six projects. Before and after, measured here, in seconds.
2. It still fails where the old one failed: on the pre-`031a` Tokens table, on `031a`'s page before its S3 fix, and under mutations that force a narrow cell and a wide table.
3. Where the old probe measured a word in its right font, the measurer gives the same width.

## Landing notes

Run in this worktree on `6b33d23` (`release/0.13.0`), macOS (Darwin 25.5.0), Bun 1.4.4, Playwright 1.64.1, the site built once. Browser runs are `E2E_PREBUILT=1 E2E_PORT=4417`, one worker for timings. Linux WebKit could not be run here: Docker's daemon is not running on this machine. Its headroom is sized from macOS WebKit below.

**Timings (EXECUTED).** Whole test, page load included, one worker:

| Project | Before (1440 / 1024 / 390) | After (1440 / 1024 / 390) |
| --- | --- | --- |
| chromium-light | 0.76 / 0.73 / 0.72 s | 0.25 / 0.24 / 0.23 s |
| chromium-dark | 0.72 / 0.71 / 0.72 s | 0.28 / 0.27 / 0.26 s |
| firefox-light | 1.3 / 0.71 / 0.71 s | 3.0 / 0.94 / 0.82 s |
| firefox-dark | 1.3 / 0.71 / 0.69 s | 2.3 / 0.76 / 0.82 s |
| webkit-light | 23.6 / 23.1 / 23.8 s | 0.97 / 0.72 / 0.73 s |
| webkit-dark | 23.6 / 23.3 / 24.7 s | 0.77 / 0.70 / 0.68 s |

Firefox's first test pays its browser's start; its evaluate is 43 to 89 ms. The evaluate alone: before, in WebKit, 21.2 to 22.3 s for the words plus 41 to 45 ms for the role names; after, 94 to 118 ms for all three rules. That is about 200 times less.

**Linux headroom (INFERRED).** CI's Linux WebKit ran out of 30 s where macOS WebKit took about 22 s of evaluate, so it is at least 1.4 times slower at this work. The new evaluate takes at most 118 ms here. Linux WebKit would need to be 250 times slower than macOS to reach 30 s from the evaluate alone; with the page load (about 0.6 s here), about 40 times. The push run after landing is the proof.

**Seen failing (EXECUTED).** Each with the new test; the page restored and rebuilt after each.

- **The pre-`031a` table** (`copy-name.svelte`, `table.svelte` and the Tokens page from `c417173^`): fails at 1440 in all six projects, 64 rows, "Its job"'s words in a −7.6 px cell, the figure `031a`'s landing notes give. The old test, run on the same build in `chromium-light` and `firefox-light`, fails the same 64 rows. Both pass at 1024 and 390 on that build.
- **`031a`'s page before S3** (`copy-name.svelte` from `c417173`): fails at 1440 and 1024 in `chromium-light`, `firefox-dark` and `webkit-light`, on the role-name assertion, naming `--destructive` and its three kin. The old test fails the same names at the same widths; in WebKit it took 25.5 to 26.2 s a run.
- **A narrow-cell mutation** (`table td:last-child { max-width: 2ch; overflow-wrap: anywhere }`, injected): fails at 390 in all six projects on the narrow-cell assertion.
- **A wide-table mutation** (`table { min-width: 1600px }`, injected): fails at 1440 and 1024 in all six projects on the table-width assertion.

**The same widths (EXECUTED).** A throwaway test measured every word three ways on the current page, at 1440 and 390, in all six projects. Against the old probe, on the 1023 (1440) and 1151 (390) words whose font copy was not empty: 0 px difference on every word. Against a Range per word: within 0.28 px in Chromium and Firefox, code words included; up to 1.95 px in WebKit, which rounds Range rectangles to whole pixels. Every throwaway file was deleted.

**The gate (EXECUTED),** on the change, the site rebuilt from `6b33d23`'s source. The machine's load average was 30 to 69 throughout (other agents).

- `bun run check`: 2495 files, 0 errors, 0 warnings.
- `bun run lint`: clean.
- `bun test ./tests/unit`: 2552 pass, 0 fail. An earlier run at load 50 to 69 failed three `thumbnails.test.ts` tests on Bun's 5 s timeout; that file passes 15 of 15 with a 30 s timeout, and the whole suite passed once the load fell.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped as designed.
- `031a`'s browser tests (`index-cards`, `sunken-pairs`, `tokens-fit`) in all six projects: 928 passed, 0 failed, 2 skipped (test 8's forced half in WebKit), as at `031a`'s landing.
- `bun run test:smoke` after `bun run build`: 150 pass, 8 fail. Seven are `022bi`'s (`code-add` test 9 in both apps, `compositions-add` test 6 in both apps, `site-add`'s three). The eighth, `dev-loop.test.ts`'s "a token change rewrites src/app.css and kuiper-theme.json within 10 s", read `kuiper-theme.json` while the registry build was rewriting it (`ENOENT` at 0.8 s, not a timeout); that file alone passes 2 of 2. This change touches neither.

**The scorecard:** no row moves. The change is one test's speed and fidelity; it adds no item, page or check.

**The change review** ([`../reviews/031d-tokens-fit-runs-inside-its-time-on-linux-webkit-pr-2026-12-05.md`](../reviews/031d-tokens-fit-runs-inside-its-time-on-linux-webkit-pr-2026-12-05.md)): lands, 0 High, 0 Medium, 4 Low. Applied at landing by the design lead, as the review words them: Low 1, pass 2's comment says nothing is read after it, since Firefox widens the columns while the measurers stand; Low 4, the test asserts it found at least one cell. Low 2, corrected here: in a parent with `display: none` a measurer renders nothing, so text hidden that way no longer counts; visually hidden text (`sr-only`) still counts, as before, and no cell on Tokens holds any. Low 3: the Linux WebKit timing is inferred until the next push run, whose WebKit times are recorded here when read.

