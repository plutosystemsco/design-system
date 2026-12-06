# Re-check of 031b — Transparency signifies depth (the fix round)

- **Date:** 2026-12-06
- **Status:** dispositioned; lands on the change review's side (no High or Medium stands; five new Lows, write-ins). The landing waits on the visual re-check's M4, which is my Low 5 seen as a look.
- **Reviewer:** a reviewer; not the author. I wrote neither the specification nor the change, and neither of the two reviews re-checked here.
- **Reviewed:** `2f59ba2..1172863` on `worktree-agent-a47dddda8c9b34e46`: the fix commits `540a5f3` (the ledger), `2f59d51` and `d69f201` (input-group), `b85ce16` (the lint), `4639eaa` (the brush), `3700d7b` (the depth reader), `86316f2` (T17), `fd1e4d9` (M2), `22f772b` (M3), `223354f` (m3), `d3008f6` (m5), `8327916` (p3), the evidence and cost commits (`539f841`, `3c51244`, `883235d`, `01e7e61`), the notes (`5ccef07`) and the renumbering to `020h` (`1172863`); `5c26970` is the merge of `release/0.13.0` at `90f1e72` and is read only where it meets these. Against the change review ([`031b-transparency-signifies-depth-pr-2026-12-06.md`](031b-transparency-signifies-depth-pr-2026-12-06.md): 1 High, 3 Medium, 6 Low), the visual review's M2 and M3 ([`031b-transparency-signifies-depth-visual-review-2026-12-06.md`](031b-transparency-signifies-depth-visual-review-2026-12-06.md)), and the specification's Landing notes, "The fix round, 2026-12-06", with the design lead's rulings (M3's switch, the brush unfilled, the WebKit line height ledgered as `020h`).
- **Re-ran,** on `1172863`, macOS, Bun 1.4.4, one machine shared with a visual re-checker (load average 6 to 18):
  - `bun run check` → 2,507 files, **0 errors, 0 warnings**, exit 0.
  - `bun run lint` → clean, exit 0.
  - `bun scripts/lint-literals.ts` → **0 in items, 0 in site files (L29 to L33), 2 allowances** (L24, L27), exit 0.
  - `bun run test:unit` → **2,795 pass, 0 fail**, 86 files, exit 0. Nothing timed out, so no re-run with `--timeout 30000` was needed.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0; it names the four checks it skips (the ledger, the `matrix` run, CI's LCP figures, the cost run).
  - `bun run build` → exit 0; `git status` clean afterwards.
  - `031b`'s browser suites (`depth`, `bar-glass`, `build-output`, `specimens`, `forced/`) and `tokens-fit`, in `chromium-light`, `chromium-dark`, `webkit-light` and `webkit-dark`, 5 workers, → **2,342 passed, 1 failed, 399 skipped** (10.1 min). Two runs went into that figure. The first, against the worktree's own build (`E2E_PREBUILT=1`, port 4392), lost its server part way: another agent rebuilt the worktree for an M4 fix (below), and `vite preview` died on a missing file. Its 452 failures were all `webkit-dark`'s "Could not connect to the server". I re-ran all four projects on a clean `git archive` copy of `1172863` in the scratchpad, with its own build on port 4391. The one failure there is the scratch copy's own doing. `build-output.spec.ts:366` (criterion 29) found "author r" in four API rows: the scratch copy's throwaway git author was "r", and the build prints it. The same test passed in the first run, against the real tree's build, before the server died. The skips are as in the notes: b, c and f outside Chromium, `build-output` outside `chromium-light`, and the forced cases outside their engines. `tokens-fit`: **20 of 20 passed**, the three widths and the two m5 checks, in the four projects.
  - `SMOKE_BLOCKS= bun test ./tests/smoke/upgrade.test.ts --timeout 300000` after the build → **14 pass, 0 fail**, the third add among them.
  - The re-proofs and lint mutations ran in a `git archive` copy of `1172863` in the session scratchpad (`031b-rc/tree`, `node_modules` linked, restored with `git checkout` after each). The worktree's committed files were not touched.
  - `upgrade.spec.ts`'s "keeps its line height" on a `git archive` copy of `release/0.13.0` at `09881a9`, in `webkit-light` and `chromium-light` (see "The ledger lines", below).

## The change review's findings

1. **High, a disabled `input-group` control draws a wash patch inside an enabled edge — fixed.** The group now takes `bg-disabled` and `border-disabled-edge` when its control is disabled, with `Canvas` and `GrayText` twins; `input-group-input` and `-textarea` take `disabled:bg-transparent` (`2f59d51`; the registry JSON rebuilt in `d69f201`). Test 13 (f) now reads the group's fill and edge, and the control's clearness.
   **Re-proved (EXECUTED):** with `2f59d51`'s three item files reverted in the scratch copy, and the test at head, test f fails on `search-field` in `chromium-light` and `chromium-dark`: the control `#e9e5db` inside a `#ffffff` group with the enabled edge `#857e70` (dark: `#2c2821` in `#221f19` with `#7a7366`). These are the review's own readings. At head the test passes (the suite run). The visual reviewer re-shot it clean at `3700d7b` (M1).

2. **Medium, the site lint skipped any class string with a capital — fixed.** A `class` attribute's or key's value and the strings inside `cn()`, `tv()` and `clsx()` are read whatever their case (`b85ce16`).
   **Mutation (EXECUTED):** `opacity-50 bg-foreground/50` added to `theme-switch.svelte:39`'s class, which holds `forced-colors:…[CanvasText]`, now fails twice: L30 `opacity-50` and L29 `bg-foreground/50`, exit 1. A `class:opacity-50={…}` directive also fails L30. One form still escapes; see new finding 1.

3. **Medium, arbitrary colours and properties escaped on the site — fixed.** (`b85ce16`.)
   **Mutations of `src/lib/site/foundations/swatch.svelte` (EXECUTED), each exit 1:** `bg-[color-mix(in_srgb,var(--foreground)_50%,transparent)]` → L29; `bg-[oklab(0.5_0.1_0.1/0.5)]` → L29; `bg-[color(srgb_0_0_0/0.5)]` → L29; `[backdrop-filter:blur(2px)]` → L31. Beyond the review's four: `bg-[#00000080]` → L29; `bg-[rgb(0_0_0/50%)]` → L29; `[background:rgb(0_0_0/0.5)]` → L29; `bg-[var(--foreground)]/50` → L29; `[box-shadow:…]` → L33; `[filter:drop-shadow(…)]` → L33; `shadow-[0_0_2px_black]` → L33; `[mask-image:linear-gradient(black,transparent)]` → L30.

4. **Medium, the chart's brush became an opaque block — fixed as ruled.** The design lead ruled the brush range unfilled, not a layer: `[&_.lc-brush-range]:border [&_.lc-brush-range]:border-input [&_.lc-brush-range]:bg-transparent` (`4639eaa`). LayerChart sets the range's tint inside `:where(.lc-brush-range)`, specificity 0 (READ, `BrushContext.svelte:396–401`), so the item's class wins. The review's text suggested `border-x border-border`. A full edge in the control's line is a fair reading of "outlined", and the ruling is recorded. A unit check reads the classes. The review also asked for an example with a brush, so test 10 and the pictures see it. That was not done, and the visual review notes the same gap. I carry it as new finding 2, a Low: the fill is gone, so nothing can now hide the data, and what is missing is only a picture of it.

5. **Low, a comment or a sibling declared a layer — fixed.** A layer is declared only by a markup tag's `data-layer`, for that tag and what it holds (`b85ce16`).
   **Mutations (EXECUTED), each exit 1 with L32:** `card.svelte` with `shadow-elevation` on its root and `// data-layer="surface"` in its script; the same with `<!-- data-layer="surface" -->` in its markup; `bg-scrim` on the card's root with a child `<span data-layer="scrim">`; in `elevation.svelte`, a `bg-scrim` span beside (not inside) the `data-layer="scrim"` element; in `swatch.svelte`, `bg-scrim` after a self-closing `<span data-layer="scrim" />`. The control passes: `data-layer="surface"` on the card's own root, with `shadow-elevation`, exit 0.

6. **Low, fractional opacity passed L30 — fixed.** **Mutations (EXECUTED), each exit 1 with L30:** `opacity-2.5` in `card.svelte`; `hover:opacity-87.5` in `card.svelte`; `opacity-2.5` in `theme-switch.svelte`.

7. **Low, the depth reader allowed anything on a glass root, and swallowed the page's own errors — fixed** (`3700d7b`). `allowed()` fails `opacity`, an `opacity()` filter and `mix-blend-mode` on a glass root; unit cases hold both sides. Only a child frame's read is caught now. As the notes say, that second half has no seen-failing check (no page throws), and the change is two lines that read plainly (READ). Accepted.

8. **Low, T17 — fixed** (`86316f2`). The pattern must match exactly once, and a third add must exit 0 and leave `app.css` byte-identical to the second. Smoke run here: 14 pass. The notes say it was written after the code and not proven by mutation. That is honest, and the review had run the third add by hand. Accepted.

9. **Low, the weight figures — corrected.** The notes now give bytes, gzipped at level 9, and say the first figures were KiB summed over a page's sheets. The deltas agree with the review's. READ; not re-measured.

10. **Low, `upgrade.spec.ts:299` in WebKit, unledgered — ledgered** (`540a5f3`, renumbered in `1172863`). See "The ledger lines", below. Two write-ins: new findings 3 and 4.

## The visual review's M2 and M3

- **M2, a disabled menu item's shortcut and a disabled destructive item kept their enabled colours — fixed** (`fd1e4d9`). The shortcut takes `group-data-disabled/dropdown-menu-item:text-disabled-foreground`, and the destructive item takes a stacked `data-[variant=destructive]:data-disabled:text-disabled-foreground`, each with its `GrayText` twin. The checkbox and radio items now carry the group name. The variants example's More actions menu gains a disabled Archive with a shortcut and a disabled "Delete for everyone", so the page shows both and test f reads them.
  **Re-proved (EXECUTED):** with `fd1e4d9`'s two item files reverted in the scratch copy, test f fails on `dropdown-menu` in both Chromium projects: the shortcut `#505661` / `#a39d90`, and the destructive item `#c11e31` / `#ff9491`. These are the visual review's readings, to the digit. At head it passes.
- **M3, the on, disabled switch was louder than an enabled one — fixed by the design lead's ruling** (`22f772b`). It is drawn as a disabled checked checkbox is: the track `bg-disabled`, a 1 px `border-disabled-edge`, and the thumb `disabled-foreground`. The forced twins keep `GrayText` under a `Canvas` thumb, and the per-item table's `switch` row carries the dated amendment.
  **Re-proved (EXECUTED):** with `22f772b`'s `switch.svelte` reverted, test f fails on `switch` in both Chromium projects: the track `#7f8080` / `#8b8881`, no edge, and the thumb `#ffffff` / `#221f19`. At head it passes.

The re-proof was one build of the scratch copy, with all three fixes reverted at once: test f for `search-field`, `dropdown-menu`, `switch` and `checkbox` (`checkbox` as the control) in `chromium-light` and `chromium-dark`. Result: **6 failed, 2 passed**. The two that passed are `checkbox`'s, as they should.

## The builder's decisions, weighed

- **The switch's real 1 px border, and the thumb's travel.** The item lint forbids `outline` utilities, and L33 forbids an inset shadow, so a border is the only solid edge open to it. Measured in Chromium and WebKit (EXECUTED, `/components/switch/`, 1440): every track is 64 × 32. The on, disabled thumb runs from x 35 to 59, against x 36 to 60 for an enabled on thumb. Inside its border it sits 4 px from the right end and 3 px from the top and bottom, because the 24 px thumb overflows the 22 px content box by 1 px each way. This is the geometry `028` already draws under forced colours, where the track always has its edge. It is a sound trade: the edge is what makes M3's ruling read, and a 1 px step between two different states is not seen as movement. The 3 / 4 px inset is for the visual re-checker's eye, not a defect.
- **m5 widened to every two-word role name, and Tokens' "Its job" floor cut from 14 to 12 rem.** The rule is the same on both pages (`/^(?:--)?[^-]+(?:-[^-]+)?$/`), and a longer name still breaks at its inner hyphens (`031a`'s R1). Does `tokens-fit` still hold? Yes. At 1440, 1024 and 390, in `chromium-light`, `chromium-dark`, `webkit-light` and `webkit-dark`, it passes (12 of 12), and the new two-word check passes on both pages (8 of 8). My own probe in Chromium and WebKit agrees: no Tokens table is wider than its region at 390, 1024 or 1440, and no two-word name is broken on either page at any of the three. Colour is another matter (new finding 5). Its four "Roles by job" tables already scrolled sideways at 1440 before this round. With `nowrap` stripped in the page they are 735, 657, 755 and 789 px wide, in a 606 px region. With it they are 816, 722, 836 and 854 px. At 1024 the second table goes from fitting (684 px in 684) to scrolling (722). So the decision is sound for the names, but on Colour it pushes the Light and Dark columns further past the region's edge. Colour has no fit test of its own.
- **Test f reads every text-bearing child of a disabled control.** These are elements with their own non-blank text node and a width; each must be `disabled-foreground` (or `background`, the inverted pair the parent check already allows). This is what caught M2, and it fails as the reverts show. No other item trips it. It is broader than the review asked for, and that is to the good.
- **The two Kuiper ledger lines for `020h`.** They are scoped to `webkit-light` and `webkit-dark`, and they expect " lines" in the error. `020h` is specified as a small change, not built, and named in the roadmap. They block the tag, honestly. The release check's ledger reader, run on head's ledger, refuses with 8 Kuiper lines: `022f`'s six and `020h`'s two (EXECUTED, `ledgerCheck`). So the ledger hides nothing; it says the fault is known, and that it stops 0.13.0 until `020h` lands.

