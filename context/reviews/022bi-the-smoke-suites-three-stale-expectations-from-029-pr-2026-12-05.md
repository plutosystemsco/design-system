# Review of 022bi — The smoke suite's three stale expectations from `029` (the build)

- **Date:** 2026-12-05
- **Status:** in review; lands. Four Lows, each a write-in with its fix text.
- **Reviewer:** a reviewer; not the author. I wrote neither the specification nor the change.
- **Reviewed:** `bec943a` on `b7654ac` (`worktree-agent-a762f3fbbe96a406e`): the specification, `src/lib/site/start/install.ts`, `tests/smoke/{code-add,compositions-add,site-add,theme-shadow-root,upgrade}.test.ts` and the three fixtures' `vite.config.ts`. For context: `029` (decisions 1, 8 and 11), `029d` and `022bg`, and their change reviews.
- **Re-ran**, on macOS with Bun 1.4.4, in the worktree at `bec943a`:
  - **The gate.**
    - `bun run check`: 2,499 files, 0 errors, 0 warnings.
    - `bun run lint`: clean.
    - `bun run build`: exit 0. `git status` clean after it.
    - `bun test ./tests/unit`: **2,570 pass, 5 fail** of 2,575, 83 files, 179 s. All 5 are timing, and none is in a file this change touches. Four are `thumbnails.test.ts` "the photographed page is in the hash" (5.0 to 7.1 s against the 5 s default). One is `highlight-session.test.ts`'s streaming budget. Run straight after three builds. Those two files again with `--timeout 30000`: **25 pass, 0 fail** (best p95 2.85 ms).
    - `bun scripts/site/release-check.ts --before-ci`: exit 0, with its four CI-only skips.
    - `bun run test:smoke` after the build: **170 pass, 0 fail** of 170, 11 files, 751 s. `dev-loop.test.ts` did not flake in this run.
  - **Mutation A, the data's mark.** I took `file` off `VITE_LINE`'s entry in `BLOCKS`. `site-add`: **5 pass, 5 fail**. The fails are the marks test, both equality tests and both "each command exits 0" tests. Restored.
  - **Mutation B, the fixtures before this change.** I checked out `b7654ac`'s `vite.config.ts` for `kit3`, `kit2` and `kit3-node`. `theme-shadow-root` and `site-add` together: **15 pass, 5 fail**. The new scope test fails in Chromium, Firefox and WebKit (`Expected - 2, Received + 2`: the parts paint the page's accent). Both `site-add` equality tests fail on `vite` (`Received + 3`: the import, comment and `css:` line). Restored.
  - **Mutation C, the guide drifts.** I changed one word of the comment in `VITE_LINE`, ran `bun run build`, then `site-add`: **8 pass, 2 fail**, both on "its vite.config.ts is the fixture's". Restored, rebuilt.
  - **The page is unchanged.** I saved `build/start/install/{index.html,__data.json,index.md}` from the build at `bec943a`. Then I put `b7654ac`'s `install.ts` back and ran `bun run build`. All three files are byte-identical (`cmp`). After restoring and rebuilding, they are still identical, and `git status` is clean.
  - **The locks.** In all three fixtures' `bun.lock`, the top-level `lightningcss` is 1.33.0. `vite` 8.3.5 asks for `^1.33.0`. Tailwind's 1.32.0 is nested as `@tailwindcss/node/lightningcss`.

## Acceptance criteria against evidence

The specification's check, item by item.

