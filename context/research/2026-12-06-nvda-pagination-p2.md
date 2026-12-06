# NVDA with Chrome says Page 1 at pagination's end

- **Status:** complete.
- **Date:** 2026-12-06
- **Author:** a researcher
- **Question:** Push run [47711279904](https://github.com/plutosystemsco/design-system/actions/runs/47711279904) (`release/0.13.0` at `4ab9a2d`) failed `nvda (chromium, 2)` on `tests/sr/pagination.sr.ts:46`, "P2 the end: Next onto the last page moves focus to Page 12, which is spoken". Is that new, a flake, or a real fault, and whose? Could `022br` (a mismatch in any attempt is red) or `022bf` landing 2 have turned a flaky P2 red?
- **Stands on:** [`027`](../specifications/027-batch-a.md) (pagination; its keyboard table, "if the control vanished, focus moves to the current page"); [`022am`](../specifications/022am-paginations-end-words-read-whole.md); [`022q`](../specifications/022q-the-speech-suites-own-faults.md) decision 6 and [`022bf`](../specifications/022bf-voiceovers-captions-read-from-its-clips.md) decision 6 (P2 judges with the status's text taken out); [`022br`](../specifications/022br-a-mismatch-in-any-attempt-is-red.md); [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) decisions 2 and 3 (what a reader line needs); [`019f`'s run B](2026-12-05-019f-run-b.md) §8, which first listed this failure; [the ninth matrix run's phrases](2026-12-04-the-ninth-matrix-run/phrases-run-10.txt) (P2's passing phrase in run 10).
- **What it shapes:** the design lead's ruling on whose fault this is (roadmap §6 Q12), and the next step: a probe set, then a Kuiper small change or a reader line.

## How to read this memo

- **READ:** the runs' job logs, fetched on 2026-12-06 with the jobs API (`--allow-escape-sequences`, escapes stripped); run 47711279904's and 47686062460's `sr-nvda-chromium-2` artifacts (`error-context.md` per attempt, the blob report's `report.jsonl`), fetched with `gh run download` into a scratch folder outside the repository; and this repository's files at `4ab9a2d`.
- **EXECUTED:** the tables below were counted from those logs by `grep` and `awk`. No screen reader ran on this machine.
- **INFERRED:** our reasoning.

**Terms.** N-chr is NVDA with Chromium. An _attempt_ is one try of a test; CI allows two retries (`playwright.sr.config.ts`, `retries: 2`). The _after window_ is the 6 s capture after the key (`AFTER_MS`).

## 1. The answer

- **Not new.** Since 2026-12-05 05:47 (run 47485634546, at `802bb14`), P2 failed its first attempt under N-chr in 8 of 10 `nvda (chromium, 2)` jobs, and all three attempts in 7. It passed first time in the 6 jobs before that. (READ, §3.)
- **Not caused by `4ab9a2d`.** It passed at `dc34b89` (run 47686062460). Between `dc34b89` and `4ab9a2d` nothing changed in pagination, its example, `Status`, the speech harness, the workflow or the configs. (READ, §4.)
- **Not turned red by `022br` or `022bf`.** P2 has no ledger line, so `022br` cannot touch it. `022bf` landing 2 is VoiceOver's alone. The job is red because Playwright itself failed all three attempts, as it did in six runs before either landed. (READ, §5.)
- **A real misannouncement, owner unknown.** DOM focus is on Page 12 in every failing attempt. NVDA says "Page 1". A user would be told they are on the wrong page. The test is right. Whether Kuiper's focus move or NVDA with Chrome is the cause is not shown. (READ; INFERRED, §6.)
- **Recommendation:** no re-run as a fix, no test change, and no reader line yet. Dispatch a probe that compares the item as built with a focus-first variant, with NVDA's own log. (§7.)

## 2. What failed, on which attempts, with which phrases

Run 47711279904, job `nvda (chromium, 2)` (146277553979), shard 2 of 3, 30 tests on one worker. (READ.)

| Attempt | Time | Result | The after window |
|---|---|---|---|
| 1 | 16.4 s | F1 fault | "Page 12 of 12. list, with 6 items, 1, button, Page 1" |
| retry 1 | 16.4 s | F1 fault | the same, word for word |
| retry 2 | 16.6 s | F1 fault | the same, word for word |

- The fault in each: rule F1, "the focus target "Page 12" was not spoken whole", window `after`, `without: ["Page 12 of 12"]`.
- Both DOM facts hold in each attempt: the example's ready mark showed, and focus is on the `Page 12` button. The page snapshot shows `button "Page 12" [active]`, the status "Page 12 of 12", and a list of Page 1, an ellipsis, then Pages 8 to 12.
- Every other test in the shard passed, P1 and P3 included. The run is red on other jobs too (VoiceOver, browsers, `report`, `gate`). They are outside this memo.
- No NVDA log was uploaded. That step runs on a probe run only (`022af` decision 3).