## The ledger lines and the release branch

`release/0.13.0` has moved 24 commits since this branch's merge at `90f1e72`: the polish batch (`020e`, `020f`, `029c`, `031c`, `028e`, `028a`) and `022bo`/`022bp`. It also now uses `020g` for another change, which is why the builder renumbered to `020h`. Since `020f` sets prose inline code `nowrap`, I ran the guide's test on release itself. In `webkit-light` it still fails, on the same five paragraphs (14.03, 16.04, 13.03, 7.02, 12.03 lines). `chromium-light` passes. So the ledger lines stay true after the merge: the test will still fail where they say, for the reason they name, and will not turn the run red by passing.

A trial merge (`git merge-tree`) conflicts in ten files. They are ledgers, pictures and one stylesheet: `context/roadmap.md`, `scripts/cost/report.json`, `src/lib/site/examples/kuiper-theme/contrast.svelte` (p3's reworded comment against the polish batch), seven thumbnails and their `manifest.json`, and `src/routes/layout.css`. That is landing work for the coordinator, as before. The thumbnails and the cost report are regenerated after the merge, not hand-picked.

## New findings, most severe first

No High, no Medium.

### Low

1. **A class string with a capital still escapes the site lint inside a ternary, or held in a variable** (`scripts/lint-literals.ts`, `siteClassText`: `classy` reads only a string that directly follows `class=` / `class:` / `base:`, or sits inside `cn(`, `tv(` or `clsx(`).
   Failure (EXECUTED, mutations of `swatch.svelte`, restored): `class={cls ? "opacity-50 forced-colors:text-[GrayText]" : ""}` → 0 in site files, exit 0, while the same ternary without the capital fails L30. And `const faded = "opacity-50 forced-colors:text-[GrayText]"` with `class={faded}` → exit 0. No such string is in the tree today (a search for system-colour brackets outside class attributes and `cn()` finds none). The runtime test (a) catches it where it renders.
   Fix: treat a string as a class string when it lies anywhere inside a `class={…}` expression (find the matching brace, as `parenBody` does for calls), and add the ternary as a fixture. The variable case can stay prose, if the specification says so in decision 15.

2. **The brush has no example, so no picture or browser test sees it** (change review finding 4, its last sentence; the visual review's "Outside this change"). The fix is in the classes, and a unit test reads them.
   Fix: a chart example with `brush` in `031e` or the chart lane; then test 10 drives it and the thumbnails show it.

3. **The roadmap row for `020h` cites the wrong finding** (`context/roadmap.md`, the `020h` row: "from `031b`'s change review, finding 4"). It is finding 10; finding 4 is the brush. The `020h` specification and the ledger comment say 10.
   Fix: "finding 10".

4. **Two lines in the Landing notes are stale.** (a) Fix round item 10 says `020h`'s "roadmap row is the coordinator's to add", but `1172863` added it. (b) "The build"'s Checkpoint list still says "an on, disabled switch is a `disabled-foreground` track under a card thumb", which M3's ruling replaced.
   Fix: (a) "its roadmap row is in" (or drop the clause); (b) append "(superseded: see the fix round, M3)". Also, the change review's own Disposition still reads "(For the builder.)". The notes' fix-round list is the disposition; the coordinator may link it from there and set that review's Status to "dispositioned" at landing.

5. **On Foundations › Colour, keeping two-word names whole widens the "Roles by job" tables that already scroll** (`src/routes/(site)/foundations/colour/+page.svelte`, the role cell's `whitespace-nowrap`, from m5's fix).
   Failure (EXECUTED, Chromium, the built site): at 1440 the four tables grow by 65 to 81 px past their 606 px region (`secondary-foreground` is 172 px whole, `destructive-foreground` 188 px). At 1024 one table that fitted now scrolls (684 → 722 px in 684). No word is cut, and the region scrolls. But more of the Dark column sits off the edge at rest. The overflow itself predates this round.
   Fix: the visual re-checker's look decides. If it reads worse, keep `nowrap` on Tokens, and on Colour let a name break only after its first hyphen's word (`disabled-` / `foreground`). Or give Colour's role tables the fit check `tokens-fit` gives Tokens.
   *The visual re-check (`190bc14`, committed while I worked) read the same tables independently. It ranks this a major, its M4: three of the four tables hide their Dark column at 1440. It holds the landing on it. As the look is that review's to rank, M4 governs. Its fix landed on the branch while I finished: `657804c` (a `wide` Leaf for Colour, with no rail, and a check in `specimens.spec.ts`) and `7c47768` (its shots). It is outside the range reviewed here and not re-checked. Its check should be seen failing first on `1172863`.*

## Constitution checks

- §4.1 source, not a package: held; nothing new reaches back.
- §4.3 tokens are the one source: held. Every new class names a role; the forced twins name only `028`'s system colours (`GrayText`, `Canvas`).
- §4.4 accessible and proven: the three re-proofs fail before and pass after. The one failing check, `upgrade.spec.ts:299` in WebKit, is ledgered as Kuiper's own fault and blocks the tag, as `022` Q3 asks. That is not an exemption: it is a reader line only if shown to be the reader's, and it is not.
- §4.5, §4.6: `package.json` and `bun.lock` unchanged.
- §5: each fix's check is seen failing first, by the notes, and here by revert for H1, M2 and M3. The exceptions (finding 7's second half, T17) are named in the notes. M3 and the brush are design-lead rulings, recorded in the Landing notes; neither is an identity change.
- §6: interface changes have changelog bullets (`switch`, `dropdown-menu`, `input-group`, `chart`). Nothing pushed.

## Verdict

Lands, on the change review's side. The High, the three Mediums and the visual review's M2 and M3 are fixed and seen failing first. The lint fails every mutation the review named. The five new findings are Lows. The branch as a whole waits on the visual re-check's M4 (my finding 5, seen as a look). Its fix (`657804c`, `7c47768`) came after this range, and its own check is owed. So is the merge of `release/0.13.0`, with its ten conflicts.
