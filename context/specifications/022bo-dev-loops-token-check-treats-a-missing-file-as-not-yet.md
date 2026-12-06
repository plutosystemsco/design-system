# 022bo — dev-loop's token check treats a missing file as not yet

- **Status:** built 2026-12-06; awaiting its change review. Lane E (smoke).
- **Date:** 2026-12-06
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes the smoke suite's `until()` helper (`tests/smoke/process.ts`) and `tests/smoke/dev-loop.test.ts`, and adds one unit test file. No item, token, page or package changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022bi`, whose build found it.
- **Found by:** `022bi`'s first full smoke run (2026-12-05), and a smoke run at load 155 (2026-12-06). The roadmap's `022bo` row.

Terms. _Load_ is the machine's load average: how many processes want a core, on average. This machine has 10 cores. _`until()`_ is the smoke suite's poll: it runs a check every 100 ms, and returns true when the check does, or false at its bound.

## The defect

`dev-loop.test.ts` "a token change rewrites src/app.css and kuiper-theme.json within 10 s" fails two ways under heavy load. It passes alone.

1. **ENOENT.** Its check reads `static/r/styles/maia/kuiper-theme.json`. The registry build replaces that folder: it removes it, then renames the new one into its place (`scripts/build-registry.ts`, `rmSync(latest)` then `renameSync(fresh, latest)`). A read between the two throws ENOENT, and `until()` lets the throw out, so the test fails on a rebuild that was on its way (`022bi`'s landing notes).
2. **The bound runs out.** At load 155 the rebuild took longer than the 10 s watch (2026-12-06, the design lead's run).

The first test in the file, "touching registry.json rewrites index.json within 10 s", has the same exposure. Its check `stat`s `index.json` in the same folder, and its rebuild is the same registry build.

## The fix

1. **A missing file is "not yet".** `until()` runs the check inside a `try`. A throw whose `code` is `ENOENT` counts as false, and the poll goes on. Any other throw propagates, as before. The last look at the bound is treated the same way, so a file that never comes back gives false, and the test fails with `Expected: true, Received: false`.
2. **The watch's bound is 30 s, in both tests.** One constant, `WATCH_MS`, for each `until()` in the file. Each test's own time limit grows with it (35 s and 65 s). The names say "within 30 s".

**Why longer, and what it costs.**

- *What the test proves.* That the dev loop's watcher sees a change and rebuilds what it should: `001` decision 23 and criterion 20, and `021`'s smoke line. It is a liveness check (the rebuild arrives), not a speed budget. No specification measured the 10 s; it was a generous figure on a quiet machine.
- *What the figures say* (EXECUTED, below). At load 100 to 125 on 10 cores, `index.json` arrived in 4.3 to 6.3 s, and the theme in 1.8 to 5.5 s. That is up to 63% of the old bound, at a lower load than the one that broke it. 30 s is about five times the slowest seen.
- *What it costs.* On a pass, nothing: each wait returns as soon as its change is seen. On a real failure (the watcher broken), the test waits 30 s instead of 10 before it fails, so a broken dev loop costs up to 40 s more in that run. And the test no longer catches a dev loop that slows from about 2 s to between 10 and 30 s. A speed budget for the dev loop, if wanted, belongs to a bench on a quiet machine, not to a smoke test on a loaded one.
- *What it does not do.* It does not let the test pass on a change that never arrives. Each check still asks for the change itself: a newer `index.json`; `app.css` changed and holding `250ms`; the theme changed and holding `250ms`.

This changes `001` criterion 20's and `021`'s figure, "within 10 s", to 30 s. Those specifications are records; their rule now reads with this bound.

## The check

1. **Seen failing first.** A unit test, `tests/unit/smoke-until.test.ts`, replaces a file the way the registry build does: it removes the folder, then renames a staged folder into its place after a gap. Its first case reads inside the gap, so the read throws ENOENT. With the old `until()`, the ENOENT escapes and the test fails. With the new one, it waits and sees the new file.
2. **It cannot pass on a change that never arrives.** The unit test's other cases: a file that never comes back is false at the bound; a file rewritten without the change is false at the bound; any other error (EISDIR, a thrown `Error`) still throws. And in `dev-loop.test.ts`, a mutation that asks for a value the rebuild never writes fails at the bound.
3. **The smoke file passes** alone, and in the full smoke suite after `bun run build`.

## Landing notes

Built in a lane-E worktree on `6585883` (`release/0.13.0`). macOS (Darwin 25.5.0), 10 cores, Bun 1.4.4. The machine was under heavy load throughout (load average 69 to 140).

**Failing first (EXECUTED).** `bun test ./tests/unit/smoke-until.test.ts` with the old `until()`: **1 pass, 3 fail** of 4. Each of the 3 is `ENOENT: no such file or directory, open '…/maia/kuiper-theme.json'`, thrown from the check at `tests/smoke/process.ts:124` (the old `if (check())`) and out of `until()`. The one that passed is "any other error still throws", which holds before and after. With the new `until()`: **4 pass, 0 fail**.

**Mutation (EXECUTED).** `until()` with every throw taken as false (not ENOENT alone): the unit test fails 1 of 4, "any other error is the check's own, and still throws" (EISDIR swallowed). Restored.

**The bound (EXECUTED).** `dev-loop.test.ts` run three times alone, with temporary timing lines, at load 96 to 117: `index.json` 4,290, 5,855 and 6,274 ms; `app.css` 3,584, 1,017 and 819 ms; `kuiper-theme.json` 5,521, 2,349 and 1,848 ms (from the token write). The timing lines were then removed.

**After (EXECUTED).** `dev-loop.test.ts` alone, twice, at load 124 to 127: 2 pass, 0 fail each time. Mutation: the theme's check asks for `260ms`, which the rebuild never writes. The token test fails at the bound, `Expected: true, Received: false`, after 32.1 s; the other test passes. Restored.

**The gate:** run once, on `022bp`'s commit, which follows this one in the same worktree; its figures are in `022bp`'s landing notes. The full smoke suite there: 170 pass, 0 fail of 170, `dev-loop.test.ts` included.

**The scorecard:** no row moves (a test change).

**The change review** ([`../reviews/022bo-022bp-pr-2026-12-06.md`](../reviews/022bo-022bp-pr-2026-12-06.md)): lands, no High or Medium. Applied at landing by the design lead: Low 1, the `app.css` wait asks for the new value, so a half-written file cannot end it; Low 2, each wait names its file when it fails. Low 3: the 10 s bound also stands in `001`'s test plan and the toolchain memo, and its misses are on record in `022` (10.05 s, 10.1 s, 9.3 s) and `027` (two load failures), the strongest evidence for 30 s; those earlier records stay as written, as the practice is.

