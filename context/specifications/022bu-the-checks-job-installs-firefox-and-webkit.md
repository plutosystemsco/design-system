# 022bu — The checks job installs Firefox and WebKit

- **Status:** built 2026-12-06, awaiting its change review. Lane E.
- **Date:** 2026-12-06
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: no interface change, no token, no dependency). It changes the `checks` job's two browser steps in `.github/workflows/matrix.yml`, and adds unit cases to `tests/unit/workflow.test.ts`. No item, smoke test, other job or site page changes.
- **Depends on:** [`022i`](./022i-the-matrix-workflows-two-missing-steps.md) (the `checks` job runs the smoke suite on the built site), [`029d`](./029d-the-roles-work-inside-a-shadow-root.md) and [`022bg`](./022bg-the-registry-smoke-tests-theme-allowance.md) (the shadow-root test in three engines), [`022bi`](./022bi-the-smoke-suites-three-stale-expectations-from-029.md) (its scope test).
- **Found by:** push runs 47602820289 and 47675993018 (2026-12-06). The roadmap's `022bu` row.

Terms. The _smoke suite_ is `bun run test:smoke`, the tests under `tests/smoke/`. An _engine_ is one of Playwright's three browsers: Chromium, Firefox, WebKit.

## The defect

The `checks` job's smoke step fails six tests, in about 2 ms each (EXECUTED: run 47675993018, job 146166086391, "164 pass, 6 fail"). They are `tests/smoke/theme-shadow-root.test.ts`'s Firefox and WebKit cases: light, dark, and `022bi`'s scope test, in each engine. Each fails at launch: "Executable doesn't exist at /home/runner/.cache/ms-playwright/firefox-1555/firefox/firefox", and for WebKit, "…/webkit-2370/pw_run.sh".

The job installs only Chromium (`bun --bun playwright install --with-deps chromium`). That was enough until `029d` made the shadow-root test read three engines. The `browsers` jobs install each engine, but on their own runners.