1. `code-add` test 9 passes in both apps, and asserts the CLI's real output: met. EXECUTED: it passes in the full run. READ: `.dark .surface-ink`'s whole block must equal the item's entries (`toEqual(Object.entries(ink))`). The item's value is pinned as a literal (`light-dark(#f3f0e8, var(--ink-ground))`). `.surface-ink`'s `--background` must equal it too. That is stronger than the old single-value check, not weaker: an extra property in the rule now fails.
2. `compositions-add` test 6 passes in both apps, and lists exactly the lint's allowances: met. EXECUTED: it passes. READ: the list is still `toEqual`, exact and in order. It gains only `["src/lib/read-token.ts", "L27"]`. `scripts/lint-literals.ts:1038-1068` defines L27 as `read-token`'s one counted allowance (`029` decision 11). The `029d` review's own lint run reported "2 allowances (L24, L27)".
3. `site-add`'s three tests pass, and it runs only commands, chosen by data: met. EXECUTED: 10 of 10 in the full run. READ: `markOf` looks up each page block in `BLOCKS` by its code, and throws in `beforeAll` for a block the data lacks. `commands()` takes the blocks with no `file`, minus `CREATE` and `INIT`, each picked by the data's constant. Both counts are pinned at 3. EXECUTED by mutation A: a lost mark fails 5 of 10.
4. The guide's blocks cannot drift from the data: met. READ: the first test checks the page's eight blocks against `BLOCKS`, `BLOCKS` against the named constants in order, the eight marks and the eight fences. EXECUTED by mutation C: a changed block fails the fixture equality.
5. The fixtures follow the guide's Vite step, word for word: met for `kit3` and `kit2`, by test; for `kit3-node` by reading only (finding 2). EXECUTED: `ran.vite` must `toBe` the fixture's own file. That holds only if the fixture is exactly its own imports plus the page's block, with `kit3`'s adapter substituted. Mutations B and C fail it from either side.
6. A scope switches in a built app, in three engines, and the test failed first: met. EXECUTED: it passes in all three engines in the full run, and fails in all three under mutation B. READ: it reads twin 0 (`bg-accent`) in the page and in the shadow root, in four cases. Light page, plain part: the light accent. Light page, dark part: the dark accent. Dark page, plain part: the dark accent. Dark page, light part: the light accent. It also checks that the two accents differ, so the test cannot pass on equal tokens. The fixture is built with `bun install --frozen-lockfile` and `vite build`, as it stands. The old test's injected `exclude: 1048576` is gone, so the line under test is the fixture's own.
7. `upgrade` T17 starts from an app before the guide: met. EXECUTED: `beforeTheGuide`'s text is byte-identical to `b7654ac`'s `kit3/vite.config.ts` (`diff`). T17 passes in the full run. READ: without it, `stepTwo` would prepend a second `import { Features }`, and the "lowered" twin would keep its pairs, so the mutation half would prove nothing.
8. The page, its component and its output do not change: met. EXECUTED: the built page's HTML, data and Markdown twin are byte-identical with and without the change. READ: `+page.server.ts` imports the eight constants and `filesWritten`, not `BLOCKS`. `install.ts` is not in lane S's file list (`roadmap.md` §2).
9. The full smoke suite after `bun run build` has 0 failures: met. EXECUTED: 170 of 170.
10. Each check was seen failing first: met. EXECUTED here for the scope test (mutation B) and for the `BLOCKS` mark (mutation A). READ for the seven on the base: the builder's landing notes, and the `029d` change review's smoke run on its own base (160 pass, 7 fail), which names the same seven.

**The builder's decision: import Vite's copy of `lightningcss`, and do not declare it.** I agree with it, for a test fixture, with finding 1's write-in.

- §4.5 asks that every input be pinned through `bun.lock`. It is: each fixture's lock resolves the top-level `lightningcss` to 1.33.0, and every smoke install of a fixture uses `--frozen-lockfile` or the committed lock. EXECUTED (the locks); READ (the installs).
- §4.6 asks that a component name its libraries in its registry item. A fixture is not an item, and no installed app gets anything from this. `029` decision 8 made `lightningcss` a named devDependency of the site, and the guide tells a reader to declare it. `site-add` runs that `bun add -d` in its run (it is one of the three commands), so the reader's path is still proven.
- Declaring it would change the cost app. READ: `tests/unit/cost.test.ts:243-251` holds the cost app's `devDependencies` to `kit3`'s, at the same versions. `scripts/cost/hash.ts:99` hashes every file under the cost app into every item's size hash. So the declaration would move every hash in `scripts/cost/report.json`, which is a ledger file. Its regeneration belongs to a change of its own.
- The cost is a phantom import: an import of a package the fixture does not list. That works under Bun's hoisted layout and would fail under pnpm, as `029` decision 8 says. Finding 1 records it where `040` will meet it.

## Findings, most severe first