**The passing phrase,** for comparison (READ): run 47686062460's P2, "Page 12 of 12. list, with 6 items, Page 12, button". Run 10 had the same (`phrases-run-10.txt`, line 136).

## 3. Whether it failed before

Every `nvda (chromium, 2)` job that ran P2, oldest first. "x" is a failed attempt; "ok" a pass. P1 is the test just before P2, on the same worker; its time is a rough gauge of the runner's speed. (READ.)

| Run | Commit | Event | P2 | P2's failing phrase | P1 time | Region |
|---|---|---|---|---|---|---|
| 44165431945 | `d6af0d4` | push | ok | | 18.4 s | eastus2 |
| 47464279351 | `db36482` | push | ok | | 18.0 s | centralus |
| 47469706983 | `164dc72` | push | ok | | 18.1 s | westus3 |
| 47474209246 | `f52ac09` | push | ok | | 19.4 s | westus2 |
| 47479673087 | `eb11f10` | push | ok | | 18.1 s | westus2 |
| 47481759253 | `bd96698` | push | ok | | 17.9 s | centralus |
| 47485634546 | `802bb14` | push | x x x | "… list, with 6 items, 1, button, Page 1" | 18.9 s | eastus2 |
| 47519835807 | `802bb14` | dispatch (run 12) | ok | | 18.2 s | westus2 |
| 47534964670 | `a8f8a1b` | push (run A) | x x x | the same | 19.8 s | eastus |
| 47540849215 | `0e4acb0` | push (run B) | x x x | the same | 19.6 s | northcentralus |
| 47582789563 | `d72bbf2` | push | x x x | the same | 19.7 s | eastus |
| 47591776331 | `05df82a` | push | x x x | the same | 19.6 s | eastus2 |
| 47597038366 | `b7654ac` | push | x x x | the same | 20.2 s | eastus |
| 47602820289 | `6585883` | push | x x ok | the same | 18.4 s | eastus2 |
| 47686062460 | `dc34b89` | push | ok | | 18.1 s | westus2 |
| 47711279904 | `4ab9a2d` | push | x x x | the same | 19.4 s | westus |

- **The phrase never varies.** All 23 failing attempts heard the same words. (READ.)
- **The earlier green run, 47582810584,** is the `022be` probe dispatch. A probe run loads only its probe file, so P2 did not run in it. Its push twin at the same commit, 47582789563, failed P2 three times. (READ.)
- **The same commit both passed and failed.** At `802bb14`, the push run failed P2 and run 12, a dispatch, passed it. (READ.)
- **The runner, every job:** image `windows-2025-vs2026` 20261129.326.1 from 47464279351 on, Chrome for Testing 156.0.8078.4, NVDA 2026.3 through guidepup-nvda 0.2.1. No pin moved across the onset. (READ.)
- **Slower runners fail.** In the jobs where P2 failed first, P1 took 18.4 to 20.2 s, median 19.6 s. Where P2 passed first, 17.9 to 19.4 s, median 18.1 s. Seven of the eight failing jobs ran in an eastern or north-central region. Five of the eight passing jobs ran in a western region. (READ, the counts; INFERRED, that runner speed is the variable. The two ranges overlap, and sixteen jobs is a small sample.)
- `019f`'s run B memo (§8) listed this as "N-chr P2 fails 3/3 … new since run 12". It pointed to `022at` as a lead. That lead does not hold: `022at` (`079be01`) is not in `802bb14`, where the first failure happened. (READ, `git merge-base`.)

**So it is a flake in the sense that the same code passes and fails.** But it fails far more often than it passes: since the onset, 3 of 26 attempts passed. A retry rarely saves it. (READ; INFERRED.)

## 4. What changed between the last pass and `4ab9a2d`

- `git log dc34b89..4ab9a2d` on `src/lib/registry/ui/pagination`, `src/lib/registry/ui/status`, `src/lib/registry/ui/button`, `src/lib/site/examples/pagination`, `tests/sr`, `playwright.sr.config.ts`, `scripts/ci`, `.github/workflows`, `package.json`, `bun.lock` and `src/app.css`: **no commits.** The whole diff under `src`, `tests`, `scripts` and `.github` touches five files: `src/lib/site/page/text-face.ts` and four budget files under `tests`. (READ.)
- Across the onset, `bd96698..802bb14` is `022as`, VoiceOver's recordings. Its recording fixture returns at once when recording is off, which it is for every NVDA job. Its workflow change is in the `voiceover` job only. (READ, `tests/sr/record.ts` `startAttempt`, `matrix.yml`.)
- The item last changed in `9a9330a` (`028d`, forced-colours borders) and `ac82458` (`022am`, the end words). Neither touches focus. (READ.)

## 5. Could `022br` or `022bf` landing 2 have turned it red?

**No.** (READ.)

