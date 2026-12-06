# Review of 022af — A reader's own fault is ledgered

- **Date:** 2026-12-06
- **Status:** in review; land with fixes (1 High, 2 Medium, 5 Low). Finding 1 is fixed before landing. Findings 2 and 3 are fixed before landing too, or at the latest before `022bj`'s first reader line.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `git diff 6585883..HEAD` on `worktree-agent-af16bcb94f1ec4c5c` (`05aac5d`, `f22138c`, `153e1c6`, `3387fb8`, `67c0399`), on `release/0.13.0` at `6585883`. Read with [the specification](../specifications/022af-a-readers-own-fault-is-ledgered.md), whole: its decisions, the amendment of 2026-12-05, the Review and Re-check responses, its Landing notes and the design lead's two rulings in `67c0399`. Also read: [its spec review and re-check](./022af-a-readers-own-fault-is-ledgered-spec-2026-12-04.md), `tests/sr/rules.ts` (every rule that returns a fault about one text), guidepup's NVDA `start.js` (how NVDA is spawned), and `matrix.yml`'s `checks`, `nvda` and `report` jobs.
- **Re-ran:** macOS, Bun 1.4.4, Playwright 1.64.1, a machine shared with other builds (load average 65 to 140 on 10 cores).
  - `bun run check` → 2,501 files, 0 errors, 0 warnings, exit 0. `bun run lint` → clean, exit 0.
  - `bun run test:unit` → **2,646 pass, 4 fail** of 2,650, 84 files, exit 1. All four are `thumbnails.test.ts`'s "the photographed page is in the hash", each timed out at bun's 5 s. `bun test tests/unit/thumbnails.test.ts --timeout 30000` → 15 pass, 0 fail.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, with the new skip line.
  - The full release check with a scratch reader line (NVDA with Chromium, `reviewBy` 2026-12-05, a day past) → exit 1. It refused the six `022f` Kuiper lines ("Kuiper's own faults block the tag (022 Q3, as 022af amends it)"), and the reader line: "the qualifying run's ledgered.json could not be read, since no run qualified … It never passes on missing evidence (022af decision 10). The remedy: a green push run of HEAD: push, or re-run all jobs of the last run; the owner's." With the same line, `--before-ci` printed decision 10's warning, "past its review date, 2026-12-05", and exited 0. The line was removed.
  - `SR_DRY=1 bun run test:sr --project=chromium --project=webkit` → **180 passed**, exit 0. All 180 carry `versions`: `{"reader":"unknown","browser":"156.0.8078.4","os":"26.5.2"}` in Chromium and `{"reader":"unknown","browser":"27.2","os":"26.5.2"}` in WebKit. `bun scripts/ci/judged-texts.ts` on that run's JSON report rewrote `judged.json` with 66 texts, and `git status` showed no diff.
  - Under Node, `bunx playwright test --config playwright.sr.config.ts --list` → 270 tests in 32 files. With `MUTATE=true`, also 270 in 32.
  - Criterion 11, my own scratch test and fake reader (below) → five real Playwright runs.
  - Two mutations of a guard (below). Everything was restored, and `git status` was clean before this review was written.
  - The smoke suite was not run, as briefed. The diff touches no `src/`, Vite config, registry or token script, which the dev loop's watch reads.

## Criterion 11, repeated

My scratch file was `tests/sr/zz-review-022af.sr.ts`. It extended `fixtures.ts`'s `test`, and replaced `screenReader` with a scripted fake: each `capture()` pushes the next scripted phrase into a spoken-phrase log. The run used `SR_READER=nvda` and `--project=chromium`. It was not a dry run, so the rules judged. The body opened two windows, `first` and `second`. It judged `L3(first, "Name is required")`, then `L1(second, "Saved")`. A scratch reader line held `L3` on "Name is required". Every run carried `ledger`, `ledger-reader` ("nvda; review by 2026-12-05") and `versions`.

