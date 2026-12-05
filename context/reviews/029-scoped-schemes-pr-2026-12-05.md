# Review of 029 — Scoped schemes (the built change)

Reviews [`specifications/029-scoped-schemes.md`](../specifications/029-scoped-schemes.md) whole: its decisions, its 21 criteria, the Landing notes of both steps (the lane-T step of 2026-12-04, the lane-I and lane-S step of 2026-12-05) and the design lead's LCP ruling at their end. Also read: the specification review and its re-review ([`029-scoped-schemes-spec-2026-11-15.md`](./029-scoped-schemes-spec-2026-11-15.md)), the memo [`research/2026-11-15-scoped-schemes-and-contrast.md`](../research/2026-11-15-scoped-schemes-and-contrast.md), `028`'s specification for its forced-colours rules, `roadmap.md` §2 and §6, and the scorecard. This reviewer wrote neither the specification nor the code (constitution §5). The visual review is another agent's; its screenshot folders were only read.

- **Date:** 2026-12-05
- **Status:** dispositioned; lands. The first round's 7 findings (0 High, 3 Medium, 4 Low) are closed. The re-check's 3 new findings are all Low (R1 to R3; "Re-check", below).
- **Reviewer:** a reviewer; not the author
- **Reviewed:** branch `worktree-agent-a9d6dbe96b0c31aa9`, `db36482..4fe0b2c`: the lane-T step (`62379d4` tests first, `61228f7`, `4693f4c`, `3a00980`, `5736ecf`, `bd58959`, `3d5361b`, `80ab6fc`), the merge of `release/0.13.0` at `bd96698` (`b89c00a`, carrying `022ar` and `028`), and the second step (`b6a9841` tests first, `24223ff`, `81c56ff`, `bb0fe51`, `1bb5d9d`, `2de62eb`, `98d9428`, `06d8280`, `4fe0b2c`).
- **Re-ran:** Bun 1.4.4, Playwright 1.64.1, macOS arm64, 2026-12-05, with another agent's visual review running on the same machine. The site was rebuilt in the worktree (`bun run build`, exit 0; `git status` clean after, so `build:tokens` and `build:registry` regenerate byte-equal). Browser runs on the production preview (`E2E_PREBUILT=1`, port 4391), never 4173. Nothing in the repository was written but this file.
  - `bun run check` → 2,458 files, **0 errors, 0 warnings**, exit 0.
  - `bun run lint` → clean, exit 0. `bun scripts/lint-literals.ts` → **0 literals, 2 allowances** (L24 `pointer-light.ts`, L27 `read-token.ts:42`).
  - `bun test ./tests/unit` → **2,228 pass, 0 fail**, 77 files, exit 0. No file timed out at 5 s.
  - `bun scripts/site/release-check.ts --before-ci` → **exit 0**; it skipped the fault ledger, the matrix run, the runner's LCP figures and the cost run, as before CI.
  - `029`'s browser tests and `028`'s forced suites, in all six projects (`scoped-schemes`, `theme`, `frames`, `expressive`, `upgrade`, `build-output`, `forced-colors`, `forced/items`; 2,576 tests, 5.3 min) → **2,229 passed, 2 failed, 345 skipped**. The 2: `upgrade.spec.ts` "a paragraph that holds code keeps its line height" in `webkit-light` and `webkit-dark`, which fails the same way on the base (Low 3). Every `029` test and every `028` forced test passed in every project.
  - The forced-colours axe scan of `/components/button/` in `firefox-light`, `--repeat-each=10`, while a base build ran beside it → **10 passed of 10**.
  - The full Chromium suite (`chromium-light`, `chromium-dark`; 4,178 tests, 13.2 min) → **4,048 passed, 4 failed, 126 skipped**. The 4 are `code.spec.ts` E6 at full height and E7, in each project, as on the base. S1 passes in both.
  - The perf project's paint probes for `component-live`, `leaf` and `index` (`--project=perf --no-deps`) → **1 passed, 3 failed**: `/components/code-editor/` 1,044 ms and `/components/code-languages/` 1,020 ms against 1,010, `/changelog/` 1,148 ms against 1,110. `/components/` passed. Each is inside the design lead's ruled budget (1,050; 1,150).
  - T17 (`bun test ./tests/smoke/upgrade.test.ts -t "029 T17" --timeout 300000`) → **7 pass, 0 fail**, its build half included.
  - **Tests first, checked:** at `62379d4`, `scoped-schemes`, `tokens-dtcg`, `contrast` and `generated` unit files → **473 pass, 31 fail**, the landing notes' 31. At `b6a9841`, `no-dark-variant`, `read-token`, `literals`, `contrast` and `registry` → **681 pass, 18 fail**: T4, T8's last clause, T9 (7 cases), T18's changelog half (2), T21 (6) and the item-file lint count, each for the reason the notes give.
  - **The trial merge** of `release/0.13.0` at `bff96b5` (`022as` and the owner's Q11 and Q12) in a scratch clone: no conflict; `bun install --frozen-lockfile` exit 0; `bun run check` → 2,460 files, 0 errors; `bun test ./tests/unit` → **2,275 pass, 0 fail**, 78 files. `bun run cost --sizes-only` there: "every figure is fresh", no file changed, so `report.json` is the regenerated one.
  - **Probes of my own** (session scratchpad, `029/probe/`): `readToken`'s probe under `forcedColors: "active"` in three engines, standalone and on the built `/components/read-token/` page (Medium 2).

## Acceptance criteria against evidence

1. **One value per colour** — met. T1 passes (unit, EXECUTED). `src/app.css`'s `.dark` restates `:root`'s pairs (T2, EXECUTED).
2. **The alias** — met. T2 (unit) and T11 in all six projects, the levels inside ink and the expressive-stage difference included (EXECUTED).
3. **No descendant scheme rules but the legacy three** — met. T3 passes. `light-dark(` 169 and `data-scheme` 15 in `src/app.css`, the bench's own patterns (EXECUTED).
4. **No `dark:` in items** — met. T4 and T21 pass; 0 in items, 2 in the fixture. The lint reports 0 and 2 allowances, L24 and **L27** (ruling 1: `028` took L25 and L26). The criterion's `bun run lint:literals` is not a script (Low 4).
5. **The fallback** — met. T5 (unit) and T12 in all six projects (EXECUTED). Proven by emulation only, as Risks allows.
6. **The CLI** — met for v0.11.0: T6, T7 and T17 pass (7 of 7, EXECUTED). No v0.12.0 snapshot exists (ruling 1 of the lane-T step, `020d`), so "from v0.12.0" cannot be run; agreed.
7. **Production builds** — met. T23 passes in `chromium-light` (EXECUTED); T17's build half passes (EXECUTED).
8. **The tints** — met. T8 and T20 (six projects) pass; `alert.svelte` holds `bg-destructive-tint` and `bg-success-tint`, no `/` modifier, no `dark:` (READ).
9. **`readToken`** — met as specified. T9 (unit) and T19 in all six projects. Under forced colours it returns something the specification never decided (Medium 2).
10. **Nesting** — met, with a gap in the axe half. T10 passes on a light system, a dark system and a dark page in all six projects. Its axe scan runs only on a light system (Low 2).
11. **Portals and ink** — met. T13 and T14 in all six projects (EXECUTED).
12. **The head scripts** — met. T15, T16, T22 in all six projects; `020`'s test 9 and 10 cases in `theme.spec.ts` pass (EXECUTED).
13. **`kuiper.css`** — met. `021`'s T9, rewritten, passes; its header holds both sentences (READ, `static/r/tokens/kuiper.css`, seven blocks, `@layer kuiper.scope;` first).
14. **The counts** — met. 52 primitives, 63 roles per scheme; 35 text pairs pinned (unit, EXECUTED).
15. **The `var()` test** — met. `css-vars.test.ts` passes; ruling 4 declares `read-token.ts`'s dynamic `--` prefix with the theme's colour names only, which is the narrowest honest declaration.
16. **The site** — met in Chromium. The theme page, which shows the new example inline, passes `axe.spec.ts` in both Chromium projects, but at 360, 768 and 1280, not the criterion's 1440 and 390 (Low 5); `site.spec.ts` passes in Chromium; the three start pages name `data-scheme` and `/start/install/` gives the Vite line (READ); thumbnails carry `data-thumb-scheme`, 164 regenerated, counted in the notes.
17. **The changelog and the guide** — met. T18's two halves pass (unit; `upgrade.spec.ts` in six projects).
18. **Weight** — partly met. The notes give +1.0 kB gzipped on the root stylesheet (24,687 → 25,699) and the theme floor's 7,477 → 9,088 against the estimate of +0.73 kB; transfer budgets pass. The three LCP probes over budget were ruled, but the ruling is not applied (Medium 1).
19. **The suites** — waits for CI. Unit, check and lint are green here; the full Chromium suite is green but for E6 and E7, as on the base. `bun run test:e2e:engines` in full and `bun run test:smoke` in full were run by neither the builder nor this review; the `matrix` push run is their evidence.
20. **Tests first, and the checkpoint** — tests first met (re-checked above; T6, T17 and T23 by mutation, as noted). **The checkpoint is not met:** the design lead's look is owed for both parts (Medium 3).
21. **The scorecard** — met. Row 4 moves 2 → 3, the total 37 → 38; the run log's total of 60 is miscounted (Low 1).

## Findings, most severe first

1. **Medium. The design lead's LCP ruling is not applied** (`tests/e2e/budgets.ts:296-299`, `:332-336`). The ruling (Landing notes, last paragraph) says code-editor and code-languages rise to 1,050 ms and `/changelog/` to 1,150 ms, and "the builder applies the raise in `tests/e2e/budgets.ts` before landing; the change review checks it." `git diff bd96698..4fe0b2c -- tests/e2e/budgets.ts` is empty. `budgetOf` still gives `component-live` ⌈912 × 1.10⌉ → **1,010 ms** and `leaf` ⌈1,008 × 1.10⌉ → **1,110 ms**.
   Failure (EXECUTED, `--project=perf --no-deps`): the three probes fail locally, at 1,044, 1,020 and 1,148 ms against 1,010, 1,010 and 1,110. Each would pass the ruled 1,050 and 1,150, `/changelog/` by 2 ms.
   Fix: change the two templates' figures so `budgetOf` gives the ruled numbers, never by typing a budget (`budgets.ts`'s header). For example `component-live`'s `lcp.margin` 0.10 → 0.15 (912 × 1.15 → 1,050; one template, so code-languages follows), and `leaf`'s `lcp.margin` 0.10 → 0.14 (1,008 × 1.14 → 1,150), or `leaf`'s median recorded at 1,045 with 0.10. Each template's `ruling` string gains "029 landing notes, the design lead's ruling of 2026-12-05, with its back-to-back medians". Pin the two budgets in `tests/unit/budgets.test.ts`, then re-run `--project=perf`.