1. `022br` changes only how `scripts/ci/report.ts` reads the `ledger-mismatch` annotation. That annotation exists only for a test with a ledger line. `tests/fault-ledger.ts` has no pagination line.
2. The red is Playwright's own. Each attempt failed, and `bun run test:sr` exited 1. That happened in six runs before `022br` (`1c407db`, 2026-12-06 11:36), 47485634546 to 47597038366.
3. A failed-failed-passed P2 is still "flaky" under `022br`, not red. Its job stays green, as 47602820289's did.
4. `022bf` landing 2 decides VoiceOver's held faults from its caption clips. The `nvda` job records no clip.

## 6. The likely cause

**What is known.** (READ.)

- In button mode, a press on Next runs `go()` in `pagination.svelte`. It sets `page`, awaits Svelte's `tick()`, finds the Next control gone and focuses the current page's button. The removal and the `focus()` happen in the same task.
- So the focused node, Next, is removed. Focus moves to Page 12 a moment later, by script.
- Pages 11 and 12 show the same list: Page 1, an ellipsis, Pages 8 to 12 (`paginationPages`, near the end). On the Enter, only `aria-current` moves, Next leaves, its placeholder (hidden and inert) enters, and the summary's text changes. The status says "Page 12 of 12" one frame later.
- NVDA speaks the status first and the focus second, when it passes and when it fails.
- When it fails, NVDA names Page 1, the list's first button, and never Page 12 within 6 s. No step of P2 ever focuses Page 1.

**What it suggests.** (INFERRED.)

- The phrase is not stale capture. Page 1 was never focused, so guidepup cannot have kept an older phrase about it.
- "1, button, Page 1" is not the shape of NVDA's focus report under Chrome. That report says the name, then the role: "Page 12, button" when P2 passes, "Previous page, button" in P3. Here the button's shown text, "1", comes first and its name last. That looks like NVDA's browse-mode report of a caret landing on the button, not a report of a focus event.
- So the likeliest story: Chrome reports the focused node's removal before the scripted focus. NVDA, in browse mode, re-renders its view of the page and puts its caret at the start of the list. The focus event for Page 12 is then dropped or not spoken. On a slower runner the two arrive in a different order or further apart. That fits the runner-speed pattern in §3.
- The passing phrase is out of step with the page too. Page 12 is the current page by then, but NVDA never says "current page" in Chrome (NVDA with Firefox does: "Page, 12, button, current page"). That hints NVDA reads Page 12 from a view built before `aria-current` moved.

**What it does not show.** Whether this is NVDA's, Chromium's or Kuiper's. Kuiper removes a focused node and then moves focus. That is legal, and NVDA should follow the final focus. But a Kuiper design that never removes the focused node would avoid the race altogether. Only NVDA's own log can tell whether NVDA received Page 12's focus event and what it did with it.

**The markup.** It looks conforming: a named `nav`, a list of buttons, `aria-current="page"` on the current one, and a polite status. This memo did not run axe. A reader line would need that shown in every engine (`022af` decision 3, first test).

## 7. Recommendation

**Recommended: a probe, then a Kuiper small change or a reader line by its result.**

1. **A probe set, `pagination-end`**, as a lane-E small change (`022af` decision 3, "A probe needs its set first"). Two bare pages, N-chr only:
   - **A, as built:** Next removed, then the current page focused after the update.
   - **B, focus first:** when the pressed end control will vanish (`to === pages` for Next, `to === 1` for Previous), focus the target first, then change the page. Page 12, or the other end control when narrow, already exists on the page before, so the focused node is never removed.
   - P2's steps and window, at least 5 repeats, on all three NVDA shards, so several runners are sampled.
   - NVDA's own log on. The IO level `022af` set records speech only. To see whether a focus event for Page 12 arrived, the log should also record events. NVDA 2026.3's logging levels and categories need checking against its source first.
2. **Reading it:**
   - If B is spoken right where A fails, on the same runners, **it is Kuiper's to fix.** A small change to `go()`: focus before the vanishing control goes. It changes no interface. `027`'s rule still holds, since focus still ends on the current page, or the other end when narrow. P2 is its check: it is already seen failing.
   - If A and B both fail, and NVDA's log shows Page 12's focus event arriving and "Page 1" spoken, **a reader line becomes possible,** culprit `nvda` or `chromium`. It still needs axe passing on the example in every engine, and a strong piece: the probe with NVDA's log, or NVDA's or Chromium's source at the pinned versions.
3. **Meanwhile:** the red `nvda (chromium, 2)` in 47711279904 is not `4ab9a2d`'s doing. A re-run of that job is allowed (roadmap §6 Q11, Q12), but since the onset only 3 of 10 jobs went green (3 of 26 attempts passed), and a green re-run would prove nothing.

**Not recommended:**

- **A test fix.** F1 asks for the focus target's name, and the DOM shows focus on Page 12. The phrase names another control. Widening the window would not help: the phrase is complete and Page 12 never follows within 6 s.
- **A reader line now.** It lacks a channel and a source reading. A probe without NVDA's log is only supporting evidence (`022af` decision 3).
- **The Kuiper change without the probe.** P2 passes on fast runners, so a few green runs after the change would not prove it. The probe compares A and B on the same runner.