- **Faults only as the line says** (first "Name is required. Name is required", second "Saved") → **expected**, exit 0. The one error was "a reader's own fault, held to the test's end (022af)". The last `faults.json` held one L3, `call: 1`, `held: true`.
- **The same, plus an unheld fault in the later window** (second "Something else") → **unexpected**, exit 1. The second window ran and was judged. Its L1 (`call: 2`, not held) threw at once. `ledger-mismatch` read: "the reader line does not hold a fault: L1 ("Saved" was not spoken whole)". So criterion 11's guard holds: an unheld fault in a held test still fails.
- **No fault** (first "Name is required") → **unexpected**, "expected to fail, but passed", exit 1.
- **No speech at all.** My first fake logged nothing. L3 then returned only its follow-on X0, with no held L1 beside it → **unexpected**. The `ledger-mismatch` read "does not hold a fault: X0 (L3: L1 does not hold)". A follow-on X0 alone is never held.
- **`MUTATE=true`**, with a scratch set `zzreview` whose `held` named the cell → **skipped**, "held by a reader line; unprovable here (022af)", exit 0. Then I removed the scratch reader line and ran the same command again. The cell was **still skipped**, exit 0. See finding 3.
- **A focus fault under a line that names O3** (one more run, for finding 1). I added `{ rule: "O3", says: "Name is required" }` to the line. The body judged `O3(["Name is required"], "Name is required", false)`, where the name is spoken and focus did not return → **expected**, exit 0. The last `faults.json` held `{ "rule": "O3", "message": "focus is not on the trigger \"Name is required\"", "held": true }`.

## Mutations of a guard

- **The matcher's error check** (`tests/ledger.ts`, `readerMismatch`: `bad` forced to `undefined`, so any error beside held faults passes) → `ledger-reader.test.ts` failed: "a crash error beside held faults is a mismatch". 11 pass, 1 fail. Restored.
- **The matcher's `held` check** (`tests/ledger.ts:341`, `!f.held ||` removed) → `ledger-reader`, `fault-ledger`, `sr-harness`, `report` and `release-check` tests: **168 pass, 0 fail**. Nothing fails. See finding 4. Restored.

## Acceptance criteria against evidence

1. **The line's shape** — met: EXECUTED. `fault-ledger.test.ts` passes in the full run. Its 24 refusal cases cover decision 2's table, and the VoiceOver probe case both ways (a frame that exists passes, a channel without one is refused). READ: `strong()` follows the amended function. One gap remains, finding 5.
2. **Kuiper lines untouched** — met: EXECUTED. The six `022f` lines pass `lineFaults`. READ: `mutationLines` is typed `KuiperLine[]`.
3. **The matcher** — met: EXECUTED. 12 of 12. Every case the criterion lists is there, including two `faults.json` attachments. One of decision 6's three conditions has no test, finding 4.
4. **Holding** — met: EXECUTED. `sr-harness.test.ts` and `sr-rules.test.ts` pass. READ: `judge()` numbers its calls, holds faults over its own call, and asserts only the unheld ones. The four follow-on X0s carry `after`.
5. **Every pair, and the mutation sets** — met in the unit tests: EXECUTED. In a real mutation run, the skip trusts `expected.held` with no unit test behind it, finding 3.
6. **The release check** — met for the criterion's cases: EXECUTED, and the scratch refusal above. `due()` never reads the entry's `outcome` or `kind`, finding 2.
7. **The summary and `ledgered.json`** — met: EXECUTED (`report.test.ts`, 10 of 10). READ: the split columns, the two headings, the three marks, and one entry per ledgered test.
8. **The annotations** — met: EXECUTED (`ledger-reader.test.ts`'s fixture case, `workflow.test.ts`'s two cases, and `versions` on 180 of 180 dry tests). The NVDA log steps are read under "CI on the runners" below.
9. **The words** — met: EXECUTED. The search finds three hits. `release-check.ts:136` is the empty-ledger message, and `release-check.test.ts:172` and `:181` name `022af` or that message. READ: the seven pointer lines in `022`, and the 13a amendment.
10. **The gates** — met: EXECUTED. Check and lint pass. Unit passes, once the four time-bound tests are re-run at 30 s. `--before-ci` exits 0, and the dry run passes 180 of 180.
11. **The holding path in a real run** — met: EXECUTED, by my own scratch test (above). The builder's four outcomes repeat. One more run shows finding 1.
12. **The first run** — not yet: the next push run's. The Landing notes say what it must show.
13. **The measure** — met: READ. The builder ran `bun scripts/bench/kuiper.ts --rev f22138c` against `--rev 6585883`, and no row moved: rows 1–14 read 38, and row 15 reads 2. I did not re-run it. The diff adds no item, page or token, so no row can move. Row 3's (h) waits for green reader jobs.

**R1 and R2, which the re-check asked the change review to read.** R1 is closed as built. A held cell a patch reaches is skipped under `MUTATE=true`, and `verdict()` skips it. EXECUTED by the scratch run; finding 3 shows its trust gap. R2 is closed as amended. NVDA's log is uploaded on a probe run. A VoiceOver probe is strong only when its channel names `.png` frames that exist, with finding 5's gap. The amendment of 2026-12-05 matches the ruling: decision 3's two paragraphs, `strong()` and criterion 1's case.