2. **Medium. Under forced colours, `readToken` returns the user's text colour for every colour token, in Chromium and Firefox** (`src/lib/registry/lib/read-token.ts:40-46`). The probe reads its computed `color`, and the engines force `color` to `CanvasText` under the mode. WebKit, which has no forced-colours mode on any platform, returns the token. On `bd96698`, `readToken` returned the token's text, so this is new with `029`, and neither the specification, the doc comment, the changelog bullet nor guide step 10 says it. No test runs `readToken` under forced colours.
   Failure (EXECUTED, the built `/components/read-token/`, `forcedColors: "active"`, light system): Chromium and Firefox label both canvases "Four dots painted from mark-1 to mark-4: #000000, #000000, #000000, #000000"; WebKit "#2d48d4, #c92035, #e2b000, #008058" and "#f3f0e8" ×4. Without the mode, all three read the tokens. A standalone probe gives the same, and gives `rgb(45, 72, 212)` in all three engines once the probe has `forced-color-adjust: none`. An app that draws a chart's series on a canvas now draws every series in one colour under a contrast theme, while an inline SVG twin keeps its explicit fills (`028`'s specification, "Two engine facts").
   Fix: a decision, then a test. Either (a) **recommended:** the probe opts out, so `readToken` keeps returning the token: add `forced-color-adjust: none` to the probe (one more counted style write, so L27 allows the pair or the probe sets both through one `cssText` write), and say in the doc comment that a canvas under forced colours is the app's to adapt, reading `matchMedia("(forced-colors: active)")`. Or (b) accept the forced colour as a feature, and say so in the doc comment, the `read-token` bullet and guide step 10, with WebKit's difference. Either way, T9's browser twin (T19) gains one case under `forcedColors: "active"` in Chromium and Firefox, and the landing notes record the ruling. `028`'s own rules are untouched by this: no item rule names a token here.

