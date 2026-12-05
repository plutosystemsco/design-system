# 022al — The dropdown speech test waits after each key

- **Status:** landed 2026-12-04, after its change review (land). Lane E (one speech test).
- **Date:** 2026-12-04
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes one test, the dropdown menu's "Escape in the sub-menu", and adds a static check. No item changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022x` (a) (the sub-menu's bounded wait and its facts), `022aa` (`appears()`).
- **Found by:** [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md), cited as *the memo*: rows 27 and 28, §4.13, §8 item 5. The roadmap's `022al` row.

Terms. _VO chr_ is VoiceOver with Chromium, _VO wk_ VoiceOver with WebKit. The _parent item_ is the sub-menu's trigger, "Invite users".

## The defect

**What failed (READ, the memo §4.13).** In run 10, all three attempts of "Escape in the sub-menu" under VO chr failed: "the sub-menu did not open within 10 s of ArrowRight; focus before it was on div[data-slot="dropdown-menu-item"] "Sign out", and after the wait on … "Sign out"". The landing run and run 9 passed it under VO chr; run 9 had it flaky under VO wk, with focus fallen to `body` (row 28).

**Why (READ, the test).** The test reaches the parent item by pressing End, then ArrowUp, in one action, with nothing between them. Focus stayed on "Sign out", the last item, so the ArrowUp did nothing: it came before the menu had settled on End, or focus was moved back after it. The item never got the key it needs. The browser suites' `022a` test presses the same keys with no wait and passes in every shard, with no reader running. The class is _suite_ (the memo calls it a flake whose cause is the test).

## The fix

All in `tests/sr/dropdown-menu.sr.ts`. Nothing in `src/` or `static/` changes.

1. In the "parent" window, after End the test waits, through `appears()` (10 s), for the last item, "Sign out", to hold focus. Only then does it press ArrowUp.
2. After ArrowUp it waits, the same way, for the parent item to hold focus.
3. A wait that times out is an X0 naming what was waited for and where focus was, judged once the window is recorded (`022aa`). If End's wait fails, ArrowUp is not pressed.
4. Everything after is unchanged: the fact that focus is on the parent before ArrowRight, the sub-menu's bounded wait and its X0, Escape, and O3s. The test judges what it judged.

**A static check, `pressesInARow`** (`tests/unit/sr-static.test.ts`), finds a `keyboard.press` on the code line straight after another. It runs over `dropdown-menu.sr.ts`. Run over all of `tests/sr/`, it also finds toast S6 (F8, then Tab) and pagination P3 (six Enters, then Enter). Those are not this change's. They are noted below for the design lead.

## The check

- `sr-static.test.ts`, "022al": `dropdown-menu.sr.ts` has no key pressed straight after another; fixtures show the check sees two presses, two presses with a comment between, and lets a wait or a typed string before a press through.
- A throwaway probe (not committed): the test with its first ArrowUp swallowed in the page, standing in for a lost key, run dry in Chromium. Before the fix it fails on the sub-menu, as run 10 did. After it, it fails at the ArrowUp, naming it.
- The dry speech run of the dropdown file, in all three browsers.

## Landing notes

Run in this worktree on `52b6f41` with `022ai` and `022aj`, macOS, Playwright 1.64.1, `SR_DRY=1 E2E_PREBUILT=1 E2E_PORT=4291`.

**Failing first (EXECUTED).**

- `sr-static.test.ts`: 1 of 7 failed, `["dropdown-menu.sr.ts:81"]`. Run first over all of `tests/sr/`, it also gave `toast.sr.ts:144` and `pagination.sr.ts:79`, so it was narrowed to the dropdown's file.
- The probe on the old test: failed in 11.0 s with "the sub-menu did not open within 10 s of ArrowRight; focus before it was on div[data-slot="dropdown-menu-item"] "Sign out", and after the wait on div[data-slot="dropdown-menu-item"] "Sign out"". That is run 10's X0, word for word.

**After (EXECUTED).**

- The probe on the new test: failed in 10.7 s with "the parent item "Invite users", focused after ArrowUp, was not visible within 10 s; focus was on div[data-slot="dropdown-menu-item"] "Sign out"". The probe was removed.
- `sr-static.test.ts`: 7 of 7.
- The dropdown file, dry, `webkit`, `chromium` and `firefox`: 9 of 9.

**What the next push run must show.** "Escape in the sub-menu" under each pair:

- a pass, with the windows `parent`, `sub-menu` and `escape` recorded, in VO chr and VO wk;
- if it fails at End's or ArrowUp's wait, the X0 names that key and where focus was: the key did not move focus even with time to settle, which is the next memo's to weigh;
- if both waits pass and the sub-menu still does not open, with focus "before it" on "Sign out", focus was moved back after ArrowUp. That would point at VoiceOver moving focus to its own cursor, not at the keys' timing.

**For the design lead.** Toast S6's F8-then-Tab and pagination P3's Enters are the same shape. S6 is flaky under VO wk (memo row 17); P3 fails or is flaky under both VoiceOver pairs (rows 12 and 13), though its windows show a lost name, not a lost key (memo §4.6). Each could take the same waits as a small change of its own.

**The scorecard:** no row moves (a test change).

**The change review** ([`../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md`](../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md)): land. Its Lows stand as notes, for `022at`: `pressesInARow` only proves two presses are not on adjacent lines, so it misses loops, two presses on one line and `locator.press` (finding 3); the new waits read `:focus` where the suite reads `document.activeElement`, an inferred risk of a misnamed failure under a reader (finding 4). `022at` widens the check and fixes both. Landed by cherry-pick without `022aj`, which its review held (finding 1, High).
