# Review of 022bz — The probe runs the real example too (the built change)

Reviews the small change [`specifications/022bz-the-probe-runs-the-real-example-too.md`](../specifications/022bz-the-probe-runs-the-real-example-too.md) and its diff. Also read: [`022by`](../specifications/022by-a-probe-for-nvda-at-paginations-end.md) with its amended line, [the `022by` probe run memo](../research/2026-12-06-022by-probe-run.md), [`022ac`](../specifications/022ac-the-status-says-a-repeated-text.md), `status.svelte`, `pagination.svelte`, `tests/sr/pagination.sr.ts` (P2), `tests/sr/fixtures.ts`, `tests/sr/sr.ts` (`listen`, `without`, `judge`, `appears`), `tests/server.ts` and `matrix.yml`'s reader jobs. This reviewer wrote neither the specification nor the change (constitution §5).

- **Date:** 2026-12-06
- **Status:** in review; land with fixes: two Mediums, both text in the reading rules (no code needs to change), and four Lows.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** branch `worktree-agent-a3f620fabab02e5d1`, `bf270db` on `1f41506`: seven files, +236 −46.
- **Re-ran:** macOS, Bun 1.4.4, Playwright 1.64.1, Node 22.14.0, in the builder's worktree. No screen reader ran; the probe ran dry only. `git status` was clean before this file.
  - `bun run check`: 2525 files, **0 errors, 0 warnings**.
  - `bun run lint`: clean.
  - `bun test ./tests/unit`: **2938 pass, 2 skip, 0 fail**, 2940 tests across 89 files, 87.5 s, exit 0. No timeout, so nothing to re-run with `--timeout 30000`. The two skips are the ffmpeg-gated ones the landing notes name.
  - `bun test tests/unit/sr-probe.test.ts tests/unit/workflow.test.ts`: **115 pass, 0 fail**.
  - **Failing first.** `playwright.sr.config.ts`, `tests/sr/probe.ts` and the probe file put back at `1f41506`, the tests kept at `bf270db`: `-t 022bz` gave **6 fail, 0 pass**. Restored from `bf270db`; `git status` clean after.
  - `bun scripts/site/release-check.ts --before-ci`: **exit 0**, its four CI-only checks skipped by name.
  - `E2E_PREBUILT=1 E2E_PORT=4191 SR_PROBE=pagination-end SR_DRY=1 bun run test:sr --project=chromium` (the worktree's build from 20:17, no `src/` change since): **90 passed** (35.4 s), exit 0. 90 `[probe pagination-end]` lines, 15 a case; every DOM fact held; every `status` `passed`, every `error` null. A's 30 gave "remove Next, focused, then focus page 12"; B's 30 the reverse; C's 30 had no order fact. `said`: A and B plain in all 60; C plain in 25 and with a trailing U+00A0 in 5 (4 of 15 at the IO level, 1 of 15 at `?events`); no other text.
  - Node, `npx playwright test --config playwright.sr.config.ts --list`: **270 tests in 32 files** with no `SR_PROBE`; 270 with `MUTATE=true`; **270 in 1 file** with `SR_PROBE=pagination-end` (90 a project). `019f` 243, `022ak` 252, `022be` 135, each in 1 file.
  - **The config's server, by set** (the config imported under Bun): `SR_PROBE` unset or `none`, a server (`bun run build && … vite preview`), retries 0 locally; `019f`, `022ak`, `022be`, none; `pagination-end`, a server, retries 0, `repeatEach` 15, one worker. With `CI=1 E2E_PREBUILT=1 SR_READER=nvda`: unset, `vite preview` only, retries 2; `022be`, none; `pagination-end`, `vite preview` only, retries 0. `git diff 1f41506 bf270db -- .github scripts src static tokens tests/sr/fixtures.ts tests/sr/sr.ts tests/server.ts` is empty.
  - **The step times** of probe run 47722456202 (`gh api …/runs/47722456202/jobs`, READ): the `test:sr` step took 5.4 to 6.3 minutes on the six NVDA shards (20 runs each) and 8.1 to 10.4 minutes on the ten VoiceOver shards (12 each).

## P2 and C, line by line

P2 is `pagination.sr.ts:46–65`; C is the probe's test body (`probe-pagination-end.probe.ts:201–211`) and `end()` (`:73–123`) with `want` undefined.

| P2 | C | Same? |
|---|---|---|
| `sr.open(BUTTONS)`, `BUTTONS = "/example/pagination/buttons/"` | no `serveProbe` (`site` set); `sr.open(probeUrl(SET, c))`, which is `/example/pagination/buttons/` in both modes | yes (the unit test ties the string to P2's `const BUTTONS`) |
| `press(page, "Page 12")` | `press(page, "Page 12")` | yes; both `press` and `button` are the same text, scoped to `[data-slot="pagination"]` |
| `press(page, "Page 11")` | `press(page, "Page 11")` | yes |
| `button(page, "Next page").focus()` | the same | yes |
| — | `if (want)` the `probeLog` clear | skipped for C, so nothing sits between Next's focus and the window, as in P2 |
| `sr.after(() => page.keyboard.press("Enter"))` | the same | yes |
| `sr.focused(button(page, "Page 12"))` | `sr.focused(target)`, the same locator | yes |
| `sr.judge(F1(sr.without(after, "Page 12 of 12"), "Page 12"))` | the same F1 kept as `advisory`; `sr.judge([])` | the same judgement, not asserted, as for A and B |
| — | after the window: `aria-current`, Next's count, the status wait and read | after the window closed; they hear nothing |

So the steps are P2's. Two conditions are not, both from the probe run itself, not from this change: **NVDA's log level** (finding 1) and, under VoiceOver, **the verdict's source** (finding 3). Others are immaterial (INFERRED): retries 0 (P2's first attempt is the comparable one); the browser worker ran A and B before C, where P2's ran P1 (NVDA starts afresh for each test either way); and, with the server up, A's and B's unrouted requests (Chrome's `/favicon.ico`) now reach `vite preview` instead of a refused port.

