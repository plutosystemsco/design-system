# 022bz — The probe runs the real example too

- **Status:** built 2026-12-06; change review: land with fixes ([review](../reviews/022bz-the-probe-runs-the-real-example-too-pr-2026-12-06.md): 0 High, 2 Medium, 4 Low), all applied the same day with the design lead's rulings (Landing notes, "The fix round"). Not merged, not pushed. Lane E.
- **Date:** 2026-12-06
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: no interface change, no token, no dependency). It adds two cases to `022by`'s probe set, `pagination-end`, and one dated line to `022by`'s reading rule. No item, block, site page, workflow or speech test changes.
- **Depends on:** `022by` (the set, its probe file, its reading rule).
- **Found by:** [the `022by` probe run](../research/2026-12-06-022by-probe-run.md), cited as _the run memo_, §1 and §5, option 2.

Terms, as in `022by`. _N-chr_ is NVDA with Chromium. A _run_ is one repeat of one case under one pair. _P2_ is `tests/sr/pagination.sr.ts`'s "the end" test. _A_ and _B_ are `022by`'s bare pages, as built and focus first.

## The defect

Probe run 47722456202 read inconclusive. A, the bare page as built, passed 15 of 15 at each depth on all three N-chr runners (the run memo §2). In the same hour, push run 47722914305's `nvda (chromium, 2)` failed P2 three times on a western runner, with the usual phrase, "Page 12 of 12. list, with 6 items, 1, button, Page 1" (§1). Either those three probe runners could not fail, or A is not faithful to the item. No run can tell which, because the probe never runs the real page beside A on one runner.

## The fix

1. **Case C,** in `tests/sr/probe.ts`'s `pagination-end` set: `c-the-example`, the real example `/example/pagination/buttons/`, P2's own page. A set's new `site` field maps it to that path. `probeUrl()` opens it as is, with no query. `probeResponse()` never serves it: it is not in `pages`.
2. **Six cases, interleaved:** A, B, C with no query, then A, B, C at the events depth (`?events`). The mode sets NVDA's start only (item 3), as for A and B; no page reads it. **Fifteen repeats,** as before. 6 × 15 = 90 runs a pair. Three NVDA shards take 30 each, which is **each case five times on each N-chr runner.** Five VoiceOver shards take 18 each.
3. **C takes P2's steps, and nothing else.** No `page.route`, since the site serves it (routing would intercept the page's own loads). No focus-log clear, and no order fact, since the real page keeps no `probeLog`. Its record and its own `nvda.log` are made by the same `afterEach` as A's and B's. A unit test holds its steps to P2's, statement by statement.
   - **Its reader starts as P2's** (the design lead's ruling on the review's Medium 1). At no query, under NVDA, C starts NVDA exactly as P2 does in a push run: `nvdaStartOptions(null)`, with no log setting, so NVDA logs at its default level, INFO. A and B keep `022af`'s IO level; every `?events` case keeps the events depth. `probeStartOptions()` in `probe.ts` makes the choice; the probe file applies it by `test.use`. guidepup 0.40.0 rebuilds the session's `nvda.ini` from its base config at each start (`NVDA.js:315–317`, `createGuidepupConfig.js:16–36`, READ), so no earlier case's level carries into C's. The record gains `start`, the options the attempt's `sr` held.
   - So C at no query differs from P2 in nothing but the harness's: retries 0, and the cases run before it in the worker.
4. **The web server.** The config starts it for a probe set with a `site` page (`probeNeedsSite()`), and for no other set. CI already extracts the `site` artifact and sets `E2E_PREBUILT=1` in every reader job, probe runs included, so `vite preview` only serves.
5. **The status fact waits, and the record keeps the status's words.** The item says the status one frame after the page changes, and a dry run's window ends at once. So the fact now waits, with `appears()`'s bound, for the pagination's own status (`[data-slot="pagination"] [role="status"]`) to begin "Page 12 of 12". The record gains `said`, the status's text as written. The fact accepts "Page 12 of 12" or its repeat with a trailing U+00A0: the item's `Status` writes a repeat of its last text that way, and the bare pages never do (see "Landing notes").

**`022by`'s reading rule, amended** with one dated line under "What to read from it". It is the one rule: C is the reproduction check; which runners are pooled; what "C passes" on a runner means; what stops the ruling; and the events-log anchor, Next's `EVENT_OBJECT_HIDE`.

## The time bound

