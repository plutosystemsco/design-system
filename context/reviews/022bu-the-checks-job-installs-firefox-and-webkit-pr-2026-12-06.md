# Review of 022bu — The checks job installs Firefox and WebKit

- **Date:** 2026-12-06
- **Status:** in review; land with fixes (0 High, 2 Medium, 4 Low)
- **Reviewer:** a reviewer; not the author. I wrote neither `022bu`'s specification nor its change.
- **Reviewed:** `063f20f` on `worktree-agent-a386cd7d129e06e4f` (on `85d2d07`): `.github/workflows/matrix.yml`'s `checks` job, `tests/unit/workflow.test.ts`'s four "022bu" cases and their helpers, and the specification. Also push run 47675993018's `checks` job log (job 146166086391), the repository's Actions caches, and `actions/cache`'s `action.yml` at the pinned SHA `55cc834`.
- **Re-ran** (macOS 26, Bun 1.4.4, a machine shared with other agents), on the clean tree:
  - `bun run check` → 2,512 files, 0 errors, 0 warnings, exit 0. `bun run lint` → clean ("All matched files use Prettier code style!"), exit 0.
  - `bun run test:unit` → 2,812 pass, 2 skip, **4 fail**, 2,818 tests in 88 files, exit 1. All four failures are `thumbnails.test.ts`'s "018 review: the photographed page is in the hash" cases, each "timed out after 5000ms" (6.0 to 8.2 s; the machine was loaded). Re-run: `bun test tests/unit/thumbnails.test.ts --timeout 30000` → 16 pass, 0 fail. No `022bu` file is involved.
  - `bun test tests/unit/workflow.test.ts` → 50 pass, 0 fail.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, its four "skipped (--before-ci)" lines.
  - The mutations and the reader probes below. After each, `matrix.yml` was copied back from a saved copy and the probe files deleted; `git status --short` was empty.

## The run log (EXECUTED)

Job 146166086391, fetched with `gh api --allow-escape-sequences …/actions/jobs/146166086391/logs`, escapes stripped.

- **The cache.** The `actions/cache` step's key is `playwright-4ba784fb…-chromium`. The log says "Cache hit for: playwright-4ba784fb…-chromium", "Cache Size: ~279 MB (293024234 B)", "Cache restored from key: playwright-4ba784fb…-chromium". The install step is `bun --bun playwright install --with-deps chromium`. As the spec says.
- **The six failures.** The smoke step's summary is "164 pass", "6 fail", "Ran 170 tests across 11 files". The six are Firefox and WebKit × light, dark, and "a data-scheme part paints the other scheme's accent". Each fails with "error: launch: Executable doesn't exist at /home/runner/.cache/ms-playwright/firefox-1555/firefox/firefox" or ".../webkit-2370/pw_run.sh". Their times are 1.95, 0.78, 0.13, 1.11, 1.25 and 0.12 ms. The spec says "about 2 ms each". That is the ceiling, not the typical time. It is near enough.
- **No save on this run.** No post-cache step ran: the job failed, and `actions/cache` saves only on success (below, Low 1).

## The cache design (READ and EXECUTED)

- **A restore-key hit saves under the new key.** `actions/cache` sets `cache-hit` to true only on an exact match of `key`. On a restore-key match its post step saves the whole path under `key`. So the first green run restores the shared Chromium entry, the install adds Firefox and WebKit, and the post step saves all three under `-chromium-firefox-webkit`. The next run is an exact hit and saves nothing. This is right. One condition: `action.yml` at `55cc834` has `post-if: "success()"` (EXECUTED: `gh api repos/actions/cache/contents/action.yml?ref=55cc834…`). A failed job saves nothing (Low 1).
- **The restore key is a prefix of the new key as well.** When both entries exist, a lookup by `playwright-<hash>-chromium` returns the most recently created entry. Either one holds Chromium. This is harmless.
- **No other job's key changes** (READ, the diff). `browsers` keeps `-${{ matrix.engine }}` and `perf` keeps `-chromium`. Only `checks` changes. So the shared Chromium entry keeps holding Chromium alone.
- **The size** (EXECUTED: `gh cache list`, `…/actions/cache/usage`). Today, for the current `bun.lock` hash, the entries are Chromium 279.44 MiB, Firefox 108.88 MiB and WebKit 97.68 MiB. The new entry will be about 486 MiB, so each lock hash's Playwright caches grow from about 486 MiB to about 972 MiB. The repository now uses 1.67 GB of GitHub's 10 GB default, in 12 entries, across three lock hashes from the last two days. Eviction would start at about nine lock hashes within GitHub's seven-day window. That is reasonable. Separate engine caches would avoid the duplicate copy, but each would need its own cache step, and that cost is not worth paying now.
- **System packages.** `--with-deps` for Firefox and WebKit adds an apt install to every run, because apt packages are not cached. The `browsers` jobs pay the same cost. This is expected.

## The guard, by mutation (EXECUTED)

Each of these was applied to `matrix.yml`, run through `workflow.test.ts`, then restored.

