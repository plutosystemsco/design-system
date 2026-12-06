# Review of 029d — The roles work inside a shadow root (the build)

- **Date:** 2026-12-05
- **Status:** in review; lands. Two Lows, each a write-in with its fix text.
- **Reviewer:** a reviewer; not the author. I wrote the specification review. I wrote none of the build.
- **Reviewed:** `d72bbf2..262cf0c` on `worktree-agent-a98cb45ca21f3fec0`, which is `c4e33a9` (the spec's revision), `5954325` (the tests), `726dbb8` (the fix and its ledgers), `e5faca3` (the text), `e80dead` (the thumbnail manifest) and `ffeb45f` (the landing notes and shots). `262cf0c` (the visual review) is another reviewer's. I read it and did not re-judge it.
- **Re-ran**, on macOS with Bun 1.4.4, Playwright 1.64.1, Tailwind 4.3.3 and shadcn-svelte 1.7.1:
  - **The tests failing first.** I took a copy of `d72bbf2` (from `git archive`) with `5954325`'s five test files dropped in.
    - `generated.test.ts -t 029d`: T2 fails (`Expected - 82, Received + 1`). T3 fails (`spacing` does not throw). T3a fails (no `--accent: initial;`).
    - `theme-shadow-root.test.ts` (T1): **0 pass, 7 fail**. Every case differs. 120 readings show a shadow background of `rgba(0, 0, 0, 0)`.
    - `registry-add.test.ts` test 4 (T4): **0 of 2**, the 77 derived lines (`Received + 79`).
    - `code-add.test.ts` 9c (T5): **0 of 2**, `Expected length: 16, Received length: 0`.
  - **Criterion 6, in place.** I ran `bun run build` at HEAD. Then I checked out `d72bbf2`'s copy of the 18 changed files that are not under `context/`, set the new T1 file aside, and ran `bun run build` again in the same worktree. Then I restored HEAD; `git status` was clean. The 12 files in `build/_app/immutable/assets/*.css` have **the same 12 names and the same SHA-1 each**. `static/r/tokens/kuiper.css` and the `v0.13.0` copy are unchanged.
    - A first try, built in a scratch copy at another path, gave 6 layerchart files with different names. They were identical once Svelte's `svelte-<hash>` scope classes were set aside. So the difference came from that copy's path, not from the change. The in-place build settles it.
  - **The ledgers.**
    - After `bun run build` at HEAD, `git status` is clean. So `registry.json`, `src/app.css`, `static/r/` and `static/v0.13.0/r/` are what the scripts write.
    - The built item equals `d72bbf2`'s item with `theme[<name>] = "initial"` appended for each colour, in order, as JSON. That is exactly the item my spec-review probes added through their proxy.
    - In `scripts/cost/report.json` only `hash`, `outputHash`, `css`, `js`, `brotli` and the source groups change. That is the shape of `--sizes-only` output. The theme floor's CSS falls 9,127 → 8,648 bytes, the 77 declarations gone. No timing figure changes.
  - **The thumbnail inputs.** For every registry item I listed `thumbnailInputs()` and intersected it with `git diff --name-only d72bbf2..HEAD`. The only hit is `src/app.css`, in 83 items. The locked versions are unchanged.
  - **The gate:**
    - `bun run check`: 2,496 files, 0 errors, 0 warnings.
    - `bun run lint`: clean.
    - `bun scripts/lint-literals.ts`: 0 literals, 2 allowances (L24, L27).
    - `bun test ./tests/unit`: **2,555 pass, 0 fail**, 81 files, 79.5 s.
    - `release-check --before-ci`: exit 0, with its four CI-only skips.
  - **The browser files**, in all six projects, on the prebuilt site with `E2E_PREBUILT=1`: `scoped-schemes`, `build-output`, `css-colour`, `expressive`, `frames`, `theme`, `upgrade`, `forced-colors`, `forced/items`, `index-cards`, `sunken-pairs`, `tokens-fit` and `tokens-files`. **3,298 passed, 2 failed, 350 skipped**, 13.3 min.
    - The 2 are `upgrade.spec.ts:297`, "a paragraph that holds code keeps its line height", in `webkit-light` and `webkit-dark`. It fails on the same five paragraphs as the base, at 7.02 to 16.04 lines. The new step is not among them.
  - **The smoke suite** after `bun run build`: **160 pass, 7 fail of 167**, 11 files, 814 s. The 7 are `022bi`'s:
    - `code-add` test 9, in both apps, on its `.dark .surface-ink` line (`Expected "var(--card)"`, `Received "light-dark(#f3f0e8, var(--ink-ground))"`);
    - `compositions-add` test 6, in both apps;
    - `site-add`'s three.
    9c, T1 (7 of 7), `registry-add` 20 of 20 and `upgrade.test.ts` (029 T17) pass.
  - **Rendered text, read in `build/`:**
    - `/start/theme/`: "113 in Tailwind's @theme…" and "80 set to initial in @theme, one for each colour. Tailwind drops them. They stop the CLI writing lines that would leave every colour unset inside a shadow root."
    - `/start/light-and-dark/`: "Inside a shadow root, the colours follow the page around the host. A data-scheme or .dark inside the shadow root does not switch the scheme there: set it on the host or around it."
    - `/changelog/0.13.0/upgrade/`: the new step is in 029's section.

## The spec review's findings, against the build

- **Medium 1, met.** `report.json` was regenerated. `never-released.test.ts` is untouched and passes, because the guide gains a step, not a section. `upgrade.spec.ts`'s "eight parts" still holds. Its 029 T18 now pins 13 steps, a pin the review did not name, and passes in all six projects.
- **Medium 2, met.** T3a compiles `src/app.css` with the pinned `@tailwindcss/node` over five candidates. It asserts that no `initial` and no self-reference is printed, and that the output is byte-identical without the lines. Its mutation, the 80 lines put back as `var(--<name>)`, is refused on every run. The Risks entry is reworded.
- **Medium 3, met.** 9c is its own test. It is seen failing on the base, 0 of 2, and passing at HEAD. Test 9 keeps only `022bi`'s half.
- **Low 1 (audience), met.** The bullet and the step are written for a 0.11.0 app, and decision 3 says 21. See Low 1 below for one word that is left.
- **Low 5 (inside a shadow root), met:** in the Out list, the guide, `/start/light-and-dark/` and the changelog.
- **Low 6 (T1 coverage), met:** 4 twins × 5 cases × 2 schemes × 3 engines, plus one forced-colours run. It compares background, colour, border and box-shadow.
- **Low 7 (`shadcn-svelte/tailwind.css`), met:** T3 reads both files. The build also refuses a colour named like one of its own theme keys.
- **Low 8 (the memo's counts), met.** The memo is unchanged, and the spec's response records the explanation.
- **Low 9 (`static/v0.13.0/`), met:** the copy is in the ledger list and equals `static/r/`'s byte for byte.

## Acceptance criteria against evidence

1. T2, T3 and T3a pass, and the mutations are refused. **Met:** EXECUTED, unit 2,555 of 2,555, and each was seen failing on the base.
2. T1 passes, 7 of 7. **Met:** EXECUTED, 0 of 7 on the base and 7 of 7 at HEAD.
3. `registry-add` 20 of 20, with test 7's second add byte-identical. **Met:** EXECUTED in the smoke run.
4. 9c passes in both apps, and test 9 fails only on `022bi`'s line. **Met:** EXECUTED.
5. `029`'s, `028`'s and `031a`'s browser files in six projects. **Met but for the base's own WebKit failure:** EXECUTED, 3,298 passed and 2 failed, both the WebKit line-height test that fails on the base. I did not re-run the full Chromium e2e. The builder reports 4,412 passed and 4 failed, all `code.spec.ts` E6 and E7 as on the base, and the site's CSS is byte-identical.
6. The site's built CSS is byte-identical. **Met:** EXECUTED, in place, 12 of 12 names and hashes.
7. Smoke failures are exactly `022bi`'s 7. **Met:** EXECUTED.
8. The text is in place and renders, and `/start/theme/` shows 113 and 80. **Met:** EXECUTED, read in `build/`.
9. The gate. **Met:** EXECUTED, as listed above.
10. The visual review. **Met:** READ, `262cf0c` says it lands with no blocker or major. The shots cover the four pages at 1440 and 390, light and dark.

## The migration, against my own probes

The built item is the one my spec-review probes used, as JSON (EXECUTED above). So their results carry over:

- **An app holding today's 77 lines.** One `add kuiper-theme -o` leaves 0 self-references and 80 `initial` lines. `:root`, `.dark` and `@theme inline` then equal a fresh install's.
- **An app from 0.11.0, 029 T17's path.** It holds 21 self-references. After the update it holds 8, all removed names (`--code-invalid`, `-self`, `-decorator`, `-property`, `-tag`, `-builtin`, `-escape`, `-foreground`). The second and third adds are byte-identical.
- **The changelog** says this exactly: "The update replaces your `--code-…: var(--code-…)` lines; step 3 of the upgrade guide's 'From 0.11.0' deletes the removed names' lines."
- **The guide's step** says it a little too broadly. See Low 1.

## The thumbnail rehash

`--hash-only` is safe here, for two reasons. The pictures depend on the built site, and among every thumbnail input only `src/app.css` changed (EXECUTED). And the CSS built from it is byte-identical (criterion 6, EXECUTED). Nothing a picture shows can have changed.

## Findings, most severe first

1. **Low. The guide's step says "each" where it means the kept names** (`src/lib/site/upgrade/0.13.0.ts:207`). "The update also replaces each `--code-…: var(--code-…)` line in `@theme inline` with `--code-…: initial`" is not quite true for a 0.11.0 app. 13 of its 21 lines are replaced. The 8 lines of removed names stay until that section's own deletion step, "Make the deletions 'From 0.11.0' lists now", which comes two steps earlier.
   Failure: a reader who skipped the earlier step and then reads "each" expects none to be left, but 8 are.
   Fix: "The update also replaces the `--code-…: var(--code-…)` line of each code colour the theme keeps with `--code-…: initial`, and adds one `initial` line for every other colour." `upgrade.spec.ts`'s pattern `/^The update also replaces/` still matches if the regex's tail is loosened to `/^The update also replaces the `?--code-…/`.

2. **Low. A test imports a package the repository does not declare** (`tests/unit/generated.test.ts:10`). `import { compile } from "@tailwindcss/node"` resolves only because `@tailwindcss/vite` 4.3.3 pulls it in and Bun hoists it. It is pinned in `bun.lock` at 4.3.3, so nothing is unpinned today. But `package.json` does not name it, and a change to `@tailwindcss/vite`'s own dependencies or to Bun's hoisting would break T3a's import, not its assertion.
   Fix: add `"@tailwindcss/node": "4.3.3"` to `devDependencies`, with `bun install` updating `bun.lock`. Or note in the test that it rides on `@tailwindcss/vite`'s pin.

## Constitution checks

- §4.1 source, not a package: unchanged. The lines land in the app's own `app.css`.
- §4.3 tokens are the one source: the 80 lines are generated from `cssVars.light`'s keys, with no literal. The literal lint finds 0.
- §4.4 accessible and proven: forced colours are identical across the shadow boundary (T1's forced run). `028`'s suites pass in six projects.
- §4.5 every input pinned: see Low 2. It is pinned, but not declared.
- §5: the tests were seen failing first, on the base, by me. The ledgers are regenerated, not merged by hand. The visual review was done by a third agent. The scorecard moves no row, as predicted.
- §6 never break an installed app silently: the update mends an app, and an app's page CSS loses only declarations that never won the cascade (EXECUTED in the spec review). The bullet is marked **interface change** and gives the migration. The runtime keys in `report.json` are stale for every item. `release-check --before-ci` skips that check, and the tag's `bun run cost --full` re-measures them. That is the standing process, not a defect.

## Verdict

Lands: every acceptance criterion is met on my own runs, the site's CSS is byte-identical in an in-place build, and the two Lows are write-ins that can follow in any later landing.

## Disposition

_Awaiting the author._
