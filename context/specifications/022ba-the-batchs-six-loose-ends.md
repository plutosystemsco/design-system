# 022ba — The batch's six loose ends

- **Status:** landed 2026-12-05, after its change review (lands). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes the speech harness (`tests/sr/sr.ts`, `tests/sr/record.ts`, one fixture in `tests/sr/fixtures.ts`), the static key scanner (`tests/unit/sr-static.test.ts`), their unit tests, and one sentence of `022az`'s landing notes. No item, speech test's judgement or workflow changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022at`, `022av`, `022ay`, `022az`.
- **Found by:** [the change review of `022at` to `022az`](../reviews/022at-022av-022ay-022az-pr-2026-12-05.md), findings 1 to 6, all Low. The roadmap's `022ba` row.

## The defect

1. **`022at`'s two rulings are wider than their cases, and the scanner misses four forms** (finding 1, EXECUTED by the reviewer). A `focus()` between two keys started a new sequence even when nothing judged the first key's effect. Text entry was let through before any key, though typing opens a combobox's list. `type("x\n")` was read as text, not as Enter. Keys in `forEach` or `map` callbacks, and in a `for await` loop, were not read as a loop. A `:focus` selector held in a variable was not seen. None is in `tests/sr/` today.
2. **A focus read is bounded only while Playwright finds the element** (finding 2, READ by the reviewer in `playwright-core`). The evaluation itself has no deadline, so a page whose main thread hangs stalls `focusArrives()` until the test's 5-minute timeout, and no X0 names the key. The same holds for the read of where focus was.
3. **`022av` R1: a pid file can name a reused pid** (finding 3). `startRecording` returns after an ffmpeg that exited before its first frame, `pid` still set. If the pid is reused at once, `ps` gives the new process's line, and the pid file holds it.
4. **`022av` R2 and R3: each sum leaves out a part** (finding 4). The slot's sum counted one `ps` read; a start with one leftover reads two. The shard's budget was written before the keep, so the keep was never counted.
5. **`022ay`'s 120 s leaves out guidepup's `waitForNotRunning` and `activate`** (finding 5). A retry whose first try times out at osascript and whose second starts slowly can need more than 120 s.
6. **`022az`'s notes give the base's count** (finding 6): 90 specifications, not 94.

## The fix

1. **The scanner** (`pressesInARow`, `keyCalls`, `focusSelectors`):
   - A `focus()` starts a new sequence only when the key before it was sent inside a window (`sr.after(…)`), whose rule judges its effect. The error summary's link loop, the case it was made for, still passes.
   - Text entry needs no wait before `Enter` or before more text entry; any other key after text waits. The cases: the composer and the marker (text, then Enter) and the search field (text, then more text, S2 and S4). _Builder's ruling:_ more text is kept with Enter, not flagged as the review's fix text says, because it is S2's and S4's case, the ruling's own; its characters go where the first text went, and focus stays in a field that opens a list. `type("de"); press("ArrowDown")` is flagged.
   - Text holding a newline, a return or a tab (escaped or literal) is a key.
   - `for await (…)` is a loop.
   - A key inside a `forEach`, `map` or `flatMap` callback is flagged, waits or not: the callbacks are not awaited in turn, so no wait inside orders one item's key after the last one's effect.
   - A variable bound to a string that names `:focus` is seen where a selector call uses it.
   - The comment names what is still not seen (a key in a helper, another array method's callback, a selector built at run time) and the two false alarms, which fail safe (`toBeFocused()` is not a wait; tests indented in a `describe` are one sequence).
   - One `022at` fixture changes with the ruling: its "a `focus()` starts afresh" case now sends the first key inside a window.
2. **The focus read** (`tests/sr/sr.ts`): each read in `pollFocus` is raced against what is left of the bound, and the read of where focus was against `WHERE_MS` (2 s). A hung page ends the wait at its bound, then X0 says "focus was on (the page did not answer)".
3. **R1** (`tests/sr/record.ts`): `pidRecord()` writes a pid file only while ffmpeg runs (`Recording.exited()`, new) and only for a command line that names this attempt's clip. Not "after the first frame": an ffmpeg late to its first frame still runs, and a later start must be able to kill it.
4. **R2 and R3:** the keep's time joins the shard's once the keep is done, so the budget counts it (it weighs on the next attempt's decision). The slot's comment and test count two `ps` reads (one leftover and the start's own): 60 s; each further leftover adds 5 s, so six fit in 90 s. The budget's headroom sum takes the same attempt, with the keep: 60 s, and 180 + 60 s fits the 11.7 minutes.
5. **The start retry's bound** (`tests/sr/sr.ts`, `tests/sr/fixtures.ts`). Each step at its bound (READ, guidepup 0.40.0's `lib/`):

   | Step | Bound |
   |---|---|
   | `pgrep`, when nothing runs (`isRunning`) | 2 s |
   | `waitForNotRunning` | 30 s |
   | osascript's request (`requestStart`) | 5 s |
   | `waitForReady` | 30 s |
   | the pause | 0.5 s |
   | `activate`: three tries, each osascript's 5 s and its 1 s grace, then 0.5 s | 19.5 s |
   | `waitForRunning` | 30 s |

   A slow try is 117 s. A try that times out at osascript is 37 s. `start()` first stops any VoiceOver: 32 s. So a retry whose first try times out and whose second is slow needs 32 + 37 + 117 = **186 s**, and `START_RETRY_MS` is **190 s**. A retry whose first try fails late, or that must first quit a VoiceOver the timed-out request started, can need more, and is failed, naming both errors.

   **The 5-minute timeout.** The first start seen took 12.1 s (`022aw`'s memo); with the 5 s pause and 190 s, the first window comes by 207.1 s. The slowest first start that still matches (32 + 117 + 37 = 186 s) would not leave room for the full bound (381 s). So the bound is cut to the test's deadline less `START_RESERVE_MS` (15 s): the fixture passes `began + info.timeout − 15 s`, and the retry gets at most what is left (94 s in that worst case). Its failure is then named before the timeout, never cut off by it.
6. **`022az`'s notes:** "reads 94 specifications (90 before these four) and 109 reviews", with a note that `022ba` corrected it.

**What it cannot hide.** Every wait stays bounded, and none is added to a speech test. The scanner is stricter, and the folder still passes. A hung page fails sooner, by name. The pid file is written in fewer cases, never more. The budget counts more, so the breaker trips sooner, never later; it cannot change a verdict. The retry's longer bound lets a slow start that works go on, still only for guidepup's own osascript timeout; a retry that fails is named before the test's timeout.

## The check

- `sr-static.test.ts`, "022ba": a `focus()` after a key outside a window is flagged, inside one not, and a loop's body likewise; text then ArrowDown or Tab flagged, text then Enter or text not; text with `\n` or `\t` is a key; `for await` is a loop; a key in a `forEach`, `map` or `flatMap` callback is flagged, with a wait or without; a `:focus` selector in a variable is seen where used, `:focus-visible` and an unused part's name are not. The folder checks (every key, no `:focus`) still pass.
- `sr-harness.test.ts`: "022ba: a read that never answers ends at the bound…": a locator and a page whose evaluations never settle, with a 0.2 s bound, end within 3.2 s with the X0 named; the start bounds, from guidepup's steps, as above; the retry's bound cut to a deadline 0.4 s away; the fixture passes the deadline.
- `sr-record.test.ts`: `pidRecord()` with a running and an exited recording, a line without the clip, and no line; an ffmpeg that exits at once leaves no pid file; the shard's time counts a 0.6 s keep; the slot and budget sums.

## Landing notes

Built in a lane-E worktree on `022bc` (`release/0.13.0` at `b16e3a0`, then `022bc`), macOS, Bun 1.4.4, Playwright 1.64.1.

**Failing first (EXECUTED).** Each check was written before its fix:

- The scanner's six new tests: 6 of 6 failed on the old scanner (27 tests in the file, 21 passed).
- The focus read: "a read that never answers…" failed, `Received: "hung"`, after the 4 s guard.
- The start bound: 3 failed: the bounds (`Expected: 190000, Received: 120000`), the deadline (the retry hung to the test's 5 s; `deadline` was not read), and the fixture's deadline.
- R1: `pidRecord()` with the old rule (`pid` and a line) failed: an exited recording still gave a record. The exit-at-once test passed before and after: on this machine the pid was not reused, as the review expected.
- R2: "the shard's recording time counts the keep" failed, `Expected: >= 600, Received: 116`.
- R3 and the `022az` count are statements, not behaviour: the sums held before, and only their wording was short. Their checks are the corrected sums (60 s; six leftovers fit, eight do not) and the corrected sentence.

**After (EXECUTED).** `sr-static.test.ts`, `sr-harness.test.ts` and `sr-record.test.ts`: 142 of 142. The full gate is in `022be`'s landing notes, run once on the three changes.

**What the next push run must show.** Nothing new on a run where nothing hangs and VoiceOver starts. A start retried after a slow first try now goes on past 120 s, up to 190 s or the test's deadline less 15 s, whichever is first. A breaker line's cost now includes the keeps.

**The scorecard:** no row moves (a harness and test change). `bun scripts/bench/kuiper.ts` on this tree reads 96 specifications and 110 reviews.

**The change review** ([`../reviews/022ba-022bc-022be-pr-2026-12-05.md`](../reviews/022ba-022bc-022be-pr-2026-12-05.md)): lands. Its three Lows go to `022bh`. Landed by cherry-pick, without `022be`, which its review held.
