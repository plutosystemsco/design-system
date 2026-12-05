# Review of 022ag — The screen-reader probe job

- **Date:** 2026-12-04
- **Status:** in review; land with fixes. Does not land yet: finding 1 stands, a one-line fix.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `716d4a7` on `72f3f37` (`release/0.13.0`), branch `worktree-agent-accbacd3e06406bcf`. Read with the specification, the 019f memo (§8, §8.5 and §10) and its seven probe pages, `playwright.sr.config.ts`, `tests/sr/` (`sr.ts`, `fixtures.ts`, `rules.ts`, `declared.ts`), `matrix.yml`, `scripts/ci/` (`gate.ts`, `qualify.ts`, `report.ts`, `bootstrap-matrix.yml`), `scripts/site/release-check.ts`, and specifications `022`, `022l`, `022q` and `022aa`.
- **Re-ran:** in the worktree, macOS, Bun 1.4.4, Node 22.14.0.
  - `bun run check` → 2440 files, 0 errors, 0 warnings.
  - `bun run lint` → clean ("All matched files use Prettier code style").
  - `bun test ./tests/unit` → 2028 pass, 0 fail, 71 files, exit 0.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, with its four named skips.
  - `SR_PROBE=019f SR_DRY=1 bun run test:sr` (every project) → 243 passed in 3.1 min, exit 0. The log holds 243 `[probe 019f]` lines, 81 per browser.
  - **The normal listing, before and after.** `bun --bun playwright test --config playwright.sr.config.ts --list` with `CI=1`, at `72f3f37` (a `git archive` copy in the scratchpad) and at `716d4a7`. The listings are byte-identical in 17 cases: VoiceOver `webkit` and `chromium` at `--shard=k/5` (19, 17, 19, 16, 16), NVDA `firefox` and `chromium` at `--shard=k/3` (32, 26, 29), and the whole listing (261 tests, 32 files). With `SR_PROBE` empty and `none`, also byte-identical. No line names a probe.
  - **The probe listing.** `SR_PROBE=019f`: VoiceOver `webkit` shards take 17, 16, 16, 16 and 16; NVDA `firefox` shards take 27, 27 and 27. There are 81 tests per project, all in `probe-019f.probe.ts`. `SR_PROBE=bogus` throws at config load.
  - **Under Node:** `bunx playwright test --config playwright.sr.config.ts --list`, as the brief gave it. At `72f3f37` it lists 261 tests. At `716d4a7` the config fails to load: `TypeError: The "paths[0]" argument must be of type string. Received undefined` at `tests/sr/probe.ts:110` (finding 1).
  - **Failing first, reproduced.** I put the commit's four test files on `72f3f37`'s code. With no `probe.ts`, `sr-probe` and `workflow` fail with "Cannot find module '../sr/probe.ts'", and `gate`'s probe case fails. With an empty stub of `probe.ts` (no sets; functions answering null, "" and status 0), the four files give **19 failed, 65 passed**. That is the landing notes' count, and the same 19 tests.
  - **The mutation, reproduced.** With `serveProbe()` removed, the dry `K1 a-list` fails with `net::ERR_CONNECTION_REFUSED at http://127.0.0.1:4173/probe/019f/a-list.html`. Its `[probe 019f]` line still prints, with `"status":"failed"`.
  - `gh api repos/{owner}/{repo}/rules/branches/main` → `[]`. No ruleset binds `main` today (finding 3).

## Acceptance criteria against evidence

The specification's "The check", and the claims of its "The fix".

