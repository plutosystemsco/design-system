# Review of 022bf — VoiceOver's captions read from its clips (landing 2, the built change)

- **Date:** 2026-12-06
- **Status:** in review; lands with fixes (0 High, 0 Medium, 5 Low)
- **Reviewer:** a reviewer; not the author. I wrote neither the specification, nor `022bn`, nor this code.
- **Reviewed:** branch `worktree-agent-a6022c0db9984f07e`, `git diff e6d40fb..72cf9e2`:
  - `b9793da`: landing 2's checks, written first;
  - `9d24a30`: the begin rule, held faults, and their readers through `standing()`;
  - `e01dbfb`: a held fault decided at the recording's teardown; `panelText()` removed;
  - `49b34c8`: the allow-list count for criterion 2.3's O1 case; `022q` decision 7's pointer;
  - `72cf9e2`: Landing notes and the roadmap row.

  Read against [`022bf`](../specifications/022bf-voiceovers-captions-read-from-its-clips.md) as amended by `022bn` ([its review and "Answered"](./022bn-an-f1-caption-must-begin-with-its-text-spec-review-2026-12-06.md)), landing 1's Landing notes and CI record, the builder's 13 rulings, and [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) decisions 6 to 8, [`022bj`](../specifications/022bj-a-reader-line-for-voiceover-with-chromes-message-double.md) and [`022br`](../specifications/022br-a-mismatch-in-any-attempt-is-red.md).
- **Re-ran:** macOS 26.5.2, Bun 1.4.4, Playwright 1.64.1, on `72cf9e2`. Nothing was left changed but this file; `git status` was clean after every step, and the real OCR helper was put back (SHA-256 `cd8194e8…`, as its `ocr.json` records).
  - `bun run check`: 2506 files, 0 errors, 0 warnings, exit 0.
  - `bun run lint`: all files use Prettier's style, exit 0.
  - `bun test ./tests/unit`: **2707 pass, 0 fail**, 86 files, 123 s, exit 0. No file timed out, so none needed `--timeout 30000`.
  - `bun scripts/site/release-check.ts --before-ci`: exit 0; its four CI-only checks skipped, as usual.
  - `SR_DRY=1 bun run test:sr --project=chromium --project=webkit`: **180 passed** (3.5 min), exit 0. No `captions.json` and no `recording.json` under `test-results/`.
  - Under Node, `bunx playwright test --config playwright.sr.config.ts --list`: 270 tests in 32 files; with `MUTATE=true`: 270 tests in 32 files.
  - The scorecard, `bun scripts/bench/kuiper.ts --rev HEAD` and `--rev e6d40fb`, both `--json`: the two files differ only in `at` and `rev`. **No row moves.**
  - Criterion 2.6 in real Playwright, and five mutations of my own: below.

## The honesty question: can a caption clear a fault that is Kuiper's?

Not by any path I could find. Each guard, read in the code and, where marked, broken on purpose:

- **Only L1, F1, O1 and B1 are held, all or nothing per call.** `holdable()` (`sr.ts`) asks the rule to be one of the four, a `window`, a `text`, and B1's `then`. `judge()` marks `pending` only when every fault of the call that no reader line holds is holdable (`rest.every(holdable)`). Otherwise it throws at once, holding nothing. READ; criterion 2.1's cases pass, EXECUTED.
- **Never held: an X0, a count rule, a focus fault, a fault with no window.** An X0's rule is `"X0"`, not one of the four. L2, L3, L4, U1, O2, O3, O3s, T1, T2, C1 and C2 are not in `HOLDABLE`. A derived window gives no `window`. And there is a second wall: `decide()` refuses a fault with no window, and `resolves()` refuses any rule but the four ("X0 is not a presence rule"). So even an X0 wrongly held would fail at the teardown. READ.
- **F1's begin rule.** `begins()` takes the caption's words as `holds()` does, takes out each `without` text, sets aside a leading run of words in `LEADS` (exact, whole), and asks one form's words to match the first words. `resolves()` applies it to F1 alone, only to condition 2, and tries every new caption of the window (`fresh.find`). The composer's "Send message, button" does not begin with "Message"; P2's "Page 12 of 12" is taken out before the rule; a word that only starts like a lead word ("linked") is no lead word. Conditions 3, 5 and 6 still use `holds()` anywhere. READ; criterion 2.3's six `022bn` cases pass, EXECUTED.
- **The breaker.** `finishAttempt` returns the shard's `tripped`, read after this attempt's strike and budget are counted. `settleHeld` then resolves nothing. A `finishAttempt` that threw returns null, and nothing resolves. READ; broken below.
- **An unresolved held fault fails the test with its reason.** `settleHeld` throws "rule faults (phrases: …): not shown by VoiceOver's captions (022bf): <rule> <text>: <why>" with the unresolved faults. A failed re-attach of `faults.json` fails the test too. READ; broken below; seen in a real run below.
- **A resolved fault is dropped through `standing()` and nowhere else.** `standing()` is the one filter. Its readers are `faultsOf` and `mismatch` (`tests/ledger.ts`), `srLogs` and `captureMarks` (`report.ts`), and `verdict()` (`derive.ts`). Every other reader of `faults.json` (`judged-texts.ts`) reads dry runs, which hold nothing. `resolved` is written only by `settleHeld`. READ (`git grep`).
- **`022br` still sees an attempt whose held fault did not resolve.** The fixture's error reaches the ledger fixture, which is torn down after `recording` now that `recording` depends on `ledger`. The matcher writes `ledger-mismatch` on that attempt, and `report.ts` reads it from any attempt. EXECUTED below: Playwright exits 0, `report.ts` exits 1, `unexpected`.
- **The fixture order.** `handOver()` runs first in `sr`'s teardown, before `022af`'s held-at-end failure. `recording` decides after the keep and the captions. The keep rule's `held` keeps a passing held attempt's clip, so its evidence exists. READ; seen in the run below ("kept (held)").

