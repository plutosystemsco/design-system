# Review of 028 — Forced colours (the built change)

Reviews [`specifications/028-forced-colours.md`](../specifications/028-forced-colours.md): its decisions, its criteria, and its Landing notes as the builder wrote them ("The build", 16 rulings) with the design lead's ruling on `native-select`'s options. This reviewer wrote neither the specification nor the code (constitution §5). The visual review is a separate record, [`028-forced-colours-visual-2026-12-04.md`](./028-forced-colours-visual-2026-12-04.md); it was read after this review's own probes, and is cited where the two meet.

- **Date:** 2026-12-04
- **Status:** in review; does not land yet (2 High, 1 Medium, 5 Low)
- **Reviewer:** a reviewer; not the author
- **Reviewed:** branch `worktree-agent-a1a45d9d3b5d1f797`, `db36482..3eb958b`: `47435f0` (the check, L25, L26), `0e30132` (the items), `9f0ba2f` (the ledgers), `debe4be` (site.spec's names), `c75c611` (§4.3, the notes, the screenshots), `3eb958b` (the design lead's ruling). `fdfb8f9`, the visual review, landed on the branch during this review; it holds only its review file. Also read: the spec review of 2026-11-15, the memo `research/2026-11-15-forced-colours.md`, `002`'s `native-select` design line, `024`'s budgets table, `src/routes/layout.css`'s `@source` lines.
- **Re-ran:** Bun, macOS arm64, 2026-12-04. Nothing in the repository was written but this file. `git status` was clean before and after. The site was rebuilt at `3eb958b` in the worktree (`bun run build`, exit 0, no file changed: `static/r` regenerates byte-equal). The base and the tests-first commit ran from `git archive` copies in the session scratchpad (`base-db36482`, `at-47435f0`), the trial merge from a `git clone --shared` (`mclone`). Servers on 4391 to 4395, never 4173.
  - `bun run check` → 2,446 files, **0 errors, 0 warnings**, exit 0.
  - `bun run lint` (Prettier) → clean, exit 0. `bun scripts/lint-literals.ts` → **0 literals**, 1 allowance (L24's `.style`).
  - `bun test ./tests/unit` → **2,125 pass, 0 fail**, 73 files, exit 0. No file timed out at 5 s in the worktree.
  - `bun scripts/site/release-check.ts --before-ci` → **exit 0**; it skipped the fault ledger, the matrix run, CI's LCP figures and the cost run, as `--before-ci` does.
  - **The forced suites in all six projects** (`forced/items.spec.ts`, `forced-colors.spec.ts`, and the toast, progress, tag and pagination specs, `E2E_PREBUILT=1`) → **859 passed, 353 skipped, 0 failed** (4.5 min). The builder's figure. The skips are `ENGINE_ONLY`'s.
  - **The listing** (`--list --reporter=json`, `chromium-light`) → **104 of 104** tests declare `item` and `check: "forced-colors"`: 54 drawn, 25 computed, 25 "nothing changes outside the mode".
  - **Failing first, re-run:** the forced check at `47435f0` (the tests, not the items' rules), `chromium-light`, `--retries=0` → **61 failed, 18 passed**: the draw test for 36 items and the compute test for all 25 with roles, the builder's table exactly.
  - **The five Chromium failures:** `site.spec.ts` "018 criterion 7: Updated" → **4 of 4 passed** at `3eb958b`. `code.spec.ts -g "E6|E7"`, `chromium-light` and `chromium-dark` → **4 failed, 2 passed at `3eb958b`, and the same 4 failed, 2 passed at `db36482`**: E6 at full height fails with "python: the cursor at the end" on both trees, and E7 is "Expected to fail, but passed" on both. This machine's, as the builder says.
  - **Criterion 9, across trees:** the site stylesheet at `db36482` and `3eb958b`, every rule outside `@media (forced-colors: active)` compared → identical but for two inert rules (finding 7). The visual review's 120 normal-mode pairs, compared byte for byte → 118 identical; `tooltip-open` at 390, light and dark, differ in bytes and look the same.
  - **The weight:** the main stylesheet, `db36482` → `3eb958b`: raw 116,796 → 128,945 B (+12,149), `gzip -6` 24,745 → 26,018 B (**+1,273**). The builder's +12,094 and +1,216 were taken between `47435f0` and `9f0ba2f` with another compressor; the deltas agree.
  - **Probes** (Playwright, against the build): the invalid `input-group` control's border, forced and not, in Chromium and Firefox (finding 1); `input-otp`'s hidden input's computed colour, forced and not (finding 2); L26 on four stacked forms (finding 3); the compiled order of the checkbox's competing forced rules (ruling 4, below).
  - **The trial merge** with `release/0.13.0` at `f52ac09` (it moved past `223e6d1` during this review, with `022ai`, `022al`, `022ao`) → AGENTS.md auto-merges; `bun test ./tests/unit` → 2,173 pass, 2 fail, both the scratch copy's, not the merge's: `rename.test.ts` read the clone's `node_modules` link (6 of 6 pass once it is excluded), and `thumbnails.test.ts` timed out at 5 s (10 of 10 pass with `--timeout 30000`). `bun run build:registry` → no drift.
  - **Not run by me:** the full Chromium suite and the perf project, the full `test:e2e:engines`, `test:smoke`, the cost run, the bench, decision 16's mutations. Their figures are the builder's.

## Acceptance criteria against evidence

1. **The list** — met. EXECUTED: test 1 prints and pins 82 listed, 52 interactive, 54 checked, 28 excluded.
2. **Drawn, in Chromium** — met as tested. EXECUTED: 54 of 54 draw tests pass in both Chromium projects. But two items pass with real faults: `input-group` (and through it `sign-in`, `sign-up`) and `input-otp` (findings 1 and 2).
3. **Drawn, in Firefox** — met for the forced suite. EXECUTED in `firefox-light`. The full engines suite waits for CI.
4. **The rules compute** — met. EXECUTED: 25 of 25 in four projects; each reference colour is a fresh probe beside its element (READ, `items.spec.ts`).
5. **WebKit's gap is counted** — met. EXECUTED: the skips by project; READ: `ENGINE_ONLY`'s five new entries and three re-marked ones carry the `no-user` gap and `030`'s sentence; `018`'s spec runs through `onlyProjects(["chromium-light", "firefox-light", "webkit-light"], …)`. One wording gap in the specification, not the build: finding 8.
6. **The lint** — met, with two findings. EXECUTED: tests 2 and 3 pass; 0 literals over the items; `027a`'s `forced-color-adjust-none` is gone. EXECUTED: decision 12's three texts are in the constitution and `AGENTS.md` character for character. L26 is looser than ruling 1 says (finding 3). The Status line's new entry sits out of date order (finding 4).
7. **Twins** — met. EXECUTED: test 8 passes. It reads one class string at a time, so it cannot see finding 1.
8. **Icons** — met. EXECUTED: assertion F; READ: a scan of every `<svg>` and Phosphor icon in the items finds no `text-*`, `fill-*` or `stroke-*` colour class.
9. **Nothing changes outside the mode** — met, with the one ruled exception and two notes. EXECUTED: test 6 (27 items) and the same-tree screenshots (25 items; finding 5). EXECUTED across trees: the stylesheet and the visual review's normal pairs, above. READ: the thumbnails' images are unchanged from `db36482`; only the manifest moved. **The exception is `native-select`'s options**, `bg-[Canvas] text-[CanvasText]` → `bg-popover text-popover-foreground`. The design lead's ruling is in the Landing notes (line 569, commit `3eb958b`): option 1 stands, and the owner may reverse it. It is the only change outside the mode that a stylesheet can see. Two more changes are outside the mode and draw nothing: the carets' wrapper spans in the DOM (finding 6) and two junk rules from a script comment (finding 7).
10. **Proven where nothing failed** — met. READ: the five runs in the Landing notes. EXECUTED by me: the failing-first count at `47435f0`, and the committed fixtures of test 6's leak and test 8's draft, which pass as proofs. The mutations were not re-run.
11. **Composites** — met as tested. EXECUTED: 10 of 10 pass, no change to their source. `sign-in` and `sign-up` pass while finding 1's double edge shows on their password fields after an empty submit.
12. **The new items** — met. EXECUTED: their draw tests, `026` test 68 and `027` tests 24, 40 and 48 pass in Chromium and Firefox.
13. **Declared for the status** — met. EXECUTED: 104 of 104 in the listing.
14. **The changelog** — met. EXECUTED: `registry.test.ts`'s "028: the changelog"; READ: 24 bullets in decision 18's form, and the three new items' sentences (ruling 13).
15. **Weight** — met. EXECUTED: +1,273 B gzipped of CSS on every page. READ: HTML +84 to +1,510 B per page, the perf project 26 of 26, every item within its cost budget. Against `024`'s table the tightest headroom is `brand`'s 30.4 kB, then `component`'s 41.2 kB at `sidebar` (400.4 kB measured against a 445 kB budget). About 2.7 kB at most fits every template, and fits beside `030`'s stated 2.6 to 2.8 kB.
16. **The suites** — partly. EXECUTED: check, lint, unit, the literal lint, the release check. READ: the full Chromium suite, with the three failures that are this machine's (confirmed above). Waits for CI: `test:smoke` (the `matrix` workflow runs it) and Firefox and WebKit beyond the forced suites.
17. **The checkpoint** — not met yet. The design lead's look waits on the visual review, which does not land yet (one blocker, three majors).
18. **The scorecard** — not met yet. It is run at the landing. The predicted movement is row 3, criterion (e), – → ✓, score 1 → 2 if `022`'s screen-reader run is recorded (the specification's "Predicted scorecard movement"). This review cannot cite a run that has not happened.

Counted: **13 met** (1 to 15 but 2 and 11), **2 met as tested** (2 and 11, which findings 1 and 2 undercut), **1 partly met, waiting for CI** (16), **2 not met yet** (17 and 18, the landing's own steps).

## The builder's checkpoint rulings

1. **L26 allows `forced-color-adjust-none` stacked on the mode and a state.** Sound in intent: the design lead's option A (`022b`'s review) needs it on a text-bearing state, and decision 12 as written would forbid it. The implementation is looser than the ruling (finding 3), and decision 12's L26 bullet still says "fails in any item file".
2. **The ring through `[--ring:CanvasText]`.** Sound. An opted-out element's outline is not forced, the theme's outline reads `var(--ring)`, and L4 bars `outline-*` in items. The ring sits 2 px off the fill (`--focus-offset`), so a `CanvasText` ring beside a `CanvasText` fill keeps a `Canvas` gap. G reads `outline-color` while focused. The visual review asks for a shot of it (its finding 4).
3. **Code-block's edges: system colours, no `forced-color-adjust`.** Sound. It is decision 6's general rule (a reserved border is `Canvas`), and it keeps the brand's syntax colours out of the user's palette. Added and removed lines then differ from a highlighted one only by their `+` and `−` glyphs, which the mode keeps. `024d`'s note asked for a `forced-colors.spec.ts` case; the case is assertion C in `items.spec.ts` instead, which is the better home.
4. **The checkbox's `HighlightText` on its mark.** Sound. Firefox draws a forced element's outline in its text colour, so a `HighlightText` box drew a white ring on white. I checked the case it could break, a disabled checked box: `data-checked` compiles to `:where(…)` (0,1,0) and `disabled` to `:disabled` (0,2,0), so the box resolves to a `Canvas` ground, a `GrayText` edge and a `GrayText` mark, not `GrayText` on `Highlight`.
5. **The carets in a `contents` span.** Sound for the pixels. Phosphor paints with `currentColor`, the span takes `text-muted-foreground`, and the normal-mode shots of `accordion` and `native-select` are byte-identical before and after. It does change the DOM outside the mode (finding 6).
6. **Test 8 does not read hover, active or focus variants.** Sound. On an element under the forced palette the mode forces those colours anyway. Where option A opts a state out, G drives hover on `toggle`, `toggle-group`, `tag` and `tabs` and asserts the inverted pair holds. Test 8's second rule (every `<variant>:opacity-50` has its twin) still reads every variant, interaction ones included. Its real limit is ruling 8's: it reads one class string, so a composite's reset in another file escapes it (finding 1).

## Findings, most severe first

### High

1. **`input-group`: an invalid control draws its own 2 px box inside the group's edge** (`src/lib/registry/ui/input-group/input-group-input.svelte:22`, `input-group-textarea.svelte:22`; the twin it fails to cancel, `src/lib/registry/ui/input/input.svelte:90` and `textarea.svelte:61`). `028` gave `input` and `textarea` `forced-colors:aria-invalid:border-(length:--focus-width)`. The group's controls drop their border with a bare `border-0`, and `cn` keeps both, because their variants differ. Inside the media query the twin is (0,2,0) and `border-0` is (0,1,0), so the twin wins.
   Failure: `/components/input-group/`, "Invalid, with its error", forced colours → the `input[data-slot="input-group-control"][aria-invalid="true"]` computes `2px 2px 2px 2px solid` in Chromium and in Firefox (EXECUTED). Outside the mode it computes `0px`. The group's own 2 px edge is drawn around it, so the field shows two boxes, and the addon text and the "Show" button butt the inner one. `sign-in` and `sign-up` show it on the password field after an empty submit. It is new in `028`. The draw test passes all three, though decision 14 says a composite that overrides a fixed class "is caught". The visual review saw the same thing (its finding 2).
   Fix: add `forced-colors:aria-invalid:border-0` beside `border-0` in both group controls, in the same string. Then make the check see it: either D asserts that a declared control inside a composite has the width the composite declares (here 0 for `[data-slot=input-group-control]`), or test 8 learns one more rule, that a composite's reset of a property a composed item twins under the mode carries the same forced variants. Re-run test 4 for `input-group`, `search-field`, `sign-in` and `sign-up`.

2. **`input-otp`: under forced colours the hidden input's digits are painted over the first slot, and the draw test calls the item drawn** (`src/lib/registry/ui/input-otp/input-otp.svelte`; the check, `tests/e2e/forced/cases.ts`'s `input-otp` case). bits-ui hides the real input with an inline `color: transparent` at `opacity: 1`. The mode forces `transparent` to `CanvasText`.
   Failure: `/components/input-otp/`, a filled example, `forcedColors: "active"` → the input with value "123" computes `color: rgb(0, 0, 0)`, opacity 1, `forced-color-adjust: auto` (EXECUTED, Chromium light); outside the mode, `rgba(0, 0, 0, 0)`. The visual review's shots show the whole value overprinting slot 1, so the first digit cannot be read (its blocker). The fault is older than `028`, but `028` changes `input-otp`, its scope is "every fault the check finds" in a checked item, and `030` would publish the pass.
   Fix: hide the input's glyphs under the mode. The inline style needs an `!important` class, such as `forced-colors:**:data-[slot=…]:opacity-0!` on the input (the attribute bits-ui sets), or a ruled `forced-color-adjust-none` on that one input, which L26 would need to allow. Add an assertion that fails today: in a filled case, the first slot's box holds one glyph (or the hidden input's computed colour is transparent or its opacity 0). If it is not fixed here, take `input-otp` out of the passing set with a fault-ledger line and a small change, so the landing does not claim it.

### Medium

3. **L26 passes `forced-color-adjust-none` under the mode with any second variant, not only a state** (`scripts/lint-literals.ts`, `forcedRule`: `forced && variants.length > 1`). Ruling 1 says L26 fails "the bare class, a breakpoint form and `forced-colors:` alone". The test cases check a bare breakpoint form only.
   Failure (EXECUTED, `lintText` on an item path): `forced-colors:md:forced-color-adjust-none`, `forced-colors:hover:forced-color-adjust-none`, `forced-colors:before:forced-color-adjust-none` and `md:forced-colors:forced-color-adjust-none` each report nothing. Each opts an element out of the user's palette without a state, which decision 2 forbids.
   Fix: require a state variant, using the same split test 8 uses (`NOT_STATE` and `INTERACTION` in `tests/unit/forced-twins-check.ts`, moved into the lint or shared). Add the four forms to test 3's failing cases. Amend decision 12's L26 bullet to say what ruling 1 allows, so the specification and the lint agree.

### Low

4. **The constitution's new Status entry is dated 2026-11-15 but placed after the 2026-12-04 entry** (`context/constitution.md:3`). Decision 12 required the text verbatim, and the builder applied it verbatim, so the defect is in decision 12's text: the Status line records when the constitution changed, and it changed at `028`'s landing.
   Fix: replace the appended sentence with " Amended 2026-12-04, at `028`'s landing (the owner's answer to Q1, 2026-11-15): §4.3, under forced colours an item may name six system colours, the user's palette, not design colours." Change decision 12's "Appended to the constitution's Status line" text to match, and record the correction in the Landing notes, since it departs from the owner's verbatim text by its date alone. §4.3 and `AGENTS.md` stay as they are; both match decision 12 exactly.

5. **The Landing notes count 27 "nothing changes outside the mode" tests; 25 run** (`028-forced-colours.md`, "What was built"). `CHANGED_ITEMS` has 27 items, but `field` and `label` have no case, so `items.spec.ts` generates none for them. Their classes are stripped and photographed inside `input`'s and `checkbox`'s stages, which render a disabled field with its label (INFERRED from the stripping code, which walks the whole stage).
   Fix: "54 draw tests, 25 compute tests and 25 'nothing changes outside the mode' tests (104, as the listing shows); `field` and `label` are photographed inside `input`'s and `checkbox`'s stages."

6. **Two carets moved into a wrapper span, a DOM change outside the mode** (`accordion-trigger.svelte:40`, `native-select.svelte:74`). Pixel-neutral (EXECUTED, byte-identical normal shots), and the changelog names it for both items. But an app's selector such as `[data-slot=native-select-wrapper] > svg`, or a `class` override aimed at the icon's muted colour, no longer reaches it. `checkbox` also gains the class `group/checkbox`, which emits no rule. Criterion 9 is about rules and pixels, so neither breaks it.
   Fix: one sentence in the Landing notes beside ruling 9: "Outside the mode, the stylesheet changes only by `native-select`'s options (ruled); the DOM changes by two wrapper spans around the carets and the `group/checkbox` class, and draws the same."

7. **A comment in the lint adds two rules to the site's stylesheet on every page** (`scripts/lint-literals.ts:766`: "(`bg-[…]`) or arbitrary property (`[--x:…]`)"). Tailwind scans `scripts/`, so the build emits `.bg-\[…\]{background-color:…}` and `.\[--x\:…\]{--x:…}` outside the mode (EXECUTED, the cross-tree stylesheet diff). The declarations are invalid and draw nothing; they cost a few bytes on every page.
   Fix: reword the comment without bracket syntax ("in an arbitrary value or an arbitrary property"), or add `@source not "../../scripts"` to `src/routes/layout.css` if no script is meant to feed the site's CSS.

8. **Decision 15 says every WebKit skip carries the `no-user` mark; its own bullet for the compute test's `webkit-dark` skip gives none, and the build follows the bullet** (`tests/e2e/engine-only.ts`, the "028: forced colours, computed" entry with reason "WebKit: its system colours do not follow the scheme"). That skip is a repeat of `webkit-light`, not a gap, so the build is right. The specification's sentence under "What `030` reads" is too wide.
   Fix: in decision 15, "Every WebKit skip of the draw test, and of the four moved tests, carries the `no-user` mark; `webkit-dark`'s compute skip is a repeat, read as not applicable."

## Merging with `release/0.13.0`

The ledger files were regenerated on `db36482`. `release/0.13.0` is now at `f52ac09`. Since `db36482` it has changed `AGENTS.md` (an adjacent line, the push rule), `.github/workflows/matrix.yml`, `scripts/ci/`, `tests/sr/`, eight unit test files and research and context files. It has touched no ledger file and no item: not `registry.json`, `CHANGELOG.md`, `static/r/`, `src/lib/site/listed-items.ts`, `scripts/cost/report.json` or `budgets.json`, nor the thumbnails' inputs. So a merge today must:

- take the base's ledger files whole where they conflict (none do today), then run `bun run build:registry` (`static/r/` and `static/v0.13.0/r/`; it produced no drift in the trial merge) and `bun run cost --sizes-only` for the 27 changed items, as `025`'s rulings ask;
- run `bun scripts/site/thumbnails.ts --hash-only` and keep the manifest only if it moves (no thumbnail input changed on the release side; `thumbnails.test.ts` passes on the trial merge);
- re-run `bun test ./tests/unit` on the merge. Test 1 pins 82, 52, 54 and 28, and test 6 derives `CHANGED_ITEMS` from `registry.json`, so a lane-I or lane-T landing that adds or changes an item before `028` merges (`029`'s first step is queued) needs both re-read and the forced suites re-run.

## Constitution checks

- §4.1 source, not a package: held. Classes only; no runtime import added.
- §4.3 tokens are the one source: held under the amended clause. Every system colour in an item sits under `forced-colors:` and names one of the six (EXECUTED, L25: 0). The one system-colour use outside the mode, `native-select`'s options, is replaced by tokens.
- §4.4 accessible by default, and proven: improved across 27 items, but findings 1 and 2 are items that fail under forced colours while the check reports them passing. That is the clause's "proven" half.
- §4.5 and §4.6: no dependency added. `@tailwindcss/node` is imported transitively by test 6, pinned through `@tailwindcss/vite` 4.3.3 in `bun.lock` (ruling 11); it is the specification's own stated condition.
- §5: the tests were seen failing first (re-run above) or proven by mutation (READ). The visual review runs beside this one. The checkpoint (criterion 17) and the scorecard (criterion 18) are still to come.
- §6: no interface change. The changelog names every changed item, the options' new colours and the carets' wrapper.

## Verdict

Does not land yet: findings 1 and 2 (High: `input-group`'s doubled invalid edge, new in `028`, and `input-otp`'s painted digits, each passed by the check) and finding 3 (Medium: L26 allows opt-outs without a state).

## Disposition

<after the builder answers>