## Acceptance criteria against evidence

1. **The cases: A, B, C at the IO level, then at the events depth; fifteen repeats.** Met (EXECUTED, unit test; READ, `probe.ts:229–237`).
2. **C is the site's page, P2's own; its URL in both modes is that path; not in `pages`; its routed name 404.** Met (EXECUTED, unit test; EXECUTED, the dry run opened it through `vite preview`).
3. **The probe file routes only the bare pages, and names C's runs.** Met (EXECUTED, unit test; READ, `:205–206`).
4. **The server starts for `pagination-end` and no other set; ordinary sr and push runs unchanged.** Met (EXECUTED, the config by set above; the listing 270 unchanged; no workflow, fixture or server file changed). CI already extracts `site` in every reader job, probe runs included (READ, `matrix.yml:284–290, 367–373`), and sets `E2E_PREBUILT`, so the server only serves.
5. **The listing: 90 runs; each N-chr shard 30, each case five times, its first six the six cases; each VoiceOver shard 18.** Met (EXECUTED, unit tests and the Node listing).
6. **C takes P2's steps, and nothing else.** Met for the steps (READ, the table above). Not met for the reader's start: finding 1.
7. **The status fact waits, and accepts "Page 12 of 12" or its repeat with U+00A0, without hiding a fault P2 would catch.** Met (READ, EXECUTED).
   - P2 reads no status text. Its only check is F1 of "Page 12" after `sr.without(after, "Page 12 of 12")`, which removes the status's words from each phrase by `normalise` and `replaceAll` (`sr.ts:547–558`). A trailing U+00A0 is left as a space either way. C's advisory is that same expression. So P2 and C do not disagree: P2 neither accepts nor rejects the form, and C's form check is the probe's own DOM fact.
   - DOM facts fail only a dry run (`sr.ts:1217`, in `judge`); a real run records them. So the fact cannot lose a real run. The `appears()` wait can, at its 10 s bound, but by then the 6 s window has ended and the status was written a frame after the Enter.
   - The wait cannot pass on a stale "Page 12 of 12": the effect empties `said` synchronously on each page change (`pagination.svelte:127–131`), so between the Enter and its frame the region holds "" (or "Page 11 of 12").
   - The scoped locator, `[data-slot="pagination"] [role="status"]`, is needed: the real page also has the site toaster's status, and the old unscoped `textContent()` would have met two.
   - A and B now also accept the U+00A0 form, which they never write. Harmless.
