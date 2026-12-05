# Review of 029d — The roles work inside a shadow root

- **Date:** 2026-12-05
- **Status:** in review; approve with changes. Fit to build once the three Mediums are written into the specification.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** the specification as drafted, with its memo and probes (`74b103c` on `e1a86b0`)
- **Re-ran:** everything below on `e1a86b0`'s `node_modules` (Tailwind 4.3.3, shadcn-svelte 1.7.1, Playwright 1.64.1), with Bun. The probe apps in the writer's scratch folder (`probe029d-ps0Sn0`) were still on disk, so I read and rebuilt copies of them:
  - **postcss count** of each app's `@theme inline`: today 77 self-references, 0 `initial`. Fresh fixed install 0 and 80. Today plus one fixed `add` 0 and 80.
  - **Tailwind class list**, the app's own `@tailwindcss/node`: 27,785 classes in each of today, fresh fixed, and upgraded. Today against fixed: 0 gained, 0 lost. `bg-accent`, `text-code-keyword`, `ring-ring`, `border-border`, `bg-sunken`, `surface-sunken`, `text-accent-foreground`, `bg-background`, `outline-ring` and `fill-accent` exist in all of them, and `candidatesToCss` prints the same rule for each, such as `.bg-accent { background-color: var(--accent); }`.
  - **Built CSS, today's app against the fixed one:** the only difference is the 77 `--<name>:var(--<name>)` declarations, which are gone. Nothing is added. The fresh and upgraded builds are byte-identical.
  - **The site's `src/app.css` compiled by Tailwind 4.3.3**, with and without the 80 `initial` lines, against all 27,785 classes: byte-identical, 6,333,349 bytes each. The class lists are identical too.
  - **A new three-engine probe**, Chromium, Firefox and WebKit, light and dark, built with the guide's Lightning CSS line. Five cases: plain, a `data-scheme="dark"` part, a `data-scheme="light"` part, `.surface-ink`, and a `surface-sunken` wrapper. Four twins in each: `bg-sunken border border-border`, `surface-sunken`, `bg-background text-foreground ring-1 ring-ring`, `bg-accent text-code-keyword`. Each twin compares `background-color`, `color` and `border-top-color` between the page and the shadow root. Today: 20 of 20 differ in every run. Fixed: 0 of 20 differ in every run. Forced colours were also emulated in Chromium and Firefox: today 20 of 20 differ, fixed 0 of 20.
  - **Parts made inside a shadow root:** a `data-scheme="dark"` part inside the shadow root of a light page paints the light `bg-accent`, `rgb(233, 229, 219)`. So it does not switch. A `.surface-ink` inside the shadow root paints the page's ink ground in both schemes: `rgb(22, 20, 15)` on a light page and `rgb(34, 31, 25)` on a dark one.
  - **029 T17's path, the upgrade from v0.11.0.** Static `/v0.11.0/r` and `/r`, the fixed item through a proxy, `pluto-theme alert read-token`, then `kuiper-theme theme alert read-token` three times. After the v0.11.0 add: 21 self-references. After the fixed add: 8 self-references and 80 `initial` lines. The 8 are the removed names: `--code-invalid`, `-self`, `-decorator`, `-property`, `-tag`, `-builtin`, `-escape` and `-foreground`. The second and third adds are byte-identical. The control with today's item: 85 self-references, and the later adds are also byte-identical.
  - **Read:** Tailwind's `dist/lib.js` (`Theme.add`; the `@theme` walk that sets an `initial` value to `undefined`); the `get([...])` keys Tailwind reads; `tests/smoke/theme-lines.ts`; `registry-add.test.ts` test 4; `code-add.test.ts` test 9; `upgrade.test.ts` (029 T17); `scripts/cost/hash.ts` and `tests/unit/cost.test.ts`; `tests/unit/never-released.test.ts`; `tests/e2e/upgrade.spec.ts`; the guide `src/lib/site/upgrade/0.13.0.ts`; and `/start/theme/`.
  - **Fetched:** Tailwind's responsive-design page. It documents a single key set to `initial` (`--breakpoint-2xl: initial`), not only namespaces.

## Acceptance criteria against evidence

