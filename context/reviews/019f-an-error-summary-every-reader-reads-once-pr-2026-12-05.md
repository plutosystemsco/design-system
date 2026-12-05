# Review of 019f — An error summary every reader reads once

- **Date:** 2026-12-05
- **Status:** in review. Landing A: lands with fixes (two Lows, both write-ins to the record). Landing B: lands with fixes (five Lows; no High, no Medium).
- **Reviewer:** a reviewer; not the author
- **Reviewed:** two landings on `ab13ff4` (`release/0.13.0`), branch `worktree-agent-a3080f9962edb54d1`, judged separately. **Landing A:** `eab2e0c` (the refused sign-in's speech test, and both mutation sets' `expected.json` re-derived). **Landing B:** `af395e4` (its checks, seen failing on `019e`'s item) and `6742db7` (the item, its page, the changelog bullet, the upgrade step, patches 4 and 7b, the ledgers, the scorecard row). Read with [the specification](../specifications/019f-an-error-summary-every-reader-reads-once.md) (decisions, the 18 criteria, Review response, Landing notes), [its spec review](./019f-an-error-summary-every-reader-reads-once-spec-2026-12-05.md), [the probe memo](../research/2026-12-05-the-019f-probe-run.md) and [`019d`](../specifications/019d-a-long-error-message-wraps-at-320-px.md). I also read `tests/sr/rules.ts` (L1, L3 and their X0s), `tests/sr/sr.ts` (`judge`, `fact`, `appears`, the dry window), `alert.svelte`, the sign-in block's stand-in server, `tests/unit/mutations.test.ts`, and run 10's phrases at the lines the spec cites (`phrases-run-10.txt` 246, 574, 1138, 1619).
- **Re-ran:** macOS on Apple silicon, Bun 1.4.4, Playwright 1.64.1, Svelte 5.57.3 (the pinned one). Each landing in its own scratch clone, with `node_modules` cloned from the worktree (a symlinked `node_modules` breaks `svelte-check`'s `$app/tsconfig` and `rename.test.ts`'s tree walk; neither is the change's fault, and both pass on a real copy). `E2E_PREBUILT=1` on ports of my own, after `bun run build`.
  - **Landing A, at `eab2e0c`:**
    - `bun run check` → 2,461 files, 0 errors, 0 warnings, exit 0.
    - `bun run lint` → clean, exit 0.
    - `bun test ./tests/unit` → 2,305 pass, 0 fail, 78 files, 59.5 s, exit 0. No file hit the 5 s timeout, so none was re-run at 30 s.
    - `bun run build` → exit 0. `bun scripts/site/release-check.ts --before-ci` → exit 0, with its four named CI-only skips.
    - `error-summary.spec.ts`, all six projects → 138 passed, exit 0.
    - The dry speech suite (`SR_DRY=1`), every `.sr.ts`, `chromium` and `webkit` → 176 passed, exit 0; "a refused sign-in" passed in both.
  - **Landing B, at `6742db7`:**
    - `bun run check` → 2,461 files, 0 errors, 0 warnings, exit 0.
    - `bun run lint` → clean, exit 0. `bun scripts/lint-literals.ts` → 0 literals in item files, 2 allowances.
    - `bun test ./tests/unit` → 2,316 pass, 0 fail, 78 files, 59.1 s, exit 0. No file timed out.
    - `bun run build` → exit 0, and `git status` after it shows no tracked file changed: the committed `error-summary.json` copies and the thumbnails' manifest are what the tree builds.
    - `bun scripts/site/release-check.ts --before-ci` → exit 0, the same four skips.
    - `error-summary.spec.ts`, all six projects → 156 passed, exit 0.
    - The summary's other checks in `firefox-light`, `firefox-dark`, `webkit-light` and `webkit-dark` (`blocks.spec.ts`, `primitives.spec.ts` and `keyboard.spec.ts`, filtered to the summary, sign-in and "a callback that rejects": tests 1, 3b, 4, 28, 30, 31, E1, E2 and the keyboard test) → 56 passed, exit 0.
    - The dry speech suite, every `.sr.ts`, `chromium` and `webkit` → 176 passed, exit 0.
    - The full Chromium e2e (`chromium-light`, `chromium-dark`, `perf`; 6 workers) → 4,075 passed, 126 skipped, 5 failed, 26 did not run, 19.4 min, at a load average between 15 and 80 on 10 cores. Four failures are the two known ones, `code.spec.ts` E6 and E7 in both schemes (E7 "expected to fail, but passed", its ledger line's own case). The fifth is `keyboard.spec.ts` "the shell › 4." in `chromium-dark`, `press` timing out at 30 s; the app shell's sidebar trigger, which this change does not touch. Re-run alone, 3 times in each Chromium project: 6 of 6 passed. The 26 are the `perf` project, which does not start after a Chromium failure.
    - `bun run cost --only error-summary` → exit 0; 0 runtime figures over budget. It waited for the load to fall to about 10, then measured at a median load of 12.6. `error-summary` is 0 size-stale: JS 12,041 B, CSS 829 B (brotli 10,794 and 732), as the landing committed, under its 12,900 B budget. Its runtime figures, which the landing kept from 2026-11-16 (`--sizes-only`), re-measure at hydration 36.0 ms (was 35.3; budget 53) and the click 44.0 ms (was 43.9; budget 59). The re-measured `report.json` stays in my scratch clone; the landing's copy is the one to merge.
  - **Seen failing, reproduced on landing A's tree** (each file put back by `git checkout` after):
    - B's `registry.test.ts` → 11 fail, 126 pass: the eleven 019f checks, and nothing else.
    - B's `error-summary.spec.ts`, `chromium-light` → 5 failed, 21 passed: criterion 5's root test, criterion 4's raw-HTML test, "019f › 1.", "019f › 3." and "019d › 1." (the page's `scrollWidth` 669, against 320; the landing notes' figure).
    - B's `error-summary.sr.ts` and `sign-in.sr.ts`, dry, `chromium` → 2 failed, 5 passed, on exactly decision 12's three facts.
  - **The item rendered on the server** (a scratch script compiling B's `error-summary.svelte` and `alert.svelte` with the pinned compiler, `generate: "server"`), seven prop sets:
    - default → root `role="group" aria-label="Error summary" tabindex="-1"`; content `role="alert" aria-describedby="s1-title"`; ids `s1-title`.
    - with `message` → content `aria-describedby="s1-title s1-message"`; ids `s1-title`, `s1-message`.
    - `announce={false}` → content has neither `role` nor `aria-describedby`; the root is still the named group.
    - `role="region"` → the root renders `role="region"`. `aria-label="Mine"` → `aria-label="Mine"`. `aria-labelledby="x"` → kept beside `aria-label="Error summary"`, so it wins in name computation. `label="Erreurs"` → `aria-label="Erreurs"`.
  - **The trial merge.** `release/0.13.0` (local head `ab13ff4`, later than `c1cc5d7`) merged into B in a scratch clone: "Already up to date"; the merged tree is B's tree (`f80323f…`). So B's check (0 errors) and unit (2,316 pass) are the merged tree's.
  - **The screenshots** (the builder's, in the session scratchpad's `shots-before/` and `shots-after/`): every one of the 132 pairs compared with `cmp`. 120 byte-identical, as reported. The other 12 are the item's whole page, one per engine, scheme and width. I cropped the first differing band of two of them (`chromium-light-1440-page`, `webkit-dark-390-page`) and read them: the new sentences and the API table's `label` row, drawn by the page's existing list and table. In `webkit-dark-390-page` the specimen area above the new text differs in 10 pixels, each by 1 in one channel (WebKit's full-page capture of a taller page); the specimens' own shots are byte-identical. I also read `webkit-dark-320-sign-in-refused`: the box, its title and the message, wrapped as before.

## Acceptance criteria against evidence

1. **The alert is described by its title** — met: "019f › 1." passes in six projects; seen failing on A's tree (EXECUTED). Its mutation is the builder's (READ, Landing notes).
2. **With a message, the title and the message; axe 0** — met: blocks "3b." passes in Chromium, Firefox and WebKit, axe run in that state (EXECUTED). Mutation READ.
3. **The ids, across attempts and instances** — met: "019f › 3." passes in six projects; A's value is equal across the second submit, A's and B's ids differ (EXECUTED). Seen failing on A's tree (EXECUTED).
4. **No description without the alert; the specimens' roles** — met: the raw-HTML test and E1 pass; the server render shows no `aria-describedby` with `announce={false}` (EXECUTED). Seen failing on A's tree (EXECUTED); the `announce`-condition mutation is READ.
5. **The root is a named group** — met: error-summary "1.", blocks 1, 4, 28, 30, 31, E2, and the keyboard test pass in Chromium, Firefox and WebKit (EXECUTED).
6. **Nothing else moves** — met: the item's, blocks' and axe checks pass in the engines I ran, and the full Chromium run fails only the allowed E6 and E7 and one unrelated app-shell timeout that passes alone (EXECUTED).
7. **A long word wraps at 320 px** — met: "019d › 1." passes in six projects; 669 px on A's tree (EXECUTED). The links-only mutation is READ.
8. **The look holds** — met for the specified set: 120 of 120 byte-identical (EXECUTED, `cmp`). The page's 12 differing pairs are its words (finding B3).
9. **The dry run** — met: 176 passed in both engines; the three facts seen failing on A's tree (EXECUTED).
10. **The registry and the docs** — met: unit green; the 11 checks seen failing on A's tree; the built page's API row shows `label`, its description and `Default "Error summary"` (EXECUTED).
11. **The changelog and the migration note** — met: the bullet equals decision 16's text character for character, sits right after `022t`'s two, and ends with "See also"; the folded bullet and the upgrade step say what decision 16 says (EXECUTED, a script comparing them).
12. **Run A** — not yet: it is landing A's push run. The test is right for it (below), with one wording fix (finding A2).
13. **Run B** — not yet: landing B's push run.
14. **VO chr's message double, exactly** — not yet (run B). Nothing in the tree pre-empts it: the five summary tests still judge L1 and L3 for the title and every message, in every pair; landing B's only edits to them are dry-only facts; no ledger line, no rule and no expected text changed (EXECUTED, the diff of `tests/sr/`). L3 returns at most one fault per message (`rules.ts`), so "exactly one L3 per message" is the rule's own shape. The lost-message exception exists only as decision 8's reading rule; no code excuses anything.
15. **`019c` closes** — not yet (run B).
16. **The gates** — met on both landings (above), and the change review's `bun run cost --only error-summary` is recorded above: sizes as committed, runtime within budget (EXECUTED).
17. **The checkpoint** — READ only: the landing notes record no checkpoint by the design lead. Finding B5.
18. **The scorecard** — met: one run-log row, interface marks 19 → 20, no row moved (READ, the row).

## Landing A

The test is decision 12's. Its steps are those of sign-in's "a valid submit" (fill both fields, focus "Sign in" in its own window, Enter in the after window), whose window run 10 recorded holding the refusal. The stand-in server always refuses after 800 ms with `MESSAGES.credentials`, inside the 6 s window. So under NVDA in run A it hears run 10's lines 246 and 574: "Signing in.... busy. section. alert, That email address and password do not match an account. …". No title. `L1(after, "There is a problem")` faults, and `L3` for the title returns its X0 "L3: L1 does not hold". The message is heard once, so its L1 and L3 pass. Under VoiceOver (lines 1138, 1619) the title and message are each heard once, so it passes. Nothing else in the test can fail it: no fact, no focus check, no `appears`.

The regenerated `expected.json` is right. `mutations.test.ts` derives it from the table, the tests' declarations and the pairs, and compares for equality. So a new test that hears `error-summary` with L1 and L3 must add rows, or the unit suite fails. I counted the added rows: **4 per set, not 32** (finding A1). In `main`, patch 4 × the new test × the four pairs, fault L1 (84 → 88). In `double-read`, patch 7b × the new test × the four pairs, fault L3 (20 → 24). Nothing was removed; the table, the patches and every `notProvable` line are unchanged. So no set is weakened: each gains witnesses. On A's tree the new test fails unpatched under NVDA, so those four rows cannot be proven until B, as decision 14 already says of the insertion test under VO chr.

## Findings, most severe first

No High and no Medium.

### Landing A

1. **A1. "32 entries" is 32 lines: 4 entries in each set** (`019f` Landing notes, landing A, "One more file…"; landing B, "Finding 2"; `eab2e0c`'s commit message) — the record miscounts the regenerated rows.
   Failure: a reader checking the mutation sets against the notes finds 4 new rows in each `expected.json`, not 32, and 84 → 88, not 84 → 116.
   Fix (write-in): "`mutations.test.ts` failed on both sets' `expected.json` (4 entries missing in each: the new test under each pair) until …". In landing B's Finding 2: "both sets' `expected.json` gained its 4 entries there".

2. **A2. Run A's NVDA faults are the title's L1 and its follow-on X0, not L1 alone** (spec criterion 12; Landing notes, landing A, "Run A") — the stated "before" names one fault where `faults.json` will hold two.
   Failure: in run A the new test's NVDA `faults.json` holds `L1 "There is a problem" was not spoken whole` and `X0 L3: L1 does not hold`. A reader holding criterion 12's "fails L1, the title" may count the X0 as a second reason.
   Fix (write-in, in landing A's "Run A" bullet): "… fails on the title under N-chr and N-ff: its L1, and the follow-on X0 'L3: L1 does not hold' for the same title (`rules.ts`), and nothing for the message."

### Landing B

3. **B1. The page overstates the empty-label cost** (`src/routes/(site)/components/error-summary/+page.svelte`, "Your part"; decision 15's sentence) — "a nameless summary makes VoiceOver say the title twice".
   Failure: the evidence is VO chr's group phrase in 10 of 72 nameless windows (*the probe memo* §4.4), and VO wk does not do it. An app author reads it as always, in every browser.
   Fix: "Never pass an empty one: VoiceOver with Chrome may then say the title twice." A one-line write-in; `registry.test.ts`'s "Never pass an empty one" still holds.

4. **B2. The folded `019` bullet still says "No prop, export or class name changes"** (`CHANGELOG.md`, "Also since 0.11.0", the `error-summary` bullet, which this landing edits) — against 0.11.0, two props are now new: `attempt` and `label`.
   Failure: an app upgrading from 0.11.0 reads the folded bullet alone and is told no prop changed.
   Fix: "No export or class name changes, and the box looks the same; the new props are `attempt` and `label` (above)." It is older than this change (`022t` left it), but this landing already rewrites the bullet's sentence about the root, so the fix belongs here. The fold's test of its 11 names holds.

5. **B3. The item's page moves pixels, and the record should say who ruled it needs no visual review** (Landing notes, "The look") — the builder writes that the page "differs in all 12 pairs, and only by its words", and that the visual review is not needed (decision 17). Decision 17 rules only for `019d`'s set; AGENTS.md's rule covers "the pages it touches".
   My reading of the 12 pairs: the difference is copy. Three new list items and a sentence in existing lists, one more row in the existing API table, and the opening paragraph's "no role" → "no alert role". No style, token, component or layout changed. The 10 single-step pixels in WebKit's 390 px whole page are capture noise, and the specimens' own shots are identical. So I find no visual review needed: there is nothing for one to judge against the bar. But a builder cannot waive the rule for its own change.
   Fix: the design lead records the ruling in the Landing notes: "The item's page changes only by its words (12 whole-page pairs, read in this change review); no visual review is needed (the design lead, 2026-12-05)."

6. **B4. The Status line and the roadmap rows still read "ready to build"** (the spec's Status line; roadmap rows `019f`, `019c`, `019d`) — decision 13 wants "landed; awaits the speech run (criteria 13 to 15)" between landing B and run B.
   Fix: at the merge, the design lead sets the Status to decision 13's words and moves the three rows, citing this review. (The builder rightly left the roadmap to the design lead.)

7. **B5. No checkpoint is recorded** (criterion 17) — the Landing notes hold no design-lead look at the keyboard example and `/view/sign-in/` in both themes, at both sizes and at 320 px.
   Failure: criterion 17 is unmet on the record. The 120 byte-identical pairs and the pages I read make a visible fault unlikely, so this is a Low, not a Medium.
   Fix: the design lead records the checkpoint, or records that the byte-identical set stands in for it, in the Landing notes.

### Notes, not findings

- **The restated no-role checks.** Every check that asserted the root has no role now reads the named group: error-summary "1." and the raw-HTML test, blocks 1, 4, 28, 30 and 31, primitives E1 and E2, and `keyboard.spec.ts`'s "Enter on Create project…", which the spec missed (the builder's Finding 1). I grepped `tests/` for every other `getAttribute("role")).toBeNull()`, "no role" and `error-summary` locator: what remains is the content node's role under `announce={false}` (correct), other items (alert `C5`, breadcrumb, chat), and `probe-022ak.probe.ts`, which tests bare-HTML pages, not the item. The keyboard test's restatement reads the attribute and the name but not `toHaveRole` or the absent `aria-labelledby`; blocks' `expectNamedGroup` does both. Enough for a keyboard test.
- **The interface.** The markup is valid ARIA and what the spec decided: a `group` named by `aria-label`, holding an `alert` described by ids inside it. axe finds 0 violations in the message-only state (3b) and on every summary view. An app's `role` and `aria-label` win (server render above). The ids come from `$props.id()` outside `{#key attempt}`, so they are equal on every attempt (criterion 3, EXECUTED).
- **The migration text** says what an app must do: find the root as `getByRole("group", { name: "Error summary" })`, pass `exact: true` to a group query, name it with `label`, and expect `role="group"`. Decision 4's sentence on the page-load focus case is in the bullet and on the page, word for word.
- **`019d`'s 320 px check** is as `019d` "The check" states it, passes in six projects, and fails on A's tree at 669 px (EXECUTED).
- **The dry facts do not touch a real run.** `Sr.fact` only records; `judge` reads the facts only when dry (`sr.ts` 896–913). The refused test's `appears` waits for a summary that the stand-in server always inserts, so in a real run it returns at once after the 6 s window.
- **The changelog's NVDA and VoiceOver claims** come before run B. The spec provides for amending them in a follow-up landing (decisions 13 and 16), so they are not a finding now.

## Constitution checks

- §4.1 source, not a package: the item is still copied source; `label` is a plain prop with an English default.
- §4.3 tokens are the one source: `wrap-anywhere` is a Tailwind utility, no literal; `lint-literals` 0.
- §4.4 accessible by default, and proven: three engines in the browser checks; the readers through runs A and B, stated in advance. Nothing is ledgered or excused in code.
- §4.5 and §4.6: no dependency added; `bun.lock` unchanged.
- §5: checks written first and seen failing on the base, reproduced here; the mutations are the builder's, READ. A visual review is not needed for the page's words (finding B3), once the design lead says so.
- §6: an interface change, said in the changelog with a migration note and an upgrade step. No push, no tag.

## Verdict

**Landing A:** Lands, with the two write-ins A1 and A2 to its record; its gate is green on its own commit.
**Landing B:** Lands, with the five Lows B1 to B5 fixed or answered at its merge; nothing stands against its code, and criteria 13 to 15 wait on run B as the spec plans.