3. **Medium. Criterion 20's checkpoint has not happened** (Landing notes, "Checkpoint, part two" and "What is left"). The criterion asks the design lead to look at the test view and the new example in Chromium, Firefox and WebKit, both schemes, 1440 and 390, on the production preview, and at the tinted alerts and a sample of dark thumbnails. The builder looked in Chromium only; the notes say "the design lead's look is still owed". The lane-T step records no checkpoint either. The ruling of `4fe0b2c` covers the LCP budgets only.
   Failure: the criterion is unmet, and Firefox's and WebKit's renderings of scopes stand on computed readings alone.
   Fix: the design lead looks, as the criterion says, and records the look and any ruling in the Landing notes before landing. The visual review's screenshots are Chromium's; one Firefox and one WebKit capture of the test view at 1440 would serve the look.

4. **Low. The scorecard's run log miscounts the total of 60** (`context/research/benchmark-scorecard.md`, run log, row of 2026-12-05). It reads "38; 39 of 60"; row 15 is 2, so it is 40 of 60. The row also names `98d9428` as the tree while `kuiper.ts` ran at `1bb5d9d`.
   Fix text: "38; 40 of 60", and name one tree, `98d9428` (`1bb5d9d`'s counts are unchanged by its two later commits, which touch a test and the alert page's words).

