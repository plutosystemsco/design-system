# 022bg — The registry smoke test's theme allowance

- **Status:** built 2026-12-05; change review: lands with fixes, the fixes applied (Landing notes, "The review"). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes one smoke test, `tests/smoke/registry-add.test.ts`, and adds its helper, `tests/smoke/theme-lines.ts`. No item, token, example or site page changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `004` decision 5 and `013` decision 12 (the 16 derived code lines the test allowed), `029` (the `light-dark()` pairs).
- **Found by:** [`031a`'s change review](../reviews/031a-the-index-card-redesign-pr-2026-12-05.md), "Outside this change". The roadmap's `022bg` row.

## The defect

`registry-add.test.ts` test 4 fails in both apps, so the file passes 18 of 20 on `release/0.13.0` (`5d6b335`, EXECUTED). The test says the app's `@theme inline` equals ours but for 16 derived lines, `--code-<slot>: var(--code-<slot>)`. The app now holds 60 more: `--accent: var(--accent)` and one like it for every paired role.

**The cause (EXECUTED, bisected on the test).** `029`'s first lane-T commit, `3a00980` ("one variable per colour"). Its parent passes 20 of 20; it fails 18 of 20, +60 lines. `029`'s merge, `2e39c5b`, is the first failing commit on the release branch; its first parent passes. `020` and `021` are not the cause.

**Why the CLI writes them (READ, `node_modules/shadcn-svelte/dist/index.mjs`, 1.7.1, `vs()`, `bs()`, `xs()`).** After writing `cssVars.theme`, the CLI walks every key of every `cssVars` group (`theme`, `light`, `dark`) but `radius`, taking the value of the first group that holds the key. If it reads the value as a colour (it starts with `#`, `rgb`, `hsl` or `oklch`, or names a `--color-` variable, or is a bare HSL triple), it writes `--color-<key>: var(--<key>)`. Otherwise it writes `--<key>: var(--<key>)`. It skips a property the block already holds. Before `029`, a role's value was a hex, so the CLI's line was `--color-accent: var(--accent)`, which our `@theme inline` already holds: nothing new. Since `029`, a role's value is `light-dark(#…, #…)`. The CLI does not read that as a colour, so it writes the self-referencing form. The code slots (`var(--syntax-…)`) always took this path; that was the 16. The three keys still written as one hex (`caution-foreground`, `groove-light`, `elevation-shadow`) take the `--color-` path and add nothing.

**Are the lines right?** In a document, yes: redundant, and without effect. In a shadow root, no (the third point).

- **No cycle takes effect (EXECUTED).** Tailwind 4.3.3 writes each into `@layer theme { :root, :host { … } }`. A layered declaration loses to the role's unlayered `:root` declaration, which the CLI also writes. In the scratch app's built CSS, all 76 roles resolve on `:root` in Chromium, Firefox and WebKit, light and dark (`--accent` `#e9e5db` and `#2c2821`); `bg-accent` and `text-code-keyword` paint their roles.
- **No utility changes (EXECUTED).** The scratch app's `app.css`, compiled by its own Tailwind over 12,192 candidates (every class token in `src/lib/registry/` and `src/routes/`, plus 21 utility prefixes on each derived name), is byte-identical outside `@layer theme` with and without the 76 lines. Tailwind's own class list (27,732 classes) gains none from them.
- **Not harmless in a shadow root (EXECUTED by the change review, three engines).** A shadow root that loads the app's stylesheet matches `:host` but not `:root`. There the layered self-reference wins, so every derived role is invalid on every element inside it, and `bg-accent` paints transparent. Before `029` only the 16 code slots broke this way; since `3a00980` all 76 do. The cause is the theme item's output, not this test. The design lead queued the fix as **`029d`** (lane T, before the 0.13.0 tag): the theme item changes so the roles work in a shadow root too.

So in a document the test's allowance is stale, and that is this change. The shadow root is `029d`'s. The new check follows whatever the item makes the CLI write, so `029d` needs no edit here.

## The fix

1. **`tests/smoke/theme-lines.ts`** (new).
   - `cliLines(cssVars)` mirrors the CLI's rule above, its colour test (`bs()`, `xs()`) and its `sidebar-background` rename included.
   - `derivedThemeLines(app, ours, cssVars)` returns the derived lines (the app's `@theme inline` names that ours lacks) and every problem with them. The expected lines are `cliLines()` of the served item, less what our block holds. A problem is: a line the item does not imply; an implied line that is missing; a line whose value is not the CLI's; a self-referencing line whose role has no unlayered `:root` declaration (a true cycle); and one whose declaration on `:root` or `.dark` leads back to itself through `var()`, directly or not, fallbacks included (a true cycle).
   - `classesGained(appDir, css, derived)` loads Tailwind's own class list (`__unstable__loadDesignSystem().getClassList()`, from the app's own `@tailwindcss/node`, 4.3.3) with and without the derived lines, and returns the classes they add. It must return none.
2. **Test 4** fetches the item the CLI read, from the dev server. It asserts no problem and no class gained. It removes exactly the derived lines, then compares `:root`, `.dark` and `@theme inline` with ours, as before. Its comment gives the reason. The count is not pinned: a new role (as `031a`'s `sunken`) adds its line with no edit here.
3. **Test 4's second half** proves the check on the real CSS. Mutations of the app's `app.css`, each refused:
   - `--accent`'s line removed (missing); pointed at `--ring` (not the CLI's value); an extra `--ghost` line (not implied);
   - `:root`'s `--accent` made `var(--accent)` (a direct cycle); made `var(--ring, #000)` with `--ring: var(--accent)` (an indirect cycle, through a fallback); removed (no unlayered declaration);
   - eleven roles named like a Tailwind theme key, each with a right-formed line: `text-ghost`, `fill-ghost`, `stroke-ghost`, `opacity-ghost`, `size-ghost`, `ring-color-ghost`, `border-color-ghost`, `background-color-ghost`, `accent-color-ghost`, `gap-ghost`, `z-index-ghost`. Each gains Tailwind classes; `border-color-ghost` gains `border-ghost`.

   The file keeps 20 tests.

## The check

- `bun test ./tests/smoke/registry-add.test.ts`: 20 of 20, where the old test gives 18 of 20.
- Each mutation is refused, in both apps, every run.
- The full smoke suite, `bun run test:smoke`: `registry-add.test.ts` 20 of 20 within it. Its other failures (7, in `code-add`, `compositions-add` and `site-add`) fail on the base too, and are `022bi`'s.

## Landing notes

Built in a lane-E worktree on `5d6b335` (`release/0.13.0`), then rebased onto `574b0ca` for the review's fixes. macOS, Bun 1.4.4, shadcn-svelte 1.7.1, Tailwind 4.3.3.

**Failing first (EXECUTED).**

- The old test on `5d6b335`: 18 of 20; test 4 fails in both apps with +60 lines.
- The bisect: `2e39c5b^1` 20 of 20, `2e39c5b` 18 of 20; inside `029`, `4693f4c` 20 of 20, `3a00980` 18 of 20. (At `4693f4c` the dev server regenerated the uncommitted ledgers of that mid-branch commit; they were discarded.)
- The first helper, proven by mutation: with its "refers to itself on `:root`" branch disabled, test 4 fails in both apps, 18 of 20. Restored, 20 of 20.
- The review's names, on the first helper (its namespace check read `theme.css`'s first segments): with the eleven ghost roles in test 4, it fails in both apps at `fill-ghost`, `Received: ""`, 18 of 20; only `text-ghost` was refused.
- The new helper, proven by mutation: with the `var()` chain cut to one step, test 4 fails in both apps, `Expected to contain: "--accent: a true cycle on :root (--accent → --ring → --accent)"`. With `classesGained()` made to return nothing, it fails in both apps, `Expected: not []`. Restored, 20 of 20.

