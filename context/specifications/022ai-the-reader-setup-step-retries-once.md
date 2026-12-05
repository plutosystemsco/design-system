# 022ai — The reader set-up step retries once

- **Status:** landed 2026-12-04, after its change review (land). Lane E (the workflow).
- **Date:** 2026-12-04
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes the `voiceover` job's set-up step and adds one script under `scripts/ci/`. No item changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022l` (the set-up's TCC step), `022i` (the step's place after ffmpeg's hash).
- **Found by:** [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md), cited as *the memo*: §1, row 31, §8 item 2. The roadmap's `022ai` row.

Terms. An _attempt_ is one run of `guidepup setup`. _TCC_ is macOS's permission database (`022l`). A _refusal_ is guidepup's error "System Events got an error: osascript is not allowed to send keystrokes."

## The defect

**What happened (READ, the memo §1).** In run 10, `voiceover (chromium, 5)` failed in `bun run sr:setup --macos-record` after 3.4 minutes. guidepup said "Failed to enable "Do not disturb" mode", caused by the refusal (-2700). Every later step was skipped. The shard's 16 tests did not run, toasts S4, S8 and S10 among them. The step has no retry.

**What guidepup does (READ, `@guidepup/setup` 0.29.2, `lib/commands/setup/macOS/`).** `setup.js` writes the TCC rows first (`updateTccDb`). Then it sets VoiceOver's defaults, starts and stops VoiceOver (`ensureLocalPreferencesExist`), and with `--ci` runs `enableDoNotDisturb`. That step sends keystrokes through System Events to open Control Center, retried five times, 500 ms apart (`retryOnError`). After the fifth refusal the process exits 1.

**What the runner held (READ, run 10's job log, the TCC step `022l` added).**

- Both TCC databases held `kTCCServicePostEvent` and `kTCCServiceAccessibility` rows, allowed (`auth_value` 2), for `/usr/bin/osascript`, `/bin/bash` and the runner's agent, `/opt/hca/hosted-compute-agent`. Their `last_modified` is 02:22:14 UTC, the second the set-up step began: guidepup's own write.
- TCC's log, in the same minutes, has the system daemon say "Database failed to open during _doEval" on request after request, and other clients say "user tccd unavailable".
- **INFERRED:** the permission was written and present when it was refused. TCC did not read it. That fits a refusal that can pass by a later attempt, more than `022l`'s reading of run 3 ("the runner lacked a permission"), which had no TCC rows to read. It is not proven: the TCC step runs only on failure, so no passing set-up's log can be compared.
- **READ, every other set-up in run 10, run 9 and the landing run:** 29 passed, in 24 to 42 s. One was refused, in 205 s.

## The fix

1. **A wrapper, `scripts/ci/sr-setup.ts`.** The `voiceover` job's set-up step runs `bun scripts/ci/sr-setup.ts --macos-record`. It runs `bun run sr:setup --macos-record`, so the set-up stays defined once, in `package.json`. Each attempt's output streams to the log as it comes, and is kept.
2. **One retry, for the refusal alone.** If the first attempt exits non-zero **and** its output holds the refusal's sentence whole, the wrapper prints a `[sr:setup]` line naming it, and runs the set-up once more. Any other failure fails the step at once, with its own code. A second attempt's code is the step's, whatever it is. There is no third.
3. **The evidence is kept.** The first attempt's output stays in the log, above the `[sr:setup]` line and the second attempt's. A last `[sr:setup]` line names the second attempt's outcome. A retry writes `retried=true` to the step's outputs (`id: setup`). `022l`'s TCC step now runs `if: failure() || steps.setup.outputs.retried == 'true'`, so the first refusal's TCC rows and log are printed even when the retry passes. `--macos-record` writes a second recording, named by its own time; both are uploaded.
4. **Bounded.** Two attempts at most. The step has `timeout-minutes: 10`: a pass takes about 30 s and a refusal about 3.5 minutes. A recovered refusal adds about 3.5 minutes to a shard. Run 10's longest VoiceOver job was 29.6 minutes, inside the job's 45.

**What it cannot hide.** The set-up configures the runner. It holds no Kuiper code, and no test has run when it retries. A refusal that persists still fails the job, so `022l`'s recovery, "Re-run failed jobs" on a fresh runner, still applies.

NVDA's set-up is unchanged: on Windows `guidepup setup` does nothing (`lib/commands/setup/index.js`, `case "win32"`). Nothing in `src/`, `static/` or `tests/sr/` changes.

## The check

- `tests/unit/sr-setup.test.ts` (new) drives `setUp` with scripted attempts. Run 10's output is the refusal; a pass, and four near misses (another AppleScript error, a manual-interaction error, assistive access, the sentence cut short), are not. A pass runs once. The refusal then a pass runs twice and passes, naming attempt 1. The refusal twice runs twice and fails with the second's code. Another error runs once. One real attempt, a `bun -e` child, keeps both streams and its code.
- `tests/unit/workflow.test.ts`: voiceover has one set-up step, `bun scripts/ci/sr-setup.ts --macos-record`, `id: setup`, `timeout-minutes: 10`; the TCC step follows it with the new `if`; NVDA's step is still `bun run sr:setup`; `package.json`'s `sr:setup` is still `guidepup setup --ci`. `022i`'s order (fetch, hash, set-up) and `022y`'s place (after the TCC step) are read against the new step.

## Landing notes

Run in this worktree on `52b6f41`, macOS, Bun 1.4.4.

**Failing first (EXECUTED).** With the tests written and the workflow unchanged: `sr-setup.test.ts` could not load (`Cannot find module '../../scripts/ci/sr-setup.ts'`); `workflow.test.ts` failed 3 tests, `022i`'s order, `022l`'s TCC step and the new `022ai` test, each finding no wrapper step.

**After (EXECUTED).** `sr-setup.test.ts` 11 of 11, `workflow.test.ts` and `release-check.test.ts` 46 of 46. The wrapper was never run against guidepup here: on this machine it would write the TCC database.

**What the next push run must show.** In each `voiceover` job's log:

- the set-up step's command is `bun scripts/ci/sr-setup.ts --macos-record`, and a normal set-up prints guidepup's output and no `[sr:setup]` line, in about 30 s;
- if a runner refuses the keystrokes: guidepup's first error, then `[sr:setup] attempt 1 of 2 exited 1: "System Events got an error: osascript is not allowed to send keystrokes." Retrying once; its output is above.`, then the second attempt and its `[sr:setup] attempt 2 of 2 …` line; the TCC step runs even if the retry passed; the artifact holds two set-up recordings;
- whether the retry recovered is the memo's figure to record. A run in which a retry is refused again, with TCC's rows present, says the refusal outlasts minutes, and `022l`'s re-run on a fresh runner stays the only recovery.

**The scorecard:** no row moves (a workflow change).

**The change review** ([`../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md`](../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md)): land. Its Lows stand as notes: after a recovered retry, the TCC step prints the rows as the second attempt left them, not the first refusal's (finding 5); `process.exit` can cut the tail of a large output, and guidepup's few KB is safe (finding 6). Landed by cherry-pick without `022aj`, which its review held (finding 1, High).
