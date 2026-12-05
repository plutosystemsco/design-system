# 022ag — The screen-reader probe job

- **Status:** built 2026-12-04, awaiting its change review by an agent that did not build it. Not merged, not pushed. Lane E (the speech harness and CI).
- **Date:** 2026-12-04
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`). It changes no item's interface, adds no token and no dependency, and touches only the speech harness: `playwright.sr.config.ts`, `tests/sr/`, `matrix.yml` and its bootstrap, and `gate.ts`. The 019f memo names it a lane-E small change of its own (§10). No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022` (the matrix, the gate), `022l` and `022q` (the reader shards and their 40-minute deadline), `022aa` (bounded waits), `022ad` (the bounded helper).
- **Found by:** [an error summary every reader reads once](../research/2026-12-04-an-error-summary-every-reader-reads-once.md) (the 019f memo), §8.2, §8.3 and §10. Its seven probe pages are in the folder beside it.

Terms. A _probe page_ is one of the memo's bare-HTML pages. A _probe set_ is the pages and checks one memo asks for, named by its spec (`019f`). A _probe run_ is a `matrix` dispatch that runs one set under the four reader and browser pairs. A _normal run_ is every other `matrix` run: a push, a pull request, a mutation dispatch.

## The defect

No run can hear a bare-HTML candidate under a real reader. The suite loads only site pages, and its tests judge. So the 019f memo's candidates (C, D, G, H) and diagnostics (B, E, the `?nofocus` mode) cannot be heard before `019f`'s spec is written. `019b` was built on a guess and reverted (`019e`); its criterion 11 says the markup is not changed again by guess. A passing test prints no phrases either: VoiceOver with WebKit passed every summary test, and no one has seen what it said (the memo, §1).

## The fix

1. **A dispatch input.** `matrix.yml` gains `probe`, a choice of `none` (the default) or `019f`. A probe run is titled `matrix (probe 019f)` and has its own concurrency group, `matrix-<sha>-probe-019f`, so it never queues behind or cancels a push run of the same commit. It skips `checks`, `browsers` and `perf`. Its four reader jobs keep their shards, deadlines and artifacts, and pass `SR_PROBE` to the suite. `build` refuses `mutate` and `probe` together. The bootstrap's inputs and run name follow (`022` test 3).
2. **The config is the switch.** With `SR_PROBE` empty or `none`, `playwright.sr.config.ts` is unchanged: its `testMatch` is `.sr.ts`, so a normal run cannot load a probe file. With `SR_PROBE=019f`, it loads only `tests/sr/probe-019f.probe.ts`, with no retries and each test three times (`repeatEach: 3`), so timing noise shows as a split (§8.2). It starts no web server, since no site page is opened. An unknown set throws.
3. **The pages are routed, not added.** `tests/sr/probe.ts` holds each set: its folder, its pages and its cases. `serveProbe()` answers `/probe/019f/<page>.html` with `page.route`, from the memo's folder, and gives 404 for any other name. Nothing in `src/`, `static/` or the build changes.
4. **The cases are the memo's §8.3.** K1, the insertion, on all seven pages, plain and `?message` (14). K2, the unchanged second submit, on A, C, D and H, both modes (8). K3, the links, on A, D and H (3). K4, the alert alone, on A and C in `?nofocus` (2). K5, the walk, is eight `sr.steps()` after each K1 window that moved focus, NVDA in browse mode first. 27 cases, 81 runs per pair. The file runs in parallel mode, so a shard takes single tests; the worker count stays 1.
5. **A probe judges nothing.** Each window is recorded. The rules the memo names (L1, L2 and L3 for the title and every message, F1 for each field) are computed and printed as `advisory`, never asserted. A probe test fails only on the harness's own X0: a page that did not open, a reader that did not reach it, NVDA's mode unknown. A dry run (`SR_DRY=1`) asserts the DOM facts: the summary appears, focus lands on the root (not in `?nofocus`), the second submit disconnects the old content node.
6. **Every window is printed, and kept.** After each test, pass or fail, one line goes to the job log: `[probe 019f] {...}`, with the reader, browser, case, repeat, status, every window, the advisory faults and the DOM facts. The same record is attached as `probe.json`, beside `phrases.json`. The reader jobs upload their artifacts `if: always()`, as now, and `report` gathers `phrases.json` into `sr-logs/<pair>/probe-019f.json`.
7. **The push verdict is untouched.** `gate.ts` gains a probe mode, shaped as the mutation mode: build, the reader jobs and report succeed; checks, browsers and perf are skipped. The release check already refuses the run (`qualify.ts`: its event is not `push`, its title is not `matrix`).
8. **One harness method opens.** `Sr.browseMode()` loses `private`, for K5. Its behaviour does not change.

