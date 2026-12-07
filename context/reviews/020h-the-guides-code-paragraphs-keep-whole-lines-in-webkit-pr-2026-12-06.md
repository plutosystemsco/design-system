# Review of 020h — The guide's code paragraphs keep whole lines in WebKit

- **Date:** 2026-12-06
- **Status:** in review; lands, with four Low write-ins
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `355cf88..af45ea9` on `020h-code-paragraphs-keep-whole-lines` (`a6d1db1` the fix, `af45ea9` the notes, roadmap row and shots), with the specification and its Landing notes. The look is the visual review's; this review reads the shots only for what the change claims.
- **Re-ran:** macOS (arm64), Playwright 1.64.1, `E2E_PREBUILT=1` on ports of my own.
  - `bun run check` → 0 errors, 0 warnings (2,524 files), exit 0. `bun run lint` → clean, exit 0. `bun scripts/lint-literals.ts` → 0 literals, 2 allowances, exit 0.
  - `bun run test:unit` → 2,921 pass, 0 fail, exit 0 (no timeout, so no re-run).
  - `bun scripts/site/release-check.ts --before-ci` → exit 0 (its four CI-only steps skipped, as designed).
  - `bun run build` → exit 0, 110 Markdown twins; the tree clean afterwards.
  - The base, as a mutation: a scratch copy of `af45ea9` with `src/lib/site/site.css` and the guide's `+page.svelte` put back to `355cf88` (so the new tests and the shorter ledger, on the old CSS), built. `upgrade.spec.ts` and `inline-code.spec.ts`, six projects → **14 failed, 196 passed**, exit 1: `upgrade.spec.ts:301` in `webkit-light` and `webkit-dark` (the six paragraphs, 14.03 to 7.02 lines), and the grid check on `/changelog/` and `/foundations/tokens/` at both widths in both WebKit projects (8) and on `/components/button/` at both widths in both Firefox projects (4). Every inline-code failure is "paragraphs off their line grid"; none is "broken" or "past".
  - `af45ea9`: `upgrade.spec.ts`, `inline-code.spec.ts` and `polish.spec.ts`, six projects → **270 passed, 0 failed**, exit 0.
  - Probes (scratch scripts, not committed): one chip against its line in three engines, before, after, and after with `top` forced; a chip wider than its column under `baseline`, `bottom` and `top`; the grid check widened to `p`, `li` and `dd` over the spec's nine pages. Their figures are below.

## Acceptance criteria against evidence