1. **The set resolves:** the memo's seven pages, and §8.3's 27 cases, each in a known mode. Met, EXECUTED: `sr-probe.test.ts` passes 18 of 18. I also checked the 27 against the memo by hand (READ): K1 on A, B, C, D, E, G and H in both modes (14); K2 on A, C, D and H in both modes (8); K3 on A, D and H (3); K4 on A and C in `?nofocus` (2).
2. **The routes serve each file.** Every page in every mode gives 200 and the file's bytes. Any other name, a traversal, another set or another path gives 404. Met, EXECUTED by the unit test. Also READ: `probeResponse` reads a file only for a name in `pages`, so the route cannot serve any other file.
3. **A normal run selects no probe.** Met under Bun, EXECUTED: the 17 listings above are byte-identical, and `testMatch`, retries and the web server are as before. Not met under Node, EXECUTED: the config no longer loads there (finding 1).
4. **The workflow.** The `probe` input, `SR_PROBE` on both reader steps, checks, browsers and perf skipped on a probe run, the run name and its own concurrency group, `build`'s refusal, and the bootstrap equal. Met, EXECUTED (`workflow.test.ts`) and READ in `matrix.yml`.
5. **The gate.** A probe run's shape passes; a failed reader job, report or build fails it; a browser, checks or perf job that ran fails it. Met, EXECUTED (`gate.test.ts`).
6. **A probe run never qualifies for the release check.** Met, EXECUTED (`release-check.test.ts`). Also READ: `qualify.ts` refuses such a run three times over. `gh run list --event push` never lists a dispatch. `displayTitle` must be exactly `matrix`. The skipped checks, browsers and perf jobs disqualify it. The pull request's mirror (`gate.ts` `mirror`) filters on `event === "push"` as well, so a probe run cannot be mirrored.
7. **A probe run never cancels or queues behind a push run.** Met for concurrency, READ: its group is `matrix-<sha>-probe-019f`, and a push run's is `matrix-<sha>-full`. A probe run is a dispatch, so `cancel-in-progress` is false for it. The workflow's only concurrency block is the top-level one. It does share the macOS runners (finding 2).
8. **The dry run drives all 81 runs.** Met, EXECUTED. All 243 passed, in all three browsers rather than only `chromium`. Every DOM fact holds: the ready mark, the content node, focus on the root (on the button in `?nofocus`), the old node disconnected on K2, and each field focused on K3.
9. **Every window is printed and kept, pass or fail.** Met, EXECUTED: the line prints on a pass, and on the mutation's failure. `probe.json` is attached. `report` writes `sr-logs/<pair>/probe-019f.json` from `phrases.json` (READ, `report.ts`), with one gap (finding 5).
10. **A probe judges nothing; it fails only on X0.** Met, READ. The advisory faults are computed into a local object and never reach `sr.faults`. `sr.judge([])` fails a real run only on the X0s that `open()`, `appears()` and `browseMode()` already push. In a dry run it fails only on a DOM fact.
11. **The deadlines hold.** Met, INFERRED from READ figures. A probe shard holds at most 17 runs under VoiceOver and 27 under NVDA, against a normal shard's 19 and 32. The probe runs have no retries. `022q`'s figure is 0.93 min a VoiceOver test without retries, so 17 tests take about 16 minutes, inside `022l`'s 40.
12. **Nothing under `src/`, `static/` or `tokens/` changes; no dependency.** Met, READ: `git show --stat` names 12 files, all harness, CI or context. `bun.lock` and `package.json` are untouched.

**Against the memo's decision rules.** Each rule reads its pages from one run's records (READ, the memo §8.5, against the probe file):

- **R1, calibration:** B's K1 in both modes, under all four pairs, with L1 and L3 for the title and each message.
- **R2, NVDA:** C's K1 and K2 in both modes, under both NVDA pairs. A's `?message` K1 shows whether the title is kept (§2.5).
- **R3, VoiceOver with Chrome's double:**
  - A, C, D and E in K1, with VoiceOver's item text beside each window.
  - A's K4 against A's K1 tests H2.
- **R4, the title fault:** G against A. G's windows and item text hold the "and N more items group" phrase if it is said. The weak point is the sample (finding 4).
- **R5, VoiceOver with WebKit:** every page is run under that pair.
- **R6, the second submit:** K2 on A, C, D and H. It records the windows, the disconnected node and focus on the root.

The record carries what each rule needs: reader, browser, case, repeat, status, every window, the advisory faults with the message named, the DOM facts and the X0s. So `019f`'s specification can be written from one run, given finding 4's caveat for R4.

