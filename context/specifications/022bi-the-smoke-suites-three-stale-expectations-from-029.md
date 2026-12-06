# 022bi — The smoke suite's three stale expectations from `029`

- **Status:** landed 2026-12-05, after its change review (lands). Lane E.
- **Date:** 2026-12-05
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes smoke tests and their fixtures' `vite.config.ts` under `tests/smoke/`, and adds one export to the install guide's data, `src/lib/site/start/install.ts`. The page, its component (lane S) and its rendered output do not change; no fixture gains a package. No research memo of its own and no spec review. Each check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `029` (the pairs, decision 8's Vite line, decision 11's L27), `029d` (test 9's derived half moved to 9c), `022bg` (its review's "Outside this change").
- **Found by:** `022bg`'s build and review. The roadmap's `022bi` row.

Terms. A _smoke test_ installs from this repository into a scratch copy of a _fixture_, a small SvelteKit app under `tests/smoke/fixtures/`. A _scope_ is an element with `data-scheme`, which gives its part of the page the other scheme.

## The defect

Seven smoke tests fail on `release/0.13.0` (`b7654ac`), all since `029` moved what the CLI or the site writes (EXECUTED, below):

1. **`code-add` test 9, both apps.** It expects `.dark .surface-ink { --background: var(--card) }`. Since `3a00980` the item, and so the CLI, writes `light-dark(#f3f0e8, var(--ink-ground))`. Since `029d`, test 9 holds only this half; its derived lines are test 9c's.
2. **`compositions-add` test 6, both apps.** The lint reports two allowances: L24 on liquid-glass's `pointer-light.ts`, and `029` decision 11's L27 on `src/lib/read-token.ts` (`24223ff`). The test lists only L24.
3. **`site-add`, three tests.** The install guide has eight blocks since `029` decision 8 (`81c56ff`): `lightningcss`'s install and `vite.config.ts`. The test expects six, and runs every block after the fourth as a shell command, so `sh` runs `import { Features } …` and fails, and both apps' adds fail.