INFERRED, from probe run 47722456202 (READ: each shard's "passed (…)" line) and the P2 memo's attempt times.

- **NVDA.** 20 runs took 5.4 to 6.3 minutes a shard, so at most 18.9 s a run. P2 took 16.4 to 20.2 s an attempt in the push runs. So 30 runs take about **9.5 minutes**. Bounded at `022by`'s 25 s a run: 30 × 25 s = 12.5 minutes, plus at most 3 minutes for the server (`server()`'s bound) is **15.5 minutes**, inside the 40-minute test step.
- **VoiceOver.** 12 runs took 8.1 to 10.3 minutes a shard, at most 51.5 s a run, every attempt recorded. P2 took 30.0 to 34.0 s in push run 47711279904. So 18 runs take about **15.5 minutes**. Bounded at 60 s a run: 18 minutes, plus one restart and one start retry (4.8 minutes, `022by`) and the server's 3, is **26 minutes**, inside the 40.
- So each dispatch costs half again as much reader time as `022by`'s, not a third as the run memo guessed.

## The check

`tests/unit/sr-probe.test.ts`, the group "022bz: the pagination-end set runs the real example too":

- **The cases:** A, B, C with no query, then at the events depth; fifteen repeats.
- **C is the site's page:** `site` maps `c-the-example` to `/example/pagination/buttons/`, which is P2's own `BUTTONS`; its URL in both modes is that path; it is not in `pages`, and its routed name is 404.
- **The probe file** routes only the bare pages, and names C's runs.
- **C's start is P2's:** under NVDA, `probeStartOptions()` gives C at no query the fixtures' push-run start, `nvdaStartOptions(null)`, with no log setting; C at `?events` the events depth; under any other reader, nothing. The record names each attempt's start.
- **C's steps are P2's:** from the page's open to `sr.focused`, the probe's `end()` and P2's body are the same statements in the same order, but for the bare pages' focus-log clear under `if (want)`; and the advisory is P2's judgement.
- **The config:** for `pagination-end`, the web server, with retries 0, `repeatEach` 15 and one worker; for `019f`, `022ak` and `022be`, still none.
- **The listing:** 90 runs, C's two cases 15 each; each N-chr shard 30 runs, each case five times, its first six runs the six cases; each VoiceOver shard 18.

The group holds the set's config and listing checks, which were `022by`'s (60 runs, no server). `022by`'s case check now reads its routed cases, A and B; its events-start check reads `probeStartOptions()`.

## Landing notes

Built in a lane-E worktree on `release/0.13.0` at `1f41506`, macOS, Bun 1.4.4, Playwright 1.64.1. No file under `src/`, `static/` or `tokens/` changed. No screen reader ran on this machine.

**Failing first (EXECUTED).** The six checks were written first. With only them: **6 failed, 0 passed.** Among them, the cases lacked C, `site` was undefined, the config gave no server, and the listing held 60 runs, not 90; each shard 20, not 30.

**The dry run found a difference between C and A (EXECUTED).** The first dry run in Chromium failed 13 of C's 30 runs on the status fact, read at once. With a bounded wait, 9 of 30 still failed: the status held "Page 12 of 12" followed by U+00A0. The reason is in the item (READ, `status.svelte`, `pagination.svelte`). Its `Status` writes a repeat of its last non-empty text with a trailing no-break space. P2 presses Page 11 and then Next's Enter within one frame, so Page 11's frame never writes. The last non-empty text is then Page 12's, from the first press, and the third write is its repeat. Over two later dry runs, C wrote the repeat in 18 of 30 runs (9 of 15 at each depth), then in 7 of 30 (5 and 2); A and B wrote the plain text in all 120. A's status never repeats. So how often the frame writes nothing varies from run to run. **These counts are dry** (the review's Low 5). Under a reader, `listen()` clears guidepup's log and starts its capture between Next's focus and the Enter, in a headed browser, so the gap before the Enter differs; a real run's share is read from `said`, per runner and case. Whether NVDA with Chrome reads the two forms differently is not shown (INFERRED: it is a first candidate for "what the real page has that A lacks"). The record's `said` keeps the form of every run.

**After (EXECUTED).**

- `sr-probe.test.ts` and `workflow.test.ts`: 115 of 115.
- The probe dry, `SR_PROBE=pagination-end SR_DRY=1 bun run test:sr --project=chromium` (with `E2E_PORT=4187`; the server built the site): **90 of 90**, twice (56.3 s, 50.4 s), 90 `[probe pagination-end]` lines, every DOM fact holding. A's 30 runs logged "remove Next, focused", then "focus page 12"; B's 30 the reverse; C's 30 carry no order fact.
- `bun run check`: 2525 files, 0 errors, 0 warnings. `bun run lint`: clean.
- `bun test ./tests/unit`: 2938 pass, 2 skip, 0 fail, 89 files, 100.5 s. No timeout to re-run. The two skips are `sr-record.test.ts` and `sr-captions.test.ts` tests gated on ffmpeg-static's binary, which this worktree's install (`--ignore-scripts`) does not fetch.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped as usual.
- Under Node 22.14.0, `npx playwright test --config playwright.sr.config.ts --list`: "Total: 270 tests in 32 files"; with `MUTATE=true`, the same; with `SR_PROBE=pagination-end`, "Total: 270 tests in 1 file" (90 a project).