**What has landed since, and fits.** `022bf` landing 1 already set `text` on the presence faults. The build keeps those shapes. `judged-texts.ts` now reads only presence faults and X0s without `after`, so `judged.json` keeps its meaning (EXECUTED: no diff). `matrixCheck()` gains `run`, an additive field. `qualify()` is unchanged, and the shell fetches `ledgered.json` from that run id.

**CI on the runners (READ).** The `nvda` job runs on `windows-2025`, with `shell: bash` as its default. The new copy step names `shell: pwsh`, which overrides that default, and pwsh is on GitHub's Windows images. Its `Copy-Item … -ErrorAction SilentlyContinue` tolerates a missing `nvda-old.log`, and a cmdlet sets no `$LASTEXITCODE`, so the step exits 0. Guidepup spawns NVDA straight from Node, with Node's environment (`@guidepup/guidepup` `lib/windows/NVDA/start.js:19`). So NVDA's `tempfile.gettempdir()`, Node's `os.tmpdir()` in `versions.ts`, and pwsh's `$env:TEMP` all name one folder. The steps' `if` is false on a push (empty `inputs`), and on `probe: none`. The upload's name matches neither `blob-*` nor `sr-*`, so `report` never downloads it. The `voiceover` job on macOS is unchanged, and `sw_vers` runs only in the test process. Whether NVDA honours `general.loggingLevel: "IO"` from the session's `nvda.ini` is shown only by a probe run (finding 7).

## Findings, most severe first

1. **High. A reader line that names O3 or O3s also holds that rule's focus fault, which is a DOM fact and Kuiper's** (`tests/ledger.ts:169`, `heldBy`; `tests/sr/rules.ts:589` and `:610`). `heldBy` holds a non-X0 fault when its rule matches an entry and its message contains the entry's `says`, quoted. O3 returns two faults about one name: "the trigger "X" was not spoken after Escape", a reader's speech, and "focus is not on the trigger "X"", where focus went. Both quote the name, and both carry `text: X`. O3s does the same with "the parent item".
   Failure: a reader line `{ rule: "O3", says: "Actions" }`, agreed for a reader that does not speak the trigger after Escape. Later Kuiper stops returning focus to the trigger. The focus fault is held, the test fails "as its line says", and the run is green. EXECUTED in a real Playwright run (above): **expected**, exit 0. So a reader line hides a Kuiper fault, which decision 6 exists to prevent. The browser suites' keyboard tests may catch some focus regressions on their own, but not under a reader, and decision 6 promises that nothing else may pass under a reader line.
   Fix: a fault about focus or the DOM is never held. Mark O3's and O3s's focus faults (say `focus: true`, or give them their own rule ids). `heldBy` returns false for a marked fault. While there, have `heldBy` also require `sameText(fault.text, says)` where `text` is set, so a message that quotes a second text (U1's heard phrase, B1's `then`) cannot match on that other text. Add a case to criterion 3: O3's focus fault under an O3 line is a mismatch, and its speech fault is held. Amend decision 6 with a dated line saying so.

2. **Medium. The release check accepts the qualifying run's entry whatever its `outcome` and `kind`** (`scripts/site/release-check.ts:99`, `due()`). `due()` finds the entry by file, title and pair. It then reads only `versions` and `passed`.
   Failure: a reader-lined test that skips itself at run time, after the ledger fixture is set up, is recorded with `outcome: "skipped"`, `passed: 0`, its `versions` written, and no error. `mismatch()` returns null when there is no error, so the job is green. `due()` then returns no reason: EXECUTED, with an entry of outcome `"skipped"`, and with one of kind `"kuiper"` and outcome `"unexpected"`. The line is allowed at the tag with no failure in the run. The summary marks it "**did not fail as its line says**", but nothing refuses. No speech test skips at run time today, so this is latent. But decision 10 says the check "never passes on missing evidence", and a skip is no evidence.
   Fix: `due()` adds a reason when `entry.kind !== "reader"`, and when `entry.outcome` is neither `"expected"` nor (with `intermittent`) `"flaky"`: "its test did not fail as its line says in run {id} ({outcome})". Add one case to `release-check.test.ts` for each.

