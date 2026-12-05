# Review of 019f — An error summary every reader reads once

- **Date:** 2026-12-05
- **Status:** in review; approve with changes (one High, two Medium, eight Low)
- **Reviewer:** a reviewer; not the author
- **Reviewed:** the specification as drafted, at `3d04bd0` (on `bff96b5`)
- **Re-ran:** no build and no speech run; this is a spec review. Read and counted:
  - the probe memo's `counts.txt` and `phrases.txt`, by page, pair and window (the lost-message windows re-read phrase by phrase);
  - `tests/sr/rules.ts` (L1, L3 and their X0s), `tests/sr/sr.ts` (`judge`, `listen`), `tests/sr/fixtures.ts` (`phrases.json` attached on every test);
  - `node_modules/svelte/src/internal/client/dom/blocks/key.js` and `branches.js` at the pinned 5.57.3;
  - `context/research/2026-12-04-the-ninth-matrix-run/phrases-run-10.txt`, the "a valid submit" windows of `sign-in.sr.ts` in all four pairs;
  - the item, `alert.svelte`, the five components, the attempt test view, the item's page, `CHANGELOG.md`, `src/lib/site/upgrade/0.13.0.ts`, the mutation patches and `tests/sr/mutations/table.ts`;
  - specs `019d`, `022t`, `022z` (decision 4), `022af` (decisions 3, 6 to 8) and `022ag` (its R4 note and review).

## The questions asked

**Is the markup valid ARIA, and will axe pass?** Yes (READ, INFERRED). `role="group"` takes `aria-label`. `aria-describedby` is a global property, allowed on `alert`. A group holding an alert breaks no ownership rule. The root stays focusable by script only, which is allowed on a non-widget role. The id references resolve inside the same summary. The probe pages with the same attributes gave 0 axe violations in three engines (*the 019f memo* §8.1, EXECUTED there). Criterion 6 runs axe on the item. `Alert` places `{role}` after `{...restProps}` and takes "the prop if given" (`alert.svelte`), so `role="group"` reaches the root. The item's own `{...restProps}` comes after `role` and `aria-label`, so an app's `role` or `aria-label` wins, as decision 5 says.

**Are the ids stable across `attempt` re-renders?** Yes (READ). `uid` is a `const` from `$props.id()`, taken once per instance outside `{#key attempt}`. Svelte 5.57.3's `BranchManager` inserts the new keyed branch and then destroys the old one, in one synchronous commit (`branches.js`, `#commit` and `ensure`). With no outro transition, no duplicate id survives the update. The heading's id does not depend on `announce`. Nine items, not five, already use `$props.id()` (finding 11).

**Is C+G, inferred from page H, safe to build on without a second probe?** Yes, in my judgement. The inference holds pair by pair:

- **NVDA:** G's effect is a prefix only ("Error summary, grouping."), separable from the alert walk (G against A, both browsers). C's and D's walks are word for word alike (§2.1). H, which holds C and G, says "Error summary, grouping." then C's words. C+G cannot differ from H unless D's labels matter to NVDA, and the probe shows they do not.
- **VO wk:** C and G each read once. The C×G pairing was heard inside H, where the only change from reading once is D's doubled links. D alone doubles in the same way. Nothing in H shows that C and G interact.
- **VO chr:** H reads 1/2/2/2 with no group phrase, as C+G is predicted to.

What the probe did not hear is the item's fixed ids on the second submit (finding 4). That is a difference from the probe pages, not from H. Run B hears it. A page I probe would cost a reviewed lane-E change (`022ag`, `022af` decision 3) behind `022as`, `022ax`, `022aw` and `022ak`. Run B hears the built markup sooner. The one thing decision 9 overstates is run B's sample (finding 4).

**Is the lost-message exception a loophole?** Yes, as written (finding 1).

**Are two landings the right way to see the test fail first?** They are a valid way, and I would keep them. But the premise is wrong: the failure has already been heard on the item (finding 2).

## Acceptance criteria against evidence