**The builder's departures from the memo** (Landing notes, "Builder's rulings"):

1. **The config is the switch, not a skip guard.** Sound, and better than the memo's proposal. A skip-guarded `.sr.ts` would put 81 skipped tests into every normal listing, into `030`'s status (it reads every test from this config) and into `declaredTests()`. Here the normal listing is byte-identical (EXECUTED).
2. **The file is `.probe.ts`, not `.sr.ts`.** Sound. `declaredTests()` and `022` test 5 read only `.sr.ts`, so a probe is held to neither. `sr-static.test.ts` still reads every `.ts` file in `tests/sr/` for annotation writes and unbounded waits, so the probe file stays under `022aa` (READ; the suite passes).
3. **K5 runs inside each K1, eight steps from where the focus move left the reader.** The memo said "from the heading". Acceptable. The memo's question is whether C's description is heard again when a reader moves through the summary. Starting at the root covers the move into the alert, which is where NVDA reports a container's description (memo §2, `speech.py`). Starting at the heading would skip that move. K5 also runs on B, E and G, a superset of what the memo asked.
4. **`probe.json` attached, and `report` groups under `probe-019f`.** Sound; see finding 5.

**Small change.** It fits. No item's interface changes. `Sr.browseMode` loses `private`, but that is a harness class, not an item. No token, no dependency, no page. The memo names it a lane-E small change of its own (§10). No pixel moves, so no visual review is due.

**Workflow security.** `inputs.probe` is a `choice`. It appears only in `${{ }}` contexts that no shell evaluates: `run-name`, `concurrency.group`, job and step `if:`, and `env:` values. The new `run:` step interpolates nothing. A value outside the list reaches the suite only as `SR_PROBE`, and there `probeSet()` throws. No injection path. Permissions are unchanged: `contents: read` and `actions: read` at the workflow level, no job widens them, and no secret is read. The probe pages come from the repository at the dispatched ref, with no network.

## Findings, most severe first

1. **Medium. The speech config no longer loads under Node** (`tests/sr/probe.ts:110`). `import.meta.dir` is Bun's alone, and the config now imports `probe.ts` at load, in every run, normal or probe.
   Failure: `CI=1 SR_READER=voiceover bunx playwright test --config playwright.sr.config.ts --list` lists 261 tests at `72f3f37`. At `716d4a7` it throws `TypeError: The "paths[0]" argument must be of type string`. The same break hits any tool that loads Playwright configs in Node, such as an editor's test runner. CI and every script in this repository use `bun --bun`, so no CI run changes. But the claim "unset, empty or `none`, nothing changes" holds only under Bun, and the toolchain memo recorded that `bunx playwright test` works under Node (`2026-10-27-the-toolchain-under-bun.md`).
   Fix: `path.resolve(import.meta.dirname, "..", "..")`. Tried in a scratch copy (EXECUTED): Node lists 261 normal tests and 243 probe tests, Bun lists 243 probe tests, and `sr-probe.test.ts` passes 18 of 18. A unit test that loads the config with `node` would pin it.

2. **Low. A probe run takes the five macOS runners a push run needs** (`matrix.yml:202–206`; the Landing notes, "How the probe run is dispatched"). The concurrency group keeps it from cancelling a push run or waiting on one, but its ten VoiceOver jobs compete for the same slots. A push run in flight then waits up to a wave longer. A same-repository pull request's gate waits 95 minutes for that push run, and can run out. The workflow's comment already warns a mutate dispatch about this; the probe's instructions do not.
   Fix: add to the dispatch instructions, and to the comment beside `voiceover`: "Dispatch when no push run's reader jobs are queued or running, as for a mutate dispatch."