3. **Medium. On a mutation run, the held-cell skip trusts `expected.json`'s `held`, and nothing on that run checks it** (`tests/sr/fixtures.ts:165`, `HELD_SKIPS`; `tests/sr/mutations/derive.ts:214`, `mutationSkips`; `:289`, `verdict()`). The guard that `held` names only reader lines' cells is `mutations.test.ts`'s equality with `derive(…, readerCells(LEDGER))`. That test runs in the `checks` job, which a mutation dispatch skips (`matrix.yml`, `checks.if: !inputs.mutate`).
   Failure: a stale or hand-edited `held`, on a commit dispatched before its push run is green, skips a cell no line holds. `verdict()` then skips that cell's result too, so a patch's expected fault there is never looked for. EXECUTED: with no scratch reader line in the ledger, a scratch set whose `held` named the cell was skipped, "held by a reader line; unprovable here (022af)", exit 0. The briefed guard, "the skip cannot skip a cell no line holds", rests on a test that does not run where the skip runs.
   Fix: `mutationSkips(expected, reader, readerCells(LINES))` returns only the cells in both lists. And on a mutation run, `report.ts` exits 1, naming each cell, when `expected.held` names a cell no reader line in `LEDGER` holds. Add one case to criterion 5's tests for each.

4. **Low. Decision 6's first condition, "marked `held: true` by `Sr`", has no test** (`tests/ledger.ts:341`). With `!f.held ||` removed, the five suites that touch the matcher pass, 168 of 168. Today `held` is redundant with `heldBy`, but it is the matcher's only sign that `Sr` held the fault under the same line.
   Fix: one case in `ledger-reader.test.ts`: the named faults, which `heldBy` would hold, but without `held`, are a mismatch.

5. **Low. A VoiceOver probe's "kept frame" may sit outside the memo's folder** (`tests/ledger.ts:125`; `fault-ledger.test.ts`, `frameExists`). The frame names are joined to the memo folder unchecked. EXECUTED: for a memo with no frames, the channel `../2026-12-01-a-fixture-reader-fault/frame-0.png` counts as strong. The agreeing review reads the frames, so this is a write-in.
   Fix: a frame name is a bare file name, with no `/`, `\` or `..`. Or the resolved path must lie inside the memo's folder. Add a refused case to criterion 1.

6. **Low. `mutations.test.ts:133` asserts that every set's `held` is `[]`.** Criterion 5 asks for this "today". But the first reader line on a cell a patch reaches makes the test fail, even though its regenerated file equals its derivation.
   Fix: drop the line now, since the equality on line 132 is the guard. Or say in `022bj`'s specification that it removes the line.

7. **Low. NVDA's IO log level is shown by no run yet** (`tests/sr/fixtures.ts`, `screenReaderStartOptions`). The level's name is READ at NVDA 2026.3. Whether the session's `nvda.ini` raises the level for a portable copy started with `--config-path` (no command-line level overrides it here) will show in the first probe run's `nvda-log-*`. The design lead has already ruled that each attempt's own log is `022bq`'s.
   Fix: `022bq`'s landing notes quote one "Speaking" line from a probe run's log, before any reader line names NVDA's log as its `channel`.

8. **Low. When no run qualifies, the refusal does not name a reader line's own due reason** (`scripts/site/release-check.ts`, `ledgerCheck`). With the scratch line a day past its `reviewBy`, the full check said only that `ledgered.json` could not be read. The date reason needs no run.
   Fix: when `ledgered.json` is missing, also list each reader line past its `reviewBy` ("past its review date, {date}"), as `readerWarnings` already computes.

## Constitution checks

- §4.1 source, not a package: nothing an app installs changes.
- §4.3 tokens are the one source: no colour or size changes.
- §4.4 accessible and proven: the exception is built as amended on 2026-12-04, with evidence, a review date, and a refusal at the tag for Kuiper lines and due reader lines. Finding 1 is a hole in "a failing check fails the build, except a fault shown with evidence to be the screen reader's own". Findings 2 and 3 are evidence gaps.
- §4.5 and §4.6: no dependency and no lock change.
- §5: the checks were written first and seen failing (Landing notes). Two rulings are recorded in the Landing notes, and the 13a pointer is in `022`. This review is by an agent who wrote neither the specification nor the change.
- §6: nothing pushed or tagged by the build. The record is edited as decision 13 asks, and `030` is not edited.

## Verdict

Does not land yet: finding 1 (High: an O3 or O3s reader line holds Kuiper's focus fault) stands. It is a small fix, so this is land with fixes: once finding 1 is fixed and its case added, it lands, with no re-review beyond reading that fix. Findings 2 and 3 (Medium: the release check ignores an entry's outcome; the mutation skip trusts an unchecked `held`) are small, and go with it or before `022bj`'s first line. Findings 4 to 8 are write-ins.

## Disposition

All eight fixed by the builder on 2026-12-06 (`2bb012a`, `7217251`, `adf2ff1`, `d0645a9`); finding 7 carried to `022bq`'s row. Each answer is in the specification's Landing notes, "The change review's findings, answered".
