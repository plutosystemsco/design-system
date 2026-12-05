# 029d — The roles work inside a shadow root

- **Status:** draft, for specification review. Not built.
- **Date:** 2026-12-05
- **Author:** a lane-T builder, for the design lead
- **Kind:** a fix with an **interface change**, so not a small change. The theme CSS an app installs gains 80 lines in `@theme inline`, `--<name>: initial`, one for each colour of `kuiper-theme`. They replace the 77 lines `--<name>: var(--<name>)` the CLI writes today. No token, role, utility, item source or dependency changes. The change has a changelog bullet and a section in the 0.13.0 upgrade guide (decision 6).
- **Lanes:** T (`scripts/build-tokens.ts` and what it writes: `registry.json`'s `kuiper-theme`, `src/app.css`). Ledger files: `CHANGELOG.md`, `src/lib/site/upgrade/0.13.0.ts`, `static/r/`. One line of lane S: `/start/theme/`'s list of what the theme writes (decision 7). Tests: a new smoke file, `tests/smoke/theme-lines.ts` and `registry-add.test.ts` test 4 (`022bg`'s), `code-add.test.ts` test 9's derived-lines half, and `tests/unit/generated.test.ts`.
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

- At `e1a86b0`, the CLI writes **77** derived self-references: every pair (61) and the 16 code slots.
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

- After one add, `:root`, `.dark` and `@theme inline` equal a fresh install's, declaration for declaration. No self-reference is left.
- The next add moves one `}` onto the block's last line (a postcss raw); the add after that is byte-identical. Nothing is declared differently.
- An app from 0.11.0 holds 16 derived code lines. The update replaces those whose names the theme still has. The lines of the removed names are deleted by hand, as "From 0.11.0" step 3 already says.
- Today's item added over a mended app changes nothing.

### 4. A colour name may never be a Tailwind theme variable

`initial` also removes a theme variable of the same name declared earlier (*the memo* §2). None of the 80 names is one of Tailwind 4.3.3's `theme.css` variables (EXECUTED). A unit test keeps it so: no `initial` key names a variable in the pinned `tailwindcss/theme.css`, and none is another key of `cssVars.theme`. The smoke check (decision 5) also finds that Tailwind's class list neither gains nor loses a class.

### 5. `022bg`'s check follows the item, and keeps its teeth

`derivedThemeLines()` already derives the expected lines from the item, less what our `@theme inline` holds. After this change our block holds every `--<name>`, so the CLI adds no derived line, and the expected set is empty. The edits:

- **Test 4** asserts `derived` is empty, where it asserted it held `--accent` and `--code-keyword`. It asserts the app's `@theme inline` holds no self-reference at all, and that Tailwind's class list neither gains nor loses a class from the `initial` lines (a `classesLost()` beside `classesGained()`).
- **Its mutations keep every kind.** They are rebased on a role the item does not cover, `--ghost`, added to the item's `cssVars.light` and to the app's `:root` as a pair, with its derived line `--ghost: var(--ghost)`. Each of today's refusals is kept: the line missing, pointed elsewhere, not implied; a direct cycle, an indirect one through a fallback, no `:root` declaration; and the eleven Tailwind-key ghost names, with `border-color-ghost` gaining `border-ghost`. A new one: the app's `--accent: initial` put back to `var(--accent)` is refused, by test 4's comparison of `@theme inline` with ours.
- **`theme-lines.ts`'s comments** say why the set is empty (this decision), and that a self-reference in a shadow root is invalid.

`code-add.test.ts` test 9 asserts 16 derived `--code-*: var(--code-*)` lines. Its derived half becomes 16 `--code-*: initial` lines and no self-reference. Its other half is `022bi`'s (`.dark .surface-ink`), and stays failing until `022bi` lands. Whichever of `029d` and `022bi` lands second rebases test 9 on the other.

### 6. The changelog and the upgrade guide

A changelog bullet under 0.13.0:

> `kuiper-theme`: **interface change.** The theme's `@theme inline` now holds `--<name>: initial` for each of its 80 colours, such as `--accent: initial`. Tailwind drops these lines, and they stop the shadcn-svelte CLI writing `--accent: var(--accent)` and the like, which since the colours became pairs made every colour invalid inside a shadow root that loads your stylesheet. Updating the theme replaces those lines. Nothing to do beyond the update.

A guide section, `029d`, after `029`'s, in `SECTIONS`' shape:

- **Title:** "029d: the colours work inside a shadow root".
- **Summary:** what changed and why, as the bullet. Who sees it: every app with `kuiper-theme`; it matters to an app that loads its stylesheet inside a shadow root.
- **Step 1:** "Nothing beyond `020`'s step 2. `add kuiper-theme -o` replaces each `--<name>: var(--<name>)` line in `@theme inline` with `--<name>: initial`. A second `add` may move the block's closing brace; nothing else changes."
- **Step 2:** "Inside a shadow root that loads your stylesheet, the colours now follow the page around the host: its scheme, a `data-scheme` part, the ink surface. A `data-scheme` attribute inside the shadow root does not switch the scheme there."

### 7. `/start/theme/`

Its list of what the theme writes says "{n} in Tailwind's `@theme`, so each colour and size is also a utility". With decision 1, n would count the 80 `initial` keys, which make no utility. The page's load counts them apart:

- The third bullet counts only keys whose value is not `initial` (113 at `e1a86b0`, unchanged).
- A fourth bullet: "{80} set to `initial` in `@theme`, one for each colour. Tailwind drops them. They stop the CLI writing lines that would leave every colour unset inside a shadow root."

That is lane S's page. It is one bullet, in the list's own markup.

### 8. What does not change

- **Every page's built CSS.** Tailwind drops the lines, so the site's built CSS is byte-identical before and after (criterion 6). No component, example or frame moves.
- **Tokens, roles, utilities, `kuiper.css`** (it takes only the token-made values of `@theme inline`), the DTCG files, `.dark` and every item's source.
- **A `data-scheme` attribute inside a shadow root** does not switch the scheme there, before or after: the rules that set `color-scheme` are anchored on `html` (`029` decision 2; INFERRED, *the memo* §6). Out of scope; the guide says so (decision 6, step 2).

## Scope

In:

- `scripts/build-tokens.ts` `themeCssVars()`, and what `bun run build:tokens` and `build:registry` write from it.
- The new smoke file and the test edits of decision 5; the unit tests of decision 4 and criterion 1.
- The changelog bullet, the guide section, `/start/theme/`'s count and bullet.

Out:

- A part (`data-scheme`, `.surface-ink`, `.dark`) made inside a shadow root, rather than around its host.
- A shadow root whose page does not load the theme. Nothing declares the colours there, before `029` or after.
- The smoke fixtures' `vite.config.ts` (`022bi`'s). The new smoke test writes the guide's Lightning CSS line into its own scratch copy.

## Tests to write first

Each is seen failing on today's tree, `e1a86b0`, before the fix.

- **T1, the shadow root, a new smoke file** (`tests/smoke/theme-shadow-root.test.ts`). A `kit3` copy; `add kuiper-theme` from this tree's `vite dev`; the guide's line `css: { lightningcss: { exclude: 1048576 } }` written into the copy's `vite.config.ts`; a page with, for each case, an element in the page and a host whose shadow root loads the page's stylesheets by `<link>` and holds the same element. The elements are `bg-accent text-code-keyword`, and `bg-background` in the ink case. `vite build`, served, then in Chromium, Firefox and WebKit, with the page light, then dark (`data-scheme` and `.dark` on `<html>`). Cases: plain; in a `data-scheme="dark"` part; in a `data-scheme="light"` part; in `.surface-ink`. Asserts: each shadow element's `background-color` and `color` equal its page sibling's; neither is transparent; and the plain case's values are the tokens' (`--accent`'s pair and `--syntax-violet`'s, through `readTokens()`, as `rgb()`). Fails today: every shadow background is `rgba(0, 0, 0, 0)` (*the memo* §4).
- **T2, the item** (`tests/unit/generated.test.ts`). `registry.json`'s `kuiper-theme` `cssVars.theme` holds `<name>: initial` for every key of `cssVars.light` but `radius`, and no other `initial`; `src/app.css`'s `@theme inline` holds the same 80 lines. Fails today: none is there.
- **T3, no Tailwind name** (the same file). No `initial` key names a variable in `node_modules/tailwindcss/theme.css`, and none is another key of `cssVars.theme`. It passes today, vacuously (no `initial` key). Proven by mutation once T2 passes: a role named `spacing` is refused.
- **T4, `022bg`'s test 4, rebased** (decision 5). Fails today: `derived` holds 77 lines, not none, and the app's `@theme inline` holds 77 self-references.
- **T5, `code-add` test 9's derived half** (decision 5). Fails today: 16 self-references, no `initial`.

## Acceptance criteria

1. T2 and T3 pass; T3's mutation is refused.
2. T1 passes: 4 cases × 2 schemes × 3 engines, 24 of 24, each shadow element painting as its page sibling. On `e1a86b0` it fails.
3. `registry-add.test.ts`, 20 of 20, in both apps: no derived line, no self-reference, no class gained or lost, every mutation of decision 5 refused. Test 7 still finds a second add byte-identical.
4. `code-add.test.ts` test 9's derived half passes; test 9 fails only on its `.dark .surface-ink` line until `022bi` lands.
5. `029`'s tests and `028`'s forced suites pass in all six Playwright projects; the full Chromium e2e passes.
6. The site's built CSS is byte-identical before and after (`build/_app/immutable/assets/*.css`, compared by content). So no pixel moves in any component, example or frame.
7. The smoke suite after `bun run build`: every failure is one of `022bi`'s 7, and none is new.
8. The changelog bullet and the guide's `029d` section are in place; the guide's page renders them; `/start/theme/` shows 113 and 80.
9. The gate: `bun run check`, `bun run lint` and the literal lint clean; `bun test ./tests/unit` passes (a file that times out at 5 s re-run with `--timeout 30000`); `release-check --before-ci` exits 0.
10. The visual review (AGENTS.md): before-and-after shots of the pages whose text moves, `/start/theme/`, `/changelog/` and `/changelog/0.13.0/upgrade/`, and of the page set, at 1440 and 390, light and dark. The page set is expected unchanged (criterion 6).

## Build order

1. T1 to T5, each seen failing.
2. `themeCssVars()`; `bun run build:tokens && bun run build:registry`.
3. The test edits pass. The site's built CSS compared (criterion 6).
4. The changelog, the guide, `/start/theme/`.
5. The gate, the shots, the change review and the visual review.

## Risks

- **Tailwind's `initial` is a removal, and a later Tailwind could read it otherwise.** Tailwind documents `initial` for namespaces (`--color-*: initial`); a single key takes the same path in 4.3.3's code (*the memo* §2, READ). T3 and test 4's class-list check run on the pinned Tailwind and would show a change: an `initial` line printed, or a class lost.
- **The CLI's rule could change.** A later shadcn-svelte that replaced or deleted derived lines would still find the property held, and skip it. One that wrote derived lines under another name would show in test 4 as "not implied".
- **An app's own `@theme` declaring a colour's name** (such as `--accent`) before the theme's block would lose it to `initial`. No Tailwind namespace is a bare colour name, so such a line would make no utility, and nothing would read it from the theme. The guide does not name it.
- **`022bi` edits `code-add` test 9 too.** The two land one at a time; the second rebases (decision 5).

## Predicted scorecard movement

None. Row 4, theming, is held: this restores what `029` had in a shadow root, and the 16 code slots that were already broken there.

## Open questions for the owner

None. The design lead ruled the row a fix, not a new commitment (roadmap row `029d`). Decision 2's choice among the row's options is the design lead's to confirm at review (roadmap §2, "Rulings among a specification's options").

## Landing notes

_Not built._