1. **Low — the fixtures import a package they do not declare, and `040` should know** (`tests/smoke/fixtures/{kit3,kit2,kit3-node}/vite.config.ts:5`; `context/roadmap.md`, row `040`). The import resolves through Bun's hoisting of Vite's dependency. `029` decision 8 says it plainly: "Under pnpm a transitive package cannot be imported, so the explicit dependency matters." Row `040` builds npm and pnpm smoke apps. If it starts from these fixtures, their `vite.config.ts` fails to load under pnpm. A second point: nothing pins which copy is hoisted. Today it is Vite's 1.33.0, and Tailwind's 1.32.0 is nested. A regenerated lock could swap them. That would be harmless today, since `Features.LightDark` is the same in both, but it would be silent.
   Failure: `040` copies `kit3` into a pnpm app → `vite build` fails with "Cannot find package 'lightningcss'" (INFERRED from pnpm's layout and `029` decision 8; not run).
   Fix (write-in): add to the specification's fix, point 5: "Under pnpm this import fails: `040`'s npm and pnpm apps declare `lightningcss` as the guide says, and the cost app's packages move with `kit3`'s then." Add the same sentence to row `040` in `roadmap.md` §2.

2. **Low — `kit3-node`'s copy of the guide's line is not checked** (`tests/smoke/site-add.test.ts`, the equality tests; `tests/smoke/fixtures/kit3-node/vite.config.ts`). `site-add` ties only `kit3` and `kit2` to the guide's block. `kit3-node` holds the same three lines, by hand, plus a comment, so it cannot use the same equality.
   Failure: the guide's comment or `css:` line changes, and `kit3`/`kit2` are updated → `kit3-node` keeps the old text and every test passes (READ: `site-add` loops over `["kit3", "kit2"]` only).
   Fix (write-in): in `site-add`'s first test, assert that `kit3-node`'s `vite.config.ts` contains `VITE_LINE`'s import line and its comment and `css:` lines, each verbatim. Or say in the specification's fix, point 5, that `kit3-node` follows by hand.

3. **Low — half of the `vite` equality is the same sum done twice** (`tests/smoke/site-add.test.ts`, `want.vite`). The run writes `viteConfig(kit, block, scratch copy)`, and the scratch copy is the fixture. The test's `want.vite` is `viteConfig(kit, block, fixture)`. So `ran.vite` equals `want.vite` by construction. The check that bites is the next line, `ran.vite` `toBe` the fixture (mutations B and C both fail it there). Also, the copy already holds the line, so `site-add`'s build does not prove that the guide's step turns a config without it into a working one. T17 proves that (`stepTwo` on `beforeTheGuide`).
   Failure: none today. A later edit that dropped the `toBe(fixture)` line would leave a check that cannot fail.
   Fix (write-in): add one comment above `expect(runs[kit].ran.vite).toBe(fixture)`: "This is the line that bites: `want.vite` is built from the same fixture. T17 proves the step on an app from before it."

4. **Low — the roadmap row's "test 9 reuses `022bg`'s helper" is not answered** (`context/roadmap.md` row `022bi`; the specification's defect, item 1). Test 9 does not import `tests/smoke/theme-lines.ts`. That is right: since `029d`, test 9 has no derived half, and 9c checks self-references directly. But the specification does not say why the row's clause no longer applies.
   Fix (write-in): add to the specification's defect, item 1: "The roadmap row's reuse of `022bg`'s helper is overtaken by `029d`: test 9 holds no derived line, and 9c checks for self-references itself."

## Constitution checks

- §4.1 source, not a package: unaffected. Nothing an app installs changes; the page's output is byte-identical (EXECUTED).
- §4.3 tokens are the one source: the scope test takes both accents from the tokens (`resolveColor`), not from literals. Test 9 pins the item's literal pair, which is the item's own value, read from `registry.json`.
- §4.4 accessible and proven: the scope test adds three-engine evidence that `data-scheme` works in an installed app's production build. No smoke test proved that before (`022bg`'s review, "Outside this change").
- §4.5 every input pinned: met; see the decision above. No `package.json` or `bun.lock` changes.
- §4.6 dependencies named and pinned: no item or site dependency changes. The fixtures' undeclared import is weighed above and recorded in finding 1.
- §5 small change: it fits. There is no interface change, no token and no dependency. `BLOCKS` is a new export, but it is test data that no page reads; I do not count it as an interface. Each check was seen failing first (criterion 10), and this review is by someone who wrote neither part.
- §6: no prior art copied. No installed app breaks: the fixtures are this repository's own.

## Outside this change

- **The dev-loop flake.** It did not recur in my full run. I agree with the builder's reading, from `tests/smoke/dev-loop.test.ts:77`: `theme()` reads `kuiper-theme.json` with `readFileSync`, inside `until()`, while the registry build may be rewriting the file. An `ENOENT` there should count as "not yet". The design lead is queuing it separately.
- **The cost app is not built as the guide says either.** READ: `scripts/cost/app/vite.config.ts` has no `css.lightningcss` line. So the cost run measures CSS with `light-dark()` lowered, which an app that follows the guide does not ship. Adding the line moves every size hash, as finding 1's declaration would. It belongs with the same future change, or with `040`.
- **The scorecard:** no row moves (a test change). I agree.

## Verdict

Lands: no High or Medium stands. The four Lows are write-ins: record the phantom import for `040`, check `kit3-node`'s line, comment on which `vite` assertion bites, and answer the roadmap's helper clause.

## Disposition
