# Review of 031d — tokens-fit runs inside its time on Linux WebKit (the built change)

Reviews the small change [`specifications/031d-tokens-fit-runs-inside-its-time-on-linux-webkit.md`](../specifications/031d-tokens-fit-runs-inside-its-time-on-linux-webkit.md) and its diff. Also read: `031a`'s specification where it sets the test's rules (R1 and S3 in its visual re-checks), the old `tests/e2e/tokens-fit.spec.ts` at `6b33d23`, and the components the test reads (`copy-name.svelte`, `swatch.svelte`, `table.svelte`, the Tokens page). This reviewer wrote neither the specification nor the change (constitution §5).

- **Date:** 2026-12-05
- **Status:** in review; lands, with four Low write-ins
- **Reviewer:** a reviewer; not the author
- **Reviewed:** branch `worktree-agent-a767384cfafb215d3`, `d90f0ba` on `6b33d23`: `tests/e2e/tokens-fit.spec.ts` rewritten (+72 −57), and the specification.
- **Re-ran:** Bun 1.4.4, Playwright 1.64.1, macOS (Darwin 25.5.0), in the worktree, with the builder's site build; port 4531; load average 27 to 65 from other agents throughout. Docker's daemon is down here, so Linux WebKit could not be run. Throwaway specs lived in the session scratchpad (`r031d/`), were copied into `tests/e2e/` only for their run, and were removed after; every source file changed for a proof was restored from `HEAD` and the site rebuilt (exit 0); `git status` clean before this file.
  - `bun run check` → 2495 files, **0 errors, 0 warnings**, exit 0.
  - `bun run lint` → clean, exit 0.
  - `bun test ./tests/unit` → first run **2551 pass, 1 fail**, exit 1: `fault-ledger.test.ts` "022 test 7", whose `playwright --list` of `webkit-light` missed `code.spec.ts` E7 at load 40+. That file alone → 10 pass, 0 fail (`--timeout 30000`). A second full run → **2552 pass, 0 fail**, exit 0. No unit test timed out. The change touches neither file.
  - `bun scripts/site/release-check.ts --before-ci` → **exit 0**, its four CI-only checks skipped, as designed.
  - `031a`'s browser tests (`index-cards`, `sunken-pairs`, `tokens-fit`), all six projects → **928 passed, 0 failed, 2 skipped** (test 8's forced half in WebKit), exit 0; 3.1 min. As at `031a`'s landing.
  - Timings, the seen-failing proofs, and a fidelity probe: below.

## Acceptance criteria against evidence

The specification's "check" has three items; the brief adds the rules, the measurer and the kind.