1. T2 and T3, with T3's mutation. **Sound.** The 80 names overlap neither `tailwindcss/theme.css` nor `cssVars.theme`, nor the variables of `shadcn-svelte/tailwind.css`, which the theme also imports (EXECUTED). See Low 4.
2. T1, 24 of 24. **Sound, and reproduced.** My probe is a superset of its cases (EXECUTED). The test catches the defect today: every shadow twin differs.
3. `registry-add`, 20 of 20. **Sound.** Test 4 already compares `@theme inline` key by key with ours, so `--accent: var(--accent)` against our `initial` is refused (READ). Test 7, the second add, stays byte-identical on a fresh install (memo `probe2`, EXECUTED). 029 T17's second add also stays byte-identical (EXECUTED above).
4. `code-add` test 9's derived half. **Not observable as written.** See Medium 3.
5. 029's tests and 028's forced suites in six projects. **Met by construction:** the site's CSS does not change. In an app, forced colours give the same values in the page and the shadow root (EXECUTED, Chromium and Firefox).
6. The site's built CSS is byte-identical. **Supported.** Tailwind's output is byte-identical with and without the lines (EXECUTED). The rest of the Vite pipeline is deterministic on identical input (INFERRED). The comparison is still to be run at build.
7. The smoke suite: no new failure. **Supported for 029 T17** (EXECUTED). The other files are unaffected (READ).
8. The changelog, the guide and `/start/theme/`. **Met as specified, but the text needs changes.** See Medium 1 (two tests pin the guide's section list) and Low 1 (the audience).
9. The gate. **Not met as planned.** `tests/unit/cost.test.ts` fails on every item. See Medium 1.
10. The visual review. **Right.** The page set should be unchanged, and three pages' text moves.

## Findings, most severe first

1. **Medium. The scope misses three files the gate will fail on** (spec lines 7, 107–113, 141, 144). The plan never touches them, so criterion 9 (and 5's e2e) cannot pass as planned.
   - `scripts/cost/hash.ts` `sizeHash()` hashes the served `kuiper-theme.json` into *every* item's size hash (`closure(THEME_ITEM)`). `tests/unit/cost.test.ts` "every item's and case's size hash equals the report's" then fails on all of them until `bun run cost --sizes-only` rewrites `scripts/cost/report.json`. That file is a ledger file, and 031a had to do the same (`66a561c`). Each item app's built CSS also loses the 77 declarations, so every runtime key goes stale. `release-check --before-ci` skips that check, but the tag's full run will re-measure every item.
   - `tests/unit/never-released.test.ts` "the sections are 020's, from-0-11-0, then 026's and 029's" pins `SECTIONS` to four ids.
   - `tests/e2e/upgrade.spec.ts` "in eight parts" pins the guide's headings.
   Fix: name all three in Lanes and Scope. Add `bun run cost --sizes-only` to the build order's step 3, with `scripts/cost/report.json` as a ledger file. Update the two tests' lists, or fold the guide text into 029's section (Low 1), which leaves both tests alone.

2. **Medium. The Risks entry names a guard that does not guard** (spec line 154). It says T3 and test 4's class-list check "would show a change: an `initial` line printed, or a class lost". Neither reads printed CSS. T3 reads names. The class list cannot see a printed `--accent: initial`, because a bare colour name is in no namespace and makes no class. Suppose a later Tailwind printed the line into `@layer theme { :root, :host { … } }`. In a page it would lose to `:root`, so nothing would show. In a shadow root every colour would be invalid again, exactly today's defect. Only T1 would catch it, and T1 runs only in the smoke suite.
   I read 4.3.3 myself. `Theme.add()` ends `r==="initial"?this.values.delete(i):this.values.set(…)` for any key, not only one ending in `-*`. The `@theme` walk sets a declaration whose value is `"initial"` to `undefined` before printing. Tailwind's responsive-design page documents single-key removal (`--breakpoint-2xl: initial`), so the path is public, not an accident. A later Tailwind could still break it in one of three ways: print `initial` for a key nobody declared, warn on it, or keep `initial` only for keys it knows. The first is silent.
   Fix: add a unit test beside T2 (seconds, no browser). Compile `src/app.css` with the pinned `@tailwindcss/node` and a few candidates (`bg-accent text-code-keyword`). Assert that the output declares none of the 80 names with `initial` or `var(--<name>)`, and that it is byte-identical to the output with the 80 lines taken out. Then reword the risk: T1 and this test catch a printed line; the class list catches a class.

3. **Medium. T5 cannot be seen failing for its own reason, and criterion 4 cannot be seen passing** (spec lines 129, 136). Test 9's derived-line assertions come after `expect(topLevelMap(css, ".dark .surface-ink").get("--background")).toBe("var(--card)")`, which fails today and until `022bi` lands (roadmap row `022bi`). Bun stops a test at its first failed `expect`, so the derived half never runs, before or after the fix. The plan to rebase whichever of `022bi` and `029d` lands second also leaves two builds editing one test.
   Fix: move the derived half out of test 9 into its own test, `9c. @theme inline holds 16 --code-*: initial lines and no self-reference`, owned by `029d`. It is seen failing today (16 `var()`, no `initial`) and passing after. Test 9 keeps only `022bi`'s half. Say so in decision 5, and tell `022bi`'s writer that test 9's derived half is gone. `022bi`'s plan to reuse `022bg`'s helper in test 9 then has nothing to rebase. Criterion 4 becomes "9c passes".

4. **Low. The changelog bullet and the guide section speak to apps that never existed** (spec lines 62, 83, 89). 0.13.0 is untagged, and the guide is "the path from 0.11.0" (`never-released.test.ts`). No released app holds the 77 lines or will see the brace move. A 0.11.0 app holds **21** derived `--code-*: var(--code-*)` lines, not 16 (EXECUTED, v0.11.0's `pluto-theme`). The update turns the 13 kept names into `initial`. The 8 removed ones stay until "From 0.11.0" step 3, which already says to delete them. The second add is byte-identical.
   Fix: write for the 0.11.0 reader. Bullet: "`kuiper-theme`: **interface change.** `@theme inline` holds `--<name>: initial` for each of the 80 colours. Tailwind drops these lines; they stop the shadcn-svelte CLI writing `--<name>: var(--<name>)`, which left a colour unset inside a shadow root that loads your stylesheet (in 0.11.0, the code colours). The update replaces your `--code-…: var(--code-…)` lines; step 3 of the upgrade guide's 'From 0.11.0' deletes the removed names' lines." Guide: one step in 029's section, not a new section. It says the update replaces those lines and adds the rest, and that inside a shadow root the colours follow the page around the host. Drop the brace sentence, or keep it only as "an app installed from a 0.13.0 preview". Correct decision 3's "16" to 21.

5. **Low. The out-of-scope list and the guide's step 2 mix what works with what does not** (spec lines 90, 117). The claim holds for `data-scheme` (EXECUTED: it does not switch inside a shadow root) and for `.dark`, whose `color-scheme` rules are anchored on `html`. But `.surface-ink` made inside a shadow root does work: it paints the page's ink ground in both schemes (EXECUTED), because `--ink-ground` inherits from `html` and the class sets `color-scheme` itself. The limit is acceptable. The scheme comes from around the host, and an app sets `data-scheme` on the host or around it. Fix: Out reads "A `data-scheme` or `.dark` part made inside a shadow root". The guide step, and one sentence on `/start/light-and-dark/` (the durable home, where `data-scheme` is taught), read: "Inside a shadow root, the colours follow the page around the host. A `data-scheme` or `.dark` inside the shadow root does not switch the scheme there: set it on the host or around it."

6. **Low. T1 omits `sunken`, borders and rings, and forced colours.** The fix covers them (EXECUTED: 0 of 20 differ, forced colours included), but nothing keeps them so. Fix: add the twins `bg-sunken border border-border` and `surface-sunken`, and a fifth case, a host inside a `surface-sunken` wrapper. Compare `border-top-color` as well. Add one forced-colours run in Chromium (`emulateMedia({ forcedColors: "active" })`).

7. **Low. T3 checks one of the two stylesheets the theme imports** (decision 4). `src/app.css` and an app's copy also `@import "shadcn-svelte/tailwind.css"`, which declares 25 variables in `@theme inline`. None overlaps today (EXECUTED). Fix: T3 reads both files.

8. **Low. The memo's probe shows a count it does not explain.** `probe.txt`'s "upgraded … initial lines: 77" comes from `probe.ts`'s regex. It reads `@theme inline \{([^}]*)\}`, which stops at the first `}`, inside `@keyframes kuiper-enter`. The upgraded app's three appended lines sit after the keyframes. A postcss count gives 80 (EXECUTED). Also, `probe2`'s "lost: 0" compares the fixed app against itself with the lines taken out, not against today's app. Today against fixed is also 0 gained and 0 lost (EXECUTED above). Fix: one line in memo §5 for each.

9. **Low. Ledger list.** `build:registry` also copies the item into `static/v0.13.0/r/` (`scripts/build-registry.ts:58–77`). Fix: name `static/v0.13.0/` beside `static/r/`.

## Constitution checks

- §4.1 source, not a package: unchanged. The lines are copied into the app's own `app.css`.
- §4.3 tokens are the one source: the 80 lines are generated by `themeCssVars()` from `cssVars.light`'s keys. There is no literal and no new token.
- §4.4 accessible and proven: forced colours are unchanged in a page and equal across the shadow boundary (EXECUTED). 028's suites still run (criterion 5).
- §4.5 and §4.6 pins and dependencies: none added.
- §6 never break an installed app silently: the update mends the app, and no class, variable or value used in a page changes (EXECUTED: the built-CSS diff is only the 77 losing declarations). The theme variables `--<name>` go away. A `--theme(--accent)` in an app's own CSS would stop resolving, but before `029` no release made those keys, so no released app can hold one (INFERRED). The bullet is marked **interface change**, with the migration "nothing beyond the update", which holds.
- §5: an interface change, so a full specification, with research and probes. The design lead's choice of option B over A, C and D is well founded: C's ink-surface failure is reproduced in all three engines. Nothing here is the owner's to decide. The row is a fix, ruled by the design lead, and B makes no new public commitment.
- Scorecard: no movement predicted, and I agree.

## Verdict

Does not land yet: Medium 1 (the cost report and the two guide-list tests are missing from the scope), Medium 2 (the Tailwind-change risk is guarded only by the smoke suite; add a compile test) and Medium 3 (T5 must be its own test to be seen failing and passing). The fix itself is right, and is fit to build once these are written in.

## Disposition

_Awaiting the author._