3. **Low. A probe run's green `gate` lands on the commit beside the push run's** (`matrix.yml` `gate`; `gate.ts` `decide`). The release check reads runs, not check names, so it is safe. But `022` Q4 has the owner set a ruleset on `main` requiring `gate`. INFERRED: GitHub matches a required check by name on the head commit. A probe dispatched on a commit whose push gate is red, which is the case for 019f's own commits, would add a green `gate` there. The mutation run already does this, so the gap is older than this change; the probe widens it, since its gate passes with no speech judged. No ruleset exists today (EXECUTED, `[]`).
   Fix: a line in the Landing notes: "A probe or mutation run adds a green `gate` check to its commit. The release check alone is the verdict. Before the owner sets `022` Q4's ruleset, lane E names the gate job by mode (for example `gate (probe)`), so only a full run's job is `gate`."

4. **Low. R4 may need a second dispatch** (`tests/sr/probe.ts:57`; the memo §8.5 R4). VoiceOver with Chrome's title fault was seen in 4 of 15 attempts on the list (run 7) and 1 of 15 on the box (run 8). G gets six insertion windows per pair: K1, two modes, three repeats. If G changes nothing, at 4 in 15 all six windows still miss the fault with probability (11/15)^6 ≈ 0.16, so one run can clear G falsely about one time in six. Three repeats is the memo's own choice, and the build follows it. The other rules read faults seen in every attempt so far, so three repeats serve them.
   Fix: a line for `019f`'s specification, in the Landing notes: "R4 clears G only if no window across two probe runs, 12 per pair, holds the title fault. One run that shows it is enough to refute G."

5. **Low. `sr-logs/<pair>/probe-019f.json` drops the repeat index and the advisory** (`scripts/ci/report.ts:175–193`). `srLogs()` keeps `phrases.json`, which holds the windows and no case or repeat. So the three repeats of a case appear as three entries with the same title. The complete record is the job log's `[probe 019f]` line, and `probe.json`, base64, inside `matrix-report/report.json`.
   Fix: in "How the probe run is dispatched", name the log line, or `probe.json` in `report.json`, as the record to read. Leave `sr-logs` as a convenience.

6. **Low. Two write-ins to the specification's text.**
   - "The deadlines hold" says the suite runs 29 tests per NVDA shard. The listing gives 32, 26 and 29. Write "the suite's three run 32, 26 and 29".
   - K2's advisory omits L2 (`probe-019f.probe.ts:105`), though the memo says "judge as K1". It matches the suite's own second-submit test (`error-summary.sr.ts:59`, L1 and L3), and the first submit leaves no clean before window. Add a fifth ruling to the Landing notes: "K2 judges L1 and L3, as `error-summary.sr.ts`'s second submit does; L2 needs a before window the second submit does not have."

7. **Low. The memo's own check of this job is still to come** (the memo §10: "a dispatch prints B's phrases"). It can only run after the push. Until it does, the job is proven on the DOM and not on speech, as the Landing notes say.
   Fix: when the first probe run ends, add its run id to the Landing notes, with whether all 16 reader jobs recorded every case without an X0. A pair that hit X0 is re-dispatched before `019f`'s specification is written from it.

## Constitution checks

- §4.1 source, not a package: unaffected. No item, block or registry file changes.
- §4.3 tokens are the one source: unaffected. No colour or size.
- §4.4 accessible and proven: the push verdict is untouched. Its listing is byte-identical, and `gate`'s full mode and `qualify.ts` are unchanged for it. A probe run judges nothing and cannot stand in for a push run in the release check (criterion 6). It exists to collect the evidence §4.4's reader-fault clause asks for (the memo §7).
- §4.5 and §4.6 pinned, named dependencies: no dependency added; `bun.lock` untouched.
- §5 small change: fits (above). The checks were seen failing first, and I reproduced it: 19 failed and 65 passed, plus the mutation. The scorecard does not move: this is a harness change, re-run when `019f` lands.
- §6: nothing pushed or tagged. The probe pages are the memo's own, not prior art. The workflow's header now says agents push reviewed landings, as the 2026-12-04 amendment does.

## Verdict

Land with fixes. Does not land yet: finding 1 stands, and its fix is one line in `tests/sr/probe.ts`. Once it is fixed, the change lands, with findings 2 to 7 written into the Landing notes.

## Disposition

_Pending the builder's answer._