1. **The test finishes well inside its 30 s in all six projects** — met on macOS (EXECUTED); on Linux WebKit, INFERRED until the push run (Low 3). Whole test, page load included, `--workers=1`, the old test (`6b33d23`'s) run beside it on the same build:

   | Project | Before (1440 / 1024 / 390) | After (1440 / 1024 / 390) |
   | --- | --- | --- |
   | chromium-light | 0.71 / 0.73 / 0.73 s | 0.19 / 0.19 / 0.17 s |
   | chromium-dark | 0.73 / 0.71 / 0.71 s | 0.21 / 0.18 / 0.17 s |
   | firefox-light | 0.67 / 0.69 / 0.69 s | 0.94 / 0.37 / 0.35 s |
   | firefox-dark | 0.74 / 0.73 / 0.72 s | 0.93 / 0.42 / 0.44 s |
   | webkit-light | 22.6 / 22.5 / 23.5 s | 0.72 / 0.60 / 0.60 s |
   | webkit-dark | 25.7 / 25.7 / 25.7 s | 1.08 / 0.89 / 0.95 s |

   With the default workers, as in the proofs below, the old test took **23.4 to 29.2 s** a run in WebKit, the worst 0.8 s from its 30 s limit; the new one took 0.70 to 1.8 s. So the defect reproduces in kind on macOS under load, and the fix removes it. Firefox's first test pays the browser's start, as the notes say.
2. **It still fails where the old one failed** — met (EXECUTED), each in all six projects, new and old tests side by side:
   - **The pre-`031a` table** (`copy-name.svelte`, `table.svelte` and the Tokens page from `c417173^`, rebuilt): both tests fail at 1440 only, **64 rows**, first `background: "ground." is 46.4 px in a -7.6 px cell`, in every project; both pass at 1024 and 390.
   - **`031a` before S3** (`copy-name.svelte` from `c417173`, rebuilt): both fail on the role-name assertion at 1440 (`--destructive`, `-foreground`, `-fill`, `-tint`) and at 1024 (the three kin in Chromium and Firefox, all four in WebKit), the same names project for project; both pass at 390.
   - **Narrow-cell mutation** (`table td:last-child { max-width: 2ch; overflow-wrap: anywhere }`, injected into a copy of the new test): fails at 390 in all six, 120 lines of narrow cells; passes at 1440 and 1024.
   - **Wide-table mutation** (`table { min-width: 1600px }`): fails at 1440 and 1024 in all six, naming `roles` and `primitives`; passes at 390, where the rule does not apply.
3. **Where the old probe measured a word in its right font, the measurer gives the same width** — met, and more (EXECUTED). A probe ran the test's own pass 2 on the current page at 1440, 1024 and 390 in all six projects (18 runs), 1557 words each, 406 of them in `<code>`. For every measurer, 13 computed properties equal its parent's: `font-family`, `font-size`, `font-weight`, `font-style`, `font-stretch`, `letter-spacing`, `word-spacing`, `text-transform`, `font-feature-settings`, `font-variation-settings`, `font-kerning`, `font-variant-ligatures`, `font-optical-sizing` (0 mismatches). Every visible word's measurer width equals a body-level probe given those 13 longhands copied from the parent: **0 px difference**, code words included. `document.fonts.status` was `loaded` in all 18.
4. **Exactly `031a`'s three rules** — met (READ, the diff against `6b33d23`). Rule 1's cell width (the `td` rectangle clipped to its `site-scroll` region, less padding), its word split (`/[^\s-]+-?/g`), its 0.5 px tolerance and its message are unchanged. Rule 2 is the old filter verbatim (first text node of each `table td code` whose text starts `--`, a Range over its first three characters, more than one rounded `top` fails); one Range is reused, which changes nothing. Rule 3's `scrollWidth > parent.clientWidth + 1` is unchanged and still asserted only from 768. Two scope notes: the old `page.locator("table td")` pierced open shadow roots and `querySelectorAll` does not, but the Tokens page has none; and the rules are now all read before any assertion, which only changes the order of failure messages.
5. **Hidden text** — `display: none` and `hidden` are excluded; visually hidden text is not (Low 2). EXECUTED: the 128 "Light" and "Dark" labels (`md:hidden`) measure 0 px at 1440 and 1024, and none is hidden at 390. Injected into the first "Its job" cell, a 45-letter word in a `hidden` span and one in a `display: none` span pass in all 18 runs; the same word visible fails at 1440 in all six (298.4 px in a 244.7 px cell), so the control would have caught it. In an `sr-only` span it fails the same way (298.4 px in 243.7 px).
6. **The measurer cannot change the layout being judged** — met, though not for the reason the comment gives (Low 1). Every judged value (cell widths, role-name lines, table widths) is read in pass 1, before any measurer exists; pass 3 reads only measurer widths, and a `width: max-content` box does not depend on its container. The probe snapshotted every `td` rectangle, every table's and region's widths, every role-name line box and the document's scroll size before pass 2, during it and after removal: **after removal, identical in all 18 runs; no measurer left behind**. During pass 2, identical in Chromium and WebKit, but in Firefox at 1440 and 1024 the measurers **widen the table's columns** (the first role cell 195.7 → 272.4 px at 1440) until they are removed.
7. **A small change** — met (READ). One test file and its specification; no item, token, dependency or interface changes; one page (Tokens) is judged. The check was seen failing first in the sense the specification gives (the old test's 22 to 29 s on macOS, and CI's timeout); the proofs above show the new check fails where the old one did.

## Findings, most severe first

No High. No Medium.

1. **Low: the comment says the measurers leave the cells' layout alone; in Firefox they do not** (`tests/e2e/tokens-fit.spec.ts:70-72`). Firefox counts the out-of-flow spans in the table's column sizing while they stand (195.7 → 272.4 px at 1440). The result is unaffected, because nothing is read from the cells after pass 2, but the comment invites a later edit that reads a cell in pass 3.
   Failure: a future check moved after pass 2 reads Firefox's widened columns and passes a cell that is too narrow.
   Fix text, for the comment: "Pass 2, writes only: every word of every cell, each in its own measurer, inside the word's parent so it takes that parent's font. Nothing on the page is read after this: in Firefox the measurers widen the table's columns while they stand. In a hidden parent a measurer renders nothing, as the reader sees nothing."
2. **Low: visually hidden text still counts, and the specification says hidden text no longer does** (`031d` "The fix", Pass 2; `tokens-fit.spec.ts:71-72`). A measurer inside an `sr-only` span takes its full word width, because `width: max-content` ignores the 1 px box and its clip. No cell on Tokens holds visible-to-screen-readers-only text today (`Status` is empty until a copy), and the error fails closed: a false failure, never a false pass.
   Failure: an `sr-only` word in a cell → "is 298.4 px in a 243.7 px cell" for a word no reader sees.
   Fix text, for the specification: "In a parent with `display: none` it renders nothing, so text hidden that way no longer counts. Visually hidden text (`sr-only`) still counts, as before; no cell on Tokens holds any."
3. **Low: the Linux WebKit claim is inferred, and its proof is the push run** (`031d` Landing notes, "Linux headroom"). Neither builder nor reviewer could run Linux WebKit (Docker is down). The inference is sound: the evaluate fell from 21 to 22 s to about 0.1 s, about 200 times, and the whole test is now under 1.1 s alone and under 1.9 s in parallel on a loaded machine.
   Fix text, for the landing notes after the push: "Push run <id>: `tokens-fit.spec.ts` passed in `browsers (webkit, …)` at 1440, 1024 and 390, in <a> to <b> s, on the first try."
4. **Low, pre-existing: the test would pass on a page with no table** (`tokens-fit.spec.ts:36`). If `table td` matched nothing, all three lists would be empty and the test green; the old test had the same hole. The single evaluate makes the guard one line.
   Fix text: return `cells: cells.length` from the evaluate and `expect(cells).toBeGreaterThan(0)` before the three assertions.

## Constitution checks

- §4.1 source, not a package: untouched; a test only.
- §4.3 tokens are the one source: no colour or size added; the measurer's inline style holds positioning only.
- §4.4 accessible by default, and proven: the test still runs in Chromium, Firefox and WebKit, both schemes; it is now fast enough to run in CI's WebKit at all, which restores `031a`'s evidence there.
- §4.5 and §4.6: no dependency added; `bun.lock` untouched.
- §5 small change: one test file and its one-page specification; defect, fix and check stated; seen failing; reviewed here by a non-author.
- §6: nothing pushed or tagged by this review. The scorecard: no row moves (a test's speed and fidelity), as the specification says.

## Verdict

Lands: the test judges `031a`'s three rules as before, fails exactly where the old one failed in all six projects, measures every word in the font the reader sees (0 px against an independent probe over 1557 words), and runs in 0.17 to 1.1 s where WebKit took 22 to 29 s; four Low write-ins remain, none blocking.