And one gap (`022bg`'s review, "Outside this change"): **the fixtures' `vite.config.ts` lacks the guide's exclusion.** Their production build lowers `light-dark()`, so a scope does not switch in an installed app, and no smoke test notices.

## The fix

1. **Test 9** asserts the `.dark .surface-ink` rule's `--background` is exactly the item's (`registry.json`'s `kuiper-theme`, `css[".dark .surface-ink"]`), and that this is `light-dark(#f3f0e8, var(--ink-ground))`. Its name says so.
2. **Test 6** lists exactly the two allowances the lint reports: L24 and L27. Its name says so.
3. **The guide's blocks are marked in its data.** `install.ts` exports `BLOCKS`: the eight blocks in the page's order, each `{ code, file? }`. A block with `file` is text the reader writes into that file (`package.json`, `components.json`, `vite.config.ts`); any other is a command. The page is unchanged; nothing is read from the block's text to decide.
4. **`site-add`** matches each page block to its `BLOCKS` entry by its code, and runs only commands. Its first test checks the page's eight blocks against `BLOCKS` and the named constants, in order, and their marks and fences. The `vite.config.ts` block is written as the app's file: the fixture's own imports that the block does not show, then the block, with kit3's adapter named as its fixture names it (a fifth named substitution, part of the scratch copy that stands for `sv create`). The run's record gains that file, and it must equal the fixture's own `vite.config.ts`: the fixtures follow the guide.
5. **The fixtures follow the guide's Vite step.** `kit3`, `kit2` and `kit3-node`'s `vite.config.ts` gain the guide's import and its two lines (comment and `css:`), word for word. Their `package.json` and `bun.lock` do not change. The import is Vite's own copy: each lock already resolves `lightningcss` 1.33.0, the version the guide pins, as a dependency of `vite` 8.3.5, and hoists it. The guide's `bun add -d` is the reader's step, and `site-add` runs it. Declaring it in the fixtures instead would move the cost app: `025` criterion 3 holds the cost app to `kit3`'s devDependencies, and `scripts/cost/hash.ts` hashes the cost app into every item's size hash, so `scripts/cost/report.json`, a ledger file, would change. That is not this change's.
6. **A scope switches, in three engines.** `theme-shadow-root.test.ts` stops writing the Vite line into its copy: it builds the fixture as it is. A new test per engine: in a light page, the `data-scheme="dark"` part's `bg-accent` paints the dark accent from the tokens; in a dark page, the light part paints the light one; both in the page and in the shadow root, and the plain parts paint the page's own. Chromium, Firefox and WebKit. Each engine's two readings are taken once and shared with `029d`'s tests.
7. **`upgrade.test.ts`'s `029` T17** models an app from before the guide's step 2. Its fixture now holds that step, so the test first writes back the `vite.config.ts` the fixture had before this change, then applies step 2 as before. Without that, step 2 would import `Features` twice, and its mutation would not lower.

No expectation is weakened. Test 9 asserts the CLI's real output and pins it. Test 6 still asserts the exact list. `site-add` still asserts that what the run wrote and ran equals the page, and now also that the fixture is the guide's file.

## The check

Seen failing first, on `b7654ac` after `bun run build`:

- the 7: `code-add` test 9 (both apps), `compositions-add` test 6 (both apps), `site-add`'s three;
- the new scope test, on today's fixtures: fails in all three engines.

After: each of the 8 passes, and the full smoke suite after `bun run build` has 0 failures.

## Landing notes

Built in a lane-E worktree on `b7654ac` (`release/0.13.0`). macOS, Bun 1.4.4, shadcn-svelte 1.7.1, Vite 8.3.5, Tailwind 4.3.3.

**Failing first (EXECUTED).**

- On `b7654ac`, after `bun run build`, `code-add`, `compositions-add` and `site-add` together: 51 pass, 7 fail of 58. The 7: test 9 in both apps (`Expected: "var(--card)"`, `Received: "light-dark(#f3f0e8, var(--ink-ground))"`); test 6 in both apps (`+ ["src/lib/read-token.ts", "L27"]`); `site-add`'s "six blocks" (two more received) and both apps' "each add exits 0".
- The scope test, with `theme-shadow-root.test.ts` building today's fixture as it is: 7 pass, 3 fail of 10. In Chromium, Firefox and WebKit, the light page's dark part paints `rgb(233, 229, 219)`, the light accent, where the dark one, `rgb(44, 40, 33)`, is expected.
- The data's mark, proven by mutation: with `VITE_LINE`'s `file` removed from `BLOCKS`, `site-add` fails 5 of 10: the marks differ, `sh` is given the block, and four commands run where three are expected. Restored, 10 of 10.

**After (EXECUTED).** The fixtures' new `vite.config.ts`: `theme-shadow-root.test.ts` 10 of 10. `code-add`, `compositions-add`, `site-add` and `upgrade` together: 72 of 72.

**A first try, withdrawn.** The fixtures first declared `lightningcss` 1.33.0 as a devDependency, each lock gaining one line. `tests/unit/cost.test.ts` ("no package beyond those and the kit3 fixture's") then failed: `025` criterion 3 holds the cost app to `kit3`'s devDependencies, and the cost app is hashed into every item's size hash. So the fixtures import Vite's own copy instead (fix, point 5).

**The gate (EXECUTED).** `bun run check` 2,499 files, 0 errors, 0 warnings; `bun run lint` clean; `bun test ./tests/unit` **2,575 pass, 0 fail**, 83 files, none timed out; `bun scripts/site/release-check.ts --before-ci` exit 0; `bun run build` exit 0, `git status` showing only this change after it; `bun run test:smoke` after the build: **170 pass, 0 fail of 170**, 11 files, 675 s.

- The first unit run, with the withdrawn devDependency, gave 2,572 pass, 3 fail: `cost.test.ts`'s package test (above); `thumbnails.test.ts` "font-geist's data.server.ts stales font-geist alone", timed out at 5 s; `highlight-session.test.ts`'s streaming budget, best p95 11.3 ms against 5. After the withdrawal, those three files with `--timeout 30000`: 65 of 65 (best p95 4.77 ms); then the whole suite as above.
- The first full smoke run gave 169 pass, 1 fail of 170, 11 files, 564 s. The one: `dev-loop.test.ts` "a token change rewrites src/app.css and kuiper-theme.json within 10 s", `ENOENT` on `static/r/styles/maia/kuiper-theme.json` inside its `until()` predicate: it read the file while the registry build was writing it. The file is not touched here; it passed 3 of 3 alone, and in the second full run, the gate's figure above. A race, not this change; it is reported to the design lead as a candidate small change (the predicate should take a missing file as "not yet").

**The scorecard:** no row moves (a test change).

**The change review** ([`../reviews/022bi-the-smoke-suites-three-stale-expectations-from-029-pr-2026-12-05.md`](../reviews/022bi-the-smoke-suites-three-stale-expectations-from-029-pr-2026-12-05.md)): lands, 0 High, 0 Medium, 4 Low; the full smoke suite 170 of 170. Low 1 and the review's outside note (the fixtures and the cost app declare and use the guide's `lightningcss` line) go to `022bp`; Low 2 (`kit3-node`'s copy unchecked), Low 3 (an assertion that cannot fail; `toBe(fixture)` does the work) and Low 4 (`029d` overtook the roadmap's "reuse 022bg's helper" clause) are notes here.