1. **The alert is described by its title** — countable; seen failing (no attribute on the base); mutation named. READ.
2. **With a message, the title and the message** — countable; seen failing; mutation named. No axe check runs in this state (finding 10). READ.
3. **The ids, across attempts and instances** — countable; seen failing through "A's description is its title" only. It does not pin decision 2: no clause checks that the ids are equal across attempts (finding 4). READ.
4. **No description without the alert; the specimens' roles** — countable; seen failing on the roots; the guard's mutation named. READ.
5. **The root is a named group** — countable; seen failing. READ.
6. **Nothing else moves** — a guard; countable. READ.
7. **A long word wraps at 320 px** — countable. Its seen-failing figures are `019d`'s on `019b`'s box, not this base's (finding 5). READ.
8. **The look holds** — countable (byte-identical pairs). It is a guard, with a stated path if it fails. READ.
9. **The dry run** — countable; the three facts seen failing on the base. READ.
10. **The registry and the docs** — countable; the new checks seen failing. READ.
11. **The changelog and the migration note** — countable; seen failing. READ.
12. **Run A** — countable. The "before" phrase is already recorded in the repository (finding 2). READ.
13. **Run B** — countable, except the VO wk lost-message clause, which has no bound (finding 1). READ.
14. **VO chr's message double, exactly** — not countable as written. The exception contradicts the "no X0" clause, and it has no bound (finding 1). Its seen-failing rests on a chance event in run A (finding 6). READ.
15. **`019c` closes** — countable. Its seen-failing rests on chance in run A (finding 6). READ.
16. **The gates** — countable. READ.
17. **The checkpoint** — a checkpoint, as every feature has. READ.
18. **The scorecard** — countable. READ.

## Findings, most severe first

