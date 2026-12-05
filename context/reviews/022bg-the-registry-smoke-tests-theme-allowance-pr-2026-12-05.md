# Review of 022bg — the registry smoke test's theme allowance

- **Date:** 2026-12-05
- **Status:** in review; lands with fixes (2 Medium, 4 Low).
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `eb33b3c` on `5d6b335` (branch `worktree-agent-a55f0beed167576ce`): the specification, `tests/smoke/registry-add.test.ts` and the new `tests/smoke/theme-lines.ts`. `git diff --stat 5d6b335 eb33b3c` lists those three files and nothing else.
  - I read shadcn-svelte 1.7.1's theme updater (`node_modules/shadcn-svelte/dist/index.mjs`, `vs()`, `bs()`, `xs()`, `ps()`), Tailwind 4.3.3's `theme.css` and the theme keys its `dist/` reads, and the served `kuiper-theme` item.
- **Re-ran:** macOS, Bun 1.4.4, Playwright 1.64.1, on `eb33b3c`. The machine was shared with my own probes, so the unit suite ran under load.
  - `bun run check` → 2,463 files, 0 errors, 0 warnings, exit 0.
  - `bun run lint` → all files use Prettier's style, exit 0.
  - `bun test ./tests/unit` → **2,367 pass, 4 fail**, 78 files, exit 1. All 4 are `thumbnails.test.ts` timing out at 5 s ("018 review: the photographed page is in the hash"). Re-run alone with `--timeout 30000` → 10 of 10, exit 0. So the suite holds: 2,371 pass. This change touches no file that test reads.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, its CI-only checks skipped as usual.
  - `bun run build` → exit 0; `git status` clean after it.
  - `bun run test:smoke` (after the build) → **151 pass, 7 fail** of 158, 10 files, 401.8 s, exit 1. `registry-add.test.ts` has no failure: 20 of 20. The 7 are exactly the builder's: `code-add` test 9 in app A and app B (`.dark .surface-ink`'s `--background` is `light-dark(#f3f0e8, var(--ink-ground))`, not `var(--card)`); `compositions-add` test 6 in both apps (the lint's allowances); `site-add`'s three (the page shows six blocks; the kit3 and kit2 adds).
  - **The bisect, on the old test** (each commit exported with `git archive`, the worktree's `node_modules` cloned in): `4693f4c` → 20 pass, 0 fail, exit 0. `3a00980` → 18 pass, 2 fail, exit 1: test 4 in app A and app B, each `+ Received + 60`. `3a00980`'s parent is `4693f4c`. The bisect is right.
  - **The base**, `5d6b335` exported the same way: `code-add`, `compositions-add` and `registry-add` together → 60 pass, 6 fail, exit 1: the same four `code-add` and `compositions-add` failures, and `registry-add` test 4 in both apps. Then `bun run build` (exit 0) and `site-add.test.ts` → 7 pass, 3 fail, exit 1: the same three. So the 7 fail on the base too, and none comes from this change.

## Acceptance criteria against evidence

The specification is a small change. Its three checks:

1. `registry-add.test.ts` 20 of 20, where the old test gives 18 of 20 — met. EXECUTED: 20 of 20 within the full suite on `eb33b3c`; the old test 18 of 20 on `5d6b335` and on `3a00980`.
2. Each of the six mutations is refused, in both apps, every run — met. EXECUTED: they run inside test 4, which passes in both apps. READ: each asserts the problem's exact text, so a mutation the helper did not refuse would fail the test.
3. The full smoke suite passes — not met as written. EXECUTED: 7 fail, all outside this change and all failing on the base (finding 5, and "Outside this change").

The claims the specification rests on:

- **The CLI's rule** — right. READ: `vs(e, t)` is called with the whole of `cssVars`. For each key but `radius` it writes `--color-<key>` when `bs()` or `xs()` reads the value as a colour, else `--<key>`, and skips a property the block holds. Two details the specification leaves out: the walk covers `cssVars.theme`'s keys too, and the value it tests is the first group's that holds the key (`theme`, then `light`, then `dark`). Neither changes today's output (finding 3).
- **The lines take no effect in a document (EXECUTED, three engines).** I added `four-dot` into a kit3 copy against `eb33b3c`'s `vite dev`, built it, and read the built CSS in Chromium, Firefox and WebKit. Tailwind writes all 76 lines into `@layer theme { :root, :host { … } }`. On `:root`, all 76 roles resolve. `bg-accent` paints `rgb(233, 229, 219)` in light and `rgb(44, 40, 33)` under `html.dark` and under `html[data-scheme="dark"]`. A `data-scheme="dark"` scope in a light page paints the dark accent, and a `data-scheme="light"` scope in a dark page paints the light one. That held in all three engines, once the app was built as the install guide says (the `lightningcss` step; see "Outside this change").
- **No utility changes** — right for today's 76. EXECUTED: Tailwind's own class list (`__unstable__loadDesignSystem(...).getClassList()`) gains 0 of 3,487 classes from the 76 lines.
- **The shadow-root edge** — real, and wider than written. EXECUTED (finding 1).
- **The count is not pinned** — right. READ: test 4 asserts `toContain("--accent")` and `toContain("--code-keyword")`, and derives the rest from the item. A new paired role such as `031a`'s `sunken` adds its line to the item, to `src/app.css` and to the expected set together, so it needs no edit here. INFERRED from the code; `031a` is not on this branch.
- **It cannot pass a wrong theme** — right. READ: the expected set comes from the item the CLI read, but `:root`, `.dark` and the rest of `@theme inline` are still compared with this repository's `src/app.css`. A wrong value, a missing role or an extra role shows there. The derived allowance removes only names that `src/app.css`'s `@theme inline` lacks, and each of them is checked. Two of the checks are narrower than their comments say (findings 2 and 4).
- **A small change** — fits. It changes one smoke test and adds its helper. No item, token, dependency, interface or page changes. Its failing check was seen first (the old test, 18 of 20). The new helper was written after, and was proven by mutation (one branch disabled, 18 of 20), as `context/README.md` step 4 allows.

## Findings, most severe first

1. **Medium — the lines are not harmless in a shadow root, and the edge needs its own row** (`context/specifications/022bg-the-registry-smoke-tests-theme-allowance.md`, "One edge"; `tests/smoke/theme-lines.ts:14-19`; `tests/smoke/registry-add.test.ts:182-189`). The specification calls the lines "redundant, and harmless", and records the shadow root as an INFERRED edge, "not acted on".
   Failure (EXECUTED, Chromium, Firefox and WebKit): a page loads the app's built CSS, and a shadow root adopts the same stylesheet (`<link rel=stylesheet>` inside it). Then `:host` matches the layered `--accent: var(--accent)`, `:root` matches nothing in the shadow tree, and the self-reference wins. All 76 roles are invalid on every element in the shadow root, and `bg-accent` paints `rgba(0, 0, 0, 0)`. With the 76 lines taken out of the same CSS, the roles inherit from the document and `bg-accent` paints `rgb(233, 229, 219)`. Before `029`, only the 16 code slots broke this way; since `3a00980`, every paired role does. So an app that used this pattern on 0.12 breaks on 0.13.0, and constitution §6 says never to break an installed app silently.
   Judgment: leaving it out of this change is right. The change is test-only, and the cause is the theme item's output (lane T). Leaving it only in a small change's landing notes is not right: nothing then tracks it to the 0.13.0 tag.
   Fix: (a) in the specification and in both comments, say "harmless in a document; in a shadow root that adopts the stylesheet, every derived role is invalid (EXECUTED by the review)". (b) Add a lane-T row to `roadmap.md` §2, with this probe as its evidence, settled before 0.13.0 is tagged. It needs a question with options, recommended first: 1. fix it in the theme item, so an adopted stylesheet works (for example, an unlayered `:host` declaration of each role beside `:root`), if a shadow root is a supported place for the system; 2. state in the install guide and the 0.13.0 upgrade notes that the stylesheet is not supported inside a shadow root.

2. **Medium — the namespace check misses most of Tailwind's theme keys** (`tests/smoke/theme-lines.ts:37-42`, `:78-80`). `tailwindNamespaces()` reads the first segment of each variable in `tailwindcss/theme.css`: 17 names (`animate aspect blur breakpoint color container default drop ease font inset leading perspective radius shadow spacing text tracking`). Tailwind 4.3.3's utilities also read keys that `theme.css` gives no default: `--fill`, `--stroke`, `--opacity`, `--size`, `--gap`, `--z-index`, `--ring-color`, `--border-color`, `--background-color`, `--accent-color` and about 50 more. The test's comment says "none is a Tailwind namespace", so it claims a guarantee it does not check.
   Failure (EXECUTED): for each of `fill-ghost`, `stroke-ghost`, `opacity-ghost`, `size-ghost`, `ring-color-ghost`, `border-color-ghost`, `background-color-ghost`, `accent-color-ghost`, `gap-ghost` and `z-index-ghost` as a paired role, `derivedThemeLines` reports no problem. Yet Tailwind's compile makes a new utility from the line (`fill-ghost`, `ring-ghost`, `border-ghost`, `bg-ghost`, …). Only `text-ghost` is refused.
   Fix: compare Tailwind's own class list with and without the derived lines, rather than guess the namespaces. For example, `getClassList()` from `tailwindcss`'s `__unstable__loadDesignSystem`, which `bun.lock` pins at 4.3.3. It gains 0 classes for today's 76 lines, and it catches all 11 probes above. The fallback is the builder's own probe method: compile over the candidates, compare outside `@layer theme`. Add a seventh mutation, a `border-color-ghost` role, that must be refused.

3. **Low — the helper's colour rule is simpler than its comment** (`tests/smoke/theme-lines.ts:5-8`, `:59-63`). The comment gives the CLI's test (`#`, `rgb`, `hsl`, `oklch`, a `--color-` name). The code tests only a leading `#`. It also ignores `cssVars.theme`'s keys, which the CLI walks too, and it prefers `light`'s value where the CLI takes the first group's. Each difference fails closed: a mismatch shows as "missing" or "not implied". Today no key's light and dark values differ in being hex (EXECUTED), so nothing passes wrongly.
   Fix: mirror the CLI (`/^(#|rgb|hsl|oklch)/.test(v) || v.includes("--color-")`, plus the bare HSL triple), or say in the comment that the rule is a fail-closed simplification and that `theme` keys are left to "not implied".

4. **Low — the cycle check sees only a direct self-reference** (`tests/smoke/theme-lines.ts:74-77`). `declared.includes(\`var(${name})\`)` misses `--a: var(--b); --b: var(--a)` and `var(--a, …)` written with a fallback. `:root` must equal `src/app.css`, so this checks this repository's theme, not the CLI.
   Fix: follow the `var()` chain through `root` and refuse a name that returns to itself. Or word the comment and the problem text "refers to itself directly".

5. **Low — the third check is not met as written** (the specification, "The check", third bullet). It says the full smoke suite passes. It does not: 7 fail, all from `029` and queued as `022bi`.
   Fix text: "The full smoke suite, `bun run test:smoke`: `registry-add.test.ts` 20 of 20 within it. Its other failures (7, in `code-add`, `compositions-add` and `site-add`) fail on the base too, and are `022bi`'s."

6. **Low — `code-add` still pins the 16** (`tests/smoke/code-add.test.ts:484-489`, not in this diff). Test 9 filters `@theme inline` by `--code-` and expects 16. It passes that part today, but it is the same kind of fixed allowance this change retires. Fix: when `022bi` mends test 9's `.dark .surface-ink` line, have it take its derived lines from `derivedThemeLines` too.

## Constitution checks

- §4.1 source, not a package: no installed file changes. Met.
- §4.3 tokens are the one source: no token, colour or size changes. Met.
- §4.4 accessible, and proven: no item changes. The three-engine probe above is review evidence, not the change's. Not affected.
- §4.5 and §4.6, pinned and named: no new dependency. The helper uses `tests/helpers/css.ts` and the app's own `tailwindcss`. Met.
- §5 small change: one test and its helper. The failing check was seen first, and the new helper was proven by mutation. Met.
- §6 never break an installed app silently: this change breaks nothing. Finding 1 records that `029` did, for a shadow root that adopts the stylesheet, and asks for the row that tracks it.

## Outside this change

- **The smoke apps are not built as the install guide says.** The kit3 and kit2 fixtures' `vite.config.ts` lacks `029` decision 8's step, `css: { lightningcss: { exclude: Features.LightDark } }`. Their production build lowers `light-dark()` to `--lightningcss-light`/`--lightningcss-dark` fallbacks, which resolve once, on `:root`. EXECUTED, in all three engines: in that build, a `data-scheme="dark"` scope in a light page paints the light accent, `rgb(233, 229, 219)`, and a light scope in a dark page paints the dark one. With the guide's line added, both scopes flip. So no smoke test proves scoped schemes in an installed app's build. This belongs with `022bi`'s `site-add` work, or a row of its own: the fixtures should follow the guide.
- **The scorecard:** no row moves (a test change). I agree.

## Verdict

Lands with fixes: finding 1, Medium (say where the lines are not harmless, and open a lane-T row for the shadow root before the tag) and finding 2, Medium (check Tailwind's namespaces from Tailwind's own class list) stand; the four Lows are write-ins.

## Disposition

_Waiting for the author._
