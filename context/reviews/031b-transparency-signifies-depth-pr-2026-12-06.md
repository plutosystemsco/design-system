# Review of 031b — Transparency signifies depth (the built change)

- **Date:** 2026-12-06
- **Status:** in review; does not land yet (one High, three Medium)
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `git diff 6585883..4482828` on `worktree-agent-a47dddda8c9b34e46` (20 commits on `release/0.13.0` at `6585883`), against [`../specifications/031b-transparency-signifies-depth.md`](../specifications/031b-transparency-signifies-depth.md) as written, its spec review and re-check, and its Landing notes, rulings 1 to 19.
- **Re-ran:** on one heavily loaded machine (load average 33 to 45 on 10 cores, other worktrees' browsers running), macOS, Bun 1.4.4:
  - `bun run check` → 0 errors, 0 warnings, 2,503 files, exit 0.
  - `bun run lint` → clean, exit 0.
  - The literal lint, `bun scripts/lint-literals.ts` → "0 literal(s) in registry item files; 0 in site files (L29 to L33); 2 allowance(s)" (L24, L27), exit 0.
  - `bun run test:unit` → 2,685 pass, 1 fail, 84 files. The one is `highlight-session.test.ts` "the streaming budget (decision 20)", a p95 timing budget (6.39 ms against 5) in a file this change does not touch. Re-run alone with `--timeout 30000`, it failed again (load average 120); the same test fails the same way on a `git archive` copy of `6585883` under the same load (5.42 ms). The file and the code it times are untouched by the diff, so it is the machine, not this change.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0; it skips, by name, the fault ledger, the `matrix` run, CI's LCP figures and the tag's cost run.
  - `bun run build` → exit 0; the tree is clean afterwards (`build:tokens` and `build:registry` rewrite nothing).
  - `SMOKE_BLOCKS= bun test ./tests/smoke/upgrade.test.ts` after the build, with a third add spliced in (uncommitted, restored) → 14 pass, 0 fail (finding 8).
  - 031b's own browser suites, `depth.spec.ts`, `bar-glass.spec.ts`, `build-output.spec.ts`, `specimens.spec.ts` and `forced/`, in `chromium-light`, `chromium-dark`, `webkit-light` and `webkit-dark`, 4 workers, against the build → **2,313 passed, 0 failed, 397 skipped** (14.8 min; the skips are b, c and f outside Chromium, `build-output` outside `chromium-light`, and the forced cases outside their engines). Nothing needed a re-run.
  - `upgrade.spec.ts:299`, `webkit-light`, `webkit-dark` and `chromium-light` → 2 failed (WebKit), 1 passed. Six paragraphs measure off whole lines in WebKit (14.03, 16.04, 13.03, 7.02, 12.03 and this change's "Add the updated items…" at 7.02), as the notes say (finding 10).
  - Lint mutations, each restored (`git status` clean after each): see finding 2 and "Acceptance criteria", 3.
  - Contrast, recomputed from the token files by WCAG's formula (`contrast.ts` in the session scratchpad, `031b-pr/`); the CSS weight, the base `6585883` built from `git archive` beside this build.

## Acceptance criteria against evidence

1. **The tokens** — met. EXECUTED: the eight composites recompute to their hex (`line` `#DCDAD3`, `paper-line` `#37342E`, `paper-sunken-line` `#C7C3B8`, `ink-sunken-line` `#22211E`, `ink-half` `#7F8080`, `paper-half` `#8B8881`, `line-input-half` `#BCB7AC`, `paper-line-input-half` `#4E4940`); tests 1 to 3 pass in the unit run; the build rewrote nothing. The floors, recomputed: `border` on `background` / `card` / `muted` 1.23 / 1.40 / 1.11 light, 1.48 / 1.33 / 1.18 dark; `sunken-line` on `sunken` 1.23 both; `disabled-foreground` on `disabled`, `muted`, `card`, `background` 3.15 / 3.15 / 3.96 / 3.48 light and 4.14 / 4.14 / 4.65 / 5.20 dark; the pressed toggle's label 3.48 / 5.20; `disabled-edge` at 1.59 or more on all four grounds in both. The two restricted rows read 2.757 and 1.391 in light, so ruling 1's truncated 2.75 and 1.39 hold. The vendor-key count's rise, 1194 → 1242, is the composites' and roles' records (READ, Landing notes).
2. **The theme's CSS** — met. Test 4 passes (unit). READ: `inTheLayers` allows only `--scrim`, `--color-scrim`, `--glass-*`, `@utility glass` and selectors that are `.glass` or its `::after`.
3. **The lint** — met for the tree, with holes. EXECUTED: the tree reports 0 and 0 with 2 allowances, the count `028` and `029` left. Mutating `card.svelte` (a productive, non-layer item) with each forbidden form fails the lint, exit 1: `opacity-50` → L30; `hover:bg-card/80` → "translucent tint"; `backdrop-blur-sm` → "backdrop"; `bg-[color-mix(in_srgb,var(--card)_80%,transparent)]` → "colour function"; `shadow-elevation` → L32; `bg-scrim` → L32. In site files the lint misses forms (findings 2 and 3), and a comment declares a layer (finding 5).
4. **No half opacity** — met. Test 16 passes (unit); the lint holds 0 `opacity-*` in items. Fractional steps escape the lint (finding 6).
5. **The layers declared, and real** — met. EXECUTED: test 11 (d) passes in all four projects run, its mutations among them (the in-flow root and the `relative` root in a page-level box are standing tests).
6. **Every page** — met. EXECUTED: test 8 (a) passes on every sitemap page at 1440 and 390 in `chromium-light`, `chromium-dark`, `webkit-light` and `webkit-dark`. Firefox was not re-run here; the notes' gate ran it (READ).
7. **Every item, driven** — met as tested. EXECUTED: tests 9 and 10 pass in both Chromium projects. But the walk reads each disabled element's own paint, so it cannot see finding 1.
8. **The probes and placeholders** — met. EXECUTED: test 7 (g) and test 12 (e) pass in the four projects. The mutations are recorded in the Landing notes (READ).
9. **The built CSS** — met. EXECUTED: test 14 passes in `chromium-light`. Its exceptions are reported, not bounded, as the spec asks; a LayerChart update that adds a translucent rule passes it silently (by design, decision 16).
10. **Tailwind's sources** — met. READ: `src/routes/layout.css` excludes `context/`, `tests/`, `static/` and four words (ruling 9).
11. **Disabled colours** — met as tested. EXECUTED: test 13 (f) passes in both Chromium projects, for the elements test 13 reads. Not met in look for a disabled `input-group` control (finding 1).
12. **Forced colours still hold** — met. EXECUTED: `forced/items.spec.ts` passes in the four projects (the forced cases where the engine emulates the mode), test 17's three cases among them; `028`'s test 8, both rules, pass in the unit run.
13. **The bar** — met. EXECUTED: `bar-glass.spec.ts` passes in the four projects, reading `depth.ts`.
14. **The changelog and the guide** — met. Test 15 passes (unit).
15. **The pictures** — met. `thumbnails.test.ts` passes in the unit run.
16. **Weight** — met; the figures differ from the notes' (finding 9). EXECUTED: the shared stylesheet, gzipped at level 9, 27,098 → 27,795 bytes (+0.70 kB); with the second sheet every template page links (1,328 bytes, unchanged), 28.43 → 29.12 kB. Every template keeps more than 30 kB of headroom.
17. **The suites** — check, lint, the literal lint, unit (but for a timing budget not this change's), the release check and the smoke upgrade test pass here. `test:e2e` and `test:smoke` in whole were not re-run; the notes' gate ran them (READ).
18. **The checkpoint** — owed, by the notes' own account. The design lead's look should add a disabled search field (finding 1).
19. **The scorecard** — after the landing, by the spec.

## Findings, most severe first

### High

1. **A disabled control inside an `input-group` draws a grey patch inside an enabled edge** (`src/lib/registry/ui/input/input.svelte`, `src/lib/registry/ui/input-group/input-group-input.svelte:22`, `input-group.svelte:22`). `input`'s new `disabled:bg-disabled disabled:border-disabled-edge` (0,2,0) beats `input-group-control`'s `bg-transparent border-0` (0,1,0). The group keeps its `bg-card` and its enabled `border-input`.
   Failure (EXECUTED, Chromium, the built site, `/components/search-field/`): the disabled field's control is `rgb(233, 229, 219)` (`wash`), 418 × 46 px, inside a 448 × 48 px group that stays white with the enabled edge `rgb(133, 126, 112)`; dark is the same in `ink-wash` inside `card` with `#7A7366`. The picture shows a wash block, a white strip under the magnifier, and a white sliver at the right end. Before this change the control was transparent at half opacity, so the patch is new. It reaches every app with `search-field` or a disabled `input-group`, and breaks decision 9's "every disabled control … shares one edge". Test 13 (f) reads the disabled element's own fill and edge, which are right, so it passes.
   Fix: the group draws the disabled state. In `input-group.svelte`: `has-[[data-slot=input-group-control]:disabled]:bg-disabled has-[[data-slot=input-group-control]:disabled]:border-disabled-edge`, each with its forced twin on the same stack (`forced-colors:has-[…:disabled]:bg-[Canvas]`, `…:border-[GrayText]`). Search field's `028c` `GrayText` edge must still win under forced colours. In `input-group-input.svelte` (and `-textarea`): `disabled:bg-transparent`. tailwind-merge keeps the later of the two `disabled:bg-*`. Then test 13 reads the group's fill and edge for `search-field`. The `input-group` changelog bullet and the guide's step 3 already name the item. Recapture `search-field` for the visual review.

### Medium

2. **The site lint skips any class string that holds a capital letter or ends a sentence** (`scripts/lint-literals.ts`, `siteClassText`: `if (/[A-Z]|[.!?](?:\s|$)/.test(v)) mark(…, 0)`). The prose filter (ruling 5) runs over every quoted string, class attributes included. A forced-colours class such as `text-[CanvasText]` blanks the whole attribute.
   Failure (EXECUTED): two site class strings are blind today; one is `src/lib/site/page/theme-switch.svelte:39`, which is on every page. Adding `opacity-50 bg-foreground/50` to that class leaves the lint at "0 in site files", exit 0. The runtime test (a) would catch it where it renders, so the hole is in criterion 3's "site files are linted", not in the rule itself.
   Fix: always read a `class` attribute's value, a `class:` directive and the string arguments of `cn(…)` and `tv(…)`, whatever their case. Apply the prose skip only to other strings. Add a fixture: `class="opacity-50 forced-colors:text-[CanvasText]"` in a site file fails L30.

3. **On the site, an arbitrary colour function and an arbitrary property escape every static check** (`depthRule`; `tests/unit/site-literals.test.ts`). Decision 15 left colour literals to `site-literals.test.ts`. That test matches only hex, `rgb(`, `rgba(`, `hsl(`, `hsla(` and `oklch(`.
   Failure (EXECUTED, `lintSiteText` and a mutation of `src/lib/site/foundations/swatch.svelte`, restored): in a site file, `bg-[color-mix(in_srgb,var(--foreground)_50%,transparent)]`, `bg-[oklab(0.5_0.1_0.1/0.5)]`, `bg-[color(srgb_0_0_0/0.5)]` and `[backdrop-filter:blur(2px)]` all pass: the lint reports 0, and `site-literals.test.ts` passes 5 of 5. In an item each one fails, under "colour function" or "arbitrary property".
   Fix: in a site file, have L29 fail an arbitrary colour value that holds `transparent` in a `color-mix(`, or a `/` alpha that is not `1`, `100%` or `0`, in any colour function. Fail `[backdrop-filter:…]` under L31, and `[box-shadow:…]`, `[filter:…drop-shadow…]` and `[mask-image:…]` under L33 and L30. Add the four fixtures to test 5.

4. **The chart's brush range becomes an opaque block over the plot** (`src/lib/registry/ui/chart/chart-container.svelte:78`, `[&_.lc-brush-range]:bg-muted`). LayerChart draws `.lc-brush-range` as an absolutely positioned `div` at `z-index: 10` over the marks (READ, `node_modules/layerchart/dist/components/BrushContext.svelte:396–401`). Its 10% tint let the data show through. Solid `muted` hides it.
   Failure (INFERRED from the stacking; no example draws a brush, so no test or picture covers it): an app that passes `brush` to a chart inside `ChartContainer` loses the series under its selection. By decision 1's own words, the range is painted above content that is not its own: it is a layer, or it should be unfilled.
   Fix: draw the range unfilled with a solid edge: `[&_.lc-brush-range]:bg-transparent [&_.lc-brush-range]:border-x [&_.lc-brush-range]:border-border`. Alternatively, rule it a layer and keep a translucent fill with its declaration. Record the choice in the landing notes, and add a chart example with a brush so test 10 and the pictures see it.

### Low

5. **A layer is declared per file, and a comment declares one** (`declaredLayers`, reading the whole text of an item file). EXECUTED: `card.svelte` with `shadow-elevation` on its root and `// data-layer="surface"` in its script lints clean. In a site `.svelte` file, a `data-layer="scrim"` on one element exempts `bg-scrim` on a sibling. Today the paint is solid (the elevation's drop is `clear`), and test 11 checks real roots, so nothing shows.
   Fix: read `data-layer` from markup tags only (`markupTags`, as the site path does). Ask that `bg-scrim` or `shadow-elevation` sit on the declaring tag, or inside it.

6. **Fractional opacity steps pass L30** (`/^opacity-(\d+)$/`). EXECUTED: Tailwind 4.3.3 emits `.opacity-2\.5 { opacity: 2.5% }` and `.opacity-87\.5`; `lintText` passes both.
   Fix: `/^opacity-(\d+(?:\.\d+)?)$/`, with a fixture.

7. **The runtime reader allows anything on a glass root** (`tests/e2e/depth.ts`, `allowed`: `case "glass": return true`). Decision 3 lists the glass's tint, edge, rim, shadow, blur and `::after` light, not container opacity or a blend mode. Separately, `nothingOutside` and `drive` catch `outside()`'s error on the page itself as well as on frames (`.catch(() => [])`), so a read that throws passes with nothing found.
   Fix: on a glass root, fail `opacity`, `filter: opacity()` and `mix-blend-mode`. Catch errors only for child frames.

8. **Ruling 19 (T17) holds, and should be written down in the test.** EXECUTED: in the upgraded app, the first add ends `glass` with `--background: var(--surface-background)` and a newline before `}`. The second add drops that newline, and nothing else changes (`diff`: one line). A **third add exits 0 and is byte-identical to the second**. So the CLI settles, and the allowance hides no merge fault. Trailing whitespace in a custom property's value is not part of its value, so nothing an app renders changes. But `settled()` in the test is global, counts nothing, and the third add is not in the test. A future fault that drops a newline elsewhere, in the same form, would pass unseen.
   Fix: assert that the regex matched exactly once, and add the third add with `expect(third).toBe(again)`. The comment's "only that newline may go" is then what the test checks. Ruling 19 stands.

9. **The weight figures in the notes do not reproduce** (Landing notes, "Weight"). EXECUTED: the shared stylesheet is 27.10 → 27.80 kB; with the page's second sheet, 28.43 → 29.12 kB. The notes say 27.8 → 28.6. The delta, +0.70 kB here and +0.75 there, agrees, and so does the verdict: within budget.
   Fix: correct the figures, or say what was summed.

10. **`upgrade.spec.ts:299` fails in WebKit, and no ledger names it.** The fault is on `release/0.13.0` already: five of the guide's older paragraphs measure off whole lines, and `031a`'s notes saw it too. This change's section adds a sixth paragraph that fails the same way. It is not this change's fault, and it is not this change's to fix: the fix is the guide chip's line box in WebKit, on one page, a small change in lane S. But a failing check must fail the build or be ledgered (constitution §4.4, `022` decision 16), and the push after this landing will run `matrix`, where it shows red in WebKit. Recommendation: the coordinator ledgers it now in `tests/fault-ledger.ts`, for `webkit-light` and `webkit-dark`, naming a new small change, as its own commit (ledger files land one build at a time). This change's landing notes then cite that line. This change should neither fix it nor wait for it.

## Constitution checks

- §4.1 source, not a package: held. `toast` reads its layer from the toaster's context, inside the item; nothing reaches back.
- §4.3 tokens are the one source: held. Every new colour is a token. The composites are in the base file with their records. The forced twins name only `028`'s system colours.
- §4.4 accessible by default, and proven: the disabled floors are the spec's own (WCAG exempts inactive controls) and hold, recomputed. Forced colours: `028`'s cases and the three new ones pass. Finding 1 is a look defect, not a contrast failure: the control's text is 3.15:1 on its patch. Finding 10 is an unledgered failing check, not this change's.
- §4.5 and §4.6: no dependency added; `bun.lock` and `package.json` are unchanged.
- §5, the visual review: the evidence is in place; its reading is owed. Add `search-field`'s disabled stage after finding 1's fix. The identity change (four roles, six primitives, composites of existing colours) has the owner's written yes, quoted in the notes.
- §6: interface changes have changelog bullets and guide steps (test 15). Nothing pushed.

## Scorecard

Not yet run (criterion 19, after the landing). The prediction, row 4 held at 3 and no other row moving, is consistent with the diff: no page-standard section or status check changes.

## Verdict

Does not land yet: finding 1 (a disabled `input-group` control draws a wash patch inside the enabled edge) stands, with findings 2 and 3 (the site lint's blind spots) and 4 (the opaque brush). Findings 5 to 10 are write-ins.

## Disposition

Dispositioned by the builder, 2026-12-06, in the specification's Landing notes, "The fix round, 2026-12-06" ([`../specifications/031b-transparency-signifies-depth.md`](../specifications/031b-transparency-signifies-depth.md)). Every finding is fixed, each with its check seen failing first unless the notes say otherwise:

1. High: `2f59d51`, `d69f201` (the group draws the disabled fill and edge).
2. Medium: `b85ce16` (class strings read whatever their case).
3. Medium: `b85ce16` (arbitrary colours and properties on the site).
4. Medium: `4639eaa` (the brush ruled unfilled, not a layer, by the design lead).
5. to 7. Low: `b85ce16`, `b85ce16`, `3700d7b`.
8. Low: `86316f2` (T17 counts its match and runs the third add).
9. Low: the weight figures, corrected in the Landing notes.
10. Low: `540a5f3` (ledgered for `020h`, renumbered in `1172863`).

The change re-check ([`031b-transparency-signifies-depth-recheck-2026-12-06.md`](031b-transparency-signifies-depth-recheck-2026-12-06.md)) read these fixes and lands on this review's side.