5. **Low. Two axe scans are narrower than their criteria** (`tests/e2e/scoped-schemes.spec.ts:140-152`; `tests/e2e/axe.spec.ts:41-45`). Criterion 10 asks for 0 axe violations with the system light and dark and on a dark page; T10's scan calls `openFixture(page, "light")`, so a dark page level is never scanned. Criterion 16 asks for the new example at 1440 and 390; the theme page is scanned at 360, 768 and 1280. The nests put each scheme inside the other, and 360 is the narrower width, so the gaps are small.
   Fix: loop T10's scan over `PAGES`, as the readings test does; for criterion 16, either scan `/components/kuiper-theme/` at 1440 and 390 in `scoped-schemes.spec.ts`, or record in the Landing notes that `axe.spec.ts`'s widths stand for them.

6. **Low. WebKit's line-height check on the upgrade guide fails here, on the base too** (`tests/e2e/upgrade.spec.ts:297`). On `bd96698` it fails in `webkit-light` and `webkit-dark` with four of `020`'s paragraphs at 7.02 to 16.04 lines; on this branch it adds `029`'s step 2 at 12.03 lines. Not `029`'s fault: it is the inline code chip's height in WebKit on macOS. The builder did not run `upgrade.spec.ts` in WebKit.
   Fix: none in `029`. Record it in the Landing notes; if the `matrix` run's WebKit jobs fail it too, a small change in lane S.

7. **Low. Criterion 4 names a command that does not exist** (`029-scoped-schemes.md`, criterion 4). `bun run lint:literals` is not a `package.json` script; the lint is `bun scripts/lint-literals.ts`. Its "(L24, L25)" is ruling 1's L27.
   Fix text, in the Landing notes beside ruling 1: "Criterion 4 reads `bun scripts/lint-literals.ts`, and L27 for L25."

## The checks asked for

