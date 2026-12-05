# Review of 022af — A reader's own fault is ledgered

- **Date:** 2026-12-04
- **Status:** in review; revise
- **Reviewer:** a reviewer; not the author
- **Reviewed:** the specification as drafted, at `28ae0ee` (branch `worktree-agent-addc1b3f3af66fa71`, on `db36482`). Read against `roadmap.md` §2 (row `022af`, "Lanes", "Rulings among a specification's options") and §6 Q7 and Q8; constitution §4.4 and §6 as amended 2026-12-04; `022` decisions 15, 16, 18, 19 and Q2, Q3; `019b` decision 9; `030` decisions 5, 6, 8, 11, 12, 15; run 8's memo §2.2 to §2.5; and the code at `db36482`: `tests/ledger.ts`, `tests/fault-ledger.ts`, `tests/sr/sr.ts`, `tests/sr/fixtures.ts`, `tests/sr/rules.ts`, `tests/sr/mutations/derive.ts`, every `tests/sr/*.sr.ts`, `playwright.sr.config.ts`, `scripts/ci/gate.ts`, `scripts/ci/report.ts`, `scripts/site/release-check.ts`, `.github/workflows/matrix.yml`, and their unit tests. Playwright 1.64.1's worker, `node_modules/playwright/lib/worker/workerProcessEntry.js`.
- **Re-ran:**
  - `bun test tests/unit/fault-ledger.test.ts tests/unit/release-check.test.ts tests/unit/mutations.test.ts tests/unit/sr-harness.test.ts tests/unit/gate.test.ts` → 103 pass, 0 fail, exit 0. The baseline the build starts from.
  - A scratch script (in the session's scratchpad, not committed) drove `ledgerFixture` with a stub `TestInfo` holding two `faults.json` attachments: `[]`, then `[{ rule: "L3" }]`, as two `judge()` calls make them. The fixture reported "no L3 fault; the test failed before its rules ran" and set `expectedStatus` to "passed". The fixture reads the **first** attachment (finding 1).

## The two claims the specification makes about the code

1. **"`gate` already passes ledgered failures"** (decision 9). True. READ. `gate.ts:53–57`: a full run passes only when every job's result is `success`. A reader job's result is the exit code of `bun run test:sr` (`matrix.yml:240`, `:288`). A ledgered test is marked `test.fail()` (`ledger.ts:194`). When it fails, its outcome is "expected", and Playwright exits 0. A mismatch sets `expectedStatus` back to "passed" (`ledger.ts:198`), so the outcome is "unexpected" and the job fails. `report.ts:219–225` also exits 1 on the `ledger-mismatch` annotation. One qualifier: with `retries: 2` (`playwright.sr.config.ts:41`) and no `failOnFlakyTests`, a ledgered test that passes on one attempt and fails as its line says on another ends "flaky", and its job is green (finding 7).
2. **"A screen-reader test stops at its first rule fault"** (decision 7). True at the grain of a `judge()` call. READ. `sr.ts:666–680`: `judge()` adds the faults to `this.faults` and asserts that the whole cumulative list `toEqual([])`, so the first call holding a fault throws. Its reach today is narrow. Every speech test but one calls `judge()` once, at its end, after all its windows. The exception is `dropdown-menu.sr.ts`'s sub-menu test, which judges an X0 and then returns. So what decision 7 holds back is mostly faults in the same, final call. Decision 6's `says` matters more than decision 7's holding, for today's tests (finding 13).
3. **Not claimed, but checked, because decision 7 depends on it.** The `sr` fixture's teardown error is in `testInfo.errors` before the ledger fixture reads them. READ, Playwright 1.64.1. `teardownScope` tears test fixtures down in reverse order of creation (`workerProcessEntry.js:268–284`). The automatic `ledger` fixture is made first, so `sr` is torn down before it. Each teardown runs inside `_runWithTimeout`, whose `catch` calls `_failWithError` at once (`:203–212`, `:1130–1150`). So the ledger fixture sees the error. This is undocumented behaviour, like `022`'s `expectedStatus` write (finding 8).

## Does it do what the owner ruled, no more and no less?

The ruling: a failure shown with evidence to be the reader's or its browser's fault takes a ledger line with its reason, its evidence and a review date; it does not block the tag; every other job must be green; every other ledger line still blocks.

- **Every other job green.** Kept. `gate` is unchanged, and a reader-lined failure that fails another way is red (decision 8). Met in design, but with three holes that let another failure pass as the reader's (findings 1, 2 and 4).
- **Every other line blocks.** Kept. `ledgerCheck` refuses any Kuiper line (decision 10).
- **A reader line does not block.** Kept, while its review date holds.
- **More than the ruling.** A reader line past its review date refuses the tag (decision 5). The ruling names a review date and no consequence. Refusing is the natural reading, and the design lead's to make. No finding.
- **Less than the ruling.** Two rules refuse a line that the ruling would allow: no test may hold reader lines in every pair (decision 8), and a known conforming workaround makes the fault Kuiper's (decision 3). Both are defensible. Neither is named as a narrowing of the owner's ruling (finding 9).

## Acceptance criteria against evidence

Each line says whether the criterion can be counted and seen failing first. INFERRED unless marked.

1. **The line's shape** — countable; fails today (READ: `changeFault(undefined)` at `fault-ledger.test.ts:90` gives "not a small change's number"). Gaps: no case for a `memo` that does not name the line's `file`, and "one sentence" for `shown` has no stated test (finding 14). The valid fixture line needs a real memo and review file; name them.
2. **Kuiper lines untouched** — countable. Not a seen-failing check (it is a no-regression check), which is fair for it.
3. **The matcher** — countable; fails today (READ: no `faults` branch in `mismatch`). Missing the cases findings 1, 2 and 4 need: a later, independent X0 beside named faults; a later attachment holding a new fault; a `says` that matches a rule's own wording.
4. **Holding back** — countable; fails today (READ: `judge()` throws on the first fault). It tests `Sr` alone. The fixture's teardown failure, and its timing against the ledger fixture, are not exercised by any criterion (finding 8).
5. **Every pair, and the witnesses** — countable, fails today. Its witness half conflicts with the derived `expected.json` (finding 3).
6. **The release check** — countable; fails today (READ: `ledgerCheck` refuses any non-empty ledger, `release-check.ts:56–68`).
7. **The summary** — countable; fails today. No unit test of `report.ts` exists today (READ), so the new file is right.
8. **The annotations** — countable; fails today.
9. **The words** — not mechanical as written: "a sentence that says the tag waits for an empty ledger" is a judgement (finding 14).
10. **The gates** — countable. A no-regression check.
11. **The first run** — countable once, in CI. No reader line exists then, so it proves nothing about the reader path (finding 8).
12. **The measure** — countable.

## Findings, most severe first

1. **High. The matcher reads the first `faults.json`, so a new fault in a later `judge()` call is hidden** (decision 6, spec lines 119–123; decision 7, lines 135–141; Design, line 288; code: `tests/ledger.ts:151`, `scripts/ci/report.ts:161`).
   Every `judge()` call attaches the cumulative faults as a new `faults.json` (`sr.ts:668`; Playwright's `attach` appends, `workerProcessEntry.js:1185–1186`). `faultsOf` and `report.ts`'s `attachment()` both take `.find()`, the first. `sr-harness.test.ts:409` reads `.at(-1)`, the last. Today this is latent: a test ends at its first faulting call. Decision 7 is what makes a test go on judging after a fault.
   Failure: a reader line holds L3 in window one. `judge()` #1 attaches `[L3 held]`. Window two has a new L1 fault of Kuiper's; `judge()` #2 throws "rule faults" and attaches `[L3, L1]`. The matcher reads attachment #1: every fault is named, at least one matched, and the only error is the judge's own. No mismatch. The run is green over a Kuiper fault. EXECUTED in its mirror form: with `[]` then `[L3]` attached, today's fixture reports "no L3 fault" (Re-ran, above).
   Fix: decision 6 and the Design say the matcher, `srLogs` and any reader of `faults.json` read the last attachment, or `Sr` attaches once, at the fixture's end. Criterion 3 gains the two-attachment case. `faultsOf` and `attachment()` join the Scope.

2. **High. A "follow-on X0" cannot be told apart afterwards, so an independent X0 passes as the reader's** (decision 6, lines 121 and 125; decision 7, line 141; code: `tests/ledger.ts:122–125`, `fault-ledger.test.ts:58–62`).
   Decision 6 says the matcher accepts an X0 that is "follow-on". The matcher sees only `faults.json`, which records no call and no cause. Today's `fault` branch accepts any X0 beside the named fault, and a builder will copy it. Decision 7's "an X0 in the same `judge()` call as a held fault is held" is also too wide: a test that judges O2 and L1 in one call would hold O2's X0 ("the walk did not end inside", `rules.ts:461`), which is a focus fault of Kuiper's, beside a held L1.
   Failure: a reader line names L3 for each message. In a later window the alert says nothing, so L1 returns X0 "L1: the after window is empty" (`rules.ts:157`). That is a silence a Kuiper regression would cause. It is thrown alone, as decision 7 says. The matcher sees named L3 faults and an X0 beside them, treats the X0 as follow-on, and passes. The same holds for an `appears()` timeout X0 or a stall X0 from `open()`.
   Fix: make "follow-on" structural, not inferred. `Sr` marks each fault it holds (`held: true`) in `faults.json`. It holds an X0 only when the X0's own rule depends on a held fault for the same text: today, an L2 or L3 X0 "L1 does not hold" beside a held L1 for that message. The cleanest form is for the rules to return a follow-on X0 with the rule it follows (`after: "L1"`, `text`). The matcher then requires every fault in the last `faults.json` to be marked held. Criterion 3 and 4 gain: a later X0 alone, beside named faults, is a mismatch; an O2 X0 in a call with a held L1 is thrown.

3. **High. Mutation runs are not taught about reader lines; the first reader line breaks them** (decision 8, fourth bullet, line 152; criterion 5; code: `tests/sr/mutations/derive.ts:80–115`, `:210–242`; `mutations.test.ts:118–124`).
   `expected.json` is derived, never written: every test whose rules hold a patch's fault and whose `hears` reaches its target is expected to fail under every pair not in `notProvable`, and `mutations.test.ts` requires the file to equal its derivation. So decision 8's rule, "refuses an `expected.json` entry for a test and pair that a reader line holds", fails the unit tests as soon as a reader line lands on any test a patch reaches. Run 8's likely first line, the error summary's insertion test, is patch 4's and patch 7b's witness (`019b` decision 9). The only escape the code has, `notProvable`, is per patch and pair: it drops that patch's proof for every test in that pair, and needs a run id. Separately, on a mutation dispatch `verdict()` reports every failed test that no patch expects (`derive.ts:226`). A reader-lined test fails in its pair on every run, so every mutation dispatch reports "failed, and no patch expects it", `report` exits 1, and the mutation `gate` fails.
   Failure: a reader line on the insertion test under NVDA with Firefox. `bun run test:unit` fails in the `checks` job, so `gate` is red; and once that is worked around with `notProvable`, every `mutate` dispatch is red.
   Fix: `derive()` and `verdict()` take the reader lines. `derive()` skips each (test, pair) cell a reader line holds, and `witnessFaults()` reports a witness held by a reader line as unprovable there, naming the line, as `019b` decision 9 did by hand. `verdict()` ignores a failure in a reader-held cell that failed as its line says. `derive.ts` joins the Scope; criterion 5 is rewritten to these cases.

4. **Medium. A `says` may be any substring, so a generic one turns a reader line back into `{ fault: "L3" }`** (decision 2, `expect` row, line 50; decision 6, line 121).
   The unit check is "each `says` non-empty". The matcher is "its message contains". Every L3 message holds "was read twice" (`rules.ts:246`, `:253`); every L1 message holds "was not spoken whole" (`:159`). A line with `says: "was read twice"` accepts any L3 fault on any text, which is the exact hiding decision 6 exists to stop.
   Fix: match the quoted form. Rule messages quote each spoken form as `"…"` (`shown()`, `rules.ts:84–87`). The matcher requires the message to contain `"${says}"`, quotes included, so `says` must be a whole message the test judges. `fault-ledger.test.ts` also refuses a `says` that is not a string literal in the line's test file. One predicate, exported from `tests/ledger.ts`, serves both `Sr`'s holding and `mismatch`, so the two cannot drift.

5. **Medium. The honesty guards check that files exist, not that they bear on the line; and a self-filed open issue counts as evidence** (decision 2, `memo` and `agreedIn` rows, lines 55–56; decision 3, `tracker`, line 78; Q1).
   - `agreedIn` passes for any file under `context/reviews/`, such as this review, or a review of another change. A wrong path is caught only if the change review notices.
   - `tracker` accepts an issue "open or confirmed". Under Q1's recommended answer, the design lead writes the report and the owner files it. An open issue that Pluto Systems filed and no maintainer has triaged is Kuiper's own claim, restated. It would then be "strong" evidence for itself.
   Fix: `fault-ledger.test.ts` requires the `agreedIn` record to name the line's file, title and pair, and to be dated on or after `checked`. Decision 3: a tracker issue counts when the culprit's maintainers have confirmed it (a triage label, or a maintainer's comment saying it reproduces); an issue Pluto Systems filed counts only once confirmed. Until then it is listed as supporting, like `pairing`.

6. **Medium. A probe has no stated way to run, and cannot tell the reader from the capture path** (decision 3, `probe`, line 79; Scope out, line 329).
   - The route: a probe is bare HTML kept in a memo's folder. `playwright.sr.config.ts` collects only `tests/sr/*.sr.ts`, and the web server serves the site. No workflow input runs a probe, and the specification changes no workflow. `matrix.yml` runs on pushes to `main` and `release/**` and on dispatch (`:11–26`). Agents may push only the release branch after a reviewed landing (§6 Q8). So a probe needs a scratch branch that someone pushes and dispatches, or a probe that lands in the release branch and runs on every push. Neither is said.
   - The inference: a probe goes through the same guidepup capture as the Kuiper test. If the capture doubles or drops a phrase, the probe reproduces that too. It shows "not Kuiper's markup", not "the reader's". The page would then tell app teams that NVDA has a fault a user never hears. `022` decision 16 makes such a fault a harness fault, Kuiper's to fix in lane E.
   Fix: decision 3 states the route (the recommended one: a scratch branch, `matrix.yml` dispatched on it with no workflow change, by the owner or under a standing permission he gives; see the missing questions below). A probe counts as strong evidence when it is paired with a second channel: the reader's own speech log for the same moment (NVDA's log at the input/output level, say), or the culprit's source. Say also that the culprit can never be the driver: a guidepup or capture fault is a harness fault.

7. **Medium. A reader-lined test that passes on some attempt ends "flaky", green, and nothing at the tag looks** (decision 8, first bullet, line 149; decision 12, line 202).
   With `retries: 2`, a reader-lined test that passes on attempt 1 is retried, fails as its line says on attempt 2, and ends "flaky". The job is green (`022` decision 18 sets `failOnFlakyTests` for browsers only). Decision 8 says the summary lists it. The release check reads the ledger and the run's `gate`, not its flakes. `022` decision 18's release-run rule covers a test that passes on retry with no line, not one that sometimes passes under a line. So a reader fault that comes and goes, or a Kuiper fix that half works, stands through the tag. A fault the reader shows only some of the time is also weaker evidence than the line claims.
   Fix: decision 8: a reader-lined test that passed on any attempt is marked in the summary, "**passed on an attempt; its line must be reviewed**". On a release run it blocks the tag until the line is reviewed (renewed with that run in its memo, or removed). In `030`'s terms this is condition 7's check of *R(C′)*, widened to reader-lined tests.

8. **Medium. Nothing proves the holding path in a real Playwright run before the first reader line depends on it** (decision 7; Design, "Holding back", lines 293–296; criteria 4 and 11).
   Criterion 4 drives `Sr` with a fake reader. The rest of the path is in Playwright: `sr`'s teardown throws, the error reaches `testInfo.errors` before the ledger fixture reads them, and `test.fail()` turns the outcome "expected". It works in 1.64.1 by its source (claim 3 above), and it is undocumented. Criterion 11's first run carries no reader line, so it shows nothing. `022` met the same risk with criterion 19, a local run with a scratch line and a scratch test, re-run on every Playwright bump.
   Fix: a criterion like `022`'s 19, local: a scratch `.sr.ts` with a fake reader, non-dry, and a scratch reader line. Three outcomes: faults only as the line says, the run is green; the same plus a new fault in a later window, red with `ledger-mismatch`; no fault, red. It joins the list re-run whenever Playwright is bumped (`ledger.ts:15–18`). The Design's "if the build finds…" paragraph then becomes this criterion's READ basis.

9. **Medium. Two rules narrow the owner's ruling without saying so** (decision 3, "no conforming way around it", line 83; decision 8, every pair, line 151; decision 11, "at least one cell passes", line 186).
   The ruling says a fault shown to be the reader's "takes a fault-ledger line … and does not block the tag". Decision 8 refuses a line whenever every pair fails the test, even if each pair's fault is shown, by source, to be its own. Decision 3 makes a reader's own fault Kuiper's whenever a conforming workaround is known. Both are sound, and the second follows constitution §4.4's "a finding to fix, never a limit to record". But each refuses a line the ruling grants, and the specification calls neither a narrowing.
   Fix: say in each decision that it is stricter than the ruling and why. Ask the owner, or record each as a design-lead ruling he may reverse (see the questions below; the reviewer recommends asking, since the owner ruled this himself on the same day).

10. **Medium. The `030` amendments belong in `030`, and decisions 11 and 13 disagree on what changes there** (decision 11, lines 180–198; decision 13, row `030`, line 219; Design, "`030`'s added checks", lines 306–311).
    `030` is unbuilt. It is not yet a record (`context/README.md`: "a landed specification is a historical record"), and it has its own reviewed criteria and owner answers. Decision 11 rewrites its grade table, aggregation, report shape, status line and condition 5, and adds four checks to its criteria. Decision 13 says only "pointer lines" go into `030`. A builder of `030` would then read a reviewed specification whose text is wrong in five places, and whose correction lives in another. The four `030` checks cannot be counted when `022af` lands. Decision 13's `030` line list also omits criterion 8's "`ledger` above 0" (`030` line 763), which stays true only under the new Kuiper-only count.
    Fix: keep in `022af` only the interface `030` reads: `kind`, the reader fields, the `ledger-reader` annotation, and the rule that a reader line past `reviewBy` blocks. Move the grade, aggregation, page words and publishing rule into `030`'s own text, as a dated amendment with its own spec re-review, before `030` is built. Q3 moves with it. If they stay here, decision 13 must say `030`'s text changes, not only its pointers.

11. **Low. The 90-day limit is a fair choice; its reason is not the run's** (decision 5, line 97).
    90 days is within the design lead's power (roadmap §2, "Rulings"), and it brings a line back at least once between minor releases. But the matrix pins its readers and browsers: Playwright 1.64.1's browser builds, and NVDA through `@guidepup/setup` and guidepup's manifest (`022` decision 17). A new culprit release reaches the run only when a pin moves; the `macos-26` image's point releases are the exception. So the time limit is about what users run, not about what the run sees.
    Fix: keep 90 days. Add an event: a line falls due when a pin of its culprit moves (a Playwright bump, a guidepup or setup bump, a runner image whose macOS version differs from the line's `versions`). The summary prints the run's versions beside each line's `versions`, so that difference is seen.

12. **Low. A publishing build's refusal does not take down a page already published** (decision 11, "Publishing and the tag", line 196).
    The *Why* says "a page must not tell app teams that a fault is the reader's when no one has checked that claim in 90 days". A deployed page keeps saying it after `reviewBy`; the refusal stops only the next deploy. The page does print "To be reviewed by {reviewBy}", which is the honest part.
    Fix: reword the *Why*: "no new page is published with a reader claim past its review date; a page already published shows its review date."

13. **Low. Decision 7's holding has little to hold, in today's tests** (decision 7, lines 133–141).
    All speech tests but one judge once, last (claim 2). So "every window after the reader's fault still runs" adds almost nothing today, and most of findings 1, 2 and 8 come from the machinery it adds. It does make the general case safe, and future tests may judge per window.
    Fix: none required. State the reach in decision 7, so a later reader does not overrate it. A simpler alternative, for the design lead to weigh: allow a reader line only on a test whose single `judge()` call is its last statement, checked statically, and drop holding.

14. **Low. Two criteria are not mechanical** (criteria 1 and 9).
    Criterion 9's "a sentence that says the tag waits for an empty ledger" has no pattern. Criterion 1's "`shown`: one sentence" has no test.
    Fix: criterion 9 names its search, and every hit must name the readers' exception or `022af`. For example `rg -n -i -e "until (it|this list|the ledger) is empty" -e "empty (fault )?ledger" -e "ledger is empty" -e "non-empty ledger" tests scripts context/handoff.md`. EXECUTED at `28ae0ee`, it finds six lines, the three criterion 9 names among them. The skip line at `release-check.ts:92` does not say "empty", so `headers.test.ts`'s new skip-line check covers it, not the search. Criterion 1: "one sentence" means one terminal `.`, `!` or `?`, at the end; and it adds the refused case "a `memo` that does not name the line's `file`".

15. **Low. The cell grade needs a precedence** (decision 11, "The grade", line 184).
    A cell can hold a test that fails as a Kuiper line says and another that fails as a reader line says. `030`'s table reads row by row, and the new row does not say which wins.
    Fix: fault over reader fault over pass. (This moves to `030` with finding 10.)

## The owner questions

Roadmap §2, "Rulings among a specification's options": the design lead decides a choice among a specification's options and records it; the owner may reverse it. Only a push, a tag, a public commitment or a new direction must be asked.

- **Q1, who files upstream.** The owner's. Filing is a public act in Pluto Systems' name and needs an account and a permission only he can give. Keep it. Add finding 5's consequence to its text: an issue Pluto files is not strong evidence until the culprit confirms it.
- **Q2, is a second pair enough alone.** The design lead's. The ruling (§6 Q7) says only "shown, with evidence". The list "source, a bare-HTML probe, or a second reader passing" is the `022af` row's summary, written by the design lead in the same commit (`db36482`). Requiring more than the row's "or" stays inside the ruling. Rule option 1, record it in the specification, and the owner may reverse it.
- **Q3, the status line's clause.** The design lead's as asked: a wording choice on an unbuilt page, within the form the owner chose in `030` Q4. It belongs to `030`'s amendment (finding 10). But it hides an owner question that the specification does not ask: whether Kuiper's public pages may say "This is a fault in {Culprit}, not in {title}", naming another company's product as at fault. Q1 treats a filed issue as a public act in Pluto's name. A page on the public site is at least as public.
- **Q4, whether §2.5 needs words.** The design lead's. It is a reading, and it follows from the owner's own words ("does not block the tag"), which §2's release conditions serve. Record the reading in the specification and in the landing notes. Only the owner amends the constitution, and he can ask for words if he wants them.
- **Missing, for the owner:**
  - **The narrowings** (finding 9). Recommended: keep both, the every-pair rule and the workaround rule. Other options: drop the every-pair rule and let `030`'s "at least one cell passes" carry it; or drop both.
  - **The probe's route** (finding 6). Recommended: the owner pushes a scratch probe branch and dispatches `matrix.yml` on it, and the run id goes in the memo. Other options: a standing permission for agents to push `probe/**` branches and dispatch on them; or no probes, so source and confirmed tracker issues are the only strong evidence.
  - **Public naming of the culprit** (under Q3, above). Recommended: yes, as decision 11 words it, with the evidence linked and the review date shown. Other options: name the culprit only in the checks table's linked memo; or say "a fault in a screen reader" with no name.

So, of Q1 to Q4, only Q1 truly needs the owner. Three questions the specification does not ask do: the two narrowings, the probe's route, and the public naming of a culprit.

## Constitution checks

- §4.1 source, not a package: nothing an app installs changes. Met.
- §4.3 tokens: no colour or size. Not engaged.
- §4.4 as amended: the specification builds the exception and keeps every other failure blocking. Findings 1 to 4 and 7 are where another failure could pass as the reader's; once fixed, met.
- §4.5, §4.6: no dependency is added. Met.
- §5: a reader line is agreed in a change review by someone who wrote neither the memo nor the line (decision 4). Met in design; finding 5 makes the link checkable.
- §6: the specification commits, pushes and tags nothing. The probe route (finding 6) is where a push would be needed, and it must be asked.

## Verdict

Revise. The specification is not fit to build yet: findings 1 to 3 (High) and 4 to 10 (Medium) stand. The direction is right and the owner's ruling is met in outline. Each fix is local: read the last `faults.json`, mark the faults the judge held, teach `derive()` and `verdict()` about reader lines, quote `says`, link the evidence, state the probe's route, and move the page rules into `030`. Decisions 6 to 8 and 11 should be re-reviewed after the changes.

## Disposition

_Pending the author's answer._
