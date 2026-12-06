# 022bl — The spinner's status is said when it appears

- **Status:** built 2026-12-05; its change review and its visual review land it; the visual review's minor 2 and the change review's Low 4 answered 2026-12-05 (below). Lane I.
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item and its page). Its research is the memo below; no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022ac` (lane I's build before it); `022au` (the two-frame schedule it borrows, measured there); `022bc` (the spinner's speech test, which writes a changed label).
- **Stands on:** [the `022be` probe run](../research/2026-12-05-the-022be-probe-run.md), cited as *the probe memo* (§4, §5, §6 item 2); [page-states' loading status on a client-side navigation](../research/2026-12-04-page-states-status-on-client-navigation.md) (§3 A: one frame is not enough). The roadmap's `022bl` row and the design lead's ruling (roadmap §6 Q12): the item's own path is Kuiper's fault, in every pair.

Terms. A _labelled spinner_ is `Spinner` given `label`: it stands alone, and its label is said from a `role="status"` region. A _rendered frame_ is one pass of the browser's rendering steps, with which the accessibility tree is updated.

## The defect

`Spinner` renders its status region and its label together, inside `{#if label}`. So a labelled spinner that appears, as an app shows one when loading starts, enters the page with its text already in it, in one insertion. No pair says it: 0 of 20 runs, NVDA with Chrome and Firefox and VoiceOver with Chrome and WebKit (EXECUTED, *the probe memo* §4). A changed label, in a region already present, is said in every pair, 20 of 20. A live region must be in the page before its text changes; `Status`'s own comment says so, and the spinner's page says the label is "announced when the spinner is inserted", which is not true today.

## The fix

In `src/lib/registry/ui/spinner/spinner.svelte` alone, as `022au` did for page-states' loading view.

1. The labelled spinner's region renders empty. An effect, run when the region enters the page, writes the label from a second `requestAnimationFrame` nested in a first: the second runs after a rendered frame, so the tree first sees the region empty. One frame is not enough (*the page-states memo* §3 A). The pending frame is cancelled, and the gate shut again, when the region leaves the page, so a spinner shown again waits again.
2. Once written, the label follows the prop: a changed label is a change in a region already present.
3. **No interface change.** No prop, slot, export or class changes. On the server the region is empty; the label follows two frames after hydration, so a spinner present at load is said once the page is live. Unlabelled, the spinner is unchanged.
4. **The page.** A third example, "Appears with its label": a button shows a labelled spinner and hides it again, the item's own path, which its speech test uses. The Accessibility line says the region is in the page empty and takes its label two frames later, so it is said when the spinner appears.
5. **The changelog's `spinner` bullet** says what changes, and that a test of an app's own that reads the label right after showing a spinner waits for it.

## The check

1. **Browser,** `tests/e2e/primitives.spec.ts`, spinner SP1, every engine: on the new example, a frame counter and a `MutationObserver` are laid, then "Load builds" is pressed. The region is first seen empty; at least two frames begin between its insertion and "Loading builds", so the first of them rendered it empty (a frame begins only once the one before it has rendered); stopped and shown again, it waits again. Seen failing first on the item as it is: the region is first seen holding its label.
2. **Mutations,** run once and restored: one frame in place of two, and no gate; each fails SP1.
3. **Speech,** `tests/sr/spinner.sr.ts`, a second test: the button is focused outside any window, and the window's action presses it, so the labelled spinner is inserted, as an app inserts it. L1 and L2 judge "Loading builds": said whole after the press, and not before. Two DOM facts, which a dry run asserts: the region is in the page after the press, and it holds the label. The first test, `022bc`'s changed label, is unchanged.
4. **The next push run:** the new test passes in all four pairs, where the probe heard the inserted spinner in none.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `022ac` (`c05b1d1`), in the same worktree. Runs used `E2E_PREBUILT=1` on a port of their own, and a rebuild after each source change.

### Seen failing first (EXECUTED)

- **SP1 on the base item,** with the new example in place: 3 of 3 failed (`chromium-light`, `firefox-light`, `webkit-light`), on "the region is first seen empty": received "Loading builds".
- **The speech test** cannot fail in a dry run: a dry run hears nothing, and its two facts (no labelled spinner before the press; the region there and labelled after) hold on the base item too. Its failing first is the probe's: the same insertion, said by no pair in 20 runs (*the probe memo* §4).

### The counter (a ruling of the build)

SP1 first counted rendered frames as `022au`'s test 18a does, by a task posted from each animation frame. On the fixed item it failed in Chromium about half the time (14 of 30 at worst), reading 0 frames between insertion and label. Its log showed the counter held at 2 or 3 for the whole test: in headless Chromium, frames ran back to back after the click, and the posted tasks waited behind them. So the test counts frames as they begin, from the animation-frame callback itself, and asks for two. A frame begins only after the one before it has rendered, so two beginnings mean a whole frame rendered the region empty. The item is unchanged by this; the mutations below separate it.

### Proven by mutation (EXECUTED, a rebuild each, then restored)

- **One frame** (`ready` set in the first animation frame): SP1 failed 9 of 9 (three engines, three repeats), on "frames begun between the region's insertion and its label": received 1.
- **No gate** (`{label}` in place of `{ready ? label : ""}`): SP1 failed 3 of 3, on "the region is first seen empty".

### After the fix (EXECUTED)

- SP1, all six projects, ten repeats: 60 of 60.
- The tests whose titles name the spinner or an infinite animation, all six projects: 69 passed, 3 skipped (their own engine skips).
- Dry speech (`SR_DRY=1`), `spinner.sr.ts` (both tests) and `status.sr.ts`, `chromium` and `webkit`: 6 of 6.
- `sr-static.test.ts`: `022bc`'s check now reads the file up to the second test, the first test and its constants, as it did the whole file before; a `022bl` block holds the second test to its page, its window (Enter, no label written) and its rules. 29 of 29.
- The full unit suite: 2,477 passed; the 7 that failed were 5 s timeouts of the thumbnails file under the cost run's load (passed with `--timeout 30000`) and the 022bl block before the change above.
- **Ledgers:** `static/r/` and `static/v0.13.0/r/`: `spinner.json` alone changed. `bun run cost --sizes-only`: `spinner` JS 5,631 → 5,732 B (brotli 5,039 → 5,119), CSS unchanged. `bun scripts/site/thumbnails.ts --hash-only` rewrote every hash (the site's toaster imports `spinner`); no picture changed: the spinner's first example is `variants`.
- **The look** (EXECUTED, Chromium, full pages, 1440 and 390, light and dark, the base build `e1a86b0` against this one): the spinner page gains its third example and one longer Accessibility line (1440: 4,127 → 4,520 px; 390: 5,152 → 5,572). The progress page, whose do-unknown example holds a labelled spinner, differs only in the footer's commit hash. The pairs are in [`../reviews/022bl-the-spinners-status-is-said-when-it-appears-visual-2026-12-05/`](../reviews/022bl-the-spinners-status-is-said-when-it-appears-visual-2026-12-05/).
- **The scorecard:** no row moves on this alone; row 3 (h) moves with the speech evidence.

### What the next push run must show

- The new speech test, "a labelled spinner that appears speaks its label, and not before", passes in all four pairs, where the probe's insertion was said in none.
- `022bc`'s test (a changed label) still passes in every pair.

### After the reviews (2026-12-05)

The change review ([`../reviews/022ac-022bl-022bk-028b-028c-028d-pr-2026-12-05.md`](../reviews/022ac-022bl-022bk-028b-028c-028d-pr-2026-12-05.md)) and the visual review ([`../reviews/022ac-022bl-028b-028c-028d-visual-2026-12-05.md`](../reviews/022ac-022bl-028b-028c-028d-visual-2026-12-05.md)) land this.

- **Visual minor 2, fixed** (the coordinator's ask). "Stop" is disabled until loading starts, and "Load builds" is unavailable while it runs. "Load builds" takes `aria-disabled`, not `disabled`, so the focus the speech test puts on it stays there when it is pressed: a focused button that becomes `disabled` loses focus, and a reader would speak the move. "Stop" hands focus back to "Load builds" before it is disabled. The spinner's wrapper drops its unused `gap-2`. SP1 now also checks the two states, the focus kept, and the focus handed back: all six projects, three repeats, 18 of 18. The dry speech test, `chromium` and `webkit`: 4 of 4. A pressed-state shot is in the visual folder, `pressed/` (1440 and 390, light and dark), and `after/` is re-shot.
- **Low 4, a note:** `022au`'s test 18a keeps the counter that missed frames here in headless Chromium. 18a may move to SP1's counter, frames counted as they begin; one test, one rule.