1. **High. The lost-message exception is a loophole, and its stated shape cannot occur** (decision 8, "How its tests expect it", the sub-bullet "One exception is known"; criterion 14; criterion 13's "a VO wk flake from a lost message").
   - **The shape is wrong.** When L1 fails, L3 does not stay silent. It returns an X0, "L3: L1 does not hold" (`tests/sr/rules.ts`, `L3`'s first line; the insertion test also calls `L2`, which does the same for the title). So a lost message gives an L1 and an X0. Criterion 14 forbids every X0, so the exception, as worded, never applies. A builder meeting a real lost message must either break criterion 14 or reinterpret it.
   - **It has no bound.** Nothing limits how many messages, attempts or tests it covers. A run B where every VO chr attempt said only "There is a problem" would meet criterion 14 under the exception, "recorded with its phrase". That is the failure criterion 14 exists to catch.
   - **The losses are not "at the end of a window".** In the probe, VoiceOver's hint follows the cut. C K1 repeat 2 says "There is a problem | You are currently on a heading level 2.". H `?message`, K2 second, repeat 2 says "There is a problem. You are currently on a group.". D `?message`, K2 second, repeat 0 says "Create project button. There is a problem. You are currently on a heading level 2.". VoiceOver stopped reading the alert and moved on, while the capture was still running (EXECUTED, `phrases.txt`).
   - **It may hide this change's own effect.** All three title-only windows are on described pages (C, D, H): 3 of 60 described VO chr insertion windows, against 0 of 39 on A, B, E and G. Counting every lost message, it is 5 of 60 against 1 of 39 (`counts.txt`, my count by page). The sample is small (about p = 0.3). But the direction matters: the exception would absorb the very symptom that adding a description could cause.
   - **Criterion 13's VO wk clause** ("recorded, not counted against it") does not say whether a test that loses a message on all three attempts still counts as a pass.
   - Fix: define the exception exactly, in decision 8 and criterion 14:
     - (a) For each lost message: its L1 and the follow-on X0 "L3: L1 does not hold". For the title, if lost, nothing is excused.
     - (b) The lost messages are a trailing run in the order judged, and at least one message is heard. A window with the title and no message is never excused.
     - (c) At most one such attempt per test in run B, and that test's other attempts show criterion 14's exact shape.
     - (d) More than 2 lost-message windows among run B's VO chr summary windows (about 19; the probe's rate was 6 of 99) opens research before the Status reads done.
     - For criterion 13: a lost message is a VO wk flake only when a retry of that test passes. If every attempt fails, the test fails.

2. **Medium. Decision 13's premise is false: fault 4 has already been heard on Kuiper's own item** (Intent, second bullet; decision 13, "*Why not one landing*" and its last bullet; criterion 12).
   - Evidence, READ: `sign-in.sr.ts`'s "a valid submit" fills both fields and presses Enter. Its 6 s window spans the stand-in server's 800 ms refusal, which inserts the message-only summary and focuses it (`sign-in-form.svelte`, `submit` and `failed`). `phrases.json` is attached on every test, pass or fail (`fixtures.ts`).
   - Run 10's windows are in this repository: `context/research/2026-12-04-the-ninth-matrix-run/phrases-run-10.txt`.
     - Line 246 (N-chr) and line 574 (N-ff): "Signing in.... busy. section. alert, That email address and password do not match an account. Check them and try again." No title.
     - Line 1138 (VO chr) and line 1619 (VO wk): "Signing in…. There is a problem That email address and password …", the title once and the message once.
   - So "no run has heard it on the item" is false. Criterion 12's contingency ("If NVDA speaks the title after all") is already answered. Run 10 also predicts that the new test passes under VO chr in run A.
   - The two landings still stand. The check itself must be seen red. A replay is not the check, and a mutation dispatch is the owner's (§6 Q9). One extra push run is a small price.
   - Fix:
     - Cite run 10's four phrases as the stated-in-advance "before" in decision 13 and criterion 12, with "Signing in.... busy." first.
     - Delete the contingency.
     - Reword the Intent's "No test has heard it" as "no test has judged it; run 10 recorded it".
     - Optional: a `rules.test.ts` fixture of run 10's two NVDA windows through the new test's judge, as `022z` decision 3 used memo phrases. It would give a seen-failing in `bun test` too.

3. **Medium. The `announce={false}` focus case is a likely VoiceOver regression, on a path the page recommends, and nothing tracks it** (decision 4, "A known cost"; Scope, Out).
   - Today VoiceOver's focus phrase for a summary rendered at load is the group phrase. That phrase carries the title and a count ("There is a problem and 2 more items group").
   - After the change, it is "Error summary group" alone. On this path no alert fires, so the focus phrase is all a VoiceOver user hears until they read on.
   - This is the server-rendered path. The page's "Your part" tells an app to take it for a summary in the page at load, as a SvelteKit form action without `enhance` renders one.
   - NVDA gains ("section" becomes "Error summary, grouping"). The spec's claim that the name "tells a person what the box is in every reader" is INFERRED, and no probe heard it.
   - My judgement: an acceptable cost for this build. The main path's fix outweighs it. But it must be tracked, and an app should be told.
   - Fix:
     - (a) Name a follow-up, in `022ak`'s widening or a new row: A and C+G with `announce={false}` and focus only, plus one candidate that gives the root `aria-describedby` (the title, and the message) only while `announce` is false.
     - (b) Add one sentence to the bullet or to "Your part": with `announce={false}`, a screen reader names the box as focus lands, and the title and links follow as the person reads on.
     - (c) Record the ruling in the Landing notes.

4. **Low. Decision 9 overstates run B's sample, and decision 2's fixed ids have no stated fallback** (decision 9, "*Why no second probe dispatch first*"; decision 2; criterion 3).
   - **Run B is a smaller sample, not a larger one.** It gives about 19 VO chr summary insertion windows: five failing tests × 3 attempts, 3 more "first" windows of the second-submit test, and one for the new test. The probe gave 27 named-root windows.
   - At the nameless rate (10 of 72), run B alone clears G falsely about 6% of the time (0.861^19). Together with the probe, the chance is about 0.1% (0.861^46). The conclusion stands; the reason should be restated.
   - **The ids.** R6 was heard only with per-attempt ids. Run B's second submit is the first time a reader hears a described alert whose targets were replaced under the same ids.
   - Fix:
     - Restate decision 9 with those counts.
     - Optional: re-dispatch the existing `019f` set while landing A is in review, when no push run is waiting. It needs no lane-E change, and §6 Q12 allows it.
     - Name the fallback in advance: if the second submit fails under NVDA where the insertion passes, the ids become `${uid}-title-${attempt}` and `${uid}-message-${attempt}`, the probe's shape, under this specification.
     - Add to criterion 3: A's `aria-describedby` value is equal before and after the second submit.

5. **Low. Criterion 7 quotes seen-failing figures from another base** (criterion 7). 654 and 653 px are `019d`'s, measured on `019b`'s box (`019d`, "Seen failing first"). Fix: "fails on the base, `019e`'s list; the figures are recorded in the landing notes".

6. **Low. Criteria 14 and 15 are seen failing only by chance** (criteria 14 and 15). The group phrase came in about 1 in 5 item attempts (runs 7 to 10: 13 of 60), so run A may show none. Fix: cite runs 7 to 12 and the probe's 10 of 72 as the seen-failing, and record run A's count, whatever it is.

7. **Low. The interface text misses three cases** (decision 5, last bullet; decision 15, "Your part"; decision 16, the bullet and the migration note).
   - (a) `aria-labelledby` passed to the root overrides `aria-label`. If it points at the title, it brings back decision 5's double. Fix: "Do not pass `role`, `aria-label` or `aria-labelledby`".
   - (b) An app test that finds `getByRole("group")` with no name, or with a name Playwright matches as a substring (a name holding "summary"), now also finds the summary. Fix: one clause in the migration note: "pass `exact: true`, or a name".
   - (c) `/view/settings/` can show two summaries, `settings-form` and `settings-delete`, both named "Error summary". That is valid ARIA. Fix: the doc comment or the page may say, as `breadcrumb`'s does, that a page with two may name each.

8. **Low. The list of costs is incomplete, and two decisions disagree** (decision 4, "What every pair now says first"; decision 7's VO chr row; decisions 3 and 14).
   - Under VO chr, G and H also change the hint to "You are currently on a group." (`phrases.txt`), not only under VO wk.
   - NVDA's browse mode will announce the group as a person enters and leaves it.
   - Decision 3 says a description on a plain `div` "NVDA might speak … in browse mode". Decision 14 says it "does nothing without the role".
   - Fix: add the two costs, and make decision 14 match decision 3.

9. **Low. Landing B lands before run B is read** (decision 13; decision 16, "amended at landing"; criteria 13 to 15). Criteria 13 to 15 can be read only from the push run that follows the landing. Fix: say what the Status reads in between, as `022z` did ("built; awaits the speech run"). Say that amending the bullet, or reopening `019c`, is a follow-up landing.

10. **Low. No axe check on the message-only state** (criterion 6). `TEST_VIEWS` are scanned at load, and `019` criterion 9 scans the keyboard example. Nothing scans the refused sign-in, where `aria-describedby` names two ids. Fix: run axe after criterion 2's submit.

11. **Low. "five items already use it"** (decision 2, first bullet). There are nine: `sidebar-provider`, `proof-band`, `live-console`, `marketing-footer`, `toast`, `accordion-item`, `chart-container`, `cta-band` and `field` (READ, grep). Fix the count.

## The mutation patches

- **Patch 4**, re-made with its one edit (the content's `role` to `null`). It is stronger after the change: the named root's focus phrase no longer carries the title, so under VoiceOver L1 faults the title too (INFERRED).
- **Patch 7b**, re-made as 0.11.0's structure. The root's `role` becomes `"alert"`, its `aria-label` is removed, and the content's `role` and `aria-describedby` are removed. That is right: leaving the name would test a named alert, which 0.11.0 never had.
- `expected.json` is unchanged, since the table is unchanged.
- The statement that both patches become provable under N-ff follows from criterion 13's N-ff column.

## Constitution checks

- §4.1 source, not a package: no run-time reach back. Holds.
- §4.3 tokens are the one source: no colour or size added. `wrap-anywhere` is a utility, not a literal. Holds.
- §4.4 accessible by default, and proven: the NVDA faults are fixed in markup. VO chr's residue stays failing and off the ledger until `022af`, as Q7 and `022af` decision 3 require. Finding 1 must close, or the proof has a hole.
- §5 a change that moves pixels: criterion 8 decides it by screenshots, with a visual review if any pair differs. Holds.
- §6 break an installed app silently: the changelog bullet and the upgrade step name the change. Finding 7 adds the cases they miss.

## Verdict

Approve with changes. Not fit to build yet: finding 1 (High) and findings 2 and 3 (Medium) stand. Each is a text change to the specification. No probe needs to run before the build: C+G inferred from H is safe to build on, and run B hears it on the item.

## Disposition