- **`light-dark()` tokens with the hex fallback.** Every colour is one pair on `:root` (169 in `src/app.css`), the copies once, `color-scheme: light dark`; the `@supports not (color: light-dark(#000, #fff))` block holds decision 6's five parts in order, the legacy selectors listed (READ; T5, T12).
- **`data-scheme` on any element, both ways, nested.** The two unlayered (0,1,1) rules, the scope rule first in `@layer base` inside `:where()`, the eight restorations (READ, `src/app.css:615-623`, `:1116-1128`); T10, T11, T14 in three engines (EXECUTED).
- **The `.dark` alias.** `cssVars.dark` is `cssVars.light` less `radius`; the three legacy selectors restated with pairs, byte-equal to v0.11.0's keys (T2). The head script, the store and both frame scripts write the class beside the attribute (READ).
- **`dark:` banned in items; alert's tints as tokens.** T4, T21; `SANCTIONED_TINTS` is `{}`; four primitives with their `composite` recipe, the validator recomputing it (T8).
- **`readToken` and L27.** Lower-case hex, `#rrggbbaa` below alpha 1, text for a non-colour, the probe removed in the same call (READ, T9, T19). `PROBE_WRITE` allows exactly `` .style.setProperty("color", `var(--${name})`) `` in `read-token`'s one file, counted (READ, `scripts/lint-literals.ts:135-142`, `:658-691`). Medium 2 is the one gap.
- **`028` untouched.** No colour token holds a system colour, and no `light-dark()` names one (EXECUTED, grep of `src/app.css`, `registry.json`, `static/r/`). The only system colour in `src/app.css` is `.glass`'s `CanvasText` under `forced-colors`, from before. `029`'s item diff (`alert`, `read-token`, `theme`, and comments in `stage` and `marketing-bar`) touches no `forced-colors:` class. `028`'s two forced suites pass in all six projects (above).
- **Interface changes and their notes.** Five bullets, each "interface change", after `028`'s, in landing order (READ, `CHANGELOG.md`); the guide's section 029, twelve steps in decision 18's order, its two lists in the summary (ruling 4). The owner's answers hold: decision 6's fallback stays until Tailwind's and Vite's targets reach Safari 17.5 (Q1); decision 10's tints are solid over `card`, lowest 5.09 (Q2); `roadmap.md` §6 Q4's alias for two minor releases is `029b` in 0.15.0's table.
- **The merge.** `b89c00a` resolved only `CHANGELOG.md` by hand, in landing order. `scripts/cost/report.json` and the thumbnails' manifest took the base's copies and were regenerated in `1bb5d9d`; `registry.json` and `static/r/` regenerate byte-equal here, and `cost --sizes-only` finds every figure fresh (EXECUTED). That keeps roadmap §2's rule.
- **The builder's smaller rulings.** Step one's five and step two's six are each a choice among the specification's options or a test fault, and none weakens a check. Agreed, with two notes: ruling 2 of step one is closed by step two (the `tints` and `forbidden` rows retired, the validator refusing them); ruling 6 of step two changes two existing expectations (S1, the install page's block count), each following a decision (3 and 15; 8).
- **The axe flake.** 10 of 10 alone, and the whole `forced-colors.spec.ts` passed in `firefox-light` inside the six-project run. Not reproduced; the builder's "a flake to watch, not ledgered" stands.

## Constitution checks

- §4.1 source, not a package: `lightningcss` is a devDependency of the site only; no item reaches back at run time. Holds.
- §4.3 tokens are the one source: the tints are tokens; the probe's write is a token reference, counted as L27. Holds.
- §4.4 accessible and proven: three engines, both schemes, on the production build; Medium 2 is an untested behaviour under forced colours.
- §4.6 dependencies named and pinned: `lightningcss` 1.33.0 exact, in `bun.lock`. Holds.
- §5 tests first, the checkpoint, the scorecard: tests first holds (re-checked); the checkpoint is Medium 3; the scorecard ran (Low 1).
- §6 never break an installed app silently: every interface change has a bullet and a guide step. Medium 2 is the one change no note names.

## Verdict

Does not land yet: findings 1 (the LCP ruling applied in `budgets.ts`), 2 (a ruling and a test for `readToken` under forced colours) and 3 (the design lead's checkpoint look) stand; with those fixed it lands, and the Lows are write-ins.

## Disposition

The builder answered every finding in the specification's Landing notes, "Review response, 2026-12-05" (`14f2e73` to `565f749`), and the design lead recorded the checkpoint look and the leaf's budget (`24e0f34`). Each answer is judged in "Re-check", below.

## Re-check, 2026-12-05

- **Reviewed:** `021cff6..24e0f34`: `14f2e73` (M1), `a5a7eec` (M2), `9723546` (the axe scans and the ring inside a scope), `a481d89` (the visual review's two fit faults), `406b3db` (the merge of `release/0.13.0` at `f59d03f`), `73a2648` (the ledgers), `578bf16` (the recapture), `ac8ab60` (the doc comment's wording), `565f749` (the review response) and `24e0f34` (the design lead's checkpoint look).
- **Re-ran,** on `24e0f34`, the site rebuilt (`bun run build`, exit 0, `git status` clean after, so `registry.json` and `static/r/` regenerate byte-equal):
  - `bun run check` → 2,460 files, **0 errors, 0 warnings**. `bun run lint` → clean. `bun scripts/lint-literals.ts` → **0 literals, 2 allowances** (L24, L27).
  - `bun test ./tests/unit` → **2,276 pass, 0 fail**, 78 files. No file timed out at 5 s.
  - `bun scripts/site/release-check.ts --before-ci` → **exit 0**, with its four before-CI skips.
  - `029`'s browser tests and `028`'s forced suites, the same eight files in all six projects (2,636 tests, 5.6 min) → **2,289 passed, 2 failed, 345 skipped**. The 2 are Low 3's WebKit line height, as on the base. The new T19 forced case, the ring check, the three-page axe scans and the theme page's scans at 1440 and 390 pass in every project they run in.
  - The perf project's paint probes (`--project=perf --no-deps`, medians of three): `/components/code-editor/` **1,032** and `/components/code-languages/` **1,016** against 1,050; `/changelog/` **1,128** against 1,160; `/components/` **2,692** against 2,720. **4 of 4 pass.**
  - **The trial merge** of `release/0.13.0` at `10ecb71` (`022aw`, `022ax` and context) in a scratch clone: no conflict, and only context, `tests/sr/` and three `sr` unit files move; `bun install --frozen-lockfile` exit 0; `bun run check` → 2,460 files, 0 errors; `bun test ./tests/unit` → **2,294 pass, 0 fail**, 78 files; `bun run cost --sizes-only` → "every figure is fresh", no file changed.
  - A probe of my own, standalone, in three engines under `forcedColors: "active"`, light and dark systems, of a probe span with `forced-color-adjust: none` in a light part and a dark part nested in it: Chromium reads `rgb(45, 72, 212)` and `rgb(243, 240, 232)` (each part's arm); Firefox `rgb(45, 72, 212)` in both (its computed `color-scheme` is `normal`); WebKit each part's arm. The builder's finding is right.

### Each finding

1. **Medium 1 — closed.** `component-live`'s margin is 0.15 (912 → 1,050 ms) and `leaf`'s 0.15 (1,008 → 1,160 ms). Each `ruling` string cites the Landing notes, and `budgets.test.ts` pins both; the probes pass above. My fix text was wrong to offer a margin of 0.14: `budgets.test.ts` already holds Q2's rule, "its local LCP margin is 10%, or wider in steps of 5%", so 1,150 cannot be reached from a measured median, and 1,160 is the nearest step. The design lead ruled that 1,160 stands (`24e0f34`), and no median was invented. Agreed.
2. **Medium 2 — closed.** The probe is written once, `` probe.style.cssText = `color: var(--${name}); forced-color-adjust: none`; ``, and `readToken` returns the token under forced colours in all three engines (EXECUTED, above). Decision 11, the doc comment and the `read-token` changelog bullet say so; T19 gains a forced case, seen failing in the four Chromium and Firefox projects and passing after, as the notes say. Two new Lows follow from it, R1 and R2.
   - **L27's new form opens nothing.** `PROBE_WRITE` is anchored and exact, `.style.cssText = ` and that one template, semicolon included (`scripts/lint-literals.ts:140-141`). It applies only in `read-token`'s one file, and only where `STYLE_PROPERTY` matched. `literals.test.ts` now also fails the old `setProperty` write, a `cssText` with another property, and a `cssText` with a literal colour beside the opt-out. The opt-out is not `028`'s L26 class `forced-color-adjust-none`, and needs no exception from it: the probe is `hidden`, never painted, and removed in the same call, so no pixel leaves the user's palette.
3. **Medium 3 — closed.** The design lead's look is recorded in the Landing notes (`24e0f34`), read from `recapture/firefox/` and `recapture/webkit/` beside Chromium's `after/`: the five levels, the tints and the `read-token` canvas in each engine. The Firefox and WebKit captures are at 1440 only; I asked for that much, and Chromium's set covers 390.
4. **Low 1 — closed.** The run log reads "38; 40 of 60", and names the one tree with `1bb5d9d`'s run explained.
5. **Low 2 — closed.** T10's scan runs on `PAGES`, all three; the theme page is scanned at 1440 and 390 in each scheme. Both passed at once, which is expected for a widened scan of a page that already passed.
6. **Low 3 — closed** by its record in the Landing notes, as asked.
7. **Low 4 — closed** by its write-in beside ruling 1.

**The new ring check** (`scoped-schemes.spec.ts`, after T10) reads a focused button's `outline-style` and `outline-color` at the page level and every nested level, on a light system, a dark system and a dark page. It requires that level's scheme's ring, at 3:1 against the nearest painted ancestor's ground. It is a fair check of decision 2's `--ring` restoration. It passed at once and is proven by mutation, as the notes say: a scope restoring `--ring` from its ground reads 1.00:1. Nothing in it weakens another test.

**The doc comment and `028`'s changelog test.** `028`'s test counts an item as changed by `028` when its source holds the text `forced-colors:`. `readToken`'s new comment held it in a `matchMedia("(forced-colors: active)")` example, so `read-token` was miscounted. `ac8ab60` names the media query in words, and the cost hashes and thumbnails follow (`read-token`, and `liquid-glass`, whose hash includes it). The comment says the same thing; the workaround is sound for `029`. The test's reach into comments is R3.

**The merge** `406b3db` moved no ledger file. `73a2648` regenerated `report.json`, the thumbnails' manifest and the `read-token` thumbnails after the fixes. The rebuild and `cost --sizes-only` above find both fresh.

### New findings

1. **R1, Low. T19's forced case accepts either arm in every engine, though each engine gives one** (`tests/e2e/expressive.spec.ts`, the forced-colours test). Each canvas's label may be the brand marks or paper, and so may the dark part's. Chromium deterministically reads the brand marks on the page and paper in the dark part; Firefox reads the brand marks in both, under Playwright's light emulated palette (EXECUTED, the probe above). So a regression that made Chromium read the wrong arm inside a scope under forced colours would pass.
   Fix: expect per engine. In Chromium, `dots-page` is the brand marks and `dots-dark` paper. In Firefox both are the brand marks, with a comment naming the forced `color-scheme`. Keep "never the reader's colour" as the reason.
2. **R2, Low. The Firefox difference is in decision 11 only** (`src/lib/registry/lib/read-token.ts`, its doc comment; `CHANGELOG.md`, the `read-token` bullet). The bullet says "Inside a `data-scheme="dark"` part it gives the dark value, whatever the page's scheme", then "Under forced colours it still gives the token's colour". Under forced colours in Firefox, a dark part reads the light value.
   Fix text, at the end of the doc comment's forced-colours paragraph and the bullet's forced-colours sentence: "Under forced colours Firefox resolves every part by its palette's scheme, so a part in the other scheme reads the palette's arm; Chromium keeps each part's."
3. **R3, Low, outside `029`. `028`'s changelog test reads comments as source.** It counts any item whose files hold `forced-colors:`, so prose about the media query miscounts an item, as it did here. Not `029`'s to fix.
   Fix: a lane-E small change after landing: strip comments before matching, or match only the Tailwind variant inside a class string.

### Constitution, again

§4.3 and §4.4 hold with the opt-out: the probe names no colour but a token, and the forced-colours behaviour is now decided, documented and tested. §6 holds: the changelog bullet names the forced-colours answer.

### Verdict after the re-check

Lands. The first round's three Medium and four Low findings are closed. The re-check's three findings are Low write-ins. R1 and R2 can follow in this landing or as a small change; R3 is `028`'s test, for lane E.
