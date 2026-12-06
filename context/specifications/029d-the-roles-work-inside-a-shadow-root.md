# 029d — The roles work inside a shadow root

- **Status:** reviewed, changes applied; built 2026-12-05, awaiting its change review and visual review. The specification review said approve with changes (0 High, 3 Medium, 6 Low). The design lead confirmed the fix, ruled every finding applied as the reviewer proposed, and ruled a build without a second review (Review response).
- **Date:** 2026-12-05
- **Author:** a lane-T builder, for the design lead
- **Kind:** a fix with an **interface change**, so not a small change. The theme CSS an app installs gains 80 lines in `@theme inline`, `--<name>: initial`, one for each colour of `kuiper-theme`. They replace the 77 lines `--<name>: var(--<name>)` the CLI writes today. No token, role, utility, item source or dependency changes. The change has a changelog bullet and one step in the 0.13.0 upgrade guide's `029` section (decision 6).
- **Lanes:** T (`scripts/build-tokens.ts` and what it writes: `registry.json`'s `kuiper-theme`, `src/app.css`). Ledger files: `CHANGELOG.md`, `src/lib/site/upgrade/0.13.0.ts`, `static/r/`, `static/v0.13.0/r/`, and `scripts/cost/report.json` (regenerated with `bun run cost --sizes-only`, never hand-merged: `scripts/cost/hash.ts` hashes the served theme into every item's size hash). Lane S: `/start/theme/`'s list of what the theme writes (decision 7) and one sentence on `/start/light-and-dark/` (decision 6). Tests: a new smoke file; `tests/smoke/theme-lines.ts` and `registry-add.test.ts` test 4 (`022bg`'s); a new `code-add.test.ts` test 9c, test 9's derived half moved out (decision 5); `tests/unit/generated.test.ts`. Checked, and left alone because the guide gains no section: `tests/unit/never-released.test.ts` (it pins `SECTIONS` to four ids) and `tests/e2e/upgrade.spec.ts` ("in eight parts").
- **Depends on:** `029` (the pairs, and decision 7, the item's `color-*` lines), `022bg` (the check this keeps).
- **Ships with:** 0.13.0, before the tag (roadmap row `029d`).
- **Ranked by:** [`../roadmap.md`](../roadmap.md) §2, row `029d`: "fix the theme item so the roles work in a shadow root too (for example, a form the CLI reads as a colour, or cssVars that write no self-reference); before the 0.13.0 tag. A fix, not a new commitment, so no owner question" (the design lead, 2026-12-05).
- **Found by:** [`022bg`'s change review](../reviews/022bg-the-registry-smoke-tests-theme-allowance-pr-2026-12-05.md), Medium 1.
- **Research it stands on:** [`../research/2026-12-05-the-roles-in-a-shadow-root.md`](../research/2026-12-05-the-roles-in-a-shadow-root.md), cited as *the memo*, by section. Its probes are beside it. Also [`022bg`](022bg-the-registry-smoke-tests-theme-allowance.md), "Why the CLI writes them", and [`029`](029-scoped-schemes.md) decisions 1, 2, 3, 7 and 18.

## Intent

An app may render part of its page in a shadow root, and load its own stylesheet there, so its utilities apply inside. Before `029` that worked, but for the 16 code slots. Since `029` it fails for every colour: `bg-accent` paints transparent, and code loses its colours. The cause is a line the CLI writes into the app's `@theme inline` for each colour, `--<name>: var(--<name>)`. Tailwind prints it under `:root, :host`. In the page, `:root`'s own declaration wins. In a shadow root, only `:host` matches, so the line wins and the variable refers to itself, which makes it invalid.

This specification stops the CLI writing those lines. It also mends an app that already holds them, through the update it already runs. Inside a shadow root, the colours then follow the page around the host, as they did before `029`: its scheme, its `data-scheme` part and its ink surface.

## Terms

- **Shadow root:** the root of an element's shadow tree. A stylesheet loaded inside it applies only inside it. `:root` never matches there. `:host` matches the element that holds it.
- **Derived line:** a line the CLI adds to `@theme inline` for a `cssVars` key, by its own rule (*the memo* §1). Today it is `--<key>: var(--<key>)` for every value it does not read as a colour.
- **Self-reference:** a custom property whose value is `var()` of itself. Where it wins the cascade, the property is invalid at computed-value time.

## The problem, counted

EXECUTED (*the memo* §4; `022bg`'s review, Medium 1):

- At `e1a86b0`, the CLI writes **77** derived self-references into a fresh install: every pair (61) and the 16 code slots. No released app holds them: 0.13.0 is untagged. An app installed at 0.11.0 holds **21** derived `--code-*: var(--code-*)` lines (EXECUTED (review), v0.11.0's `pluto-theme`); the theme still has 13 of their names, and removed 8.
- A built app page, with a shadow root that loads the page's own stylesheet: inside it, `bg-accent` paints `rgba(0, 0, 0, 0)` and `text-code-keyword` paints the inherited text colour. That holds in Chromium, Firefox and WebKit, in a light page and a dark one, in a `data-scheme` part of either scheme, and in the ink surface.
- Outside a shadow root, nothing is wrong: the self-reference sits in `@layer theme` and loses to the unlayered `:root`.

## Decisions

### 1. The item writes `--<name>: initial` for every colour

`themeCssVars()` adds to `cssVars.theme` the key `<name>`, value `initial`, for every key of `cssVars.light` but `radius`: 80 keys at `e1a86b0`. They come after the `color-*` lines, in `cssVars.light`'s order.

Why it works (*the memo* §1, §2, READ; §4, §5, EXECUTED):

- The CLI writes `cssVars.theme` first. Its derived-line pass then finds `--<name>` in the block and writes nothing for it.
- Tailwind 4.3.3 reads `initial` in `@theme` as "remove this key", and prints nothing for it. So the line has no effect in any document or shadow root, and makes no class (27,785 classes with and without the 80; none gained, none lost).
- Inside a shadow root no rule declares the colours, so each one inherits from the host, and the page's own declaration reaches inside. In the probe, every shadow element painted what its sibling in the page painted, in three engines, light and dark, plain, in both `data-scheme` parts and in the ink surface.

Why every key, and not only the ones the CLI would write: the rule then does not depend on the CLI's colour test. A role that becomes a single hex, or a hex that becomes a pair, needs no change here. The three hex roles' lines (`caution-foreground`, `groove-light`, `elevation-shadow`) are harmless in the same way.

### 2. The other options, and why not

*The memo* §3:

- **A value the CLI reads as a colour** (A). Only a value starting with `#`, `rgb`, `hsl` or `oklch`, or containing `--color-`. A whole pair could be `rgb(from light-dark(…) r g b)`, but that changes every colour's value in every app and on the site, needs newer browsers than the hex fallback serves (`029` decision 6), and may be lowered by Lightning CSS. And it leaves an installed app's 77 lines in place: the CLI never replaces a derived line. Rejected.
- **An unlayered `:host` block** (C). It mends a plain shadow root. But a declaration on `:host` stops inheritance at the boundary. In the probe, a shadow root inside the ink surface on a dark page painted the light page's ink ground, in all three engines. Any wrapper that sets a role (the ink surface, a field's reset, an app's own) would stop there too. Rejected.
- **Any other value under the same name** (D). Tailwind prints it under `:root, :host`, which is C's flaw, and repeats each colour. `initial` is the one value Tailwind drops.

### 3. An installed app is mended by the update it already runs

`add kuiper-theme -o` (`020`'s step 2 in the upgrade guide) writes `cssVars.theme` with overwrite on, its default. It replaces each `--<name>: var(--<name>)` in place with `--<name>: initial`, and appends the three hex roles' lines (*the memo* §5, EXECUTED):

- From an install of today's tree (a 0.13.0 preview; no released app): after one add, `:root`, `.dark` and `@theme inline` equal a fresh install's, declaration for declaration, and no self-reference is left. The next add moves one `}` onto the block's last line (a postcss raw); the add after that is byte-identical.
- An app from 0.11.0 holds 21 derived code lines. The update replaces the 13 whose names the theme still has, and adds the other 67 `initial` lines. The 8 lines of removed names stay, and are deleted by hand, as "From 0.11.0" step 3 already says. The second and third adds are byte-identical (EXECUTED (review), 029 T17's path).
- Today's item added over a mended app changes nothing.

### 4. A colour name may never be a Tailwind theme variable

`initial` also removes a theme variable of the same name declared earlier (*the memo* §2). None of the 80 names is a variable of Tailwind 4.3.3's `theme.css`, nor of `shadcn-svelte/tailwind.css`, which the theme also imports (EXECUTED; the second by the review). A unit test keeps it so: no `initial` key names a variable in either pinned file, and none is another key of `cssVars.theme`. The smoke check (decision 5) also finds that Tailwind's class list neither gains nor loses a class.

### 4a. What Tailwind prints, checked without a browser

The class list cannot see a printed `--accent: initial`: a bare colour name is in no namespace and makes no class. A later Tailwind that printed it into `@layer theme { :root, :host { … } }` would bring back today's defect in a shadow root, and nothing in a page would show it. So a unit test compiles `src/app.css` with the pinned `@tailwindcss/node` over a few candidates (`bg-accent text-code-keyword bg-sunken border-border ring-ring`). It asserts that the output declares none of the 80 names, neither as `initial` nor as `var(--<name>)`, and that it is byte-identical to the output with the 80 lines taken out (the review, Medium 2). Tailwind documents single-key removal (`--breakpoint-2xl: initial`, its responsive-design page, READ by the review).

### 5. `022bg`'s check follows the item, and keeps its teeth

`derivedThemeLines()` already derives the expected lines from the item, less what our `@theme inline` holds. After this change our block holds every `--<name>`, so the CLI adds no derived line, and the expected set is empty. The edits:

- **Test 4** asserts `derived` is empty, where it asserted it held `--accent` and `--code-keyword`. It asserts the app's `@theme inline` holds no self-reference at all, and that Tailwind's class list neither gains nor loses a class from the `initial` lines (a `classesLost()` beside `classesGained()`).
- **Its mutations keep every kind.** They are rebased on a role the item does not cover, `--ghost`, added to the item's `cssVars.light` and to the app's `:root` as a pair, with its derived line `--ghost: var(--ghost)`. Each of today's refusals is kept: the line missing, pointed elsewhere, not implied; a direct cycle, an indirect one through a fallback, no `:root` declaration; and the eleven Tailwind-key ghost names, with `border-color-ghost` gaining `border-ghost`. A new one: the app's `--accent: initial` put back to `var(--accent)` is refused, by test 4's comparison of `@theme inline` with ours.
- **`theme-lines.ts`'s comments** say why the set is empty (this decision), and that a self-reference in a shadow root is invalid.

`code-add.test.ts` test 9 asserts 16 derived `--code-*: var(--code-*)` lines, after an assertion on `.dark .surface-ink` that fails until `022bi` lands. Bun stops a test at its first failed `expect`, so that half can be seen neither failing nor passing there (the review, Medium 3). It moves out into its own test, **9c**, "`@theme inline` holds 16 `--code-*: initial` lines and no self-reference", owned by `029d`. Test 9 keeps only `022bi`'s half. `022bi`'s writer is told: test 9's derived half is gone, so its plan to reuse `022bg`'s helper there has nothing to rebase.

### 6. The changelog, the upgrade guide and `/start/light-and-dark/`

Written for the reader the guide serves, an app on 0.11.0 (the review, Low 1). No released app holds the 77 lines.

A changelog bullet under 0.13.0:

> `kuiper-theme`: **interface change.** `@theme inline` holds `--<name>: initial` for each of the 80 colours. Tailwind drops these lines; they stop the shadcn-svelte CLI writing `--<name>: var(--<name>)`, which left a colour unset inside a shadow root that loads your stylesheet (in 0.11.0, the code colours). The update replaces your `--code-…: var(--code-…)` lines; step 3 of the upgrade guide's "From 0.11.0" deletes the removed names' lines.

One step in the guide's `029` section, not a new section, after its step on `data-scheme` parts:

> Nothing to do here. The update also replaces the `--code-…: var(--code-…)` line of each code colour the theme still has with `--code-…: initial`, in `@theme inline`, and adds one `initial` line for every other colour. The removed names' lines go with the deletions in step 5. Tailwind drops the `initial` lines. They keep the colours working inside a shadow root that loads your stylesheet: there the colours follow the page around the host. A `data-scheme` or `.dark` inside the shadow root does not switch the scheme there: set it on the host or around it.

So `never-released.test.ts`'s four section ids and `upgrade.spec.ts`'s eight parts hold.

`/start/light-and-dark/`, the durable home where `data-scheme` is taught, gains one paragraph in "A part of the page": "Inside a shadow root, the colours follow the page around the host, the element that holds the shadow root. A `data-scheme` or `.dark` inside the shadow root does not switch the scheme there: set it on the host or around it."

### 7. `/start/theme/`

Its list of what the theme writes says "{n} in Tailwind's `@theme`, so each colour and size is also a utility". With decision 1, n would count the 80 `initial` keys, which make no utility. The page's load counts them apart:

- The third bullet counts only keys whose value is not `initial` (113 at `e1a86b0`, unchanged).
- A fourth bullet: "{80} set to `initial` in `@theme`, one for each colour. Tailwind drops them. They stop the CLI writing lines that would leave every colour unset inside a shadow root."

That is lane S's page. It is one bullet, in the list's own markup.

### 8. What does not change

- **Every page's built CSS.** Tailwind drops the lines, so the site's built CSS is byte-identical before and after (criterion 6). No component, example or frame moves.
- **Tokens, roles, utilities, `kuiper.css`** (it takes only the token-made values of `@theme inline`), the DTCG files, `.dark` and every item's source.
- **A `data-scheme` or `.dark` part made inside a shadow root** does not switch the scheme there, before or after: the rules that set `color-scheme` for them are anchored on `html` (`029` decision 2). EXECUTED (review): a `data-scheme="dark"` part inside a light page's shadow root paints the light `bg-accent`. A `.surface-ink` made inside one does work, in both schemes: `--ink-ground` inherits from `html`, and the class sets `color-scheme` itself (EXECUTED (review)). Out of scope; the guide and `/start/light-and-dark/` say so (decision 6).

## Scope

In:

- `scripts/build-tokens.ts` `themeCssVars()`, and what `bun run build:tokens` and `build:registry` write from it.
- The new smoke file and the test edits of decision 5; the unit tests of decision 4 and criterion 1.
- The changelog bullet, the guide's step in `029`'s section, `/start/theme/`'s count and bullet, `/start/light-and-dark/`'s sentence.
- `scripts/cost/report.json`, regenerated by `bun run cost --sizes-only`.

Out:

- A `data-scheme` or `.dark` part made inside a shadow root, rather than around its host.
- A shadow root whose page does not load the theme. Nothing declares the colours there, before `029` or after.
- The smoke fixtures' `vite.config.ts` (`022bi`'s). The new smoke test writes the guide's Lightning CSS line into its own scratch copy.

## Tests to write first

Each is seen failing on the tree before the fix.

- **T1, the shadow root, a new smoke file** (`tests/smoke/theme-shadow-root.test.ts`). A `kit3` copy; `add kuiper-theme` from this tree's `vite dev`; the guide's line `css: { lightningcss: { exclude: 1048576 } }` written into the copy's `vite.config.ts`; a page with, for each case, an element in the page and a host whose shadow root loads the page's stylesheets by `<link>` and holds the same element. Each case holds four twins: `bg-accent text-code-keyword`; `bg-sunken border border-border`; `surface-sunken`; `bg-background text-foreground ring-1 ring-ring` (the review, Low 6). `vite build`, served, then in Chromium, Firefox and WebKit, with the page light, then dark (`data-scheme` and `.dark` on `<html>`), and once more in Chromium under forced colours (`emulateMedia({ forcedColors: "active" })`). Cases: plain; in a `data-scheme="dark"` part; in a `data-scheme="light"` part; in `.surface-ink`; in a `surface-sunken` wrapper. Asserts: each shadow twin's `background-color`, `color` and `border-top-color` equal its page twin's; no `bg-` twin's background is transparent; and the plain case's values are the tokens' (`--accent`'s pair and `--syntax-violet`'s, through `readTokens()`, as `rgb()`). Fails today: every shadow background is `rgba(0, 0, 0, 0)` (*the memo* §4).
- **T2, the item** (`tests/unit/generated.test.ts`). `registry.json`'s `kuiper-theme` `cssVars.theme` holds `<name>: initial` for every key of `cssVars.light` but `radius`, and no other `initial`; `src/app.css`'s `@theme inline` holds the same 80 lines. Fails today: none is there.
- **T3, no Tailwind name** (the same file). No `initial` key names a variable in `node_modules/tailwindcss/theme.css` or `node_modules/shadcn-svelte/tailwind.css`, and none is another key of `cssVars.theme`. It passes today, vacuously (no `initial` key). Proven by mutation once T2 passes: a role named `spacing` is refused.
- **T3a, what Tailwind prints** (the same file; decision 4a). It passes today, vacuously (no line to drop). Proven by mutation: the 80 lines written as `var(--<name>)`, the output declares them and differs.
- **T4, `022bg`'s test 4, rebased** (decision 5). Fails today: `derived` holds 77 lines, not none, and the app's `@theme inline` holds 77 self-references.
- **T5, `code-add` test 9c** (decision 5). Fails today: 16 self-references, no `initial`.

## Acceptance criteria

1. T2, T3 and T3a pass; T3's and T3a's mutations are refused.
2. T1 passes: 5 cases × 4 twins, in 2 schemes × 3 engines and one forced-colours run, each shadow twin painting as its page twin. Before the fix it fails.
3. `registry-add.test.ts`, 20 of 20, in both apps: no derived line, no self-reference, no class gained or lost, every mutation of decision 5 refused. Test 7 still finds a second add byte-identical.
4. `code-add.test.ts` test 9c passes in both apps; test 9 fails only on its `.dark .surface-ink` line until `022bi` lands.
5. `029`'s tests, `028`'s forced suites and `031a`'s tests pass in all six Playwright projects; the full Chromium e2e passes.
6. The site's built CSS is byte-identical before and after (`build/_app/immutable/assets/*.css`, compared by content). So no pixel moves in any component, example or frame.
7. The smoke suite after `bun run build`: every failure is one of `022bi`'s 7, and none is new.
8. The changelog bullet and the guide's step are in place, and the guide's page renders them; `/start/theme/` shows 113 and 80; `/start/light-and-dark/` has its sentence.
9. The gate: `bun run check`, `bun run lint` and the literal lint clean; `bun test ./tests/unit` passes (a file that times out at 5 s re-run with `--timeout 30000`), `cost.test.ts` included once `report.json` is regenerated; `release-check --before-ci` exits 0.
10. The visual review (AGENTS.md): before-and-after shots of the pages whose text moves, `/start/theme/`, `/start/light-and-dark/`, `/changelog/` and `/changelog/0.13.0/upgrade/`, and of the page set, at 1440 and 390, light and dark. The page set is expected unchanged (criterion 6).

## Build order

1. T1 to T5, each seen failing.
2. `themeCssVars()`; `bun run build:tokens && bun run build:registry`.
3. The test edits pass. `bun run cost --sizes-only`. The site's built CSS compared (criterion 6).
4. The changelog, the guide's step, `/start/theme/`, `/start/light-and-dark/`.
5. The gate, the shots, the change review and the visual review.

## Risks

- **Tailwind's `initial` is a removal, and a later Tailwind could read it otherwise.** Tailwind documents `initial` for namespaces (`--color-*: initial`); a single key takes the same path in 4.3.3's code (*the memo* §2, READ). Its responsive-design page documents a single key too (`--breakpoint-2xl: initial`, READ by the review). A later Tailwind could print `initial` for a key nobody declared, warn on it, or keep it only for keys it knows. T1 and T3a catch a printed line (T3a in the unit suite, in seconds); the class list catches a class gained or lost; T3 catches a name collision.
- **The CLI's rule could change.** A later shadcn-svelte that replaced or deleted derived lines would still find the property held, and skip it. One that wrote derived lines under another name would show in test 4 as "not implied".
- **An app's own `@theme` declaring a colour's name** (such as `--accent`) before the theme's block would lose it to `initial`. No Tailwind namespace is a bare colour name, so such a line would make no utility, and nothing would read it from the theme. The guide does not name it.
- **`022bi` edits `code-add` test 9 too.** Test 9c is `029d`'s alone, and test 9 keeps only `022bi`'s half (decision 5).

## Predicted scorecard movement

None. Row 4, theming, is held: this restores what `029` had in a shadow root, and the 16 code slots that were already broken there.

## Open questions for the owner

None. The design lead ruled the row a fix, not a new commitment (roadmap row `029d`). Decision 2's choice among the row's options is the design lead's to confirm at review (roadmap §2, "Rulings among a specification's options").

## Review response

[The specification review](../reviews/029d-the-roles-work-inside-a-shadow-root-spec-2026-12-05.md): approve with changes. The design lead confirmed option B, ruled every finding applied as proposed, and ruled a build without a second review. Applied:

- **Medium 1:** `scripts/cost/report.json`, `never-released.test.ts` and `upgrade.spec.ts` are named in Lanes and Scope; `bun run cost --sizes-only` is in the build order. The guide gains a step in `029`'s section, not a section, so the two guide tests hold.
- **Medium 2:** decision 4a and T3a, a compile test; the Tailwind risk reworded.
- **Medium 3:** test 9's derived half becomes test 9c (decision 5, T5, criterion 4).
- **Low 1:** the bullet and the guide's text written for an app on 0.11.0; decision 3's 16 corrected to 21; one step in `029`'s section.
- **Low 5:** the out-of-scope note: `data-scheme` and `.dark` inside a shadow root do not switch; `.surface-ink` does work. Said in the guide and on `/start/light-and-dark/`.
- **Low 6:** T1's twins (`sunken`, border, ring), a fifth case and a forced-colours run.
- **Low 7:** T3 reads `shadcn-svelte/tailwind.css` too.
- **Low 8:** *the memo* stays as written. Its §5 and `probe.txt`'s "upgraded … initial lines: 77" is its regex's, which stops at the first `}`, inside `@keyframes`; a postcss count gives 80 (EXECUTED (review)). `probe2`'s "lost: 0" compared the fixed app against itself with the lines taken out; today's app against the fixed one is also 0 gained and 0 lost (EXECUTED (review)).
- **Low 9:** `static/v0.13.0/r/` named among the ledger files.

## Landing notes

Built in the spec's worktree, rebased onto `release/0.13.0` at `d72bbf2`. macOS, Bun 1.4.4, Playwright 1.64.1, shadcn-svelte 1.7.1, Tailwind 4.3.3.

**Failing first (EXECUTED), on `d72bbf2` with the tests and without the fix:**

- T1, `theme-shadow-root.test.ts`: 0 pass, 7 fail. Every shadow twin differed from its page twin; the plain `bg-accent` twin painted `rgba(0, 0, 0, 0)` and its text the inherited foreground, in all three engines, light and dark, and under forced colours.
- T2: fails, no `initial` key (`Expected - 82, Received + 1`). T3: fails at the build's refusal (a colour named `spacing` did not throw); its collision check passed, as the spec expected. T3a: fails at its precondition, no `--accent: initial;` in `src/app.css`.
- T4, `registry-add.test.ts`: 18 pass, 2 fail, test 4 in both apps, `derived` holding the 77 lines.
- T5, `code-add.test.ts` test 9c: fails in both apps, `Expected length: 16, Received length: 0`. Test 9 fails on its `.dark .surface-ink` line, `022bi`'s, as before.

The mutations live inside the tests and are refused on every run: T3's `spacing` (the Tailwind-file check and the build's throw), T3a's self-references put back (`--accent: var(--accent) printed`), and test 4's eight ghost-role mutations, its eleven Tailwind-key names and its `--accent: var(--accent)` put back.

**After (EXECUTED):** T1 7 of 7; T2, T3, T3a pass (`generated.test.ts` 151 of 151); `registry-add.test.ts` 20 of 20; `code-add.test.ts` 31 of 33, the 2 being test 9's `022bi` half, test 9c passing in both apps.

**Ruled during the build:**

- **`upgrade.spec.ts`'s 029 T18 pins the section's twelve steps.** The review read "eight parts" only. The step makes thirteen, so the test lists the new step after the sixth and reads `readToken`'s step at index 10. `registry.test.ts` pins the 0.13.0 entry's `kuiper-theme` bullets at four; it is five. `never-released.test.ts` is unchanged.
- **The build refuses a colour named like a key of `@theme inline`** (`themeCssVars()` throws), so T3's mutation is the build's own refusal as well as the test's.
- **A test run's `vite dev` regenerates `registry.json` when `build-tokens.ts` changes.** The T5 failing run started before the edit and its adds read the old item (0 `initial` lines), so it stands.

- **The thumbnail manifest is rehashed, not re-photographed.** `thumbnails.test.ts` hashes `src/app.css`, so every pair read stale (82). The site's built CSS is byte-identical (criterion 6), so no picture can change: `bun scripts/site/thumbnails.ts --hash-only`.

**Criterion 6 (EXECUTED).** `bun run build` before the fix (`d72bbf2` with the spec commits) and after (`e5faca3`): the 12 files in `build/_app/immutable/assets/*.css` have the same names (Vite's content hashes) and the same SHA-1 each. `static/r/tokens/kuiper.css` and its `v0.13.0` copy are unchanged in git. So no component, example or frame moves.

**The cost report.** `bun run cost --sizes-only`: 81 items and cases size-stale (the theme is in every size hash), sizes of 82 apps rewritten, runtime figures kept, exit 0. `cost.test.ts` passes.

**The gate (EXECUTED), on `e5faca3` plus the manifest commit:**

- `bun run check`: 2,496 files, 0 errors, 0 warnings. `bun run lint` clean. `bun scripts/lint-literals.ts`: 0 literals, 2 allowances (L24, L27).
- `bun test ./tests/unit`: **2,555 pass, 0 fail**, 81 files; none timed out.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its CI-only checks skipped.
- `029`'s, `028`'s and `031a`'s browser files in all six projects (`scoped-schemes`, `build-output`, `css-colour`, `expressive`, `frames`, `theme`, `upgrade`, `forced-colors`, `forced/items`, `index-cards`, `sunken-pairs`, `tokens-fit`, `tokens-files`), on the prebuilt site: **3,298 passed, 2 failed, 350 skipped.** The 2 are `upgrade.spec.ts` "a paragraph that holds code keeps its line height" in `webkit-light` and `webkit-dark`, the same five paragraphs at 7.02 to 16.04 lines that fail on the base (`029`'s review, Low 3; `031a`'s review). The guide's new step is not among them. 029 T18 passes with thirteen steps in all six.
- The full Chromium suite (`chromium-light`, `chromium-dark`): **4,412 passed, 4 failed, 126 skipped**, 14.7 min. The 4 are `code.spec.ts` E6 at full height and E7 in each project, as on the base.
- `bun run test:smoke` after `bun run build`: **160 pass, 7 fail of 167**, 11 files, 370 s. The 7 are `022bi`'s: `code-add` test 9 (both apps, its `.dark .surface-ink` line), `compositions-add` test 6 (both apps), `site-add`'s three. Test 9c passes in both apps, but resolves none of the 7, since test 9 keeps `022bi`'s half. `theme-shadow-root.test.ts` 7 of 7, `registry-add.test.ts` 20 of 20, `upgrade.test.ts` (029 T17) passing.

**The visual review's shots:** [`../reviews/029d-the-roles-work-inside-a-shadow-root-visual-2026-12-05/`](../reviews/029d-the-roles-work-inside-a-shadow-root-visual-2026-12-05/), `before/` and `after/`, Chromium, 1440 and 390, light and dark. `/start/theme/` and `/start/light-and-dark/` are whole pages. `/changelog/` and `/changelog/0.13.0/upgrade/` are crops (`-crop.png`) of the full page, 500 px above and below the new bullet or step, at the same offsets in before and after. The page set is not shot: its CSS is byte-identical and its markup unchanged (criterion 6).

**The scorecard:** no row moves, as predicted.

**The reviews.** [The change review](../reviews/029d-the-roles-work-inside-a-shadow-root-pr-2026-12-05.md): lands, 0 High, 0 Medium, 2 Low. [The visual review](../reviews/029d-the-roles-work-inside-a-shadow-root-visual-2026-12-05.md): lands, 0 blocker, 0 major, 2 minor, 4 polish. Applied before landing, as the coordinator asked:

- **The guide's step** (change review Low 1, visual minor 2): it opens "Nothing to do here", says the update replaces the line "of each code colour the theme still has", and points to the section's step 5 for the removed names' lines. 029 T18's pattern follows it.
- **`@tailwindcss/node`** (change review Low 2): named in `devDependencies` at 4.3.3, the version `bun.lock` already pinned through `@tailwindcss/vite`, so T3a's import is declared. `bun install` changed `bun.lock` by the one direct entry; no resolved version moved. `deps.test.ts` gains its block, as each named package has (its "exactly the packages" test failed until it did).
- **The thumbnail manifest, rehashed once more** (`--hash-only`): the guide's text is in the photographed pages' source graph, and 65 pairs read stale. No picture changes: the built CSS is still byte-identical, and the text is on no photographed page.
- **"Host"** (visual polish 5): `/start/light-and-dark/` defines it, "the element that holds the shadow root".
- **No page-set shots** (visual polish 6). **The design lead's ruling:** criterion 10's page-set shots were not needed, because the site's built CSS is byte-identical (criterion 6) and no page-set source changed. Only the four pages whose text moved were shot.

The re-run after these fixes (EXECUTED): `bun run check` 2,496 files, 0 errors, 0 warnings; `bun run lint` clean; the literal lint 0 literals, 2 allowances; `bun test ./tests/unit` **2,557 pass, 0 fail**, 81 files, none timed out; `release-check --before-ci` exit 0; `bun run build` exit 0, its 12 CSS assets still byte-identical to the base's; `upgrade.spec.ts` in `chromium-light` **17 of 17**; `bun run test:smoke` **160 pass, 7 fail of 167**, the 7 being `022bi`'s, as before.

Left for the 0.13.0 polish batch (gate G7), as the visual review queues them: minor 1, code chips that break mid-token at a line's end, which is site-wide and older than this change; polish 3, the `@theme` chip's 5 px overhang at 390, which minor 1's rule fixes; polish 4, the step's place in the section, which decision 6 names and T18 pins.

**For `022bi`'s writer:** test 9's derived half is gone, into test 9c; test 9 now holds only the `.dark .surface-ink` half.