### Guards broken on purpose (EXECUTED; each restored with `git checkout`, then `git status` clean)

| Mutation | Run against | Fails |
|---|---|---|
| An X0 holdable: `(HOLDABLE.has(f.rule) \|\| f.rule === "X0")` in `holdable()` | `sr-harness.test.ts` | 1: the presence X0 and the mapped window |
| A tripped breaker ignored in `settleHeld` (`false && found.tripped !== null`) | `sr-record.test.ts` | 1: each failure to read keeps the fault (the breaker's case) |
| `settleHeld` never throws on an unresolved fault (`if (false && why.length)`) | `sr-record.test.ts` | 3: the unresolved fault, each failure to read, past the budget |
| Any one leading word set aside, not only `LEADS` | `sr-captions.test.ts`, `report.test.ts` | 9: the composer's renamed button, the field after it, the lead word, the controls, the replay (2.2 and 1.8) and the marks (1.7) |
| A call held without a recording (`captions` ignored in `judge()`) | `sr-harness.test.ts` | 2: no recording, NVDA and dry; landing 1's "no other field changes" |

The X0 mutation is caught by one check only. That is enough, and `resolves()` would refuse the X0 at the teardown anyway.

## Acceptance criteria against evidence

- **2.1** (holding) — met. Six cases in `sr-harness.test.ts`: presence faults alone held and `pending`, a later window still judged; each of twelve other faults beside an L1 throws and holds nothing; an empty window's X0 and a mapped window not held; no recording, NVDA and dry judged as today; a reader line's held L3 and a pending L1 in one call. EXECUTED (unit run) and READ.
- **2.2** (the replay) — met. `decide()` over `replay.json`: the four resolve with caption, frame and opening; the four stay with their reasons; the composer's focus names are `["Stop response"]`, which the builder read from the built page (Landing notes; READ, not re-read by me). EXECUTED.
- **2.3** (what never resolves) — met. Landing 1's twenty condition cases still pass, and the six `022bn` cases and the lead words' guard against `judged.json` pass. EXECUTED; the begin rule's guards proven by my fourth mutation and the builder's M1 to M6.
- **2.4** (never held) — met. L2, L3, L4, U1 and L2's and L3's follow-on X0s beside a holdable L1: nothing pending. EXECUTED.
- **2.5** (fail-safe) — met. No clip, the breaker, another display, no helper, revision 3 missing, the bound, the budget, the deadline and a derived window each leave the fault with its reason and fail the test. EXECUTED; the breaker and the throw proven by my mutations.
- **2.6** (the order, in real Playwright) — met. EXECUTED, my own throwaway file and ledger line (both removed), a scripted fake VoiceOver, `SR_READER=voiceover SR_RECORD=all SR_RECORD_SOURCE=pattern`, `--project=chromium --retries=2`, the blob reporter, `playwright merge-reports -c playwright.merge.config.ts`, then `scripts/ci/report.ts` in a scratch folder. A throwaway OCR helper stood in for the real one and read the window's frames as "Saved" on retries only (`SCRATCH_RESOLVE=retries`) or on every attempt (`all`):
  - **Attempt 1 unresolved, attempt 2 resolved.** The lined test failed both attempts; attempt 1 failed at the recording's teardown with "not shown by VoiceOver's captions (022bf): L1 "Saved": no new caption in the window holds "Saved"". The unlined test was flaky; its attempts' clips were kept as `held`. Playwright **exit 0**; `report.ts` **exit 1**, "ledger-mismatch (1): … the reader line does not hold a fault: L1 ("Saved" was not spoken whole)", `ledgered.json` `outcome: "unexpected"`, the summary "did not fail as its line says", and both attempt 2 resolutions listed "resolved: capture" with their frames.
  - **Every attempt resolves.** The lined test failed as its line says; the unlined test **passed** first time, kept as `held`. Playwright exit 0; `report.ts` **exit 0**; `outcome: "expected"`.
  - I did not repeat the builder's removal of `recording`'s dependency on `ledger`.
- **2.7** (the readers of faults) — met. `standing()` in `sr-rules.test.ts`; the matcher and `faultsOf` in `ledger-reader.test.ts`; `verdict()` in `mutations.test.ts`; `srLogs` and the summary's "resolved: capture" in `report.test.ts`. EXECUTED.
- **2.8** (local gates) — met. The gates above; `mutations.test.ts` passes, so every set's `expected.json` still equals its derivation. EXECUTED.
- **2.9 and 2.10** (CI) — not yet: the next push run, and a reader of its resolutions' frames within 14 days.
- **3.1** (the scorecard) — met: no row moves. EXECUTED.
- **`panelText()` and its helpers are gone** — met. `git grep` finds no `panelText`, `readPanel`, `PANEL_*`, `PanelRead` or `panelReads` outside `context/` and the unit test that asserts their absence. `osascript()` stays, for `captionPanel()`. `PROBE` stays, for NVDA's probe log. EXECUTED.

## The time budget

- **Held windows read into the reserve, and no further.** `captionsLimit({ held: true })` gives a held attempt at most `CAPTIONS_MS` (20 s) or what is left of the 120 s budget. The windows after its last held one are read only when the whole attempt fits outside the reserve (`budget − spent ≥ 40 s`). The 34-minute deadline is checked first, for held attempts too. READ; criterion 1.6's and 2.5's cases pass, EXECUTED. The "held windows first" case shows the held window decoded at 100 of 120 s spent, inside the reserve (Low 5).
- **The slot.** `settleHeld` is pure but one attachment; the slot's sum stays 80 s of 90. READ.
- **The 40-minute bound.** Captions still cost at most 120 s a shard, and nothing after the 34th minute. A held attempt that passes keeps its clip as `held`, the keep a failing attempt already had, so the recording's 180 s budget sees no new cost. Landing 1's longest test step was 29.35 minutes. INFERRED: shards shorten, since P2, P3, the composer and S8 stop retrying on the capture's faults. Criterion 2.9(d) is the evidence.

## The builder's 13 rulings

1. **Held windows first = every window up to the last held one, in time order.** Agree. Conditions 4 and 5 need every earlier window; reading the held one alone would leave them blind.
2. **The reserve.** Agree. One held attempt can spend the whole reserve, and a later one then stands; that fails safe.
3. **Decided only in its own window, read.** Agree, the duplicate window name included: a test that names two windows alike cannot resolve, which fails safe.
4. **The breaker resolves nothing.** Agree, as criterion 2.5 asks. Note: it also refuses an attempt whose own clip was sound but whose time tripped the 180 s budget. That costs a resolution, never makes one.
5. **Condition 7 reads every DOM fact the attempt recorded.** Agree: decision 8 words it so, and it is stricter.
6. **`pending` kept beside `resolved` or `unresolved`.** Agree.
7. **A resolution with no record is no resolution.** Agree.
8. **The failure's message in the judge's form.** Agree. It begins "rule faults", so `022af`'s matcher counts it a mismatch, as seen above.
9. **F1's reason names the begin rule.** Agree.
10. **`LEADS` carry `seen` and `at`.** Agree. The `main` entry's first citation is VO chr's log, which `022bn`'s review marked INFERRED for the panel; its second, T3's "main, list Filters 1 item", is a caption in `captions.tsv`, so the rule "each entry cites a caption" is met.
11. **The heading counts marks and resolved faults together.** I would rule otherwise. A mark means "the verdict stands"; a resolution means a verdict changed. One number hides which. And the line added for resolutions says "its attempt passed on it", which is false for a lined test (Low 2).
12. **`verdict()` takes ids or faults, drops resolved faults and X0s.** Agree.
13. **A fault held from an earlier call does not make a later call throw.** Agree. A later call that cannot hold still throws, and the earlier call's pending faults are still decided at the teardown.

## Findings, most severe first

1. **Low: the summary can mark "capture" a held fault the fixture refused** (`scripts/ci/report.ts`, `captureMarks`, the `for (const f of faults)` loop). `captureMarks` re-runs `resolves()` on every standing fault of a failed attempt, `pending` ones included. It does not see the fixture's own refusals: a tripped breaker, a window name used twice (`findLast` here, refused in `decide()`), a recording that did not finish.
   Failure: EXECUTED with a scratch script and `replay.json`'s P2 VO chr r0. Its F1 marked `pending` and `unresolved: "the recording's breaker tripped during the attempt: …"`, in a failed attempt. The summary prints "capture: … F1 "Page 12", captioned at 0.67 s", beside the test's failure, which says the captions were not used. No verdict changes, but the run's record says two things.
   Fix: in `captureMarks`, a fault with `pending: "captions"` is the fixture's to decide. List an `unresolved` one as "- unresolved: <head>: <rule> <text>: <unresolved>", from its record, and do not mark it. Mark only faults never held. Add a `report.test.ts` case: the P2 fault above gives no mark and one "unresolved" line.

2. **Low: the section's line for resolutions is wrong for a lined test** (`report.ts`, `captureSection`). "A held fault the captions resolved is listed as resolved: its attempt passed on it." In the run above, the lined test's attempt 2 resolved its L1 and still failed, as its line says.
   Fix: "A held fault the captions resolved is listed as resolved: the captions showed its text, so it is no fault (022bf decision 11)." And give the heading two counts, "(n marked, m resolved)" (ruling 11).

3. **Low: landing 1's deferred focus-name gap is not decided** (decision 8, "What remains"; landing 1's change review, Low 3). That note says descriptions (`aria-describedby`), a `fieldset`'s `legend`, a wrapping `<label>` and `title` are not focus names, "until landing 2 decides whether to read them, they belong with decision 8's 'What remains'". Landing 2 now changes verdicts, and it neither reads them nor writes them into "What remains".
   Failure: none today (landing 1's reviewer found no judged text of that shape, EXECUTED on the built pages). A later test whose window opens on a field described by a judged text would let the description, captioned late, resolve it.
   Fix: either `focusNamesIn` also reads the focused element's `aria-describedby` text and its `fieldset`'s `legend` (a fail-safe widening), or decision 8's "What remains" gains, dated: "*Added at landing 2's change review:* a focused element's description, its `fieldset`'s legend, a wrapping label of a group, or its `title`, spoken as focus lands and captioned late. They are not focus names, so condition 6 does not block them. No judged text has that shape today (landing 1's change review, EXECUTED). Criterion 2.10's reader is the check." The Landing notes say which.

4. **Low: `LEADS`' "Why it is safe" claims too much** (decision 8, condition 2, "*Why it is safe*"; `captions-match.ts`, `LEADS`' comment). "A lead word is a role, not a name. So setting it aside cannot let another element's name begin a caption." But `list` and `main` come before a container's name: "list Filters 1 item" is the list's role, then the list's name. Setting "list" aside lets a container's name begin the caption. Condition 6 blocks it when the container is an ancestor of what was focused at the window's start (T3). It does not when focus moves into a container entered in the window, whose name then begins the caption.
   Failure: none today. A false resolution needs the entered container's name to hold the F1 target's own name, with the target's name unsaid; no test has that shape.
   Fix: in decision 8 and the comment, replace the sentence: "A lead word is a role, not a name. Setting it aside can let a container's name begin a caption: `list` and `main` come before one. Condition 6 blocks a container around what was focused as the window opened. A container entered in the window is in 'What remains'." And add that to "What remains", beside the renamed element.

5. **Low: no case resolves a held fault inside the reserve** (`sr-record.test.ts`, "held windows first"). At 100 of 120 s spent, the case shows the held window decoded, but its fault then stands on condition 5, by the fixture's design. So "a held fault can still resolve after unheld windows used the budget" (decision 9) is shown only in parts.
   Fix: give that case a fixture whose held window resolves (no earlier caption holding "Page 12") at 100 of 120 s spent: `resolved`, with `notRead` naming the budget for the later window.

## Constitution checks

- §4.4, accessible by default, and proven: a caption excuses only a presence fault, only on new speech in its own window that no earlier caption, earlier log phrase or focus name explains, and, for F1 and O1, only with every DOM fact holding. Counts, absences, X0s and focus faults are never excused. A Kuiper fault the captions do not show fails the test, and with a reader line makes the run red through `022br`. No fault shown to be Kuiper's is passed.
- §4.1, §4.3, §4.5, §4.6: no item, token or site file; `package.json` and `bun.lock` unchanged; no new input.
- §5, the pipeline: checks committed first (`b9793da`), failing first as the Landing notes record; the rule change amends `022q` decision 7, with a dated pointer there and in the roadmap row; the screen-reader choices are the design lead's (roadmap §6 Q12). No owner question arises.
- §6: nothing pushed, tagged or merged by this review; one file committed.

## Verdict

Lands with fixes: no High or Medium; five Lows, each a write-in (two on the run summary's section, two on decision 8's record, one more test case). No caption can clear a fault that is Kuiper's.