**The deadlines hold.** VoiceOver's five shards take 16 or 17 runs; the suite runs 16 to 19 in the same 40 minutes. NVDA's three take 27; the suite runs 29.

## The check

`tests/unit/sr-probe.test.ts`, with `workflow.test.ts` and `gate.test.ts`:

- **The set resolves.** Every page of `019f` exists in the memo's folder; the cases are §8.3's 27, each mode one of plain, `?message`, `?nofocus`.
- **The routes serve each file.** For every page and mode, `probeResponse()` returns 200 and the file's bytes; any other name, a traversal and another path give 404. `serveProbe()` routes only `/probe/019f/`.
- **A normal run selects no probe.** The config, loaded with `SR_PROBE` unset, empty and `none`, in CI and locally: `testMatch` is `.sr.ts`, retries as before, a web server. With `019f`: only the probe file, retries 0, `repeatEach` 3, no server. An unknown set throws. `playwright test --list`: the normal listing holds no probe test; the probe listing holds the 81 probe runs and nothing else.
- **The workflow.** The `probe` input; `SR_PROBE` on both reader steps; checks, browsers and perf skipped on a probe run; the run name and concurrency group; `build`'s refusal; the bootstrap equal.
- **The gate.** A probe run's shape passes; a failed reader job or a browser job that ran fails it; a probe run never qualifies for the release check.
- **The dry run.** `SR_PROBE=019f SR_DRY=1 bun run test:sr --project=chromium` drives all 81 runs.

## Landing notes

Built in a lane-E worktree on `72f3f37` (`release/0.13.0`), macOS, Bun 1.4.4, Playwright 1.64.1. No file under `src/`, `static/` or `tokens/` changed, and no item, block or site page.

**Failing first (EXECUTED).** The checks were written before the code.

- With no `tests/sr/probe.ts`, `sr-probe.test.ts` and `workflow.test.ts` failed to load ("Cannot find module '../sr/probe.ts'"). `gate.test.ts`'s probe case failed: mode `full`, not `probe`.
- With an empty stub of `probe.ts` (no sets; functions answering null, "" and status 0), and the config, workflow and gate unchanged: **19 failed, 65 passed** across `sr-probe`, `workflow`, `gate` and `release-check`. These failed: the set, its cases, URLs, routes and `serveProbe`; `SR_PROBE=019f` resolving; the probe config; the unknown set's throw; the probe listing; the gate's probe mode; the workflow's input, run name, concurrency group, job `if`s, `SR_PROBE`, build's refusal and the gate's `PROBE`.
- The 65 that passed pin facts that already held before the build. The normal config with `SR_PROBE` unset, empty or `none`. A normal listing with no probe. The release check refusing a dispatched run titled `matrix (probe 019f)`. The reader jobs' `if: always()` uploads.
- **A mutation of the probe file (EXECUTED).** With `serveProbe()` skipped, the dry K1 on page A fails with `net::ERR_CONNECTION_REFUSED`. Its `[probe 019f]` line still prints, with `status: "failed"`. So the route is what serves the page, and the record prints on a failure.

**After (EXECUTED).**

- `sr-probe.test.ts`: 18 of 18 pass. With the other harness files (`workflow`, `gate`, `release-check`, `matrix`, `sr-static`, `sr-items`, `sr-harness`): 150 of 150.
- **The dry probe run,** `SR_PROBE=019f SR_DRY=1 bun run test:sr --project=<browser>`. 81 of 81 pass in each browser: `chromium` 49.9 s, `webkit` 1.0 min, `firefox` 1.1 min. The log holds 81 `[probe 019f]` lines per browser. Every DOM fact holds: each page's ready mark, the content node, focus on the root (on the button in `?nofocus`), the old node disconnected on K2, and each field focused on K3.
- **The listings, as CI's shards cut them,** `--list --shard=k/n`:
  - VoiceOver (`webkit`, five shards) takes 17, 16, 16, 16 and 16 probe runs.
  - NVDA (`firefox`, three shards) takes 27, 27 and 27.
  - The normal listing is unchanged: 19, 17, 19, 16 and 16, with no probe file.
