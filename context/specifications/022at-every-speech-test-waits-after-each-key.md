# 022at — Every speech test waits after each key

- **Status:** landed 2026-12-05, after its change review (lands). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes two speech tests (toast S6, pagination P3), the dropdown test's one wait, a harness helper, and the static check. No item changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022al` (the check and its review's findings 3 and 4), `022aa` (`appears()`, every wait bounded), `022ax` (the dropdown test's one wait).
- **Found by:** `022al`'s build and its [change review](../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md), findings 3 and 4; [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md), rows 12, 13 and 17. The roadmap's `022at` row.

Terms. A _key_ is `press`, `down` or `up`, on `keyboard` or a locator: it may move focus or open something. _Text entry_ is `type`, `insertText` or `pressSequentially`: it puts characters in the focused field. A _wait for a state_ is a bounded wait for a key's effect: `appears()`, `focusArrives()` (below), a Playwright `waitFor…`, `expect.poll` or `toPass`.

## The defect

1. **Two tests send a key before the last one's effect (READ, the tests).** Toast S6 presses F8, then Tab, in one action. Pagination P3 presses Enter six times in a loop, then the judged Enter. Nothing waits between them. A key the page has not acted on yet, or the reader took, is not named where it was lost.
   - S6 cannot see a lost Tab at all (EXECUTED, below): Escape on the list returns focus to the trigger just as Escape on Undo does, so the test passes.
   - P3 sees a lost Enter only at the end, as "focus on Previous page" failing, which names the wrong cause.
   S6 is flaky under VO wk (the memo, row 17); P3 fails or is flaky under both VoiceOver pairs (rows 12 and 13).
2. **The check misses most forms (READ, `022al`'s review, finding 3).** `pressesInARow` reads lines. It misses a key in a loop, two keys on one line, `locator.press`, `keyboard.down` and `up`, and a key after a `}` or a block comment. It ran over the dropdown file alone.
3. **One wait reads `:focus` (READ, finding 4).** The dropdown test's parent wait is `appears(…':focus')`. `:focus` also needs the document to hold the system's focus (Playwright's own `toBeFocused` reads `document.hasFocus()` too, READ, `playwright-core`'s bundle). In a headed browser under a reader that can fail while `document.activeElement` is right, and the X0 would name a lost key that was not lost (INFERRED).

## The fix

All in `tests/`. Nothing in `src/` or `static/` changes.

1. **`focusArrives(locator, what)`** (`tests/sr/sr.ts`, exported through `fixtures.ts`). A bounded wait (10 s) for `locator` to be `document.activeElement`, read every 50 ms. Each read is bounded by what is left. It ends as `appears()` does: a fact (`… is focused within 10 s`), then, on a timeout, X0 naming what was waited for and where focus was, judged after the window it is in. Any error but a timeout is thrown on. `appears()` and it share one ending (`Sr.waited`).
2. **Toast S6.** In the unjudged `into` window: F8, then a wait for focus on the list (`toaster-list`); Tab, then a wait for focus on Undo, the action toast's first button (`026` decision 15). The `escape` window, its focus fact and F1 are unchanged.
3. **Pagination P3.** Each of the six Enters waits for Next to hold focus while pointing at the page after the new one (`data-pagination-to` 7, then 8, up to 12). That one read proves both the page turned and Next kept its node and focus (`027`). The judged Enter, its focus fact and F1 are unchanged.
4. **The dropdown test's parent wait** reads `document.activeElement` through `focusArrives(parent(page), …)`. It was `appears()` on `…sub-trigger"]:focus`. Nothing else in the test changes.
5. **The check, widened** (`tests/unit/sr-static.test.ts`), over every `.ts` file in `tests/sr/` but `mutations/`:
   - `codeOnly()` blanks comments and keeps every offset. Strings and regular expression literals are kept, or masked for matching, so a key named in a string or comment is not one.
   - `keyCalls()` lists every key and text entry, on `keyboard` or a locator, with its literal argument, any quote.
   - `pressesInARow()` flags a key followed by another key or text entry, in the same top-level function or test, with no wait for a state between. A key in a loop also follows itself, so the loop's body must wait after its last key or before its first. A `waitForTimeout`, a window (`sr.after()`, `sr.before()`) or a string does not count.
   - Text entry needs no wait after it: it moves no focus and opens nothing (`022al`'s own fixture: a typed string, then Enter). Today that is the composer, marker and search-field tests.
   - A locator's `focus()` between two keys starts a new sequence: the next key acts where the test put focus. That admits the error summary's link loop (`error-summary.sr.ts:92`, and the same loop in `probe-019f.probe.ts`), where each link is focused, then pressed, and each Enter's effect is its own window's F1. Those are lane I's and `019f`'s files; neither is changed here.
   - Keys sent inside a helper are read in the helper, not where it is called. That is the check's one blind spot, and it is said in its comment.
6. **`keysBefore()`** (`022ax`'s check) uses `keyCalls()`, so it sees every key method and quote, and no commented-out key. This is `022ay`'s third item, folded in here because the scanner is this change's; `022ay` says so.
7. **No selector in `tests/sr/` names `:focus`** (`focusSelectors()`): the arguments of `locator`, `waitForSelector`, `$`, `$$`, `querySelector(All)`, `matches` and `closest`. `:focus-visible`, `:focus-within` and a part's name such as `toast:focus` are not selectors of focus.

**What it cannot hide.** Each wait is bounded, and a wait that ends without its state fails the test as X0 (or, dry, on its fact). A key the item does not act on fails sooner and by name; it never passes. No judged window, fact or rule changes.

## The check

- `sr-static.test.ts`: the folder holds no flagged key and no `:focus` selector; fixtures for each form finding 3 lists (`locator.press`, `down` and `up`, one line, a `for` loop and a `while` loop, a key after a `}`, after a block comment, text entry after a key), each wait form passing, `focus()` starting afresh, and a pause, a window, `sr.before()` and a string not counting; a key in a comment or string not counted; two top-level functions not paired; `keysBefore` with every key method and quote; `focusSelectors`' fixtures.
- `sr-harness.test.ts`, "022at": `focusArrives()` with a fake locator whose reads run against a fake `document`: focus at the first read; on the third, every read bounded; never, so X0 names the bound and where focus was; inside a window, the window recorded first; an element that never appears; a dry run fails on the fact; any other error thrown on.
- A throwaway probe (not committed): S6 and P3, old and new, each with one key swallowed in the page, dry, in Chromium.
- The three files dry in Chromium, WebKit and Firefox.

## Landing notes

Built in a lane-E worktree on `ab13ff4` (`release/0.13.0`), macOS, Bun 1.4.4, Playwright 1.64.1, `SR_DRY=1 E2E_PREBUILT=1 E2E_PORT=4361`.

**Failing first (EXECUTED).**

- `sr-static.test.ts`, the new tests against the old `pressesInARow` and `keysBefore`, with `focusSelectors` stubbed empty: 5 of 14 failed. The folder check gave the old check's two, `toast.sr.ts:144` and `pagination.sr.ts:79`. The three fixture tests and `keysBefore`'s failed on every new form.
- With the scanner built and the tests unchanged: 2 failed. The folder gave `toast.sr.ts:144`, `:146`, `pagination.sr.ts:78`, `:79` (and, before the `focus()` rule, `error-summary.sr.ts:92` and `probe-019f.probe.ts:124`, see fix 5). `:focus` gave `dropdown-menu.sr.ts:97`.
- `sr-harness.test.ts`: the file failed to load (`focusArrives` not exported); with a stub that resolves true, 7 of the 7 new tests failed.
- **The throwaway probe**, one key swallowed by a capturing `keydown` listener:

  | Test | Old | New |
  |---|---|---|
  | S6, Tab swallowed | **passes** | fails: `"Undo", after Tab, is focused within 10 s` |
  | P3, the third Enter swallowed | fails at the end: `focus on … Previous page` | fails at the key: `Next page, pointing at page 9, after Enter, is focused within 10 s` |

  The probe was removed.

**After (EXECUTED).** `sr-static.test.ts` and `sr-harness.test.ts`: 75 of 75. The toast, pagination and dropdown files, dry: 48 of 48 across Chromium, WebKit and Firefox. `bun run check`: 2461 files, 0 errors. The full gate is in `022az`'s landing notes, run once on the four changes.

**What the next push run must show.**

- **S6** under each pair: a pass, with `into` and `escape` recorded; or, if F8 or Tab does not move focus, an X0 naming the list or Undo and where focus was. Set S6's VO wk count beside row 17's flake.
- **P3** under VO chr and VO wk: a pass; or an X0 naming the page Next did not reach and where focus was, which says a key was lost; or the old F1 failure with every wait passing, which says the six keys were not the cause and the memo's §4.6 reading (a lost name) stands.
- **The dropdown test**: unchanged in outcome; its parent wait's fact now reads `the parent item "Invite users" is focused within 10 s`.
- NVDA: no change in outcome.

**The scorecard:** no row moves (a test change).

**The change review** ([`../reviews/022at-022av-022ay-022az-pr-2026-12-05.md`](../reviews/022at-022av-022ay-022az-pr-2026-12-05.md)): lands. Its Lows for this change go to `022ba`.