| Mutation | Result |
|---|---|
| M1. Install cut to `chromium firefox` | 48 pass, 2 fail: case 2 `+ "checks lacks webkit"`; case 3 `"the key …-chromium-firefox-webkit does not name chromium, firefox"` |
| M2. Key back to `-chromium`, three-engine install kept | 49 pass, 1 fail: case 3 `"the key playwright-${{ hashFiles('bun.lock') }}-chromium does not name chromium, firefox, webkit"` |
| M3. `--with-deps` dropped | 49 pass, 1 fail: case 2 `+ "checks: an install without --with-deps"` |
| M4. Install `chromium webkit`, key `-chromium-webkit` | 49 pass, 1 fail: case 2 `+ "checks lacks firefox"` (`theme-shadow-root.test.ts` imports it) |

Case 4 holds these same failures in the suite, as fixtures.

## The reader, probed (EXECUTED)

`playwrightEngines` was copied out of the test file and transpiled with `Bun.Transpiler`, so the copy is the tested function's own text. It was then run on the forms below. Three forms were also written as real files under `tests/smoke/` and read the same way.

| Form | Read as |
|---|---|
| `import * as pw from "playwright"` | throws, as intended |
| `const { firefox } = await import("playwright")` (also with a template literal) | throws, as intended |
| `const { firefox } = require("playwright")`; `import pw, { firefox } from "playwright"`; `Bun.spawn(["bunx", "playwright", "test"])` | throws, as intended |
| **`import { firefox } from "playwright/test"`** (it resolves from `tests/smoke`: `typeof firefox.launch` is `function`) | **`[]`** (Medium 2) |
| **`import { webkit } from "playwright-core/lib/server"`** | **`[]`** (Medium 2) |
| **`` await $`bunx playwright test --project=firefox` ``**; `run("bunx playwright test …")`; `["node_modules/.bin/playwright", "test"]` | **`[]`** (Medium 2) |
| **`import { firefox } from "../helpers/zz-engines.ts"`**, where the helper re-exports `firefox` from `@playwright/test` | **`[]`**: the smoke file reads as no engine, and the helper is never read (Medium 1) |
| `import {\n  chromium, // the default\n  webkit,\n} from "@playwright/test"` | `["chromium"]`, and WebKit is lost (Low 2) |

With the dodge files present and Firefox cut from the install, the suite still failed: "checks lacks firefox". That failure came from `theme-shadow-root.test.ts`'s own named import, not from the dodge files. Each dodge file, read alone, gives `[]`.

## Acceptance criteria against evidence

1. **The defect as stated** (six launch failures; the Chromium key hits and saves nothing) — met, EXECUTED: the run log above.
2. **Fix 1, the install names the three engines with `--with-deps`** — met, READ: `matrix.yml:124`.
3. **Fix 2, the job's own key names them** — met, READ: `matrix.yml:120`.
4. **Fix 3, a restore key reuses the shared Chromium entry** — met, READ: `matrix.yml:121`. That a restore-key hit saves under the new key is READ from `actions/cache`'s behaviour. It holds only on a green job (Low 1).
5. **No other job's key changes** — met, READ: the diff touches only `checks`.
6. **Check case 1, the reader on fixtures** — met as written, EXECUTED (50 of 50). But the claim "it throws on any other mention of those modules" is **not met**: subpaths and command strings read as `[]` (Medium 2).
7. **Check case 2, every engine a smoke test launches is installed** — met for direct named imports, EXECUTED (M1, M3, M4). **Not met** for an engine reached through a module outside `tests/smoke/` (Medium 1).
8. **Check case 3, the key names every installed engine** — met, EXECUTED (M1, M2).
9. **Check case 4, the guard** — met, EXECUTED: its three expected messages match what M2 to M4 produce on the live workflow.
10. **Seen failing first** — met, READ (the landing notes) and reproduced in effect by M2 and M4.
11. **"What it cannot hide"** — not met in part: Mediums 1 and 2.
12. **The next push run: restore from `-chromium`, save under `-chromium-firefox-webkit`, smoke 170 pass, 0 fail, then an exact hit** — not yet evidenced (INFERRED). It depends on the next push run being green (Low 1).

## Findings, most severe first

1. **Medium — the reader never leaves `tests/smoke/`, so an engine launched through a helper is not counted** (`tests/unit/workflow.test.ts:753–766`). `smokeEngines()` reads only the files under `tests/smoke/`. A smoke test that imports an engine from a module elsewhere reads as no engine. The spec says such a path "also fails it" ("What it cannot hide"). It does not fail. This already happens in the code: `tests/smoke/cost.test.ts:29` imports `runBlocks` from `scripts/cost/runtime.ts`, which launches Chromium (`:9`, `:281`). That launch is counted only because `cost.test.ts:19` happens to import `chromium` itself.
   Failure: a helper `tests/helpers/engines.ts` with `export { firefox } from "@playwright/test"`, and a smoke file that imports `firefox` from it → the smoke file reads `[]`. If no other smoke file names Firefox, the guard passes while CI fails at launch, which is `022bu`'s own defect again.
   Fix: walk the import graph from each smoke file. Follow every relative specifier (`./`, `../`) to its file, transitively; do not follow `node_modules`. Apply `playwrightEngines` to each file reached, and credit its engines to the smoke suite. Add a fixture: a helper that re-exports an engine is counted, and a helper with a namespace import throws. Alternatively, narrow "What it cannot hide" to files under `tests/smoke/`, and note `scripts/cost/runtime.ts` as a known exception. The walk is better: it covers the case that already exists.

