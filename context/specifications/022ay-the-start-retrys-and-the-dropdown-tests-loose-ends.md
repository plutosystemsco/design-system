# 022ay — The start retry's and the dropdown test's loose ends

- **Status:** landed 2026-12-05, after its change review (lands). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes the start retry's bound and matcher (`tests/sr/sr.ts`), one line of `tests/sr/fixtures.ts`, the dropdown speech test's record before ArrowRight, and their unit tests. No item changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022aw` (the start retry), `022ax` (the dropdown test's one focus), `022at` (the key scanner).
- **Found by:** [the change review of `022aw` and `022ax`](../reviews/022aw-022ax-pr-2026-12-05.md), findings 3 to 7, all Low. The roadmap's `022ay` row.

## The defect

1. **The retry's bound fails a start that works** (finding 3). `START_RETRY_MS` is 60 s. guidepup 0.40.0 tries twice (`VoiceOver.js`, `#START_ATTEMPTS`). An attempt asks by `osascript` (5 s, `start.js`), waits for VoiceOver to answer (`waitForReady`, 30 s), pauses 0.5 s, and waits for it to run (`waitForRunning`, 30 s): 65.5 s (READ, guidepup's `lib/macOS/VoiceOver/` and `lib/constants.js`). A retry whose first try times out and whose second starts slowly needs 70.5 s.
2. **The matcher takes any wrap count** (finding 4). `022aw`'s spec says one wrap or two match. The code took any number up to `causes()`'s cap of 8, and its `last.cause === undefined` clause could not be caught by a mutation.
3. **`keysBefore` saw only `.keyboard.press("…")`** (finding 5). Its body check also read past ArrowRight, to the end of the file.
4. **The next run cannot tell the pointer from VoiceOver's focus** (finding 7). If the dropdown test fails again with focus back on a sibling, nothing records whether the sub-menu was already open (by hover) before ArrowRight.
5. **`tests/sr/fixtures.ts` uses Bun's `import.meta.dir`** (finding 6). Under Node it is undefined. `bunx playwright` runs under Node (`cli.js`'s `#!/usr/bin/env node`), so `MUTATE=true … --list` failed: `TypeError: The "path" argument must be of type string. Received undefined`. CI's mutate dispatch runs `bun --bun`, so CI was not broken.

## The fix

1. `START_RETRY_MS` is 120 s. The comment gives the arithmetic: a matched first start takes at most 70.5 s (a whole attempt, then one that timed out at `osascript`); with the 5 s pause and this bound, 200.5 s before the first window, inside the suite's 5-minute timeout.
2. `startTimedOut` matches a chain of two or three links: `CANNOT_START` once or twice, around the `osascript` timeout. `last.cause === undefined` goes: a cause under the timeout is one more link, so the length refuses it, and a test holds that.
3. **Folded into `022at`**, whose scanner (`keyCalls()`) `keysBefore` now uses: every key method, any quote, no commented-out key. Here, a new `codeBefore()` gives a test's code up to its first press of a key, comments left out; the dropdown check looks for `parent(page).focus()` there, before ArrowRight.
4. Before ArrowRight, after the focus fact, the dropdown test records `parent: expanded` beside its windows (`phrases.json`): the sub-trigger's `aria-expanded` and whether the sub-menu is in the page, as `aria-expanded=false; sub-menu closed`. It is not a fact (a dry run asserts facts) and no rule reads it, as `022aw`'s `start: retry` and `022ao`'s `open: retry` are.
5. `import.meta.dirname` at `fixtures.ts`, as `probe.ts` and `record.ts` already do.

**What it cannot hide.** The retry still runs only for guidepup's own `osascript` timeout, before any page opens; a longer bound fails a stalled retry later, still inside the test's timeout, and still names both errors. The matcher is narrower than before. The dropdown test judges what it judged; the new entry is a record.

## The check

- `tests/unit/sr-harness.test.ts`, "022aw": the bounds, from guidepup's numbers: a slow successful retry (70.5 s) fits `START_RETRY_MS`, and a matched first start, the pause and the bound fit 5 minutes. A new test: one wrap or two match; three and seven do not; a cause under the timeout does not.
- `tests/unit/sr-static.test.ts`: `parent(page).focus()` before ArrowRight (`codeBefore`), with its fixture (a commented focus, and a focus after the key, are not seen); `parent: expanded` recorded before ArrowRight from `aria-expanded` and the sub-menu, and not as a fact; no `import.meta.dir` in `tests/sr/`, `tests/ledger.ts`, `tests/fault-ledger.ts`, `tests/server.ts` or `playwright.sr.config.ts`, with the pattern's fixture.
- Under Node: `MUTATE=true bunx playwright test --config playwright.sr.config.ts --list`, and the same without `MUTATE`.
- The sub-menu test, dry, in three browsers, its `phrases.json` read.

## Landing notes

Built in a lane-E worktree on `022av`, macOS, Bun 1.4.4, Node 22.14.0, Playwright 1.64.1.

**Failing first (EXECUTED).**

- `sr-harness.test.ts` and `sr-static.test.ts`, the tests written and the code unchanged (`codeBefore` stubbed empty): 6 failed. The bounds (60 s where 120 s was expected), the wrap count (three wraps matched), `codeBefore`'s two uses and its fixture, and the Bun-only scan (`tests/sr/fixtures.ts`).
- `MUTATE=true bunx playwright test --config playwright.sr.config.ts --list`, under Node: `TypeError: The "path" argument must be of type string. Received undefined`, at `fixtures.ts:114`; "Total: 0 tests in 0 files", exit 1. Without `MUTATE`: "Total: 261 tests in 32 files".

**After (EXECUTED).**

- The two unit files: 80 of 80.
- Under Node, with `MUTATE=true` and without: "Total: 261 tests in 32 files" each.
- The sub-menu test, dry, `--reporter=json`: passed in WebKit, Chromium and Firefox, each `phrases.json` holding `"parent: expanded": ["aria-expanded=false; sub-menu closed"]`.

**What the next push run must show.**

- A start retried under VoiceOver that took more than 60 s now goes on (`[sr] … retried once, and VoiceOver started (first N s, pause 5 s, retry N s)` with a retry over 60 s); before, it failed as "did not end within 60 s".
- "Escape in the sub-menu" under VO chr and VO wk: `parent: expanded` in each attempt's `phrases.json`. If the test fails with focus back on a sibling and `parent: expanded` reads `aria-expanded=true` or `sub-menu open`, the pointer opened the sub-menu by hover (the memo's mechanism b); if it reads closed, VoiceOver moved focus (mechanism a).
- NVDA: unchanged.

**The scorecard:** no row moves (a harness and test change).

**The change review** ([`../reviews/022at-022av-022ay-022az-pr-2026-12-05.md`](../reviews/022at-022av-022ay-022az-pr-2026-12-05.md)): lands. Its Lows for this change go to `022ba`.