**After (EXECUTED).** `registry-add.test.ts` 20 of 20: 76 derived lines (60 paired roles, 16 code slots), no problem, no class gained; every mutation refused.

**The gate (EXECUTED).** On `5d6b335`: `bun run check` 2,463 files, 0 errors, 0 warnings; `bun run lint` clean; `bun test ./tests/unit` 2,371 pass, 0 fail, 78 files (none timed out); `bun scripts/site/release-check.ts --before-ci` exit 0; `bun run build` exit 0, `git status` clean after it; `bun run test:smoke` (after the build) 151 pass, 7 fail of 158, 10 files, `registry-add.test.ts` 20 of 20 within it. The same suite on the base, before the build, gave 142 pass, 7 fail of 149 (`registry-add`'s 2 among them, `site-add` refused for want of `build/`).

After the review's fixes, on `574b0ca`: `bun run check` 2,463 files, 0 errors, 0 warnings; `bun run lint` clean; `bun test ./tests/unit` 2,371 pass, 0 fail, 78 files (none timed out); `bun scripts/site/release-check.ts --before-ci` exit 0; `bun run build` exit 0, `git status` clean after it; `bun run test:smoke` 151 pass, 7 fail of 158, 10 files, 434 s. `registry-add.test.ts` is 20 of 20 within it, and the 7 are the same 7, `022bi`'s (below).

**Outside this change: three more stale smoke expectations, all from `029`** (EXECUTED; none of these files is touched here).

1. `code-add.test.ts` test 9, both apps: expects `.dark .surface-ink { --background: var(--card) }`; the CLI writes `light-dark(#f3f0e8, var(--ink-ground))`, from `3a00980`.
2. `compositions-add.test.ts` test 6, both apps: the lint's allowances gain `src/lib/read-token.ts` L27, which the test does not list; `read-token` changed in `24223ff` ("readToken resolved").
3. `site-add.test.ts`, three tests: the install guide now shows eight blocks, `029` decision 8's `lightningcss` install and `vite.config.ts` (`81c56ff`); the test expects six, and runs every block as a shell command, so `import { Features } …` fails in `sh` and both kits' adds fail.

Each is the same kind of fault as this one: `029` moved what the CLI or the site writes, and a smoke test still holds the old figure. The design lead queued them as `022bi`. `code-add` test 9 still pins its 16 `--code-` lines (`:484-489`); `022bi` takes its derived lines from this change's `derivedThemeLines()` too (the review's Low 6).