A second fault waits behind the first. The job caches `~/.cache/ms-playwright` under `playwright-<bun.lock hash>-chromium`, the key the `perf` job and the Chromium `browsers` jobs save. That key hits (EXECUTED: the same job's log, "Cache hit for: playwright-…-chromium"), and `actions/cache` saves nothing on a hit. So adding the two engines to the install alone would download them on every run, never cached.

Nothing checks that the job installs what its smoke tests launch. `workflow.test.ts` reads the job's checkout and its order of steps, not its browsers.

## The fix

In `matrix.yml`, the `checks` job only:

1. **The install** names the three engines, with their system packages: `bun --bun playwright install --with-deps chromium firefox webkit`. This is the `browsers` jobs' command, with three engines in place of `${{ matrix.engine }}`.
2. **The cache key** names them too: `playwright-<bun.lock hash>-chromium-firefox-webkit`. It is the job's own key, so its first run saves all three, and later runs restore all three.
3. **A restore key**, `playwright-<bun.lock hash>-chromium`, reuses the other jobs' cache on that first run. It is a prefix: it restores the Chromium cache the `perf` and `browsers` jobs saved, so only Firefox and WebKit download. Playwright's install skips an engine already present.

The other jobs' keys do not change. The shared Chromium key keeps holding Chromium alone.

**What it cannot hide.** A smoke test that launches an engine the job does not install fails the unit check, before any push. A smoke test that reaches Playwright by a path the check cannot read (a namespace or default import, `require`, a dynamic `import()`, or the `playwright` command) also fails it, and must be written as a named import. An engine installed under a cache key that does not name it fails it, so the job cannot again restore a key that never saves.

**Narrowed 2026-12-06 (the change review's M1 and M2; the design lead's ruling).** The check reads only files under `tests/smoke/`, and only the import forms its reader names: an engine launched through a helper outside `tests/smoke/` (as `cost.test.ts` does through `scripts/cost/runtime.ts`), a named import from a Playwright subpath (`playwright/test`, `playwright-core/…`), or a command held in a longer string or a Bun shell template is not seen. The claim above holds only for the forms the reader reads; `022bw` widens the reader to the rest.

## The check

`tests/unit/workflow.test.ts`, "022bu", four cases:

1. **The reader, on fixtures.** `playwrightEngines(source)` gives the engines a file imports by name from `@playwright/test`, `playwright` or `playwright-core`: `chromium`, `firefox` and `webkit`, renamed or not, type imports left out. It throws on any other mention of those modules: `import * as`, a default import, `require(`, `import(`, a re-export, or the module's name as a bare string (a spawned `playwright` command).
2. **Every engine a smoke test launches is installed in the job that runs it.** The engines are read from every `.ts` and `.js` file under `tests/smoke/` (fixtures included; `node_modules`, `.svelte-kit` and `build` left out). The jobs whose steps run the smoke suite are exactly `checks`. Each installs every engine read, in steps before the smoke step, each with `--with-deps`. `theme-shadow-root.test.ts` reads as the three engines, so the reader is seen working on a real file.
3. **The cache key names every engine the job installs.** In each such job, the `actions/cache` step for `~/.cache/ms-playwright` comes before the install, and its key ends in `-` and the installed engines, sorted and joined by `-`.
4. **The guard.** The two rules run on copies of the workflow. As it was (`chromium`, key `-chromium`): "checks lacks firefox", "checks lacks webkit". The install fixed but not the key: "the key … does not name chromium, firefox, webkit". The install without `--with-deps`: "an install without --with-deps". This keeps the failing-first evidence in the suite.

**Seen failing first:** case 2 on today's `matrix.yml`; case 3 on the install alone, before the key changed.

**How the next push run proves it.** The `checks` job's log shows the cache restored from the restore key, `playwright-<hash>-chromium`, and saved under `playwright-<hash>-chromium-firefox-webkit`. Its smoke step reports 170 pass, 0 fail (164 and 6 before): the six tests above pass in Firefox and WebKit, and none fails at launch. A later run shows an exact hit on the new key.

## Landing notes

Built in a lane-E worktree on `85d2d07` (`release/0.13.0`), macOS 26, Bun 1.4.4, 2026-12-06.

**Seen failing first (EXECUTED).**

- Case 2 on `85d2d07`'s `matrix.yml`: `workflow.test.ts` 49 pass, 1 fail, `+ "checks lacks firefox", + "checks lacks webkit"`.
- Fix 1 alone (the install names three engines): 49 pass, 1 fail, case 3, "the key playwright-${{ hashFiles('bun.lock') }}-chromium does not name chromium, firefox, webkit".
- Fixes 1 to 3: 50 of 50.

**The reverse, by mutation (EXECUTED), each undone after.** `import * as pw from "playwright"` appended to `tests/smoke/cost.test.ts`: case 2 fails, "tests/smoke/cost.test.ts: 1 mention(s) of Playwright that are not a named import". A new `tests/smoke/zz-probe.ts` importing `firefox`, with the install cut to `chromium webkit`: case 2 fails, "checks lacks firefox", and case 3 fails (the key names an engine not installed).

**The gate (EXECUTED).** `bun run check`: 0 errors, 0 warnings, 2512 files. `bun run lint`: clean. `bun run test:unit`: 2816 pass, 2 skip, 0 fail, 2818 tests in 88 files (101 s; no timeout to re-run). `bun scripts/site/release-check.ts --before-ci`: exit 0, its four "skipped (--before-ci)" lines. `actionlint`: no binary is installed. `bunx actionlint` fetches the npm `actionlint` 2.0.6, a WebAssembly build with no command, so it was run through its `createLinter()` from a scratch script: 8 findings before and 8 after, the same 8, all `runner-label` (its list stops at `ubuntu-22.04` and `macos-12`, and does not know `ubuntu-24.04`, `macos-26` or `windows-2025`). The change adds none.

**What the next push run must show.** As "How the next push run proves it" says. If the smoke step still fails a Firefox or WebKit case, it is no longer at launch, and its message says why.

**The scorecard:** no row moves (a CI change).

**The change review** ([`../reviews/022bu-the-checks-job-installs-firefox-and-webkit-pr-2026-12-06.md`](../reviews/022bu-the-checks-job-installs-firefox-and-webkit-pr-2026-12-06.md)): land with fixes, 0 High, 2 Medium, 4 Low. The workflow change is right. The design lead's ruling: land it now with "What it cannot hide" narrowed (above), and the reader's gaps (M1, M2) with Lows 2 to 4 go to `022bw`. Low 1 (the cache saves only when the whole job is green) is noted: until `checks` is green, Firefox and WebKit download on each run.

