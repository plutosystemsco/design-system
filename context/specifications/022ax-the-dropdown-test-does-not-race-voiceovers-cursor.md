# 022ax — The dropdown test does not race VoiceOver's cursor

- **Status:** landed 2026-12-05, after its change review. Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes how one test, the dropdown menu's "Escape in the sub-menu", reaches the item its rule is about, and adds a static check. No item changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022al` (the waits it replaces), `022x` (a) (the facts before ArrowRight and the sub-menu's bounded wait), `022aa` (`appears()`).
- **Found by:** [the first `019f` probe run](../research/2026-12-05-the-019f-probe-run.md), cited as *the memo*: §6.2, §6.3, §8 item 2. The roadmap's `022ax` row.

Terms. _VO chr_ is VoiceOver with Chromium, _VO wk_ VoiceOver with WebKit. The _parent item_ is the sub-menu's trigger, "Invite users". VoiceOver's _cursor_ is the item VoiceOver is on, which its item text names.

## The defect

**What failed (READ, the memo §6.3 and its `runs.txt`).** In push run 12, all six attempts under VO chr and VO wk failed at `dropdown-menu.sr.ts:72`: "the sub-menu did not open within 10 s of ArrowRight; focus before it was on … "Sign out"". The test passed under both pairs in run 11. NVDA passed it in both browsers in run 12.

**Which step (READ, the memo §6.3).** Each attempt's `faults.json` holds that one X0, so both of `022al`'s waits passed: End focused "Sign out", then ArrowUp focused "Invite users". By ArrowRight, focus was back on "Sign out". In the "parent" window VoiceOver's item text was "Sign out menu item" in all six. Under VO wk it had even said "Invite users collapsed submenu (7 of 9)". So VoiceOver's cursor stayed on "Sign out", where End had put it, and focus followed it back. Whether VoiceOver moves focus to its cursor, or the pointer follows the cursor and the menu focuses the item under it, is not READ (the memo §6.3 and §9).

**Not the item (READ and INFERRED).** Focus went back only to where VoiceOver's cursor was. With no reader, the same keys pass: the browser suite's `022a` test, in every shard, and this test's dry run. NVDA, which has no cursor of its own that moves focus, passes. If the pointer is the mechanism, the menu is doing what a menu does when a pointer rests on an item. So this is the suite's class, not lane I's.

**Why the test's way in matters.** O3s is about Escape in the sub-menu: the parent item is spoken and has focus. How focus reaches the parent is set-up. Walking there by End, then ArrowUp, moves focus twice in quick succession, and the first move takes VoiceOver's cursor to a sibling. A person does not race the reader as a script does.

## The fix

All in `tests/sr/dropdown-menu.sr.ts`. Nothing in `src/` or `static/` changes.

1. In the "parent" window, the test focuses the parent item directly, `parent(page).focus()`, as it focuses the trigger two windows before. Focus moves once, from the first item, where the open window left VoiceOver, to the parent. No key takes VoiceOver's cursor to a sibling first.
2. It then waits, bounded by `appears()` (10 s), for the parent item to hold focus. A focus that never arrives is an X0 naming where focus was, judged once the window is recorded (`022aa`).
3. Everything after is unchanged: the fact that focus is on the parent before ArrowRight (read from `document.activeElement`), the sub-menu's bounded wait and its X0, Escape, and O3s. The test judges what it judged.
4. End, ArrowUp, the "Sign out" constant and `022al`'s two waits go. `022al`'s static check, no key pressed straight after another, still holds for the file.

## The check

- `tests/unit/sr-static.test.ts`, "022ax": `keysBefore()` lists the keys a test's body presses before its first press of a given key. For "Escape in the sub-menu", none is pressed before ArrowRight, and the body focuses `parent(page)`, the sub-trigger by its slot and text. Its fixtures show it sees End and ArrowUp before ArrowRight, none before the first key, another test's keys apart, and a missing title.
- The dry speech run of the dropdown file, in Chromium, WebKit and Firefox.
- No reader runs on this machine, so what VoiceOver does is the next push run's to show.

## Landing notes

Run in this worktree on `6092f6e` (`022aw`), macOS, Bun 1.4.4, Playwright 1.64.1, `SR_DRY=1 E2E_PREBUILT=1 E2E_PORT=4317`.

**Failing first (EXECUTED).** With the check written and the test unchanged, `sr-static.test.ts` failed 1 of 9: `keysBefore` gave `["End", "ArrowUp"]` for the test, where `[]` was expected.

**After (EXECUTED).**

- `sr-static.test.ts`: 9 of 9.
- The dropdown file, dry: Chromium 3 of 3, WebKit 3 of 3, Firefox 3 of 3. A dry run asserts the DOM facts, so the parent was focused, the sub-menu opened from it, and Escape left focus on it.

**The gate (EXECUTED).** `bun run check`: 2454 files, 0 errors. `bun run lint`: clean. `bun test ./tests/unit`: 2246 pass, 0 fail. `bun scripts/site/release-check.ts --before-ci`: exit 0. The dry speech run, `SR_DRY=1 bun run test:sr` on a prebuilt site: Chromium 87 of 87 (1.0 min), WebKit 87 of 87 (1.3 min).

**What the next push run must show.** "Escape in the sub-menu" under VO chr and VO wk:

- a pass, with the windows `parent`, `sub-menu` and `escape` recorded, and VoiceOver's item text after `parent` naming "Invite users";
- if it fails at the parent's wait, the X0 names where focus was: focus did not arrive, which no run has shown;
- if it fails at the sub-menu with focus "before it" on "Profile", VoiceOver's cursor took focus back to the item it was on before the move, even after one move. The next step is then to move VoiceOver's cursor to focus (its "move VoiceOver cursor to keyboard focus" command) before ArrowRight, and the item text after `parent` says which;
- NVDA, both browsers: still a pass.

**The scorecard:** no row moves (a test change).

**The change review** ([`../reviews/022aw-022ax-pr-2026-12-05.md`](../reviews/022aw-022ax-pr-2026-12-05.md)): land. The judged part, from ArrowRight on, is unchanged; reaching the parent by End then ArrowUp stays covered by `keyboard.spec.ts:635` in every engine. Its Lows go to `022ay`.