8. **The U+00A0 finding is described correctly.** Met (READ), with findings 2 and 4.
   - `pagination.svelte:121–132`: each page change sets `said = ""`, then, a frame later, `said = text` only if `spoken === n`. When Next's Enter comes before Page 11's frame, that frame writes nothing (`spoken` is 12), and Page 12's frame writes "Page 12 of 12".
   - `status.svelte:9–11, 35–42`: the region's last non-empty text is still "Page 12 of 12", from the first press. A non-empty text equal to it is a repeat, and is written with U+00A0.
   - **Is it intended?** Yes. `022ac` defines a repeat as "a non-empty text equal to the last non-empty text the region held", from the region's side, whatever the app meant between. The region held "Page 12 of 12", was emptied, and is given "Page 12 of 12" again. Without U+00A0, VoiceOver with Chrome would say nothing (`022ac`'s defect). That Page 11's words were never written is `027`'s one-frame rule: presses within a frame say only the last page. Both behave as specified.
   - A and B write plain text by construction: their status has no repeat rule. So the form is a real difference between the item and A, reachable by P2's steps, and the landing notes rightly name it as the first candidate, not a cause.
9. **The time bound holds within the 40-minute step.** Met (READ, the step times; INFERRED, the arithmetic). NVDA: 6.3 minutes for 20 runs at worst is 18.9 s a run, so 30 runs take about 9.5 minutes; even at 60 s a run, 30 minutes plus the server's 3 is inside `--global-timeout=2400000`. VoiceOver: 10.4 minutes for 12 runs at worst (`voiceover (webkit, 4)`, 00:45:04 to 00:55:26), so 18 take about 15.6; the spec's bound of 26 holds. The C runs wait for the status after the window, which a real run's status meets at once.
10. **`022by`'s reading rule gains a dated line: C is the reproduction check; the events anchor is Next's `EVENT_OBJECT_HIDE`.** Met for the anchor (READ, `022by…md:100`, matching the run memo §3). Partly met for C: finding 2.
11. **Failing first: six checks, all failing before the change.** Met (EXECUTED, 6 fail, 0 pass).

## Findings, most severe first

1. **Medium: C at the IO depth is not P2's reader condition** (`fixtures.ts:312`; `022bz…md:20` "C takes P2's steps, and nothing else"; `:70` "C passes on a runner: that runner did not reproduce P2").
   On every probe run NVDA starts with `general.loggingLevel` "IO" (`nvdaStartOptions(PROBE ? NVDA_LOG.io : null)`); P2 in a push run starts it with no level, so at NVDA's default, INFO. The reading rule now treats C's pass on a runner as P2's, and drops the runner. No run has compared IO with INFO: `022by`'s two depths compare IO with DEBUG, and in run 47722456202 nothing failed at either.
   Failure: a runner where P2 fails at INFO, and where the IO log's extra writes (a "Speaking" line per utterance) move NVDA's timing enough that C passes 5 of 5. The rule leaves that runner out with A's failures on it, and the dispatch reads inconclusive again, or pools from the wrong runners. The rule cannot tell this from "the runner did not reproduce".
   Fix (recommended, text only): in `022bz`'s "The fix" item 3, after "nothing else", add: "Its reader is not quite P2's: on a probe run NVDA logs at IO (`022af`), and in a push run at its default, INFO. So C's pass shows the runner did not reproduce P2 under the IO log." Say the same in `022by`'s dated line and in "What to read from it", and add: "If C passes on every runner while a push run in the same hours fails P2, suspect the log level before the runner." Also possible (code): give C's no-query case P2's own start, `nvdaStartOptions(null)`, by a `test.use` in its describe, so C at no query is P2 exactly, and C's `?events` case shows what a log changes. That makes A against C differ by the log level too, so it is the design lead's choice (roadmap §6 Q12).

2. **Medium: the two reading rules disagree on the pool, and "C passes" is undefined** (`022bz…md:70–72`; `022by…md:90, 100`).
   `022by`'s "The answer" pools "the N-chr runners where A failed at least once" at the IO depth. Its dated line adds only that C failing where A passes means "not faithful, do not rule". `022bz`'s "What to read from it" also leaves out every runner where C passes, and pools "C and A both fail" runners only. That narrows `022by`'s pool, but `022by`, the rule a reader applies, does not say so. Nor does either say what "C passes" is (none of its five IO runs failing? its events runs too?), or whether one runner where C fails and A passes stops the ruling on the others.
   Failure: B fails none anywhere. Runner 1: A 2 of 5, C 0 of 5. Runner 2: A 3 of 5, C 4 of 5. By `022by` as amended, runners 1 and 2 pool to A 5 of 10, B 0 of 10: "Kuiper's to fix". By `022bz`, runner 1 is left out; runner 2 alone has A 3 of 5, under the single-runner 4: "inconclusive". One dispatch, two answers.
   Fix: one rule, in `022by`'s dated line (the rule that governs), and `022bz`'s list made to match it. Recommended wording, for the design lead to settle (Q12): "C fails on a runner when at least one of its five IO-depth runs fails (its advisory F1 not empty); its `?events` runs are supporting only. The pool is the N-chr runners where C failed and A failed at least once at the IO depth; the thresholds apply to it as written. A runner where C failed and A never did is counted apart: it shows the bare page is not faithful there. If any such runner exists, the pool's answer is reported but not acted on until what the real page has that A lacks is found. A runner where C never failed is left out."

