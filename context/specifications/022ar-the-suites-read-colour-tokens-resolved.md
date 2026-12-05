# 022ar — the suites read colour tokens resolved

- **Status:** landed 2026-12-04, after its change review (land). Lane E (the shared harness, `tests/e2e/pages.ts`, and the browser specs' reads).
- **Date:** 2026-12-04
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes how the browser suites read a colour token, and no item, token or page. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** the run-9 batch (`022ai`, `022aj`, `022al`, `022ao`), which held lane E. Lands before `029`'s second step.
- **Found by:** `029`'s lane-T build, its Landing notes, "The finding that stops this step" (branch `worktree-agent-a9d6dbe96b0c31aa9`, `80ab6fc`). The roadmap's `022ar` row: the design lead's ruling of 2026-12-04, option 2 of the builder's three.
- **Stands on:** [`029`](029-scoped-schemes.md) decision 11, `readToken` resolves a colour where it is read.

Terms. A _colour token_ is a custom property that holds one colour, such as `--ring`. Its _text_ is what `getComputedStyle(el).getPropertyValue("--ring")` returns. A _pair_ is `029`'s form, `light-dark(#light, #dark)`. To _resolve_ a token is to read the colour an element paints from it.

## The defect

The browser suites read a colour token's text and parse it as a hex. Today every text is a hex, so this works. Under `029` every colour is a pair, and `hexToRgb("light-dark(#2d48d4, #93b0ff)")` throws `not a hex colour`. About 305 Chromium tests failed on `029`'s branch for this alone, though each page was right (`029`'s notes). `holdsColour` does not throw on a pair; it returns false, so its tests fail on a wrong-looking colour.

Every read, found by grepping `tests/` for `getPropertyValue(` and `cssVar(` on `f52ac09`:

| File | Raw colour reads | What they read |
|---|---|---|
| `pages.ts` | 1 | `cssVar()`, the shared read on `<html>` |
| — callers of `cssVar()` | 57 calls | `navigation.spec.ts` 16, `code.spec.ts` 23, `primitives.spec.ts` 6, `blocks.spec.ts` 5, `chat.spec.ts` 5, `nav.spec.ts` 1, `batch-a.ts` 1 (`token()`, used by `progress`, `link`, `tag` and the other batch-A specs) |
| `tokens.spec.ts` | 8 | `--elevation-line`, `--scrim`, `--syntax-violet`, `--syntax-active-line`, `--input`, `--muted`, `--groove-line`, `--groove-light` on `<html>` |
| `doors.spec.ts` | 5 | `cssVarAt()` (4 calls), `--foreground` on the current link and on each Do/Don't heading, `--foreground` and `--muted-foreground` on `<html>` for the glass text |
| `compositions.spec.ts` | 3 | `--destructive` on the output line, `--ring` on the ringed element (`focusProblem`), `--foreground` on `<html>` |
| `brand.spec.ts` | 2 | `varRgb()` on an element (4 calls), `rootRgb()` on `<html>` (7 calls) |
| `code.spec.ts` | 2 | `--border` on the element (`expectHairline`, 5 calls), `own()` on the element (3 calls) |
| `keyboard.spec.ts` | 2 | `--ring` on the focused element's ground (`expectRingOutline`, 162 tests), `ring()` on `<html>` |
| `frames.spec.ts` | 2 | `--card` and `--popover` on the frame document's root |
| `on-brand.spec.ts` | 1 | `rootColour()` on `<html>` (7 calls) |

So 26 raw reads in 9 files, `cssVar()` among them, and 57 calls to `cssVar()` in 7 files: 15 files in all, `code.spec.ts` in both lists. Twenty spec files run these reads: the 13 above that are specs, and the 7 batch-A specs that import `batch-a.ts` (`batch-a`, `link`, `button-group`, `progress`, `pagination`, `tag`, `search-field`).

**Left as they are, and why** (each checked):

- **Not colours.** `tokens.spec.ts` `motionMs` (`--motion-entrance`, `--motion-micro`); `expressive.spec.ts` criterion 9 (seven durations and `--press-scale`); `brand.spec.ts` `--motion-light`; `code.spec.ts` E2's `--focus-offset`, `--focus-width` and `--line-width`; `tokens-files.spec.ts` `--motion-micro`. `029` leaves sizes, durations and numbers as they are (its decision 11, step 2), and the run below shows none of these fail on its branch.
- **Inline styles, not tokens.** `brand.spec.ts` and `on-brand.spec.ts` read the pointer light's `--glass-lit`, `--glass-x` and `--glass-y` from `el.style`.
- **Properties, not custom properties.** The `computed()` and `style()` helpers in `navigation`, `chat`, `code`, `brand`, `on-brand` and `expressive`; `code.spec.ts`'s border sides; `site.spec.ts`'s font smoothing; `bar-glass.spec.ts`'s borders, view-transition name and mask; `tokens.spec.ts`'s `scrollbar-color`.
- **Already resolved.** `code.spec.ts`'s `resolvedColour()` (12 calls) and its fallback probe, `doors.spec.ts`'s glass-text probe and `bar-glass.spec.ts`'s `color-mix()` probe each set `var(--x)` on a probe and read its computed colour. They never parse the text.
- **The published file's text, by design.** `tokens-files.spec.ts` T17 reads `kuiper.css`'s `--background` as text (`"#f3f0e8"`), because it tests the file. `029` rewrites that test to the pair (decision 14), on its own branch.
- **`029`'s own.** `expressive.spec.ts` criterion 12 parses the `read-token` page's printed text (`029` T19 rewrites it). `scoped-schemes.spec.ts` T12 reads `--background`'s text on purpose, to see the fallback. `readToken` itself is lane I (`029` decision 11).

## The fix

All in `tests/e2e/`. No item, token, page or expectation changes.

1. **One helper, `cssColour(where, name)`, in `pages.ts`.** `where` is a page (read on `<html>`), a locator or an element handle (read on that element). It returns the colour as lower-case hex, `#rrggbb`, or `#rrggbbaa` when alpha is below 1: the form `029` decision 11 gives `readToken`. So every caller's `hexToRgb()` and `holdsColour()` read it unchanged.
2. **How it resolves.** In the page, it reads the token's text on the element, as before. A probe span takes that text as its `color`, the element's own computed `color-scheme`, and `forced-color-adjust: none`. The probe hangs from the element's document root, hidden, and is removed in the same call. Its computed colour is read back, and `colourToHex()` parses it. So the element's scheme picks a pair's arm, in a `data-scheme` scope, a `.dark` subtree or a frame. A hex resolves to itself.
   - *Why not a probe inside the element,* as `readToken` does: the suites read inside CodeMirror, which watches its own DOM, and on an input, which takes no children. The text has every `var()` already substituted, and `light-dark()` depends only on the scheme, so the copied scheme gives the same colour.
3. **It throws** when the element has no value for the name, or the value is not one colour (a size, a shadow). The probe would otherwise inherit a colour and pass silently.
4. **`colourToHex()`** reads the three engines' computed forms, `rgb()`, `rgba()` and `color(srgb …)`, and throws on any other. Alpha becomes a byte, `round(a × 255)`.
5. **`cssVar()` goes.** Its 57 calls become `cssColour(page, …)`. The 26 raw reads move to `cssColour` on the element they read before: `<html>`, the element itself, the ground, or the frame's root. Where a read sat inside a `page.evaluate`, the evaluate now returns the element as a handle, or the computed colours only, and the token is read beside it. A later spec that calls `cssVar` fails `bun run check`, not a test.

**One limit, written in the helper's test.** Under emulated forced colours, an engine forces each element's computed `color-scheme` too (Chromium to the palette's, Firefox to `normal`). A scope's arm is then not knowable. No suite reads a token under forced colours: `progress.spec.ts` reads its tokens before it emulates them.

## The check

1. **The helper's own test**, `tests/e2e/css-colour.spec.ts`, on a fixture that writes both forms itself, so it holds on today's tree and on `029`'s. A pair on the page reads as each system's arm, through a `var()` too, and its raw text throws in `hexToRgb`. A `data-scheme="dark"` scope and a light scope inside it each pick their arm, under either system, by locator and by handle. A hex comes back lower-case and long; a `.dark` override wins. All 256 alpha bytes round-trip. A frame's own document and scheme are read. The element's subtree sees no mutation, and nothing is left behind. Forced colours never return a system colour. A missing name, a size and a shadow throw. `colourToHex` reads the six engine forms and refuses `oklch()`.
2. **Today's tree.** The touched specs pass in `chromium-light` and `chromium-dark` before and after, with the same counts.
3. **`029`'s tree.** In a scratch worktree of `029`'s branch, the touched specs run in `chromium-light` and `chromium-dark` before and after the change. Before, the hex-parse failures (seen failing). After, none; what stays is `029`'s own.

## Landing notes

Built in this worktree on `f52ac09` (`release/0.13.0`), macOS, Bun 1.4.4, on the production preview (`E2E_PREBUILT=1`), with other worktrees' builds running. Not landed: it waits for its change review.

**Failing first (EXECUTED).** `css-colour.spec.ts` was written before the helper. Run first, it could not load: `Export named 'colourToHex' not found in module 'tests/e2e/pages.ts'`. Its first run with the helper failed one case, a `data-scheme` scope under forced colours (the limit above); the case now asserts what holds. The suites' own failing-first is check 3's "before".

**Check 1, the helper's test (EXECUTED).** 11 cases per project: 22 of 22 in `chromium-light` and `chromium-dark`, and 44 of 44 in the four Firefox and WebKit projects. Every alpha byte round-trips in all three engines.

**Check 2, today's tree (EXECUTED).** The 20 spec files that run the moved reads, and `expressive.spec.ts`, in `chromium-light` and `chromium-dark`; before in a scratch worktree of `f52ac09` with this tree's build, after here:

| | Tests | Passed | Failed | Skipped |
|---|---|---|---|---|
| Before | 1,796 | 1,788 | 4 | 4 |
| After | 1,796 | 1,788 | 4 | 4 |
| After, the helper's test | 22 | 22 | 0 | 0 |

The same 4 fail before and after: `code.spec.ts` E6 and E7, in each project. They are the editor's machine-bound budgets, and fail on the unchanged tree too. That settles a question `029`'s notes left open: E6 and E7 are not `029`'s.

**Check 3, `029`'s tree (EXECUTED).** A detached scratch worktree of `worktree-agent-a9d6dbe96b0c31aa9` at `80ab6fc`, built once; nothing was committed to that branch. Before: the full `chromium-light` and `chromium-dark` suite, 3,938 tests in 13.3 min: 3,482 passed, **328 failed**, 128 skipped, every failure in the 21 files above. After this change was applied (`git apply`, cleanly: `tests/e2e/` is the same at `db36482` and `f52ac09`), the same 21 files and the helper's test:

| `029`'s tree, the 21 files | Tests | Passed | Failed | Skipped |
|---|---|---|---|---|
| Before | 1,796 | 1,464 | 328 | 4 |
| After | 1,796 | 1,775 | 17 | 4 |
| After, the helper's test | 22 | 22 | 0 | 0 |

- **Before: 312 failures were the raw reads** — 162 in `keyboard`, 34 in `code`, 16 in `doors`, 14 in `navigation`, 12 each in `blocks`, `on-brand`, `primitives` and `tokens`, 10 each in `brand` and `chat`, 4 each in `compositions`, `nav` and `progress`, 2 each in `frames`, `button-group` and `link`. Most threw `not a hex colour: "light-dark(…)"`. `primitives.spec.ts`'s own parser threw `not a #RRGGBB … colour: #LIGHT-DARK(…)`. `holdsColour` returned false in `code`, `chat` and `navigation`. **After: 0.**
- **What stays is `029`'s own, 17:** `frames.spec.ts` 9, `chromium-dark` (the frame scripts write only the class: `029`'s item 2, lane S's T22); `expressive.spec.ts` 4 (`readToken` returns the pair, so the page prints it and the canvases paint black: `029`'s item 1, decision 11, lane I); `code.spec.ts` E6 2 and E7 2 (as on today's tree). Before, E7 failed once and passed once.

**The gate (EXECUTED), on this tree.** `bun run check`: 2,443 files, 0 errors, 0 warnings. `bun run lint`: clean. `bun test ./tests/unit`: 2,050 pass, 0 fail, none timed out. `bun scripts/site/release-check.ts --before-ci`: exit 0, skipping the ledger, the matrix run, the runner's LCP figures and the cost run, as before CI. The full Chromium run of the touched files is check 2's "after". Firefox and WebKit ran the helper's test only; the matrix runs the rest.

**Interface.** None for an app: test files only. Inside the suites, `cssVar()` is gone; a branch built before this that calls it fails `bun run check`, so it shows at merge.

**The scorecard:** no row moves (a harness change). It unblocks `029`'s criterion 19.

**The change review** ([`../reviews/022ar-the-suites-read-colour-tokens-resolved-pr-2026-12-04.md`](../reviews/022ar-the-suites-read-colour-tokens-resolved-pr-2026-12-04.md)): land, 0 High, 0 Medium, 7 Low. The reviewer re-ran both proofs and matched the builder's figures (on `029`'s tree, 328 failures to 17, all `029`'s own or E6 and E7). The Lows stand as notes for a later lane-E small change: the helper should throw under forced colours, where Chromium paints a scope's dark arm but the probe reads the light (1); a token holding `currentColor`, or an author `!important` rule matching the probe, resolves wrongly without throwing, though neither exists today (2); the `.dark` and frame test cases are narrower than `029`'s (3, 4); `colourToHex` clamps and rounds instead of refusing (5); the count is 58 `cssVar` calls, not 57 (6); undisposed handles and an idle ternary (7). For `029`: `expectRingOutline`'s grounds lack `[data-scheme]`, which matters only if a focus stop sits inside a scope.