**The probes** (EXECUTED; the session scratchpad's `probe/`, not kept): `probe.ts` adds `four-dot` into a kit3 copy against `vite dev`; `compile.ts` compiles its `app.css` with and without the self-referencing lines; `browser.ts` reads the built CSS in three engines.

**The scorecard:** no row moves (a test change).

**The review** ([`../reviews/022bg-the-registry-smoke-tests-theme-allowance-pr-2026-12-05.md`](../reviews/022bg-the-registry-smoke-tests-theme-allowance-pr-2026-12-05.md)): lands with fixes, 2 Medium, 4 Low. The design lead's rulings, applied:

- **Medium 1, the shadow root.** "Harmless" is qualified here and in both comments. The fix is `029d`, lane T, before the tag; no owner question.
- **Medium 2, the namespaces.** `tailwindNamespaces()` is gone; `classesGained()` compares Tailwind's own class list, and the eleven ghost roles are refused (seen failing on the first helper first).
- **Low 3:** `cliLines()` mirrors the CLI's colour test, its walk of every group and its first-group value.
- **Low 4:** the cycle check follows the `var()` chain, on `:root` and on `.dark`, fallbacks included, and says so.
- **Low 5:** "The check" restates the smoke suite: `registry-add` 20 of 20; the 7 others are `022bi`'s.
- **Low 6:** `022bi` reuses the helper in `code-add` test 9 (above).