3. **Low: under VoiceOver, C's advisory is not P2's verdict** (`022bz…md:73`, "C is a control: P2's own steps on P2's own page"; `fixtures.ts:349`).
   P2's presence fault under VoiceOver waits for the clip's captions (`022bf` decision 11; `captions: recording !== null && READER === "voiceover"`). The probe calls `sr.judge([])`, so C's advisory is the log's F1 alone, and VoiceOver's log loses a focus name queued with a status (`022bf`). In run 47722456202, A "failed" 13 of 15 by the log under VoiceOver with Chrome, where P2 passes.
   Failure: C will likely "fail" most VoiceOver runs by its advisory, which reads as P2 failing there when it does not.
   Fix: in `022bz`'s "What to read from it", replace the last line with: "Under N-ff, C is a control: P2's steps on P2's page. Under VoiceOver its advisory is the log's alone, not P2's verdict, which rests on the captions (`022bf`); read C's clips by the caption route, or leave VoiceOver out of C's reading."

4. **Low: the probe file's comment says Page 11's frame "never came"** (`probe-pagination-end.probe.ts:101–102`).
   The frame comes; it writes nothing, since `spoken` has moved to 12 (`pagination.svelte:129–131`). The specification says it right ("Page 11's frame never writes").
   Fix: "when Page 11's frame wrote nothing, since the page had moved on, its last was Page 12's from the first press."

5. **Low: the dry-run frequency of the repeat form says nothing of a real run's** (`022bz…md`, Landing notes, "The dry run found a difference"; the roadmap row, "18 of 30 runs, then 7 of 30").
   The form appears when Next's Enter comes within a frame of Page 11's. Under a reader, `listen()` clears guidepup's log and starts its capture between Next's focus and the Enter (`sr.ts:886–895`), in a headed browser, so the gap differs from a dry run's. This review's dry run gave 5 of 30. The record's `said` will give the real figure.
   Fix: add to that landing note: "These counts are dry. Under a reader the gap before the Enter differs, so a real run's share is read from `said`, per runner and case."

6. **Low: nothing holds C to P2's steps** (`tests/unit/sr-probe.test.ts`, the `022bz` group).
   The group ties C's path to P2's `BUTTONS`, but not its steps. C is now the reproduction check, so a later change to P2 (a bounded wait after each press, as `022at` gave P3) would leave C silently different.
   Fix: a unit test that reads P2's body from `pagination.sr.ts` between `sr.open(BUTTONS)` and `sr.judge(`, and the probe's `end()`, and asserts the same step calls in the same order: `press(page, "Page 12")`, `press(page, "Page 11")`, `button(page, "Next page").focus()`, `sr.after(() => page.keyboard.press("Enter"))`, `sr.focused(`. The only addition before the window is the `probeLog` clear, under `if (want)`.

## Constitution checks

- §4.1 source, not a package: nothing an app installs changes. No file under `src/`, `static/` or `tokens/`.
- §4.3 tokens are the one source: not touched.
- §4.4 accessible by default, and proven: a probe, judging nothing. The fault it chases (P2) stays failing until a reading decides it. The change adds the evidence that decides whether the bare pages stand in for the item, which §4.4's "shown with evidence" needs before any reader line.
- §4.5 and §4.6: no dependency, `bun.lock` unchanged.
- §5: a small change, its six checks seen failing first (EXECUTED), reviewed here by someone who wrote neither. No pixel moves, so no visual review. The scorecard: no row moves (a harness change).
- §6: nothing pushed or tagged. The dispatch stays the design lead's (roadmap §6 Q9, Q12).

## Verdict

Does not land yet: Mediums 1 and 2 stand, both text in the two specifications' reading rules, with Lows 3 to 6 as write-ins. With them fixed it lands (land with fixes); the code needs no change.

## Disposition

_Answered in `a54474e` (022bz's Landing notes, "The fix round"): Medium 1, C's no-query case starts NVDA with `nvdaStartOptions(null)` (the design lead's ruling); Medium 2, one rule in 022by's dated line, in this review's wording; Lows 3 to 6 applied. Landed 2026-12-06 by the design lead.
