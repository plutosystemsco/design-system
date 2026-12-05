# 022bg — The registry smoke test's theme allowance

- **Status:** built 2026-12-05, waiting for its change review. Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes one smoke test, `tests/smoke/registry-add.test.ts`, and adds its helper, `tests/smoke/theme-lines.ts`. No item, token, example or site page changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `004` decision 5 and `013` decision 12 (the 16 derived code lines the test allowed), `029` (the `light-dark()` pairs).
- **Found by:** [`031a`'s change review](../reviews/031a-the-index-card-redesign-pr-2026-12-05.md), "Outside this change". The roadmap's `022bg` row.

## The defect

`registry-add.test.ts` test 4 fails in both apps, so the file passes 18 of 20 on `release/0.13.0` (`5d6b335`, EXECUTED). The test says the app's `@theme inline` equals ours but for 16 derived lines, `--code-<slot>: var(--code-<slot>)`. The app now holds 60 more: `--accent: var(--accent)` and one like it for every paired role.

**The cause (EXECUTED, bisected on the test).** `029`'s first lane-T commit, `3a00980` ("one variable per colour"). Its parent passes 20 of 20; it fails 18 of 20, +60 lines. `029`'s merge, `2e39c5b`, is the first failing commit on the release branch; its first parent passes. `020` and `021` are not the cause.

**Why the CLI writes them (READ, `node_modules/shadcn-svelte/dist/index.mjs`, 1.7.1).** After writing `cssVars.theme`, the CLI walks every key of `cssVars` but `radius`. If it reads the value as a colour (it starts with `#`, `rgb`, `hsl` or `oklch`, or names a `--color-` variable, or is a bare HSL triple), it writes `--color-<key>: var(--<key>)`. Otherwise it writes `--<key>: var(--<key>)`. It skips a property the block already holds. Before `029`, a role's value was a hex, so the CLI's line was `--color-accent: var(--accent)`, which our `@theme inline` already holds: nothing new. Since `029`, a role's value is `light-dark(#…, #…)`. The CLI does not read that as a colour, so it writes the self-referencing form. The code slots (`var(--syntax-…)`) always took this path; that was the 16. The three keys still written as one hex (`caution-foreground`, `groove-light`, `elevation-shadow`) take the `--color-` path and add nothing.

**Are the lines right?** Yes: redundant, and harmless.

- **No cycle takes effect (EXECUTED).** Tailwind 4.3.3 writes each into `@layer theme { :root, :host { … } }`. A layered declaration loses to the role's unlayered `:root` declaration, which the CLI also writes. In the scratch app's built CSS, all 76 roles resolve on `:root` in Chromium, Firefox and WebKit, light and dark (`--accent` `#e9e5db` and `#2c2821`); `bg-accent` and `text-code-keyword` paint their roles.
- **No utility changes (EXECUTED).** The scratch app's `app.css`, compiled by its own Tailwind over 12,192 candidates (every class token in `src/lib/registry/` and `src/routes/`, plus 21 utility prefixes on each derived name), is byte-identical outside `@layer theme` with and without the 76 lines. None of the names is in a Tailwind theme namespace.
- **One edge (INFERRED).** A stylesheet adopted into a shadow root matches `:host` but not `:root`. There the layered self-reference would win, and a role would be invalid rather than inherited. That was already so for the 16 code slots. No item uses a shadow root. It is the CLI's output, which no change here can alter; a theme item that avoided it would have to drop `029`'s pairs from `cssVars` (lane T). Recorded, not acted on.

So the registry's theme item is right, and the test's allowance is stale.

## The fix

1. **`tests/smoke/theme-lines.ts`** (new). `derivedThemeLines(app, ours, cssVars, namespaces)` returns the derived lines (the app's `@theme inline` names that ours lacks) and every problem with them. The expected set is computed from the served item: one `--<key>` for every `cssVars` key but `radius` whose value is not a hex, less what our block holds. A problem is a line the item does not imply, an implied line that is missing, a line that is not `var(<its own name>)`, a line whose role has no unlayered `:root` declaration (a true cycle), a role that refers to itself on `:root` (a true cycle), and a line in a Tailwind theme namespace. `tailwindNamespaces()` reads the namespaces from the app's own `tailwindcss/theme.css`.
2. **Test 4** fetches the item the CLI read, from the dev server, and asserts no problem. It removes exactly the derived lines, then compares `:root`, `.dark` and `@theme inline` with ours, as before. Its comment gives the reason. The count is not pinned: a new role (as `031a`'s `sunken`) adds its line with no edit here.
3. **Test 4's second half** proves the check on the real CSS. Six mutations of the app's `app.css`, each must be refused: `--accent`'s line removed; pointed at `--ring`; `:root`'s `--accent` made `var(--accent)`; `:root`'s `--accent` removed; an extra `--ghost` line; a role `text-ghost` in Tailwind's `--text-` namespace. The file keeps 20 tests.

## The check

- `bun test ./tests/smoke/registry-add.test.ts`: 20 of 20, where the old test gives 18 of 20.
- Each of the six mutations is refused, in both apps, every run.
- The full smoke suite, `bun run test:smoke`, passes.

## Landing notes

Built in a lane-E worktree on `5d6b335` (`release/0.13.0`), macOS, Bun 1.4.4, shadcn-svelte 1.7.1, Tailwind 4.3.3.

**Failing first (EXECUTED).**

- The old test on `5d6b335`: 18 of 20; test 4 fails in both apps with +60 lines.
- The bisect: `2e39c5b^1` 20 of 20, `2e39c5b` 18 of 20; inside `029`, `4693f4c` 20 of 20, `3a00980` 18 of 20. (At `4693f4c` the dev server regenerated the uncommitted ledgers of that mid-branch commit; they were discarded.)
- The new check, proven by mutation: with `theme-lines.ts`'s "refers to itself on `:root`" branch disabled, test 4 fails in both apps, `Expected to contain: "--accent: refers to itself on :root"`, 18 of 20. Restored, 20 of 20.

**After (EXECUTED).** `registry-add.test.ts` 20 of 20: 76 derived lines (60 paired roles, 16 code slots), no problem; the six mutations refused.

**The gate (EXECUTED).** `bun run check`: 2,463 files, 0 errors, 0 warnings. `bun run lint`: clean. `bun test ./tests/unit`: 2,371 pass, 0 fail, 78 files (none timed out). `bun scripts/site/release-check.ts --before-ci`: exit 0. `bun run build`: exit 0, `git status` clean after it. `bun run test:smoke` (after the build): 151 pass, 7 fail of 158, 10 files. `registry-add.test.ts` is 20 of 20 within it. The 7 are below; the same suite on the base, before the build, gave 142 pass, 7 fail of 149 (`registry-add`'s 2 among them, `site-add` refused for want of `build/`).

**Outside this change: three more stale smoke expectations, all from `029`** (EXECUTED; none of these files is touched here).

1. `code-add.test.ts` test 9, both apps: expects `.dark .surface-ink { --background: var(--card) }`; the CLI writes `light-dark(#f3f0e8, var(--ink-ground))`, from `3a00980`.
2. `compositions-add.test.ts` test 6, both apps: the lint's allowances gain `src/lib/read-token.ts` L27, which the test does not list; `read-token` changed in `24223ff` ("readToken resolved").
3. `site-add.test.ts`, three tests: the install guide now shows eight blocks, `029` decision 8's `lightningcss` install and `vite.config.ts` (`81c56ff`); the test expects six, and runs every block as a shell command, so `import { Features } …` fails in `sh` and both kits' adds fail.

Each is the same kind of fault as this one: `029` moved what the CLI or the site writes, and a smoke test still holds the old figure. Each needs its own small change in lane E (whether the new output is right, then the test), and every "smoke all pass" criterion waits on them too.

**The probes** (EXECUTED; the session scratchpad's `probe/`, not kept): `probe.ts` adds `four-dot` into a kit3 copy against `vite dev`; `compile.ts` compiles its `app.css` with and without the self-referencing lines; `browser.ts` reads the built CSS in three engines.

**The scorecard:** no row moves (a test change).