**The scorecard:** no row moves (a harness change). `bun scripts/bench/kuiper.ts`: governance reads 130 specifications.

**How the probe run is dispatched,** unchanged from `022by`, once this change is reviewed and on `release/0.13.0`, when no push run waits for the macOS runners. The design lead dispatches it (roadmap §6 Q9, Q12): `gh workflow run matrix.yml --ref release/0.13.0 -f probe=pagination-end`.

**What to read from it:** `022by`'s dated line is the rule; this list only restates it.

- **Per N-chr runner, C first.** C fails on a runner when at least one of its five no-query runs fails (its advisory F1 not empty); it passes when none does (0 of 5). Its `?events` runs are supporting only.
- **C passes on a runner:** that runner did not reproduce P2. It is left out.
- **The pool** is the runners where C failed at least once. On them, A and B are counted at the IO depth, and `022by`'s thresholds apply as written.
- **C failed and A passed (0 of 5) on any runner:** the bare page is not faithful there. That stops the ruling on every runner until the bare page is made faithful; the pool's counts are reported, not acted on. Find what the real page has that A lacks. The status's repeat form (`said` ending in U+00A0) is the first candidate, and C's runs can be split by it.
- **Under N-ff,** C is a control: P2's steps on P2's page.
- **Under VoiceOver, C is not a control** (the review's Low 3). Its advisory is guidepup's log alone, where P2's verdict rests on the clip's captions (`022bf`), and that log loses a focus name queued with a status. Read C's clips by the caption route, or leave VoiceOver out of C's reading.

**The fix round (2026-12-06),** from the change review, with the design lead's rulings:

- **Medium 1, C at no query was not P2's reader condition** (NVDA at IO on a probe run, at INFO in a push run). Ruling: C's no-query case starts NVDA exactly as push-run P2 does, `nvdaStartOptions(null)`; C's `?events` case keeps the events depth. Done in code: `probeStartOptions()`, the probe file's `test.use`, and `start` in the record ("The fix" item 3).
- **Medium 2, the two reading rules disagreed on the pool, and "C passes" was undefined.** Ruling: one rule, in `022by`'s dated line, in the review's recommended wording: the pool is the runners where C failed at least once; "C passes" on a runner is 0 of 5; a runner where C fails and A passes stops the ruling on every runner until the bare page is made faithful. This list now restates it.
- **Low 3:** under VoiceOver, C is not a control; said above.
- **Low 4:** the probe file's comment now says Page 11's frame comes but writes nothing, since the page had moved on.
- **Low 5:** the U+00A0 counts are marked as dry-run counts, here and in the roadmap row.
- **Low 6:** a unit test holds C's steps to P2's, statement by statement; it fails on a changed step.

**After the fix round (EXECUTED).**

- **Failing first.** The three changed or new checks (C's start, C's steps, and `022by`'s events start, rewritten for `probeStartOptions()`), run against `bf270db`'s `probe.ts` and probe file: **3 failed, 0 passed.** With the fix: 3 of 3.
- **A changed step fails.** `await page.waitForTimeout(0);` added to P2 after its Page 11 press: the steps check failed, naming the extra statement. Restored; `pagination.sr.ts` unchanged.
- **C's start, through the fixtures.** A scratch file under `tests/sr/`, run dry and removed after: in a describe with `test.use({ screenReaderStartOptions: probeStartOptions("nvda", "pagination-end", C) })`, the fixture and `sr.options.start` both held `{"capture":true,"settings":{"virtualBuffers":{"passThroughAudioIndication":false}}}`, equal to `nvdaStartOptions(null)`, P2's push-run start; outside it, the dry default `{"capture":true}`. 2 of 2.
- `sr-probe.test.ts` and `workflow.test.ts`: 117 of 117.
- The probe dry in Chromium: **90 of 90** (56.7 s), 90 `[probe pagination-end]` lines, every DOM fact holding, every `start` the dry default. A's and B's 60 runs held their order facts; C's 30 none. `said`: A and B plain in all 60; C with the trailing U+00A0 in 20 of 30 (12 with no query, 8 at `?events`), a dry count.
- `bun run check`: 2525 files, 0 errors, 0 warnings. `bun run lint`: clean.
- `bun test ./tests/unit`: 2940 pass, 2 skip (the same ffmpeg-gated two), 0 fail, 89 files, 102.0 s. No timeout to re-run.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped.
- Under Node 22.14.0: 270 tests in 32 files; the same with `MUTATE=true`; 270 in 1 file with `SR_PROBE=pagination-end`.
- No file under `src/`, `static/`, `tokens/` or `.github/` changed, nor `fixtures.ts`, `sr.ts` or `pagination.sr.ts`. No screen reader ran.