2. **Medium — "any other mention throws" only catches a string that is exactly a module name** (`tests/unit/workflow.test.ts:724`, `:742–744`). The mention regex matches only `"playwright"`, `"playwright-core"` and `"@playwright/test"` as the entire literal. So four kinds of mention pass silently: a subpath import (`"playwright/test"`, which resolves here and exports the engines); `"playwright-core/…"`; a command inside a longer string (the Bun shell's `` $`bunx playwright test` ``, or `run("bunx playwright test …")`); and a bin path (`"node_modules/.bin/playwright"`). Each reads as `[]`. The spec says the reader throws on "the module's name as a bare string (a spawned `playwright` command)". Only the exact bare word throws.
   Failure: `import { firefox } from "playwright/test"; await firefox.launch();` in a smoke file → `[]`. The guard passes, and the job need not install Firefox.
   Fix: accept named imports from any specifier matching `^(?:@playwright\/test|playwright(?:-core)?)(?:\/.*)?$`. Count as a mention every string or template literal that contains `\bplaywright\b`. Then any extra mention throws, unless it is a named import. Today's smoke files hold no other such string (`grep -rn playwright tests/smoke`: only the three named imports), so nothing current breaks. Add the four forms to the case-1 `hidden` list.

3. **Low — the new key is saved only if the whole job is green** (`matrix.yml:116–121`; `actions/cache` `action.yml:44`, `post-if: "success()"`). If any step of `checks` fails, the post step does not run. That includes a Firefox or WebKit smoke case that now fails for a reason other than launch, which the landing notes allow for. Nothing is saved, and every run downloads about 200 MiB of Firefox and WebKit again until a green run. The spec's "How the next push run proves it" expects the save on the next run.
   Fix: say in the spec that the save and the later exact hit need a green `checks` job. Or split the step: `actions/cache/restore` before the install (same key and restore key), and `actions/cache/save` with `if: always() && steps.<id>.outputs.cache-hit != 'true'` right after the install. Then a later test failure cannot prevent the save. The split keeps case 3's check, which needs a reader for `actions/cache/restore@`.

4. **Low — a comment inside the import braces hides the engine after it** (`tests/unit/workflow.test.ts:735–739`). The reader splits the brace contents on commas without removing comments, so `chromium, // the default\n webkit,` gives one part, `// the default\n webkit`, and that part does not name an engine.
   Fix: remove `//…$` and `/*…*/` from `names` before splitting. Add the multi-line fixture to case 1.

5. **Low — a job that runs the smoke suite through `bun run test` is not found** (`tests/unit/workflow.test.ts:769–772`). `SMOKE` matches `test:smoke` or `tests/smoke` in a run line. `package.json`'s `"test"` script runs `test:smoke`, so a job with `bun run test` runs the suite without being matched. `toEqual(["checks"])` would still pass, and that job's install would go unchecked.
   Fix: expand `bun run <script>` through `package.json`'s scripts, transitively, before testing against `SMOKE`. Or also match `\bbun run test\b(?!:)`.

6. **Low — the install parser reads to the end of the run block** (`tests/unit/workflow.test.ts:778`). `split(INSTALL)[1]` takes every word after `playwright install`. In a multi-line `run: |` block, the words of later commands become "engines". Extra words are harmless to case 2, but they make case 3 demand a key that names them.
   Fix: stop at the first newline, `&&`, `||` or `;` after `playwright install`.

## Constitution checks

- §4.1 source, not a package: not touched. No item, registry file or app-facing source changes.
- §4.3 tokens are the one source: not touched.
- §4.4 accessible and proven in three engines: helped. The checks job can now run the shadow-root test in Firefox and WebKit, as `029d` and `022bg` mean it to.
- §4.5 and §4.6 pinned inputs: no new action or dependency. `actions/cache` stays pinned by SHA (`55cc834`, v6.1.0). The Playwright browser builds follow the Playwright version `bun.lock` pins, and the key carries the lock hash.
- §5 small change: fits. One workflow job and its unit cases, no interface, no token, no dependency. Seen failing first is recorded and reproduced.
- §6 never: no push and no tag in the change.
- The scorecard: no row moves (a CI change), as the spec says.

## Verdict

Does not land yet: Mediums 1 and 2 stand. The workflow change is right and can land once the reader's two holes are closed; both fixes are test-only, in `workflow.test.ts`, or the spec narrows its "What it cannot hide" claims to match what the reader does.

## Disposition

<after the author answers>
