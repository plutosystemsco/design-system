# Review of 031a — The index card redesign (the built change)

Reviews [`specifications/031a-the-index-card-redesign.md`](../specifications/031a-the-index-card-redesign.md) whole: its decisions, its 14 criteria, the "Review response", the owner's answers and written yes, the design lead's rulings and the builder's twelve rulings in "The build, 2026-12-05". Also read: its specification review and the review's three re-checks ([`031a-the-index-card-redesign-spec-2026-11-15.md`](./031a-the-index-card-redesign-spec-2026-11-15.md)), the memo [`research/2026-11-15-index-cards.md`](../research/2026-11-15-index-cards.md), `031b` and `031` where they build on `031a` (`031b` decision 11 and its Knock-ons; `031` decisions 6 and 20, T3), `029`'s specification for the pair, fallback and `data-scheme` pattern, `001` decision 12 for the ratio arithmetic, and the scorecard. This reviewer wrote neither the specification nor the code (constitution §5). The visual review is another agent's; its screenshot folder was only read.

- **Date:** 2026-12-05
- **Status:** dispositioned; lands, from this review's side. The first round's 7 findings (0 High, 3 Medium, 4 Low) are closed. The re-check's one new finding is Low (R1; "Re-check", below). The visual review's re-check (`fb3e365`) holds a blocker of its own, which stops the landing until it is closed.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** branch `worktree-agent-ab515d010429a9f7b`, `ab13ff4..3cf78de`: `0d9fc2c` (tests 1 to 4 and 12, first), `91dfce7` (lane T and L28), `1c5bbaa` (tests 5 to 8 and 13), `4cdbaf6` (the index and every picture), `c767979`, `66a561c`, `ec25127`, `21d47d8`, `36df4df`, `3cf78de`.
- **Re-ran:** Bun 1.4.4, Playwright 1.64.1, macOS arm64, 2026-12-05, with other agents' browser runs on the same machine (one held port 4391, so mine moved to 4517 and 4518; never 4173). The site rebuilt in the worktree (`bun run build`, exit 0, 12 s); `git status` clean after it, so `build:tokens`, `build:registry` and the markdown twins regenerate byte-equal. Nothing in the repository was written but this file.
  - `bun run check` → 2,478 files, **0 errors, 0 warnings**, exit 0.
  - `bun run lint` → clean, exit 0. `bun scripts/lint-literals.ts` → **0 literals, 2 allowances** (L24 `pointer-light.ts:15`, L27 `read-token.ts:48`), exit 0.
  - `bun test ./tests/unit` → **2,396 pass, 0 fail**, 79 files, 55.7 s, exit 0. No file timed out at 5 s, so no `--timeout 30000` re-run was needed.
  - `bun scripts/site/release-check.ts --before-ci` → **exit 0**; it skipped the fault ledger, the matrix run, the runner's LCP figures and the cost run, as before CI.
  - `031a`'s tests with `029`'s and `028`'s suites, in all six projects (`index-cards`, `sunken-pairs`, `scoped-schemes`, `theme`, `frames`, `expressive`, `upgrade`, `build-output`, `forced-colors`, `forced/`, and `029`'s `tokens-files` and `css-colour`; 3,632 tests) → **3,280 passed, 2 failed, 350 skipped**. The 2: `upgrade.spec.ts` "a paragraph that holds code keeps its line height" in `webkit-light` and `webkit-dark`, the five paragraphs at 7.02 to 16.04 lines, as on the base (`029`'s review, Low 6). Every `031a` test passed in every project: 48 runs of `index-cards`, 864 of `sunken-pairs`, the three mutation fixtures among them.
  - The full Chromium suite (`chromium-light`, `chromium-dark`) (4,502 tests, 13.8 min) → **4,372 passed, 4 failed, 126 skipped**. The 4 are `code.spec.ts` E6 at full height and E7, in each project, as on the base. The two role-count pins `21d47d8` fixed pass.
  - **The index's LCP, base and head back to back** (`--project=perf --no-deps -g "024 paint: index"`; base served from a scratch clone at `ab13ff4` on its own build and its own `.svelte-kit/output/`, head from the worktree; five rounds, alternating, load average about 20 from other agents) → medians of three throttled loads: **base 2,700, 2,688, 2,716, 2,692, 2,708 ms; head 2,676, 2,676, 2,696, 2,692, 2,688 ms**. Every probe passed its 2,720 ms local budget. Transfer 344.1 kB → **344.8 kB** (budget 385), CLS 0 in both. The transfer figures differ, so each run served its own tree (Medium 1).
  - **Tests first, checked:** at `0d9fc2c` (the base with tests 1 to 4 and 12 only), the four files → **522 pass, 136 fail of 658**, each for the specification's reason (no role, no function, no block, no rule). The notes say 132; the 4 more are `021` T2 (two), T4 and T5's count pins in `tokens-dtcg.test.ts`, which the notes list as moved pins (Low 6).
  - **The bench**, `bun scripts/bench/kuiper.ts --rev HEAD` against `--rev ab13ff4` → primitives 52 → 54, roles 63 → 64, roles with words 63 → 64, **contrast pairs 125 → 129**, `lightDarkFn` 169 → 171, e2e specs 45 → 47, descriptions 294 → 298, DTCG type and value keys 325 → 329. The scorecard's row is right.
  - `bun test ./tests/smoke/registry-add.test.ts` (the theme's install) → **18 pass, 2 fail**, the same 2 on `ab13ff4` ("Outside this change").
  - **The trial merge** of `release/0.13.0` at `a8f8a1b` in a scratch clone → no conflict, `ac6e66d` locally; `bun install --frozen-lockfile` exit 0; `bun run build` exit 0 with `git status` clean, so no ledger needed regenerating; `bun run check` → 2,478 files, **0 errors, 0 warnings**; `bun test ./tests/unit` → **2,423 pass, 0 fail**, 79 files.
  - **Probes of my own** (session scratchpad, `rv031a/`): the restricted readings, exact and truncated; L28 against 14 forms and against each of the 47 restricted items inside a well; the builder's A/B script.

## Acceptance criteria against evidence

1. **`sunken` exists, with its primitives, words and counts** — met. `paper-sunken` `#DCD7CA` and `ink-sunken` `#0B0A07`, components to 4 places, described, `since 0.13.0`; `role.sunken` in both scheme files with the same words; `--sunken: light-dark(#dcd7ca, #0b0a07)` on `:root` and `.dark`; `#0b0a07` and `#dcd7ca` in the fallback's two hex sets; `color-sunken` in `cssVars.theme`; `kuiper.css` carries the role and the copyable list (READ; test 1, EXECUTED). Counts recorded and pinned (54, 64, 236). `kuiper.removed.json` unchanged.
2. **`surface-sunken` holds decision 1b's list in order** — met. `SURFACE_ROLES` less `WELL_ROLES` (empty), then `background-color` and `color`; the item, `src/app.css`, `kuiper.css`'s header and the tokens page all read the one function (READ, `scripts/build-tokens.ts:172-196`; test 1, EXECUTED).
3. **ΔE 2.5 from every neutral ground, and darker than the page** — met. Test 3: 22 cases, from 2.74 (dark `background`) up (EXECUTED).
4. **Allowed rows, the `restricted` block, the validator and the site** — met. 4 allowed rows per scheme pass (foreground 13.34 / 17.38, muted-foreground 5.13 / 7.33, primary 4.88 / 9.32, ring 4.88 / 9.32). 12 restricted rows, each with `kind`, `floor`, `why` and `readings.light` / `readings.dark`. The validator rejects a row with no kind, a bad kind, a floor of 0, no reason, a stray or missing context, a reading that is neither a number nor "by rule", an unknown role, and a pair both allowed and restricted (test 4, EXECUTED). Colour › Contrast and the theme page list the restricted rows last, marked "Restricted"; the tokens page links there (READ, built HTML).
5. **The index is card B** — met. Decision 8's classes exactly (READ, `+page.svelte:146-150`). Test 5 at 1440 and 390, three engines, both schemes (EXECUTED).
6. **Nothing restricted on `sunken`** — met for today's items and pages, with a false positive waiting for the first item that follows the role's own words (Medium 2) and holes beyond the specification's list (Low 4). L28 reports 0 over every item file; test 13 passes on 110 pages and 31 views at 1280 and 390, and fails on each of its three fixtures (EXECUTED).
7. **Frames on `sunken`, views keep their page, whites keep their white** — met. Tests 6, 6a and 7 in six projects (EXECUTED). The 6a and 7 mutations need pictures regenerated under a broken script; I did not repeat them, and take the notes' figures (READ, `031a/mutation-6a.txt` in the session scratchpad).
8. **Solid; outlined under forced colours** — met. Test 8 in six projects, its forced half skipped in WebKit through `engine-only.ts` (EXECUTED). It reads the first 12 tiles, not every tile (Low 7).
9. **Pictures regenerated; no text below 9 px at 275 px** — met, by builder ruling 8 rather than "at the wave's last landing". The ruling is sound: `thumbnail-hash.ts` hashes `src/app.css` and the script, so this landing stales every picture and test 9's hash check would fail otherwise. 164 pictures, 82 manifest entries changed, 46 text sizes changed, the least 9 (EXECUTED, my own count).
10. **The checkpoint** — **not met**: the design lead's look is owed (Medium 3).
11. **The `index` budget** — met. Transfer 344.8 kB against 385; LCP medians 2,676 to 2,696 ms against 2,720 locally, CLS 0 (EXECUTED, my A/B above). The notes' own A/B did not measure the base (Medium 1).
12. **The changelog** — met. Decision 11's bullet word for word, plus `020d`'s "See also" tail, a tokens bullet and the site's line; `kuiper.removed.json` unchanged (READ; `registry.test.ts`, EXECUTED).
13. **The scorecard** — met. No row moves; the counts above reproduce the run log's.
14. **Every gate** — met here for unit, check, lint, the literal lint, the release check, the named suites in six projects and the full Chromium suite. Smoke: only `registry-add.test.ts` run, and it fails as on the base ("Outside this change"). The full Firefox and WebKit suites were run by neither the builder nor this review; the `matrix` push run is their evidence.

## Findings, most severe first

1. **Medium. The notes' "base" LCP figures are the head's** (Landing notes, "The gate", the perf probes; the session scratchpad's `031a/perf-ab.sh`). The builder's A/B script swaps `build/` for `ab13ff4`'s and back. But `vite preview` serves `.svelte-kit/output/`, not `build/` (`tests/server.ts`'s header; READ, `@sveltejs/kit`'s `exports/vite/preview/index.js:86`, `:149`, which serve `outDir/output/client` and `output/prerendered`). So every "base" run served the head's site. The notes' "base 2,668, 2,680 and 2,732 ms" and "the base's own missed once" describe the head, and "the change costs about 0 to 30 ms" rests on no base at all.
   Failure: criterion 11's figure and the claim that `/components/` sat at its budget's edge "either way" are without evidence.
   Fix: replace the paragraph's figures with a true A/B, such as this review's (base 2,688 to 2,716 ms, head 2,676 to 2,696 ms, five alternating rounds, each tree serving its own `.svelte-kit/output/`), and keep the script that made it with a comment that `vite preview` serves `.svelte-kit/output/`. With those figures **no ruling is needed**: the change costs 0.7 kB and no measurable paint time (head's medians sit about 12 ms below base's, inside the noise). The `index` template sits 4 to 44 ms under its local budget with or without `031a`, as `029`'s notes already found (2,724 against 2,720); that is the template's, for the design lead to watch, not this change's.

2. **Medium. L28 fails the pattern the role's own words prescribe** (`scripts/lint-literals.ts:517-548`, `:571-585`). `wells()` takes everything from a `surface-sunken` element's opening tag to its closing tag, so a restricted class or component anywhere inside it fails, even on a card inside the well. The role's `$description`, the changelog bullet, `kuiper.css`'s header and the tokens page all say "set status messages, controls, badges and charts on a surface-plain card inside the well"; `sunken-pairs.spec.ts`'s header says a false positive "is resolved by moving the element onto a surface-plain card". For L28 that move does not resolve it.
   Failure (EXECUTED, `lintText` on an item file): `<div class="surface-sunken p-4"><div class="surface-plain bg-card p-4"><Badge variant="destructive">Failed</Badge><p class="text-destructive">Error</p></div></div>` → two L28 "restricted in a well" violations, `text-destructive` and `<Badge> (badge)`. The same with `<Card.Root><Card.Content><Badge>…` inside the well → `<Badge> (badge)`. Test 13 passes the same markup, since the badge's ground is the card. No item has a well today, so nothing fails now; the first block that follows the guidance will.
   Fix: end a well's region at a nested element carrying `surface-plain` (and at the component of an item whose root carries it, once `031b` makes `card` do so), and add a fixture `well-card.svelte` that must pass: a badge and status text on a `surface-plain` card inside a well. Decision 1a's "Inside an element carrying `surface-sunken` … fails" then reads "… outside a `surface-plain` card within it", as a builder's ruling in the Landing notes. If the design lead prefers the stricter rule, the role's words, the bullet, the header and test 13's sentence must change instead, since they promise what the lint forbids.

3. **Medium. Criterion 10's checkpoint has not happened** (Landing notes, "Checkpoint (criterion 10)" and "What is left"). The design lead's look at 1440, 1024, 768 and 390, both schemes and forced colours, the dark phone rows on a dim LCD, the non-concentric corners and the crops near the floor, is owed; so is its ruling on `ink-sunken` (keep `#0B0A07` or move to `#080705`). Builder rulings 1 to 12 also wait on the design lead, who "may reverse any".
   Failure: the criterion is unmet, and builder ruling 8 (pictures now, not at the wave's end) changes criterion 9 as written.
   Fix: the design lead looks, with the visual review's folder, and records the look, the `ink-sunken` choice and an acceptance of rulings 1 to 12 (or their reversal) in the Landing notes before landing.

4. **Low. L28 misses some forms of `sunken`, and some wells** (`scripts/lint-literals.ts:399`, `:519`, `:561`). Test 12's text says "every form of `sunken` outside `surface-sunken` fails"; the specification's list is caught, and these are not (EXECUTED, `lintText` on an item file):
   - `style="background: var(--sunken)"`, `style:background-color="var(--sunken)"`, a `<style>` block's `var(--sunken)`, and `var(--sunken)` in a `.svelte` file's `<script>`: the string check runs on `.ts` files only;
   - the arbitrary property `[background-color:var(--sunken)]`: `PAINTS` has no bracketed property;
   - a well whose opening tag holds `=>` before its class (`<div onclick={() => (a = b)} class="surface-sunken">`): `OPEN`'s `[^>]*?` stops at the arrow, so the well and its `text-destructive` go unseen;
   - `style="color: var(--destructive)"` inside a well: the inside check reads classes only.
   Test 13 would catch a rendered example of any of these; an unrendered state slips past both.
   Fix: run the `var(--sunken)` check over `.svelte` files too (attributes, `style:` directives, `<style>` and `<script>`); add `\[[\w-]+:var\(--sunken\)\]` to the paint forms; read `var(--<restricted>)` inside a well as `paintsRestricted` already does for items; skip `{…}` expressions when finding a well's opening tag (or parse with Svelte's compiler, as other rules may). One fixture each.

5. **Low. The contrast file is reformatted where nothing changed** (`tokens/kuiper.contrast.json:200` on). The `field`, `glass` and `glassOverGlass` arrays went from one object per line to one key per line: about 300 lines of diff with no content change. Prettier accepts both forms, so the gate is silent. `031b` (line rows) and `031` (the `more` rows) both edit this file next, and their hunks will now meet this one.
   Fix: restore those three arrays' one-line objects (`git show ab13ff4:tokens/kuiper.contrast.json`), keeping the new `text`, `nonText` and `restricted` lines; whatever wrote the file should keep the existing form.

6. **Low. Two records in the Landing notes are off by a little** ("Tests first"; "The gate").
   - At `0d9fc2c` the four files give **136** failures of 658, not 132; the 4 more are `021` T2's two pins, T4's and T5's, in `tokens-dtcg.test.ts`.
   - The `index` budget is 385 kB and 2,720 ms locally (`tests/e2e/budgets.ts`, `index`: 349.5 kB and 2,472 ms, each + 10%). Decision 9 and test 10 still say 395 kB and 3,060 ms, `024`'s first figures; the notes rightly use the current ones but do not say so.
   Fix text, under "Tests first": "136 of 658, with the 4 count pins of `021` T2, T4 and T5". Under criterion 11: "the `index` budget is now 385 kB and 2,720 ms locally (`budgets.ts`); decision 9's 395 kB and 3,060 ms are `024`'s first figures."

7. **Low. Test 8 reads the first 12 tiles, and hovers one point** (`tests/e2e/index-cards.spec.ts:349`, `:378`). The criterion says no tile, mat or stage; the test reads `tiles.slice(0, 12)` and hovers three tiles at (4, 4). Every tile shares one class list, so the rest are the same (INFERRED).
   Fix: read every tile (the loop is cheap), or say in the test's words that 12 stand for all since the markup is one `{#each}`.

## Outside this change

- **The registry smoke test fails on the base too.** `bun test ./tests/smoke/registry-add.test.ts` → **18 pass, 2 fail**, on this branch and on `ab13ff4` alike (EXECUTED). Test 4, ":root, .dark and @theme inline equal our src/app.css, but for the 16 derived code lines", finds 60 more derived lines on the base, `--accent: var(--accent)` and the like, one per role whose `cssVars.light` value is now a `light-dark()` pair; this branch adds the 61st, `--sunken`. So the CLI's theme updater derives an inline variable from every non-hex value, and the test's allowance of 16 predates `029`'s pairs. Not `031a`'s: it adds one line to an existing failure. It is for the design lead to route, likely as a small change to the test's allowance (the derived lines are harmless, as its own comment says of the 16), and it means criterion 14's "smoke all pass" cannot be met by any lane-T change until then.

## The checks asked for

- **The tokens, and `029`'s pattern.** `paper-sunken` and `ink-sunken` close the base file's primitives; `role.sunken` follows `raised` in both scheme files, aliasing them, `cssVariable` `--sunken`. `src/app.css` writes the one pair on `:root` (`:54`) and `.dark` (`:243`), as every role is, `--color-sunken` in `@theme inline` (`:404`), and a hex in each fallback set (`:734` dark, `:847` light), the same in `registry.json`, both `kuiper-theme.json` copies and both `kuiper.css` copies. `surface-sunken` (`:942`) comes from `surfaceSunken()`, which filters the same `SURFACE_ROLES` that writes `surface-plain`, so the two cannot drift; test 1 asserts the order and the equality. It prints before `rounded-action` (ruling 7), which `generated.test.ts` needs. All as `029` decisions 6, 7 and 10 lay out (READ).
- **No leak into `028`'s forced colours.** No forced-colours rule, system colour or `forced-colors:` class names `sunken` (grep of `src/`, `registry.json`, `static/r/`). Under the mode the engines paint the mat and the stage `Canvas` (decision 5); the transparent borders draw the outline; test 8's forced half passes in Chromium and Firefox. `028`'s forced suites pass in all six projects (above).
- **The contrast file.** 4 allowed rows, 12 restricted rows, each `{ pair, kind, floor, why, readings: { light, dark } }`. The light readings are the file's own arithmetic, **truncated**: exact ratios 4.1790, 4.0929, 3.9881, 2.8024 and 1.3995 (EXECUTED) give 4.17, 4.09, 3.98, 2.80 and 1.39 (`chart-3` 1.39). `001` decision 12 says ratios "are truncated to two decimals, never rounded up", so the file is right and decision 1a's table (4.18, 3.99, 1.40) rounds; ruling 1 records it. The validator (`scripts/tokens.ts`) checks shape, not ratios; test 4 holds each measured reading equal to `contrastRatio` and below its floor, and each "by rule" reading at or above it, so the file and the code agree and a row that starts to pass, or a by-rule row that starts to fail, breaks the test. Dark is by rule throughout and passes every floor (lowest: `input` 4.21). Low 5 is the reformatting.
- **L28.** The paint forms in the specification's list all fail, under any variant, with `/alpha` and `!` (fixtures, and my probe of `bg-sunken!` and `!bg-sunken`). The restricted roles come from the block in its order; the restricted items, 47, come from the registry through `registryDependencies`; each of the 47, imported as a namespace from its own index and placed in a well, fails (EXECUTED, one probe per item). No item is wrongly left out: of the 36 unrestricted registry items (`kuiper-theme` and its `pluto-theme` alias among them), none paints a restricted role (EXECUTED, a word scan of their files; `highlighter`'s "input" is a variable). Today's items: 0 violations, and none uses a well, so no false positive today. Medium 2 is the false positive waiting; Low 4 the holes.
- **Card B.** Decision 8's class edits are exact, with `data-slot="tile-stage"` (READ). Test 5 checks stage against mat and mat against page (ΔE ≥ 2.5), the 8 px inset on three sides and the one radius at 1440, and the row's box against the page at 390.
- **The thumbnail script's four changes.** (1) `CAPTURE_RULE`, `[data-slot="frame-stage"] { background-color: var(--sunken) !important }`, added for examples only, no literal, never `html` or `body`; (2) the trim colour stays the capture root's ground, and the canvas fill is `--sunken` read once per scheme from a probe on `/components/`, with an error naming the scheme if it does not resolve; (3) a view gets a window of its own ground, 16 px past the content, at least 8 px inside the edge, radius `radius.case × 480 / 275` = 14 px; examples and overlays get none; (4) `SHOWN = TILE_STAGE_WIDTH / W`, `TILE_STAGE_WIDTH = 275`, one constant, pinned by test 9 (READ, `scripts/site/thumbnails.ts`). The pictures regenerated now (ruling 8) is sound, as criterion 9 above says.
- **The two edits outside the lanes.** `scripts/bench/kuiper.ts` drops the `restricted` key from `countContrast`: decision 1 says `contrastPairs` counts allowed rows only and "the bench gains no key"; with it the bench reads 129 (EXECUTED); without it, it would add the block's 12 rows, 141 (INFERRED). `tests/e2e/engine-only.ts` gains one entry for test 8's forced half, `notIn("webkit")`, with `028`'s reason, `gap` and `shown` word for word as `toast`, `tag`, `pagination` and `forced/items` have; `engine-only.test.ts` passes. Both are as the specification asks, and neither is a shared harness.
- **Weight and perf.** On every page the root stylesheet gains `--sunken` twice, its two fallback lines, `color-sunken` and `surface-sunken`: the theme floor's CSS 9,088 → 9,127 bytes gzipped (+39), under decision 9's 0.1 kB. The pictures: 711,600 → 718,792 bytes, +1.01% against the forecast +1.04% (READ, the notes; the 164 files are in the diff). The index: transfer 344.1 → 344.8 kB, LCP unchanged within noise (my A/B above). **No ruling is needed**; Medium 1 is about the notes' evidence, not the cost.
- **Additive.** No existing name, value or default changes (the `kuiper-theme` diff adds lines only; `kuiper.removed.json` untouched). Decision 11 says "Migration: none" and no upgrade-guide section is written (ruling 9). The changelog bullet is decision 11's, word for word, with the "See also" tail `020d`'s test 16 requires.
- **Ledger files.** `registry.json`, `static/r/`, `static/v0.13.0/r/`, `src/app.css`, `scripts/cost/report.json`, the thumbnails' manifest and text sizes are generated: a fresh `bun run build` on the head leaves `git status` clean, and the trial merge rebuilt with no change (above). None was hand-merged; this branch has no merge commit.
- **The scorecard.** No row moves (rows 1 to 14 at 38, 40 of 60). Roles 63 → 64, contrast pairs 125 → 129, reproduced.

## Constitution checks

- **§4.1 source, not a package:** no item's source changed; the theme gains one variable and one utility an app copies with `add kuiper-theme`.
- **§4.3 tokens are the one source:** every colour on the index, the fixtures and the capture rule is a token; the thumbnail script's rule names `var(--sunken)` and reads the canvas fill from the page. The literal lint is clean.
- **§4.4 accessible, and proven:** the restricted pairs are this specification's answer to light `sunken`'s failing pairs, guarded by L28 and test 13. Medium 2 and Low 4 are about how tightly the lint guards it, not about any pair rendered today.
- **§5 tests first, the visual review, the scorecard:** tests 1 to 4 and 12 seen failing (re-checked); 5, 6 and 8 seen failing on the token step's build (READ); 6a, 7 and 13 proven by mutation. The visual review runs beside this one. The owner's written yes is recorded for this identity-adjacent change (Q1, Q2, Q3, Q5, and "Confirm them all").
- **§6 never break an installed app silently:** additive. No name, value or default changes; no migration is owed, and none is written. An app is unaffected until it adds `kuiper-theme` again.

## Verdict

Does not land yet (land with fixes): Medium 1 (the notes' base LCP figures are the head's; this review's A/B shows no cost and needs no ruling), Medium 2 (L28 fails the surface-plain card the role's own words prescribe) and Medium 3 (the design lead's checkpoint, with its `ink-sunken` choice and its acceptance of the builder's rulings) stand; none is High, the tokens, the contrast block, the index, the pictures and every gate run here hold, and with the three closed and Lows 4 to 7 fixed or answered it lands.

## Disposition

The builder answered every finding in the specification's "Review response, 2026-12-05" (`d7b7c04..162a2ae`), and the design lead made the checkpoint. Each is re-checked below.

## Re-check, 2026-12-05

- **Reviewed:** `7002b09..162a2ae`: the merge of `release/0.13.0` at `a8a3d52` (`d7b7c04`), `72d64e6` (the contrast file's form), `5ce1552` (L28), `02038bd` and `924375c` (crops, the site's fixes, test 8), `1e76c04` (the patches' ground), `2f7eaff`, `bfd25fa`, and `162a2ae` (the Review response, the checkpoint, the gate). `fb3e365`, the visual review's re-check, came after; it touches only its own file.
- **Re-ran,** on `162a2ae`, with other agents' runs on the machine (ports 4517 and up):
  - `bun run build` → exit 0; `git status` clean after it.
  - `bun run check` → 2,482 files, **0 errors, 0 warnings**. `bun run lint` → clean. `bun scripts/lint-literals.ts` → **0 literals, 2 allowances** (L24, L27). Every item file passes the new L28.
  - `bun test ./tests/unit` → **2,431 pass, 0 fail**, 79 files. No file timed out.
  - `bun scripts/site/release-check.ts --before-ci` → **exit 0**, the four CI-only checks skipped.
  - `031a`'s tests in all six projects (`index-cards`, `sunken-pairs`; 912 tests, 4.0 min) → **910 passed, 0 failed, 2 skipped** (test 8's forced half in WebKit).
  - `bun run test:smoke` after the build → **148 pass, 10 fail of 158**. Nine are the base's known failures: `022bi`'s seven (`code-add` 9 in both apps, `compositions-add` 6 in both apps, `site-add`'s three) and `registry-add` 4 in both apps, which `022bg` fixes on release. The tenth, `dev-loop`'s "a token change rewrites src/app.css and kuiper-theme.json within 10 s", read `kuiper-theme.json` in its temporary copy while the copy was being rewritten (ENOENT). Run alone it gives **2 pass, 0 fail**, and it passed in the trial merge's full run. So it is a race under load, not `031a`'s.
  - **The trial merge** of `release/0.13.0` at `1a061c6` (`022bg`, `019f` landing B) in a scratch clone. Three files conflict, all ledgers or logs:
    - `context/research/benchmark-scorecard.md`: two run-log rows on one line; both rows kept, `019f`'s first.
    - `scripts/cost/report.json` and `src/lib/site/thumbnails/manifest.json`: the branch's copies taken, then regenerated. `019f`'s `error-summary` change stales four items' pictures (`error-summary`, `settings`, `sign-in`, `sign-up`). `bun scripts/site/thumbnails.ts` with those four → 8 images whose bytes did not change; only their manifest hashes moved. `bun run cost --sizes-only` → 4 items' sizes refreshed.
    - Then `bun run build` exit 0, `git status` clean.
    - `bun run check` → 2,484 files, **0 errors, 0 warnings**.
    - `bun test ./tests/unit` → **2,469 pass, 1 fail**. The one: `thumbnails.test.ts` "font-geist's data.server.ts stales font-geist alone", timed out at 5 s. That file alone with `--timeout 30000` → **13 pass, 0 fail**.
    - `bun run test:smoke` → **151 pass, 7 fail**: exactly `022bi`'s seven. No L28 violation appears in `compositions-add`'s lint output.
    - The landing's own merge will meet the same three conflicts. Regenerate the two ledgers this way, never hand-merge them.
  - **L28, probed** (`lintText` on a block file, 17 cases; EXECUTED). Each of these passes:
    - the role's pattern: a badge on a `surface-plain bg-card` element inside a well;
    - a badge in a `Card` inside a well.

    Each of these fails, as it should:
    - a badge directly in a well beside a card;
    - text after a card, still in the well;
    - a well nested inside a card inside a well;
    - a badge inside `{#if a > b}`;
    - a well element that carries `surface-plain` too;
    - `class:surface-plain={true}`, which the rule does not read as a card. That is strict, and it errs safe;
    - an arrow or a quoted `>` before the class;
    - `var(--destructive)` in a well;
    - `var(--sunken)` in a style block, a `.svelte` script or a comment. The comment hit is a false positive, but none exists today.

    R1 is the one gap.

### The first round's findings

1. **Medium 1, the base LCP figures** — **closed.** "The gate" now carries this review's back-to-back figures, with the cause named. The design lead ruled that no new measurement is needed. I agree: nothing in this round changes the index's markup weight, except `md:content-start` and the 390 box's `border-border`.
2. **Medium 2, L28 against the role's own words** — **closed.** A well's region now ends at a nested element carrying `surface-plain`, and at a `Card` (`scripts/lint-literals.ts:587-626`). `well-card.svelte` must pass, and it does. A restricted item placed directly in a well still fails. Ruling 13 records the change to decision 1a's words. R1 is a gap this opens.
3. **Medium 3, the checkpoint** — **closed.** The design lead's checkpoint is recorded:
   - `ink-sunken` stays `#0B0A07`;
   - the 390 row box keeps `border-border`;
   - rulings 1 to 12 stand, ruling 8 among them.

   Test 8 now allows exactly one translucent border, the 390 box's hairline, and reads it as `--border` resolved. `031b`'s solid line retires that allowance. That is honest, and it is bounded.
4. **Low 4, L28's missing forms** — **closed.** Each form I listed now fails, with a fixture. The tags are read by a scanner that skips `{…}` and quotes, and that blanks `<script>` and `<style>` first.
5. **Low 5, the contrast file's form** — **closed.** Against `ab13ff4`, the diff is now additions only: 128 lines added, 2 changed for a trailing comma.
6. **Low 6, the two records** — **closed**, in the words given.
7. **Low 7, test 8's 12 tiles** — **closed.** Test 8 now reads all 82 tiles, at rest and with each tile hovered, at both widths. Its forced-colours half also reads every tile and every row box.

### The crop rules and the patches

These are read from the code. The pictures themselves are the visual review's.

- **What the code does.** `fitClip` (`scripts/site/thumbnails.ts`):
  - It starts every crop at the content's left edge.
  - It steps the right and bottom edges back past a word or a small control, by at most a quarter of the crop. `crops.json` records trims of at most 0.249 and 0.229.
  - It hides any word still cut, under a patch. A patch is the word's ground, composited from its translucent layers, laid over the page in page coordinates. `1e76c04` fixes the patch's colour on glass.
  - It records each crop in `crops.json`: 164 entries, 0 with a cut word, 34 with hidden words.
- **What the tests prove.** `thumbnails.test.ts` reads `crops.json`. So "no picture cuts a word" is the script's own measurement, not an independent read of the pixels.
- **What I see from the code.** In a wrapped paragraph, patches can end each line at a different word. The visual re-check reads that as made-up sentences (its new major). No test reads it.
- **What else stays clean.** No colour literal reaches an item file. The patch's white fallback applies only when `body` has no ground, which never happens on the site. The two new `THUMB_STATE` shapes, `open.width` and `page`, are typed.

### New findings

R1. **Low. L28 ends a well's region at any `surface-plain`, but `surface-plain` paints no ground** (`scripts/lint-literals.ts:587-589`, `:609-611`; `src/app.css:1046-1054`). `surface-plain` only restores the role variables. A `<div class="surface-plain">` with no fill, or with `bg-transparent`, inside a well therefore leaves its contents on `sunken`, and L28 passes them.
   - Failure (EXECUTED): `<div class="surface-sunken"><div class="surface-plain"><Badge>x</Badge><p class="text-destructive">e</p></div></div>` → no L28 violation; the same with `surface-plain bg-transparent` around an `<Input />` → none.
   - A second gap: `carries` matches `surface-plain` in any attribute's value. So `title="surface-plain"` also ends the region.
   - Test 13 still catches any such state an example renders. The gap traces to the fix text of this review's Medium 2, which named the element alone.
   - Fix: count a `surface-plain` element as a card only when it also carries an opaque ground on which the restricted pairs pass: `bg-card`, `bg-background` or `bg-popover`, with no `/alpha`. Read the token from the `class` attribute only, or from `class:` directives. Add two fixtures that must fail: `surface-plain` alone, and `surface-plain bg-transparent`.

### Verdict, as it stands

From this review's side, it lands. The first round's seven findings are closed. The gates pass: check, lint, the literal lint, unit, the release check and `031a`'s tests in six projects. The smoke suite shows only the base's known failures, and the trial merge at `1a061c6` shows exactly `022bi`'s seven. R1 is a Low, given with its fix text. The landing still waits on the visual review's re-check (`fb3e365`), whose blocker stops it on its own. The blocker is the Tokens role table collapsing under `CopyName`'s `nowrap`.
