# 022az — 028's changelog test reads classes, not comments

- **Status:** landed 2026-12-05, after its change review (lands). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes how `028`'s tests find the items `028` changed (`tests/e2e/forced/cases.ts`), and adds a unit test. No item changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `028` (its criterion 14 and test 6).
- **Found by:** [`029`'s change review](../reviews/029-scoped-schemes-pr-2026-12-05.md), re-check R3 (Low). The roadmap's `022az` row.

## The defect

`CHANGED_ITEMS` (`tests/e2e/forced/cases.ts`) is the set of items `028` changed. `028`'s changelog test (`tests/unit/registry.test.ts`, "028: the changelog") wants one bullet for each, and test 6's second check runs on each. It counts any item whose source text holds `forced-colors:`, comments included. So prose can make an item count. It did: `029`'s new doc comment on `readToken` held `matchMedia("(forced-colors: active)")`, and `read-token` was miscounted until the comment was reworded (READ, the review's re-check).

## The fix

`namesForcedColours(source)`, in `cases.ts`, and `CHANGED_ITEMS` uses it.

1. Comments go first: `/* … */`, `//` to the line's end (not after a colon, as in a URL, or a quote), and `<!-- … -->` in Svelte markup.
2. Then it looks for the Tailwind variant where a class starts: after a space, a quote, a backtick, or another variant's colon (`dark:forced-colors:…`), and followed by its utility. So `(forced-colors: active)`, the media query, does not count, in a comment or in code.

Every item on today's tree draws with the variant in a class string (READ, every `forced-colors:` in `src/lib/registry/`), so the set does not change.

## The check

- `tests/unit/registry.test.ts`, "028: the changelog", a new test: five class-string forms count (a plain string, a `class` attribute, a template literal with `**:`, a stacked `dark:` variant, single quotes); seven do not (a doc comment naming the media query, the `readToken` case; a `//` comment naming a class; a `/* */` comment; an HTML comment; `matchMedia` in code; a CSS `@media` rule; a URL).
- `CHANGED_ITEMS` on today's tree, before and after: the same 27 items.

## Landing notes

Built in a lane-E worktree on `022ay`, macOS, Bun 1.4.4, Playwright 1.64.1.

**Failing first (EXECUTED).** The test written first, with today's rule extracted as `namesForcedColours` (`source.includes("forced-colors:")`): it failed on the first comment fixture (`Expected: false, Received: true`), 1 of the 4 tests in "028". After: 4 of 4. `CHANGED_ITEMS` before and after: 27 items, the same list, byte for byte.

**The gate, on the four changes (`022at`, `022av`, `022ay`, `022az`), EXECUTED.** The machine was shared with other agents (load average 20 to 26).

- `bun run check`: 2461 files, 0 errors, 0 warnings.
- `bun run lint`: all files use Prettier's style.
- `bun test ./tests/unit`: 2328 pass, 4 fail, 78 files, 143.5 s. Three failures are `thumbnails.test.ts` timing out at 5 s; one is `highlight-session.test.ts`'s streaming budget (5.53 ms against 5, best of 15 under that load). Neither file is touched here. Each re-run alone with `--timeout 30000`: `thumbnails.test.ts` 10 of 10; `highlight-session.test.ts` 10 of 10 (best p95 2.85 ms). So the suite holds: 2332 pass.
- `bun scripts/site/release-check.ts --before-ci`: exit 0, its four CI-only checks skipped as usual.
- `SR_DRY=1 bun run test:sr` on a prebuilt site: Chromium 87 of 87 (1.3 min), WebKit 87 of 87 (1.5 min). No `[sr:record]` line.
- Under Node, `bunx playwright test --config playwright.sr.config.ts --list`: "Total: 261 tests in 32 files", exit 0; with `MUTATE=true`, the same, exit 0 (it failed before `022ay`).
- The pattern recording, `SR_RECORD=all SR_RECORD_SOURCE=pattern SR_DRY=1`, WebKit: 87 of 87 (1.9 min). 87 clips and 87 `recording.json`s, 13 MB, each kept as `all`; every first frame read, every stop by `q`, no note written, all 188 windows starting after their clip's first frame. No `recording degraded` or `stops for this shard` line; no pid file left in `test-results/.sr-record/pids/`, no `shard.json` (a local breaker is the worker's, `022av` R5), and no ffmpeg left running.

**What the next push run must show.** Nothing in the speech jobs: this test runs in `checks`. There, "028: the changelog" passes with the same 27 items.

**The scorecard:** no row moves (test and harness changes). `bun scripts/bench/kuiper.ts` on this tree reads 94 specifications (90 before these four) and 109 reviews in its governance counts (corrected by `022ba`, from its change review's finding 6: the notes first gave the base's 90); the change review cites the movement once these four land.

**The change review** ([`../reviews/022at-022av-022ay-022az-pr-2026-12-05.md`](../reviews/022at-022av-022ay-022az-pr-2026-12-05.md)): lands. Its Lows for this change go to `022ba`.