1. **The cause holds** — met, EXECUTED. A one-line probe paragraph (text, one chip, text) cloned beside a real one. At `355cf88`, WebKit 16 px: the line is **24.0625 px** for 24, the chip's margin box at 0–24 and the text's glyph box pushed down 1/16 px (1.656 against 1.594 after). WebKit 13.5 px: 21.656 for 21.6. Firefox 13.5 px (21.6 px line): **22.1 px**, the chip's margin box at 0.5–22.1. Firefox 16 px and Chromium at both sizes: whole lines. At `af45ea9`: every engine's probe line is exactly its line height (24, 21.6; Chromium and WebKit 21.594 at 13.5 px, LayoutUnit rounding, below the line), and the chip's margin box fills it, 0 to line. The chip's own box is the line's height in every case (its line height inherits the paragraph's computed 24 px or 21.6 px; border box 26 or 23.6, margin box 24 or 21.6), so the excess is alignment, not size, as the notes say.
2. **The fix holds the chip to the line, not the test's tolerance widened** — met, READ and EXECUTED. `site.css` adds `vertical-align: bottom` to `020f`'s rule; the guide's classed chips gain `align-bottom` (computed `bottom`, EXECUTED). `upgrade.spec.ts` is not in the diff; its 0.02-line tolerance is unchanged.
3. **The check fails first, then passes, with Chromium and Firefox still passing** — met, EXECUTED (the mutation run and the after run above, the same counts as the Landing notes').
4. **The opened grid check** fails on the base in WebKit and Firefox and passes after — met, EXECUTED (12 of the base's 14 failures; 0 after). Opening it removes a `browserName === "chromium"` guard; it makes the suite stricter.
5. **The chip keeps its border, its look in Chromium and Firefox, and `020c`'s other checks** — met. Border, padding and the 1 px negative margin unchanged (EXECUTED: computed boxes above). Chromium: the chip moves 0 px against its text (EXECUTED; the shots' 36 Chromium pairs report 0 changed pixels, READ in `results.json`). Firefox: 0.5 px up against the text where the line is 21.6 px, 0 at 16 px; WebKit 1/16 px (EXECUTED, matching the notes). Every other `020b`/`020c` test in `upgrade.spec.ts` passes in six projects (EXECUTED).
6. **`020f`'s nowrap holds** — met, EXECUTED. `inline-code.spec.ts`'s "broken" and "past" checks pass in all six projects at both widths, and they passed on the base too.
7. **`bottom` rather than `top`** — right, but not for the reason given (Low 1). EXECUTED: with `top` forced on `af45ea9`, every probe in Firefox and WebKit measures the same as with `bottom`. A chip wider than its column, at 390: under `baseline`, `bottom` and `top` alike it is as wide as the column (358 px), on lines of its own (top 23, bottom 73), with the text before it on line 1 and the text after on line 4, in all three engines. Only WebKit's `baseline` differs: 4.003 lines.
8. **The two ledger lines go, on macOS and on Linux WebKit** — right, EXECUTED and READ. macOS: the test fails at the base (the lines would hold it) and passes after (the lines would turn it red, "expected to fail, but passed"). Linux: push run 47711279904 (`4ab9a2d`) reports `upgrade.spec.ts:299` "Expected to fail, but passed" twice in `browsers (webkit, 4)` (`webkit-light`) and `browsers (webkit, 8)` (`webkit-dark`); those are the two jobs' only failures (READ with `gh run view --log`). So the lines were already wrong on Linux, and after the fix they would be wrong on both. Removing both is right. The run's other red jobs are `polish.spec.ts:147` (`028e`'s search-field label, closed by `028f` in `355cf88`) and the screen-reader shards, not this change's.
9. **No expectation is weakened** — met, READ. The diff touches tests only in `inline-code.spec.ts` (a guard removed, the assertion kept) and `tests/fault-ledger.ts` (two `test.fail()` lines removed). No tolerance, count or selector loosens.
10. **The ledgers and thumbnails** — met, READ. No registry item changes, so `static/r/` and the cost report rightly do not move. The thumbnail manifest's 82 hashes move because `site.css` is an input; no picture is in the diff, which agrees with "none changed a byte". `release-check --before-ci` passes on it.

## Findings, most severe first

No High. No Medium.

1. **Low: the reason for `bottom` over `top` describes a case that cannot arise** (`src/lib/site/site.css:244-245`; the specification's Landing notes, "The fix", its third paragraph). Both say that for a chip wider than its column, `bottom` keeps the text beside it on the chip's last line and `top` would lift it to the first.
   Failure: a chip wider than its column takes `max-width: 100%`, so it is as wide as the column and no text sits beside it. Measured at 390 on `/start/light-and-dark/` with a 67-character chip: `baseline`, `bottom` and `top` lay it out identically in Chromium, Firefox and WebKit (text before on line 1; chip on lines 2–3; text after on line 4). A one-line chip measures the same under `top` and `bottom` too. The choice is sound; the stated reason is not, and a later reader may trust it.
   Fix: in the comment, replace "Bottom, not top, so a chip that wraps inside its box keeps the text beside it on its last line, as the baseline did." with "Top would do as well: a chip one line tall fills its line either way, and a chip wider than its column is as wide as the column, so no text sits beside it." In the Landing notes, reword the paragraph to match, citing the measurement.

2. **Low: the opened grid check reads paragraphs only, though the rule and the builder's sweep cover list items and definitions** (`tests/e2e/inline-code.spec.ts:66-80`, `document.querySelectorAll("main p")`). The notes say the site-wide half "has a check of its own"; it covers `p` only.
   Failure: on the base, the spec's nine pages hold 121 paragraphs, 257 list items and 1 definition with a chip (leaf blocks, no block children). WebKit put 43 of them off the grid at 1440 and 59 at 390, most of them `/changelog/`'s list items ("kuiper-theme: Interface chan…" 20.044 lines); Firefox put Button's `dd` "shadcn-svelte's button" at 1.023. A regression that reached only list items or definitions would pass the check. At `af45ea9` all 379 blocks sit on whole lines in every engine at both widths, so the wider check passes today.
   Fix: select `main :is(p, li, dd)`, keep those with no `p, ul, ol, div, dl, pre` inside, and measure the content box (height less padding and border) against the line height; name the block's tag in the message.

3. **Low: the opened check is unseen on Linux Firefox and WebKit**, where CI runs it. Linux font metrics already differ (the ledgered test passed there at the base), and fallback fonts may too. A box one line tall at the line's bottom cannot grow the line in any engine, so it should pass (INFERRED), but no run has shown it.
   Fix: after the push, read `inline-code.spec.ts` in the `browsers (firefox, …)` and `browsers (webkit, …)` jobs of the matrix run and note the result, with the run id, in the Landing notes.

4. **Low: the roadmap row contradicts itself** (`context/roadmap.md:188`). It begins "the two ledger lines go" and ends "Two Kuiper lines in `tests/fault-ledger.ts` hold it until this lands; they block the tag".
   Fix: make the last sentence past tense: "Two Kuiper lines in `tests/fault-ledger.ts` held it until this change, which removes them."

## Constitution checks

- §4.1 source, not a package: no registry item changes; the change is in the site's own CSS and one page.
- §4.3 tokens are the one source: `vertical-align: bottom` is a keyword, not a colour or size; the negative margin still reads `--line-width`. The literal lint: 0.
- §4.4 accessible and proven: every page is still tested in three engines; the grid check now runs in all three where it ran in one. No ledger line is added; two are removed.
- §4.5, §4.6: no dependency, no lockfile change.
- §5 small change: one rule and one page, no interface, token or dependency. The check was seen failing first (re-run here on a mutation of the base), and this reviewer wrote neither specification nor change. The visual review runs beside this one.
- §6: no tag, no push; prior art not involved.
- The scorecard: the notes record that no row moves. I agree; row 16 (fit and finish) is the visual review's to read.

## Verdict

Lands: the cause is measured as stated, `bottom` keeps every line whole in all three engines with the chip's box and wrap unchanged, the opened check fails on the base and passes after, and removing both ledger lines is right on macOS and Linux; four Low write-ins stand (the comment's stated reason for `bottom`, the grid check's reach to `li` and `dd`, a Linux reading after the push, and the roadmap row's tense).

## Disposition

<after the author answers>