- **The gate.**
  - `bun run check`: 2440 files, 0 errors.
  - `bun run lint`: clean.
  - `bun test ./tests/unit`: 2028 pass, 0 fail.
  - `bun scripts/site/release-check.ts --before-ci`: exits 0. It names its four skips, as it does on every landing.

**Builder's rulings, within the fix.**

- **The config is the switch, not a skip guard.** The memo proposed a test skipped unless `SR_PROBE=019f` (§8.2). Here `testMatch` never loads the probe file in a normal run, so 030's `--list` and the mutation derivation never see it.
- **The file is `.probe.ts`, not `.sr.ts`.** `022` test 5 holds one `.sr.ts` file per scripted item, each test declaring `item`, `rules` and `hears`. A probe is none of those.
- **K5 runs inside each K1 test, after its insertion window,** so it adds no test. It takes eight steps from where the focus move left the reader, not from the heading itself.
- **Each record is attached as `probe.json`,** and printed to the log. `report` groups the tests' `phrases.json` under the item `probe-019f`.

**Not run here.** No screen reader runs on this machine, so VoiceOver and NVDA did not run. The dry run proves the pages, the locators, the routes and the printing. It proves nothing about speech.

**How the probe run is dispatched,** once this change is reviewed and pushed to `release/0.13.0`:

```
gh workflow run matrix.yml --ref release/0.13.0 -f probe=019f
```

- It runs `build`, the ten VoiceOver and six NVDA shards, `report` and `gate`. It skips checks, browsers and perf. It is titled `matrix (probe 019f)`, in its own concurrency group.
- Read it with `gh run view <id> --log | grep '\[probe 019f\]'`: one JSON line per run, per pair.
- The artifacts `sr-<reader>-<browser>-<shard>` (blob, with `probe.json` and `phrases.json`) and `matrix-report` (`sr-logs/<pair>/probe-019f.json`) are kept 14 days, pass or fail.
- If GitHub refuses the dispatch while `main` has no `matrix.yml`, `022` decision 15's fallback holds. The bootstrap now carries the `probe` input, so it can be copied as it stands.
- Do not set `mutate` and `probe` together: `build` refuses.

**The scorecard:** no row moves. This is a harness change; the scorecard is re-run when `019f` lands (the memo, §10).

**Roadmap:** `022ag` has no row in `roadmap.md` §2 yet. The design lead adds it with the landing. Ledger files are left to one build at a time.

**The change review** ([`../reviews/022ag-the-screen-reader-probe-job-pr-2026-12-04.md`](../reviews/022ag-the-screen-reader-probe-job-pr-2026-12-04.md), land with fixes, 0 High, 1 Medium, 6 Low), and what the landing did with it:

- **Medium, fixed at landing:** `probe.ts` used Bun's `import.meta.dir`, so the speech config threw under Node. It is now `import.meta.dirname`, which both runtimes have.
- **A probe run takes the five macOS runners** a push run needs. Dispatch it when no push run is waiting, as for a mutate dispatch.
- **A probe run leaves a green `gate` check on its commit,** as the mutation run does. That matters only once a ruleset on `main` requires `gate` (`022` Q4); none exists today.
- **Rule R4 (page G, the title fault) may need a second dispatch.** G gets 6 windows per pair, and the fault was seen in 4 of 15 attempts, so one clean run clears G falsely about 16% of the time. `019f`'s spec asks for a second run before it rules on G.
- **The full record of a probe** is the job log's `[probe 019f]` line, or `probe.json` inside `report.json`. The `sr-logs` file drops the repeat index and the advisory faults.
- **Corrections to the text above:** NVDA's normal shards hold 32, 26 and 29 tests. K2 skips rule L2, as the suite's own second-submit test does.
- **The memo's own check,** a dispatch that prints page B's phrases, runs after the push. Its run id is recorded here when it is read.
