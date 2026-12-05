# Roadmap: Kuiper from 0.13.0 to 1.0

- **Status:** in force. Re-ranked after every specification lands (§4). Release contents past 0.13.0 and spec numbers past `031` are provisional.
- **Date:** 2026-11-15
- **Author:** the design lead
- **Stands on:** [the benchmark scorecard](research/benchmark-scorecard.md), [the component inventory](research/2026-11-15-component-inventory.md), [the page standard](research/2026-11-15-component-page-standard.md), [toasts](research/2026-11-15-toasts.md), [the older-rules audit](research/2026-11-15-older-rules-audit.md), [scoped schemes](research/2026-11-15-scoped-schemes-and-contrast.md), [the site-polish synthesis](research/2026-11-15-site-polish-synthesis.md), the `prior-art-*` memos, and [`handoff.md`](handoff.md)'s 0.13.0 list.
- **Governed by:** constitution §4.2. A component is added when this file ranks it. Its specification cites the rank and the evidence.

Two superseded readings. The inventory's toast advice ("keep it declined") and its §4.2 framing ("each specification names the app that needs it") no longer hold. The owner ruled toasts in, and breadth now follows this roadmap (the owner, 2026-11-15).

## 1. Where Kuiper stands

The first scorecard run is at `ea1f9bd` (the 0.12.0 tree, never released, after `018`). Scores run 0 to 4. "Best" is the highest of the seven references. The 1.0 target is what this roadmap commits to.

| # | Dimension | Kuiper now | Best reference | 1.0 target | How the target is reached |
|---|---|---|---|---|---|
| 1 | Component breadth | 3 | 4 (Spectrum) | **4** | Toast and batch A reach 35 of 40; batches B to E reach 39 |
| 2 | Guidance depth | 2 | 3 (four systems) | **4** | Doc comments, then the page standard on every page |
| 3 | Accessibility evidence | 1 | 3 (Carbon) | **4** | All eight criteria, from the test matrix |
| 4 | Theming | 2 | 4 (Material, Primer, Radix) | **4** | Scoped schemes, high contrast, a compact density |
| 5 | Tokens | 1 | 4 (Primer) | **4** | DTCG, descriptions in the file, a lifecycle record, two outputs |
| 6 | Navigation and search | 4 | 3 | **4** | Hold |
| 7 | The part first | 2 | 4 (Material, Radix, GOV.UK) | **3** | The stage above y = 500; 4 is a stretch (§5) |
| 8 | Page weight and paint | 4 | 4 (GOV.UK) | **4** | Hold, under per-template budgets |
| 9 | Code examples | 3 | 3 | **4** | A sandbox link and generated controls |
| 10 | Install and adoption | 3 | 4 (five systems) | **4** | A designer's way in, made of code |
| 11 | Change communication | 2 | 3 (Carbon, Primer, GOV.UK) | **4** | Migration guides, generated notes, a public "upcoming" list |
| 12 | Design tooling | 0 | 4 (Primer) | **2** | Tokens as design variables, and a theme lab. No library, by ruling |
| 13 | Reach | 1 | 3 (Carbon, Material, Spectrum) | **3** | Right-to-left and translatable strings. Components stay Svelte |
| 14 | Governance | 2 | 4 (Carbon, Primer) | **3** | A breaking-change rule and deprecation. No status mark, by ruling |
| 15 | Component cost (proposed) | 0 | not yet scored | **4** | Measured per item, budgeted, published (`025`) |
| | **Total of rows 1–14** | **30** | 41 (Primer) | **51** | |

**The look rows** (the owner, 2026-11-17). Rows 16–23 measure how the site looks, and join the headline total, which becomes 88. Kuiper scores 5 of 32 on them, provisionally; Carbon 28. Targets: 19 at 0.14.0, 28 at 1.0 ([synthesis](research/2026-11-17-visual-identity-synthesis.md)).

Two rows are capped by the owner's rulings, not by effort. Design tooling stops at 2: there is no design-tool kit. Governance stops at 3: there is no lifecycle mark per item.

The scorecard reads only Button and Dialog for rows 2, 7 and 8. So the roadmap also tracks two whole-catalogue numbers: **page-standard coverage**, the share of each page's applicable sections that pass their check (about 30% today), and the **accessibility status pass count**, items with every check green.

## 2. The releases

Five releases. Each has one theme.

| Release | Theme | Specs | Rows 1–14 after |
|---|---|---|---|
| 0.13.0 | Kuiper, proven | `020`–`031` | 41 |
| 0.14.0 | The page standard, and a look of its own | `032`–`036`, `039`, `040`, P0–P9 | 43 |
| 0.15.0 | Data pages, choosing from lists, guidance everywhere, governance | `037`, `038`, `041`–`050` | 46 |
| 0.16.0 | Reach, and a designer's way in | `051`–`057` | 51 |
| 1.0.0 | Stable | `058`–`061` | 51, held |

### Lanes

A **lane** is a set of files that only one build may change at a time. Specs in different lanes run at once. Specs in the same lane run in sequence.

- **T, tokens:** `tokens/`, `scripts/build-tokens.ts`, `scripts/tokens.ts`, `src/app.css`, the theme item and the `theme` item.
- **I, existing items:** the source of an item that already exists, under `src/lib/registry/`.
- **S, site chrome:** `src/lib/site/page/`, `site.css`, the layout, `sitemap.ts`'s structure, the frames.
- **E, test harness:** `playwright.config.ts`, `playwright.sr.config.ts`, the shared test harness (`tests/sr/`, `tests/ledger.ts`, `tests/fault-ledger.ts`, `tests/test.ts`, `tests/e2e/pages.ts` and `engines.ts`), CI, the lint config, the bench and cost scripts. A spec's own tests travel with its lane; `tests/unit/`, `package.json` and `bun.lock` are in no lane and are held by one build at a time (the structural review, X4, 2026-11-17; `scripts/a11y/` went in `022`).
- **N, new items:** a new item's own folder, examples and page. Two new-item specs never share a lane.

A **ledger file** is a file every spec appends to: `registry.json`, `CHANGELOG.md`, the sitemap's entries, the release's migration guide, the generated `static/r/`, and the generated `src/lib/site/listed-items.ts` (from `024b`: a conflict takes either side whole, then `bun run build:registry`). Builds may run at once. Their ledger edits land one at a time, in landing order, and `static/r/` is regenerated at each landing. Since `025`, `scripts/cost/report.json` and `scripts/cost/budgets.json` are ledger files too: never hand-merged. A landing takes the base's copies and regenerates them, with `bun run cost --sizes-only` for changed items, and with `bun run cost --only <item>` then `bun run cost --budget <item>` for a new item (`025`'s rulings at landing).

**Rulings among a specification's options** (the owner, 2026-11-17): asked two of `019b`'s questions, the owner left them to the design lead ("you are in charge of delivering value"; "be a good steward of the project"). The design lead decides a choice among a specification's stated options, records the ruling in its Landing notes or Open questions, and the owner may reverse it. Questions only the owner can answer (a push, a tag, a public commitment, a new direction) are still asked.

### 0.13.0: Kuiper, proven

The new name in code. Evidence across three engines and two screen readers. Tokens anyone can read. The toast.

| Spec | Scope, in one line | Lanes | Depends on | Moves |
|---|---|---|---|---|
| `020` the Kuiper rename | `pluto` → `kuiper` in the registry name, the theme item, context keys, the token file, the storage key and the package; one "Upgrade to 0.13.0" guide page; a redirect for each moved URL | all | `dad6f76`, 0.12.0's last commit, never tagged | 11: 2 → 3 (migration page) |
| `020a` the site's CSS reads only code | Small change: `@source not "../context"` in `src/app.css`, so prose and exhibits never add rules to the site's CSS | T (one line) | `020`; lands before `021`, whose CSS check is byte-identical | 8: held |
| `020b` the guide's renames fit the column | Small change from `020`'s checkpoint: the upgrade guide's five-column rename table (1,053 px in a 608 px column) becomes one block per rename | S (one page) | `020a` | — |
| `023a` API types break between words | Small change from `027a`'s change review: the API table's Type cell uses `break-words`, not `wrap-anywhere`, so type names never break mid-word once `023` widens every table | S (one component) | `027a`; lands before `023` | — |
| `024b` the site stops shipping the whole registry | Found by `026`'s and `027a`'s builds: `sitemap.ts` and `items.ts` import `registry.json` whole, so every new item adds about 0.6–0.9 kB to every page. Small change ([spec](specifications/024b-the-site-stops-shipping-the-whole-registry.md)): `build:registry` writes a slim `listed-items.ts` (name, title, description, group), and `site.ts` reads `{ version }` from `package.json`. Measured: about 11.6 kB gzipped off every page | S | `024` | 8: held |
| `024c` two component page headers hold still | Small change from `024`'s change review, finding 4 ([spec](specifications/024c-component-headers-hold-still.md)): `label` (CLS 0.09) and `native-select` (0.087) re-wrap a header line after hydration, which sets `component`'s CLS budget at 0.108, above Core Web Vitals' 0.1 "good" line | S | `024`; before `030` | 8: held |
| `024d` the theme page loads no editor until it is used | Small change from `024`'s change review, finding 5 ([spec](specifications/024d-the-theme-page-loads-no-editor.md)): the theme page's ink-surface example mounted a `CodeEditor` on load, 268 kB of its 760 (CodeMirror and tree-sitter). **Landed:** a static highlighted specimen; the page 760.9 → 462.1 kB with no `.wasm`, in a ninth template of its own, `kuiper-theme` (510 kB, 1,490 ms) | the theme item's examples | `024`; before `030` | 8: held |
| `024e` empty code loads no grammar | Small change from `024`'s change review, finding 5 ([spec](specifications/024e-empty-code-loads-no-grammar.md)): `useHighlightedCode` loads its grammar for empty code, so the `highlighter` page fetches tree-sitter on load. Load at the first non-empty code. **Landed** 2026-11-16, with `022a` and `022e` in one merge: the page 532.1 → 359.3 kB, no `.wasm` on load | I | `024`; before `030` | 8: held |
| `024f` example source off the page's first paint | Found by `024d`'s review: each example's highlighted source is prerendered into the page's HTML and again into its hydration data, 44% of the theme page's gzipped HTML; first paint tracks those bytes. Keep the source findable as plain text (`hidden="until-found"`), fetch the highlighted fragment when its details first open, take the tokens out of the hydration data. About 35 kB gzipped and 150 ms of first paint off the theme page, less on every component page. A full spec in lane S; the code-line class string is a separate lane I item | S | `024b`–`024e`, the re-base sweep | 8: held |
| `024g` the theme's fonts fall back without a shift | Found by `024c`'s review: apps that install `kuiper-theme` still see a font swap shift (the site's own fix is a preload). Metric-matched fallback faces (`size-adjust` and the `-override` descriptors) for Geist, IBM Plex Sans and JetBrains Mono in the theme, calibrated on real text, not letter frequency (measured: 103% against the 105.49% the frequency method gives); its check is the face-missing variant on Linux. Changes `--font-sans` and the theme CSS apps install: a spec, not a small change | T | `031` (lane T order) | 8: held |
| `024h` the landings' face preload goes first | Found by `024c`'s review: the home page and the four landings preload IBM Plex after 51–52 module preloads, as component pages did before `024c`. CLS is 0–0.005 today, so nothing fails; move the preload ahead through `024c`'s `preloadFor` | S (one hook) | `024c` | — |
| `022h` the sidebar's content is a stop only when it scrolls | Small change from the lane-I change review, findings 3 and 4 ([spec](specifications/022h-the-sidebars-content-is-a-stop-only-when-it-scrolls.md)): since `022e` a text-only `SidebarContent` takes `tabindex="0"` even when it does not scroll; a `ResizeObserver` adds the overflow to the test | I | `022e`; after the re-base sweep | — |
| `023b` API names break between words | Small change from the lane-I merge ([spec](specifications/023b-api-names-break-between-words.md)): `022a`'s `escapeKeydownBehavior` widens `DropdownMenuSubContent`'s table to 628 px at 1440; a `<wbr>` between a camelCase name's words, then `WIDE_AT_1440` empties again | S (one component) | `023a` | — |
| `022i` the matrix workflow's two missing steps | Small change from the first `matrix` run ([memo](research/2026-11-16-the-first-matrix-run.md), groups 10 and 11; [spec](specifications/022i-the-matrix-workflows-two-missing-steps.md)): `checks` takes the built site for the smoke test; `voiceover` fetches and checks `ffmpeg-static`'s binary | E | `022` | — |
| `022j` the editor's run keys on every platform | Small change, group 1 ([spec](specifications/022j-the-editors-run-keys-on-every-platform.md)): E4 presses `Mod-Enter` on every platform, and a Mac-platform test tells the two run bindings apart | E (a test) | `022` | — |
| `022k` the editor's edits wait for the cursor | Small change, group 3 ([spec](specifications/022k-the-editors-edits-wait-for-the-cursor.md)): E6 types only once Ctrl+End has moved the cursor to the end | E (a test) | `022` | — |
| `022l` the screen-reader jobs in shards | A spec from the third matrix run ([memo](research/2026-11-16-the-third-matrix-run.md), §3; [spec](specifications/022l-the-screen-reader-jobs-in-shards.md)): three shards per reader and browser pair, a 40-minute deadline inside 45, the `list` reporter in CI. The owner chose shards (2026-11-16) | E | `022`, `022i` | 3: (h) waits on speech verdicts |
| `022m` the code editor binds Enter | Small change from the WebKit-on-Linux probes ([memo](research/2026-11-16-webkit-on-linux.md); [spec](specifications/022m-the-code-editor-binds-enter.md)): a read-only-safe newline at the lowest precedence, so WebKit no longer writes two line breaks | I | `022` | — |
| `022n` the search field hides WebKit's cancel button | Small change, same memo ([spec](specifications/022n-the-search-field-hides-webkits-cancel-button.md)): `display: none`, so Linux WebKit shows one clear button | I | `027b` | — |
| `022o` the WebKit tests that assumed macOS or a moment | Small change, same memo ([spec](specifications/022o-the-webkit-tests-that-assumed-macos-or-a-moment.md)): six tests; `onlyIn` and `adaptsIn` take a platform | E (tests) | `022` | — |
| `020c` the guide's inline code stays in its column | Small change from the fourth matrix run ([memo](research/2026-11-16-the-fourth-matrix-run.md), §2; [spec](specifications/020c-the-guides-measure-reads-line-fragments.md)): inline code's cloned padding ran up to 5 px past the column; it becomes `inline-block max-w-full wrap-anywhere` with a hairline's negative block margin, and the column test keeps its 1 px | S (one page) | `020b` | — |
| `022p` the keyboard walk waits for the editor's focus | Small change, same memo ([spec](specifications/022p-the-keyboard-walk-waits-for-the-editors-focus.md)): the ring check waits, up to 60 frames, for CodeMirror's `cm-focused` mark, set from a 10 ms timer after focus | E (a test) | `022` | — |
| `022q` the speech suite's own faults | A spec from the first speech verdicts ([memo](research/2026-11-16-the-first-speech-verdicts.md); [spec](specifications/022q-the-speech-suites-own-faults.md)): O2 judges got in, moved, the sentinel, then the stall; NVDA's walk enters browse mode by NVDA+Space; a cover takes the NVDA helper's click; commas normalise to spaces and rules take spoken forms; four tests expect what the items do; captures by reader; VoiceOver's item text recorded; five VoiceOver shards. The owner chose to fix the suite first (2026-11-16) | E | `022`, `022l` | 3: (h) waits on speech verdicts |
| `022r` the search field's repeated count is a change | Small change, same memo ([spec](specifications/022r-the-search-fields-repeated-count-is-a-change.md)): a count stays in the status for 1 s, and the next keystroke empties it sooner, so a repeated count is a change NVDA speaks | I | `027b` | — |
| `022s` the emptied tag list has a line NVDA can speak | Small change, same memo ([spec](specifications/022s-the-emptied-tag-list-has-a-line-nvda-can-speak.md)): while empty, the focused list holds its own name as visually hidden generated text | I | `027b` | — |
| `022t` the error summary speaks again on an unchanged submit | Found by the speech memo; not a small change: the lane-I build found no signal the item has that tells an unchanged failed submit from other updates, so it needs a prop or a rule apps follow. **The owner chose a prop (2026-11-16)**, from three options (a prop; a rule apps follow; defer to 0.14.0): an optional `attempt` number the app raises on each failed submit, the summary re-announcing on each new value; the five blocks and the example pass it. A full spec, additive ([memo](research/2026-11-16-error-summary-re-announcement.md); [spec](specifications/022t-the-error-summary-speaks-again-on-an-unchanged-submit.md)). **Landed** 2026-11-16: `{#key attempt}` around the alert's content node; the owner's answers: `attempt`, the blocks keep it inside, it stays landed if the next speech run fails. Criterion 14 waits for that run | I | `022`, `022q` | — |
| `022u` a tag list named by `aria-labelledby` speaks its name when empty | Found by `022s`'s change review, finding 2: `022s`'s hidden name reads `aria-label` only, so a list named by `aria-labelledby` is still blank to NVDA once emptied. No example uses it; the page now says to use `aria-label`. Needs script in the item, so a spec of its own | I | `022s` | — |
| `022v` code-block's "Copied" is said once | Small change from the fifth matrix run ([memo](research/2026-11-17-the-fifth-matrix-run.md); [spec](specifications/022v-code-blocks-copied-is-said-once.md)): the copy button keeps its name; the status alone says "Copied", so NVDA reads it once | I | `022q` | — |
| `022w` the search field's count clears only on a keystroke | Small change, same memo ([spec](specifications/022w-the-search-fields-count-clears-only-on-a-keystroke.md)): `022r`'s 1 s timed clear goes (the design lead's ruling, 2026-11-17); a keystroke, Clear or Escape empties the status | I | `022r` | — |
| `022x` the fifth run's three test faults | Small change, same memo ([spec](specifications/022x-the-fifth-runs-three-test-faults.md)): the dropdown sub-menu wait bounded at 10 s with its evidence kept; C2 reads only before the table's header; bar-glass reads the hovered control's fill, polled with its hover | E | `022q` | — |
| `022y` the VoiceOver job turns the hot corners off | Small change, same memo ([spec](specifications/022y-the-voiceover-job-turns-the-hot-corners-off.md)): the four `wvous` corners set to 1 (no action) before the tests, printed before and after | E | `022l` | — |
| `022z` L3 learns VoiceOver's doubled phrase | A spec from the owner's ruling on the error summary's double read (2026-11-17: option 3, both readers judged alike; [spec](specifications/022z-l3-learns-voiceovers-doubled-phrase.md)): one phrase holding a message whole twice, by whole words, faults L3. The next push run, without `019b`, shows VoiceOver's error summaries failing | E | `022q`, `022x` | — |
| `019b` the error summary's messages are read once | A spec, same ruling ([memo](research/2026-11-17-the-error-summary-list-double-read.md); [spec](specifications/019b-the-error-summarys-messages-are-read-once.md)): the links sit straight in a box, no list; the "1 of 3" count goes (the design lead, under the owner's delegation). An interface change with a migration note. Builds after one push run carrying `022z` without it **Landed** 2026-11-17, after run 7 showed the double under VO chr and NVDA ff **Reverted** by `019e` after run 8: without the list NVDA never spoke the title and read each message three times | I | `022t`, `022z` | — |
| `020d` 0.12.0 was never released | A spec from the owner's ruling (2026-11-17: 0.12.0 was never released; the next release is 0.13.0; [memo](research/2026-11-17-0-12-0-was-never-released.md); [spec](specifications/020d-0-12-0-was-never-released.md)): the changelog folds 0.12.0 into 0.13.0; `static/v0.12.0/` goes; the guide gains "From 0.11.0", fixing a step that drops an app's keyframes; token lifecycle and tests follow. Builds after this batch lands. Open for the owner at the tag: delete the `release/0.12.0` branch (recommended) **Landed** 2026-11-17 | S, with T's token metadata | the batch above | — |
| `032c` no `test.only` reaches CI | Small change from the structural review, Q1 (High; [memo](research/2026-11-17-structural-review.md)): `forbidOnly: !!CI` in both Playwright configs **Landed** 2026-11-17 | E | — | — |
| `032d` the browser tests' waits and shared helpers | A spec from the structural review, Q2 and Q3: 35 fixed waits in 14 files, and five helpers copied between spec files (two `rgbToHex` copies disagree) | E | `032c` | — |
| `022aa` no screen-reader wait without a bound | Small change from `022x`'s change review, note 6: 21 more waits in `tests/sr/` have no timeout and could hang a shard as the dropdown's did **Landed** 2026-11-17: 24 waits bounded at 10 s | E | `022x` | — |
| `017a` the tokens page's copy buttons say "Copied" once | Small change found by `022v` (its review, finding 3): `src/lib/site/foundations/copy-name.svelte` has the same double, and a keyboard test pins it **Landed** 2026-11-17 | S | `022v` | — |
| `022ab` the streaming budget measured off the wall clock | Small change from run 6 (memo §9): `highlight-session.test.ts`'s 4 ms budget failed CI's `checks` job on the same code that passed in run 5; measure CPU time, or move it to the perf job **Landed** 2026-11-17: the stream judged whole, budget re-set to 5 ms from CI's figures (run 5 2.9 ms, run 6 4.0 ms) | E | — | — |
| Run 6's new speech rows | From run 6 (memo §9), each a probe first: chat's "Response complete" fails 3 of 3 under VoiceOver with WebKit; the WebKit chart walk stops on "image" after "Sun" | E | `022x` | — |
| `022ac` the search field's count under VoiceOver with Chrome | Research first, from run 7 ([memo](research/2026-11-17-the-seventh-matrix-run.md)): S2 still fails 3 of 3 under VO chr with the same phrases after `022w`, so the hold was not the cause. **Narrowed** by `022ap` (2026-12-04): Chromium 156 sends no change notice when a live region empties (`ax_event_generator.cc:1119–1120`; Chromium issue 470127832, accepted 2026-12-03), so a repeated count reads as no change; `022ac` now chooses a workaround in `Status` from `022ak`'s probes, or, if none reads in every pairing, takes a `022af` line naming Chromium | I | `022w` | — |
| `022ad` "VoiceOver not running" fails fast | Small change, same memo: it hit runs 5, 6 and 7 inside guidepup's web-content helper, costing minutes an attempt; `022aa` does not bound guidepup's own waits **Landed** 2026-11-17: a 60 s bound, one VoiceOver restart with its evidence kept, and the chart's timeout at 8 minutes | E | `022aa` | — |
| `019c` the error summary's title is read once under VoiceOver with Chrome | Research first, same memo and `022z` decision 4: "There is a problem and 1 more item group. There is a problem …" faults L3 in some attempts; the alert and the focus move on one submit (`019` decision 1) | I | `019b` | — |
| `019d` a long error message wraps at 320 px | Small change from `019b`'s change review, finding 2: one unbreakable word makes the summary 521 px wide and the page scroll sideways (WCAG 1.4.10); `wrap-anywhere` on the links fixes it Built on `019b`'s box markup and held back (commit `c51b65b`); to be rebuilt on the list markup | I | `019b` | — |
| `019e` the error summary's list returns | Small change after run 8 ([memo](research/2026-11-17-the-eighth-matrix-run.md); [spec](specifications/019e-the-error-summarys-list-returns.md)): `019b` reverted, the design lead's ruling under the owner's delegation. **Landed** 2026-11-17 | I | `019b` | — |
| `019f` an error summary every reader reads once | Research first, from runs 7 and 8: on the list, NVDA with Firefox reads each message as a list item and as its link; without it, NVDA drops the title and reads each message three times; VoiceOver with Chrome doubles each message either way. Find markup all four pairs read once, probed against each reader's source before a build. **Probed** 2026-12-05 ([memo](research/2026-12-05-the-019f-probe-run.md)): candidate C (the list kept, `aria-describedby` on the alert naming the title and the message) reads the title, the message and each link once under NVDA with Chrome and Firefox and VoiceOver with WebKit, and restores the title NVDA drops when a `message` is set (fault 4, confirmed 12 of 12). A named root clears VoiceOver with Chrome's title double (`019c`: 0 of 27 windows against 10 of 72). **The design lead's ruling (2026-12-05, roadmap §6 Q12):** build C with a named root, through an additive `label` prop defaulting to "Error summary"; `019c` folds in. VoiceOver with Chrome's message double follows Chromium's duplicated link name (`022ap`'s H4) and no markup avoids it; it waits for `022ak`'s button probe and a `022af` line. A spec, since `label` is new; `019d` is rebuilt with it. **Specified** 2026-12-05 ([spec](specifications/019f-an-error-summary-every-reader-reads-once.md)), reviewed, changes applied; ready to build in lane I after `029`, in two landings (the sign-in speech test alone first, then the item) | I | `019e` | — |
| `022ae` the WebKit chart walk reaches the table | Small change or a test fix, from run 8: under VoiceOver with WebKit the walk spends its last nine steps on "image" after "Sun" and never reaches "Show as table" (C1) | E | `022ad` | — |
| `024i` an all-digit commit hash is still a commit | Small change from `019b`'s build: the footer and two shipped blocks read an all-digit short hash as "no commit" (11 of 234 commits); lengthen such a hash where the name is made (`vite.config.ts`, the app-shell page's snippet) ([spec](specifications/024i-an-all-digit-commit-hash-is-still-a-commit.md)) **Landed** 2026-11-17, alone | S, I | — | — |
| `022af` a reader's own fault is ledgered, not blocking | A spec from the owner's ruling (2026-12-04, §6 Q7): a fault-ledger line of kind _reader_, with its evidence (the reader's own source, a bare-HTML probe, or a second reader passing) and a review date; the release check allows such lines at the tag and refuses every other line, and any reader line past its review date | E | `022`, `022ag`, run 9's triage | 3: (h) |
| `022ag` the screen-reader probe job | Small change from the `019f` memo ([memo](research/2026-12-04-an-error-summary-every-reader-reads-once.md); [spec](specifications/022ag-the-screen-reader-probe-job.md)): a `probe` input on `matrix.yml` runs a named probe set's bare-HTML pages under each reader and browser pair, served by `page.route`, recording every window and judging nothing; a normal push run is unchanged. **Landed** 2026-12-04; dispatch with `gh workflow run matrix.yml --ref release/0.13.0 -f probe=019f` | E | `022q`, `022aa` | — |
| `022ah` VoiceOver's tests recorded | Research from run 9 ([memo](research/2026-12-04-the-ninth-matrix-run.md)): `--macos-record` records only guidepup's setup, so no VoiceOver test has ever been heard; record the tests with the caption panel on screen, deciding rows 7–10, 23–24 and flakes 11–17 | E | `022ag` | 3: (h) |
| `022ai` the reader setup step retries once | Small change, same memo, row 31: `guidepup setup` failed ("osascript is not allowed to send keystrokes") and lost VO chr shard 5's 16 tests in run 10 ([spec](specifications/022ai-the-reader-setup-step-retries-once.md)). **Built** 2026-12-04: one retry, for that sentence only, its first output and TCC rows kept; **Landed** 2026-12-04 (review: land) | E | — | — |
| `022aj` page-states reached by a client-side link | Small change, same memo, row 22: the test triggers the status with a full page load. **Held** 2026-12-04 by its change review ([review](reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md), finding 1, High): on a client-side navigation the status is inserted and filled in one frame, so the new test passes the item's own regression. The test keeps `page.goto`, row 22 stays open, and the item question goes to `022au`. Its build is kept on branch `held-022aj` (`2ebb49a`) | E | — | — |
| `022au` page-states' loading view mounts its status before loading begins | Found by `022aj`'s change review, finding 1 (2026-12-04): on a client-side navigation, page-states' loading view inserts its `Status` and its "Loading projects" text in the same frame, which the item's own comment forbids, so a reader may never announce it. Apps navigate client-side, so this is the item's fault, not the test's. **Researched** ([memo](research/2026-12-04-page-states-status-on-client-navigation.md)): confirmed in all three engines; the cause is `page-states-loading.svelte` lines 32–35 and 61, whose `onMount` gate runs in the insertion's own task. Fix A, a small change with no interface change: the wrapper writes its first text two frames after mount (one frame is not enough, measured), as toast `026` decisions 10 and 17 do. Its check counts rendered frames, not animation frames, and also holds the announcer's text before the status's. The changelog's Fixed bullet shows the lines by hand, since re-running `add` overwrites pages apps edit. A comment-only follow-up corrects `Status`'s "rendered empty from the first render". Then `022aj` is rebuilt on `2ebb49a` with both facts | I | `028`; then `022aj` | 3: (h) |
| `022ak` a probe set for run 9's rows | Small change, same memo: pagination variants, `aria-describedby` before and at focus, the same status text twice with workarounds, a status change, two live regions in one task; and from `022ap`'s memo ([memo](research/2026-12-04-chromiums-part-in-voiceover-with-chrome.md), §5) three more: `Status` with `aria-relevant="additions text removals"`, a trailing no-break space, and two alternating regions (rows 18, 20, 21); a different spinner label; and `alert-names.html`, five message forms (link, labelled link, button, labelled button, text), for row 2; and from `019f`'s spec review (2026-12-05) a summary shown at page load and focused (`announce={false}`), with a candidate that gives the root `aria-describedby` only while `announce` is false; added to `022ag`'s `probe` input. **Landed** 2026-12-05 ([spec](specifications/022ak-a-probe-set-for-run-9s-rows.md)): 28 cases on eight pages, 84 runs a pair | E | `022ag` | — |
| `022al` the dropdown speech test waits after each key | Small change, same memo, rows 27–28: End then ArrowUp with no wait, 3 of 3 under VO chr ([spec](specifications/022al-the-dropdown-speech-test-waits-after-each-key.md)). **Built** 2026-12-04: a bounded focus wait after each key; toast S6 and pagination P3 have the same shape, noted for ranking; **Landed** 2026-12-04 (review: land) | E | — | — |
| `022am` pagination's end words read whole | Small change, row 5, only if `022ak` shows variant J read whole in every pair | I | `022ak` | — |
| `022an` the tooltip described before focus | Small change, row 6, only if `022ak` shows it read in every pair | I | `022ak` | — |
| `022ao` NVDA's "Unable to focus … Nightly" retries once | Small change, same memo, row 30 ([spec](specifications/022ao-nvdas-unable-to-focus-retries-once.md)). **Built** 2026-12-04: guidepup's message matched whole, under NVDA only; what NVDA said kept; one bounded retry of the helper, else X0; waits for its change review | E | — | — |
| `022ap` Chromium's part in VoiceOver with Chrome | Research, same memo: Chromium's macOS link and live-region code and its tracker, the only route to a strong `022af` line for rows 2, 18, 20 and 21 | — | — | — |
| `022aq` the held Shift in every VoiceOver stall | Research, same memo: "Keep holding Shift" is heard in every stall | E | — | — |
| `022ar` the suites read colour tokens resolved | Small change found by `029`'s lane-T build (2026-12-04): about 53 raw reads in 19 browser spec files, and `cssVar()` in `tests/e2e/pages.ts`, parse a token's text as hex; under `029` that text is `light-dark(…)`, so about 305 Chromium tests throw though the page is right. A helper resolves a token where it is read (as `029` decision 11 does for `readToken`), and every read moves to it; no expectation changes. It passes on today's tree, so it lands first, alone. The design lead's ruling, 2026-12-04, option 2 of the builder's three: lane E is held by the run-9 batch, and `029` must land whole with criterion 19 green. **Landed** 2026-12-04 ([spec](specifications/022ar-the-suites-read-colour-tokens-resolved.md)): `cssColour(where, name)` in `tests/e2e/pages.ts`, 58 calls and 26 raw reads moved in 15 files, no expectation changed; on `029`'s tree the hex-parse failures fall 312 → 0. Its review's 7 Lows wait for a later lane-E small change | E | the run-9 batch (`022ai`, `022aj`, `022al`, `022ao`); before `029`'s second step | — |
| `022as` VoiceOver's tests recorded, per attempt | Small change from `022ah`'s memo ([memo](research/2026-12-04-voiceovers-tests-recorded.md)): `@guidepup/setup` starts and stops its recording inside `setup()`, so no test was ever recorded. One ffmpeg clip per test attempt from a fixture, with the caption panel visible and a `recording.json` of window times; kept for failed attempts and retries, and every attempt on probe runs; about 1–1.5 min per shard. A clip settles a harness fault (a phrase the clip shows and `phrases.json` lacks); it is not yet `022af`'s second channel. Also found: the runner's display is 1024×768, smaller than the suite's 1440×900 viewport. If the reviewer counts `ffmpeg-static`'s first direct use as a new dependency, it becomes a spec. **Built** 2026-12-04 ([spec](specifications/022as-voiceovers-tests-recorded.md)): `ffmpeg-static` 5.3.0 is already pinned by `bun.lock` and fetched and hashed by `022i`, so no dependency is added; a `recording` fixture and `tests/sr/record.ts`, `SR_RECORD` on the `voiceover` step, clips in `video-voiceover-…`; macOS refused the screen to the builder's script, so the fixture was proven on ffmpeg's test pattern. **Reviewed** 2026-12-05 ([review](reviews/022as-voiceovers-tests-recorded-pr-2026-12-05.md)): lands with fixes; all seven fixed the same day (a shard breaker, a `record` dispatch input, the fixture's own time slot and leftover kill); the same-commit `-f record=off` comparison is the owner's dispatch (§6 Q9) | E | `022ar`; before `022ak` | 3: (h) |
| `022av` the recording's five loose ends | Small change from `022as`'s re-check (2026-12-05), all Low: R1, match ffmpeg's whole command line before killing a leftover pid, not only the clip's path; R2, trip the breaker on a second failure or a time budget, not one slow start, once a recorded run's breaker lines show it matters; R3, the fixture's 90 s slot is shared by setup and teardown, so say so and test the waits fit; R4, a recording-off dispatch is titled `matrix`, like a push run; R5, a tripped breaker survives into the next run in Playwright's UI and watch modes | E | `022as` | — |
| `022aw` "VoiceOver cannot be started" retries once | Small change from the probe run's memo: `spawnSync /usr/bin/osascript ETIMEDOUT` lost a probe case and hit run 12 once; retry once, bounded, keep the first error, and print a `[probe …]` record even when the reader never starts. **Landed** 2026-12-05 (review: land with fixes) | E | `022as` | — |
| `022ax` the dropdown test does not race VoiceOver's cursor | Small change from the probe run's memo: in run 12 both of `022al`'s waits passed, focus reached "Invite users", then moved back to "Sign out" where VoiceOver's cursor was (6 of 6 attempts; NVDA passes). The test reaches the parent item without leaving VoiceOver's cursor on a sibling, judging the same O3s. **Landed** 2026-12-05 (review: land) | E | `022al` | — |
| `022ay` the start retry's and the dropdown test's loose ends | Small change from `022aw` and `022ax`'s review (2026-12-05), all Low: the start retry's bound raised to 120 s, so a slow but successful retry is not failed; the matcher's wrap count as the spec says, one or two; `keysBefore` sees every key method, not only `.keyboard.press`; the dropdown test records the sub-menu's open state before ArrowRight, to tell the pointer from VoiceOver's focus; and `tests/sr/fixtures.ts:107`'s Bun-only `import.meta.dir` becomes `import.meta.dirname`, so `MUTATE=true` lists under Node | E | `022aw`, `022ax` | — |
| `022at` every speech test waits after each key | Small change found by `022al`'s build: its static check `pressesInARow`, scoped to the dropdown's file, also flags toast S6 (F8, then Tab) and pagination P3 (six Enters, then Enter). Each gets a bounded wait for its focus or state after each key, and the check widens to all of `tests/sr/`. The design lead's ruling, 2026-12-04: a change of its own, so `022al` stays small | E | `022al` | — |
| `021` tokens for everyone | The token file becomes DTCG with a `$description` per role (from `words.ts`), a record of renamed and removed names, and a plain CSS-variables file published beside the theme. Built CSS is byte-identical | T | `020` | 5: 1 → 4; 12: 0 → 1 |
| `022` the test matrix | Firefox and WebKit projects for every browser suite; scripted VoiceOver and NVDA runs, built on `019`'s script, for items with a live region, a focus move or an overlay; a tag waits on a green run | E | `020` | 3: row (h) recorded |
| `023` prop doc comments | A doc comment on every prop of every item; a unit test that the described list has no empty row; the undefined-`var()` test | I | `020`, `024` (Button's headroom) | 2: 2 → 3 |
| `024` budgets per template | One transfer, LCP and CLS budget per page template (eight templates; nine from `024d`), from its heaviest page plus a stated margin. A full spec: it needs owner answers and sets a rule for later specs | S (perf only) | `020` | 8: held |
| `025` component cost | Each item installed into a minimal SvelteKit app; its added JS and CSS (gzipped, with dependencies), hydration time and main-interaction latency under CPU throttle; per-item budgets that fail the build | E (new `scripts/cost/`) | `020` | 15: (b) budgets |
| `026` toast | Kuiper's own `toast` on `status`: two announcers, no tab stop per toast, F8, a ≥ 6 s floor for success and info, timed toasts only, pause rules, `timers="off"` | N; app-shell mount at landing | `020`; its app-shell edit after `023` | 1: one of 40 |
| `027a` batch A, quiet items | Link, button group, progress. Nothing spoken, no focus move. New items only, each fully described from birth | N | `020` | 1: 32 of 40 |
| `027b` batch A, interactive items | Pagination, search field, tag. Each has a live region or a focus move, so it joins `022`'s screen-reader set | N | `020`, `022`, `025`, `026` (its `unspoken` rule) | 1: 3 → 4 (35 of 40) |
| `028` forced colours | System-colour rules on every interactive item; a `forcedColors: "active"` check per item. **Landed** 2026-12-05: 161 items carry forced-colours rules (3 before); the scorecard's row 3 criterion (e) is met, the score holds at 1 until (h) | I | `023`, `026`, `027a`, `027b` | 3: (e) |
| `028a` two examples overflow at 390 | Small change found by `028`'s visual review (2026-12-04), older than `028`: `toggle-group`'s outline and disabled strips run past the stage, and pagination's Narrow "Next" is clipped by its card, at 390 wide. Their examples, not the items, unless the fix shows otherwise; with before-and-after shots | I (examples) | `028` | — |
| `028b` button's link variant draws a tight box under forced colours | Small change from `028`'s visual review, minor 8 (2026-12-04): the link variant's box sits tight against its text in the mode; one class in an item `028` already changed. The builder and the visual reviewer both rank it first of the minors | I | `028` | — |
| `028c` a disabled search field looks disabled under forced colours | Small change from `028`'s visual re-check, R1 (2026-12-04): the group's edge and search icon stay `CanvasText` while only the value turns `GrayText`; the edge and icon take `GrayText` from the control's disabled state, or search-field sets `data-disabled` on its group | I | `028` | — |
| `028d` pagination's other pages draw no edge under forced colours | Small change from `028`'s visual re-check, R2: every page link paints its reserved border, so the current page is told only by a 2 px underline; `028` decision 6 asked the other pages' edges to take `Canvas` | I | `028` | — |
| `020e` the site's CSS reads no scripts | Small change found by `028`'s build: Tailwind still scans `scripts/` into the site's stylesheet, so a script's comment or string can add rules to every page (as `020a` stopped for `context/`). One line, `@source not "../../scripts"`, in `src/routes/layout.css`; its check is that a class named only in a script adds nothing | S (one line) | — | 8: held |
| `029` scoped schemes | Option B: `light-dark()` tokens with a hex fallback, `data-scheme` on any element, `dark:` banned in items, `readToken` returns a resolved colour, alert's tints as tokens | T, then I (alert) | `021`, `023`, `022ar`, `028` (the lane-T step is built on its branch, 2026-12-04, and waits for both; the owner's scoped-schemes answers are recorded in §6 Q4) | 4: 2 → 3 |
| `029c` scheme chips and a cut snippet at 390 | Small change from `029`'s visual re-check (2026-12-05): R1 (minor), three `data-scheme="dark"` code chips break as `data-` / `scheme="dark"` at 390 on `/start/light-and-dark/` (two sections) and `/start/theme/`; `whitespace-nowrap` on those chips, before the tag. R2 (polish), `/start/install/`'s `vite.config.ts` panel cuts off `exclude: Features.LightDark` at 390; split the object across lines | S (pages) | `029` | — |
| `030` the accessibility status | Tests tagged by item and check; a committed report of the last full run; the status line and "What Kuiper provides" on each page; `025`'s cost on the facts line | S | `022`, `024`, `025`, `028` | 3: (d); 15: (a), (c) → 3 |
| `031` high contrast | `prefers-contrast: more` and a hand setting on `<html>`; text at 7:1; its own primitives (swatches ruled by the design lead under the owner's overnight delegation, 2026-11-15); glass solid; a toggle beside the theme toggle; every line at 4.5:1 | T | `029`, `028`, `031a`, `031b` (lane T order: `031a`, `031b`, `031`) | 3: (f) → 3; 4: → 4 |
| `031a` the index card redesign | The Components index card is redrawn: the owner found its thumbnail on the page's own paper, inside a white card on that paper, reads as background on background, and white examples sit white on white (the owner, 2026-11-15). Research how Carbon, Atlassian, Spectrum and Radix frame previews; a stage ground that differs from both the page and the card in every scheme; the thumbnails regenerated. Owner's answers: card B, the matted well; a public `sunken` role (`#DCD7CA` / `#0B0A07`) with restricted pairs, guarded by a lint and a browser test; `surface-sunken` for wells | T (first in the lane), S (index, thumbnails), I (lint test only) | `029` (scheme grounds); blocks `031b` and `031` | 6: held; 7: held |
| `031b` transparency signifies depth | Every item and site surface audited against the owner's rule: only a layer above other content (the bar, overlays, the scrim) is translucent; everything inside a layer is solid or unfilled. A lint forbids alpha fills, borders, `backdrop-filter` and container opacity outside the declared layers. Owner's answers: the hairline is solid; disabled controls take three solid roles; glass is always a layer. Adds `sunken-line` | T, I, S | `028`, `029`, `031a`; blocks `031` | 4: held |

Not a spec: **the Kuiper lockup mock-ups.** Drawn and put to the owner on 2026-11-15 ([`research/2026-11-15-kuiper-lockup.md`](research/2026-11-15-kuiper-lockup.md)). The owner's answer: the bar keeps the "pluto" lockup. Kuiper is Pluto's system, not a product with its own branding, so it gets no logo or wordmark; its name appears in the tab title and in text. Nothing is built.

### 0.14.0: The page standard, and a look of its own

| Spec | Scope | Lanes | Depends on | Moves |
|---|---|---|---|---|
| `032a` the aliases go | 0.14.0's first landing, a small change (`020` decision 15): remove the `pluto-theme` entry, the old context keys, `OLD_THEME_KEY` and its carry-over, the search alias, the `/view/field-keys/` test view and its line in `blocks.test.ts`'s view guard, and `scripts/rename-kuiper.ts`. The redirects stay. The 0.14.0 guide, at `/changelog/0.14.0/upgrade/`, lists the removals | all (small) | the `v0.13.0` tag | 14: held |
| `032b` ESLint | A spec from the structural review, T2 (the owner, 2026-11-17: ESLint with `eslint-plugin-svelte`, by a specification; [memo](research/2026-11-17-eslint.md); [spec](specifications/032b-eslint.md)): ESLint 10 and three plugins pinned exactly, no type-aware rules, items held to shadcn-svelte's own bar, the 43 findings fixed | E | `032a` | — |
| `032` the page standard platform | Guidance modules under `src/lib/site/guidance/`; live pairs with inert don'ts; anatomy on slots; keyboard data and its driver; "Test it" and "Your part"; a `source` field per entry; the voice checks that can be counted, as tests | S | `030` | — (machinery) |
| `033` the pilot | Guidance for `button`, `dialog`, `field`, `dropdown-menu`, `error-summary` | site guidance and examples | `032` | 2: 3 → 4 |
| `034` the part first | The frame's title and scheme switch on one row; the stage above y = 500 at 1440 | S (frames) | `032` | 7: 2 → 3 |
| `035` states in axe | Hover, pressed, disabled, invalid and open states driven and scanned, in both schemes | E | `022` | 3: (b) |
| `036` info, banner and count | An `info` tone (which `toast`'s `info` kind then takes; `toast.info` shipped with `026`); a page-level banner from `alert`; count and dot badges | T, then I | `031` | 1: held |
| `039` motion | Motion tokens by size of change; sheets, drawers and toasts slide; accordions open by height; nothing moves under reduced motion. Follows `036` in lane T since `038` moved to 0.15.0 (the owner, 2026-11-17) | T, then I | `036` | — |
| `040` installs by npm and pnpm | The smoke test installs into one scratch app per manager (§4.5) | E (smoke) | `025` | 10: held |

**A look of its own** (the owner, 2026-11-17: 0.14.0's theme gains visual identity; [synthesis](research/2026-11-17-visual-identity-synthesis.md) §4). Proposed specs, numbered when written. They move the look rows, 16–23, from 5 to 19 of 32. Every one passes the visual review.

| Spec | Scope | Lanes | Depends on | Moves |
|---|---|---|---|---|
| P0 the look instrument | `craft.ts` scores rows 16–19; a capture script for the visual review's screenshots; a masking script for the blind panel; rows 16–23 written into the scorecard's §2 | E | — | none; it scores the rest |
| P1 the fit-and-finish batch | Small changes, one at a time: the Foundations tables fit, "Ctrl K" on one line, the home command breaks between words, card titles share a line, one focus ring, cut code shows it continues, "Yellow" clears its card, the Type sample says "Kuiper" | S | P0 | 16: 0 → 3; 17: 0 → 2; 22: 2 → 3 |
| P2 motion on its own curve | The default transition curve is `--ease-standard` (one line in `src/app.css`) | T (small) | — | no look row |
| P4 one title, a ladder, a reading size | One h1 size and top across leaf templates; a real h3 step; prose at 16 px; heading weights only with the owner's yes | S, then T | P0 | 18: 0 → 3 |
| P5 the figure system | One figure frame; do/don't as paired figures; numbered anatomy from slots; a drawn diagram per foundation page; figures follow the scheme. Rides on `032`, piloted in `033` | S, site guidance | `032` | 20: 0 → 3 |
| P6 the home page, drawn | A first screen built from Kuiper's own parts, drawn from tokens; one message and one door per section | S | P7's first drawing | 19: 1 → 3; 21 (a) |
| P7 art drawn from tokens | A rules page; art as Svelte or SVG in the repository; composed index pictures; a short pictogram set; a test that every drawn colour is a token | S (Brand pages) | P0 | 21: 0 → 3; 23: 2 → 3 |
| P8 edge discipline | One left edge for the chrome's column; inline code in tables as tinted text; figures snapped to column spans | S | P1 | 17: 2 → 4 |
| P9 the page-header system | One header for every leaf, a figure slot on Foundations and Brand leaves; the part stays above y = 500 | S (frames) | `034` | 18 (c) held; 19 (b) |

P3 (a Kuiper name in the bar) is dropped: the bar keeps "pluto" alone, as ruled on 2026-11-15 (the owner, 2026-11-17).

### 0.15.0: Data pages, guidance everywhere, governance

| Spec | Scope | Lanes | Depends on | Moves |
|---|---|---|---|---|
| `037` batch B | Custom select, combobox, multi-select, slider, choice cards, toggletip, context menu. Combobox gets a 1,000-option cost case | N | `027b` (tag) | 1: 37 of 40; 15: (d) → 4 |
| `038` the data palette | Eight categorical colours, sequential and diverging scales, each measured for contrast and colour-blind distance | T, then I (chart) | `036` | 4, 5: held |
| `041` density, type and section grounds | A compact control density; a 20 px title step; named section grounds for headers and toolbars | T | `039` | 4: (d) |
| `042` batch C | Data table (TanStack Table, named), toolbar, page header, description list, tab nav, copy button, relative time. Data table gets a 10,000-row cost case | N | `041`, `027a`, `027b` | 1: held |
| `043`–`047` the rollout | The page standard, one spec per group: forms; overlays and navigation; surfaces and feedback; actions, data and code; the reduced set for blocks, fonts and libraries. Each also completes its items' keyboard data | site guidance, one group each | `033` | 3: (c) → 4; coverage → about 90% |
| `048` governance | A written interface-change rule; `meta.deprecated` naming the replacement; a built-token diff in every change review. First deprecations, found inert by `023`: `FieldLegend.variant`, `ToggleGroupItem.size` and `ToggleGroupItem.variant` | registry meta, scripts | `021` | 14: 2 → 3 |
| `049` notes and upcoming | Release notes grouped by kind; a feed; an "Upcoming" page generated from this file | S, `CHANGELOG.md` | `048` | 11: 3 → 4 |
| `050` the lint reads classes | Svelte's parser finds classes; prose is never linted; lint exceptions declared in item `meta`. Also from `023`: Tailwind's scan reads an installed item's comments, so a doc comment's word ("hidden", "grid") can add CSS to an app; a test holds item comments to add no selector | lint scripts | — | — |

The five rollout specs touch disjoint guidance modules and pages. They run at once.

### 0.16.0: Reach, and a designer's way in

| Spec | Scope | Lanes | Depends on | Moves |
|---|---|---|---|---|
| `051` right to left | Logical classes in every item; a direction switch in the frames; an RTL test | I, S (frames) | `043`–`047` | 13: (b) |
| `052` translatable strings | Every built-in English string an app can replace, with a policy page | I | `051` | 13: (c) → 3 |
| `053` sandbox and controls | "Open in StackBlitz" per example; controls generated from union and boolean props | S | `023` | 9: 3 → 4 |
| `054` the designer's start | A design start page and a theme and mode lab that writes the token copy an app owns | S | `021`, `031` | 10: 3 → 4; 12: 1 → 2 |
| `055` batch D | Calendar, date picker, date range picker, date field, time field, on `@internationalized/date` | N | `052` | 1: 38 of 40 |
| `056` search finds sections | Section hits through `015` decision 18's hook | S | — | 6: held |
| `057` file upload | A native file input with a drop target, from batch E | N | — | 1: 39 of 40 |

### 1.0.0: Stable

| Spec | Scope | Depends on |
|---|---|---|
| `058` the interface review | Every item's props, slots and exports read once more. Awkward names are fixed now, because from 1.0 a removal needs a deprecation first | all of 0.16.0 |
| `059` batch E, by rank | Command palette, tree view, menubar, resizable panes, number input, as re-ranked then | `058` |
| `060` the part first, again | Try for 4 (S ≤ 350, P ≤ 500) without breaking the page standard's order | `034` |
| `061` the 1.0 bar | Every target in §1 met, every item at the page standard, every status green in the full matrix | all |

The deprecation rule takes effect with the 1.0 tag.

## 3. 0.13.0 in detail

### The rename goes first, alone

`020` lands before any other 0.13.0 build. The reasons:

- **Every other spec touches what it renames.** `021` reshapes the token file. `026` and `027b` add context keys. `029` rewrites the theme item. Renamed last, each would be written once with `pluto` and again with `kuiper`, in the same release.
- **New items would be born with old names.** Toast and batch A would need their own migration lines for names no app ever installed.
- **One guide, built up.** `020` creates the "Upgrade to 0.13.0" page. Each later spec with an interface change adds its section. The guide grows as a ledger file.
- **It is mechanical.** A script renames; the tests and the scorecard show nothing else moved. The queue costs days, not a release.

While `020` builds, the wave-1 specifications are written and reviewed. Those are `context/` files, so they conflict with nothing.

### The waves

| Wave | Runs at once | Why this order |
|---|---|---|
| 0 | `020`, alone. The lockup mock-ups, the spec writing and the owner's scoped-schemes questions run beside it | It touches every file |
| 1 | `021` (T), `022` (E), `023` (I), `024` (S, perf), `025` (E, new files), `026` (N), `027a` (N), `027b` (N, after `022`, `025`, `026`) | One spec per lane. `022` and `025` share lane E but not files: config and screen readers against a new `scripts/cost/` |
| 2 | `028` (I), `029` (T), `030` (S) | `028` waits for `023` and the new items. `029` waits for `021`, and its alert edit waits for `023`. `030` waits for the matrix, the budgets, the cost figures and the forced-colours check |
| 3 | `031a` (T, then S), `031b` (T, I, S), `031` (T), in that order in lane T | `031a` adds the public `sunken` ground that `031b`'s lines and `031`'s swatches are measured on. `031b` adds the solid line and disabled roles that `031` covers. `031` needs `029`'s attribute pattern. The owner ruled on 2026-12-04 that none slips: 0.13.0 tags after all three (§6 Q6) |

**Cross-lane landings.** `026` builds in lane N but mounts `<Toaster>` in `app-shell`. That one edit lands after `023`. Engine faults that `022` finds in item source become small changes in lane I, queued behind `023`.

**`024` before `030`.** The Button page has 0 kB of headroom under its 380 kB budget. The status line and the cost figure add bytes to every component page. Per-template budgets must exist first, or `030` breaks the build on arrival.

**`024b`, `024c`, `024d`, `024e`, then one re-base, before `030`** (the design lead, at `024`'s landing, 2026-11-16). The four small changes land one at a time, all lane S but `024e` (lane I) and `024d` (the theme item's examples). Then one sweep re-bases all nine templates (`024d` added `kuiper-theme`), taking every fall without a ruling (`024` decision 4). `030` lands after it, so its stated cost meets the real headroom, and `component`'s CLS guard is back at 0.02 before `030` adds a status line near the top of every component page. `030`'s per-page cost must fit `kuiper-theme`'s headroom as well as `component`'s: 47.9 kB (510 − 462.1) at `024d`, until the re-base. **The scorecard for this set** (the design lead, at `024d`'s change review, finding 7): `024b`, `024c`, `024d` and `024e` re-run the scorecard with the re-base sweep, once, not one by one; the run log row names all four.

### `025`, component cost

What an app pays for an item, measured where it is paid: in the app.

- **How.** Each item is added to a minimal SvelteKit app by the CLI, reusing `tests/smoke/`'s scratch-app harness. The build is compared with an empty app's.
- **What.** Added JS and CSS, gzipped, with dependencies. Hydration time. For an interactive item, the latency of its main interaction, measured as INP is, under a 4× CPU slowdown in Chromium. Large-data cases join when their items exist: combobox at 1,000 options (`037`), data table at 10,000 rows (`042`).
- **Budgets.** Each item has one, from its measurement plus a stated margin. Going over fails the build. A budget rises only by a recorded ruling.
- **Shown.** The figure goes on each component page's facts line, through `030`.
- **Scored.** A proposed row 15, "Component cost": (a) per-item size published; (b) size budgets enforced; (c) runtime cost published; (d) large-data cases. Every system is scored on it. Kuiper leads on page weight; this makes the lead evidence.
- **Prior art.** The references rarely publish a per-item cost. Primer is said to track bundle size with `size-limit`. No clone here uses it, and `primer/react` is not cloned. `025`'s research memo checks Primer, Carbon and Spectrum before the rubric is fixed.

## 4. The measurement loop

The loop runs after every specification lands. It also runs before every tag. The `024b`–`024e` small changes are the one exception: they run it once, with their re-base sweep (§3).

1. **Build and score.** `bun run build`, then `scripts/bench/` as the scorecard's §8 says: `pluto.ts --rev <commit>` always; `site.ts --only pluto` and `depth.ts` when a page changed; `breadth.ts` when an item was added. From `025`, the cost run too.
2. **Write it down.** Replace the scorecard's "In short" table and the changed cells. Append one row to its run log. Note there if a rubric changed, and re-score every system on that row.
3. **Cite it.** The change review states the movement: the rows, the before and after, and the run log row. A spec that moved less than §2 predicts says why.
4. **Re-rank.** The design lead updates this file: §1's "now" column, the release totals, and the order of what remains. A spec whose row is already at target drops in rank. A gap that widened rises.
5. **Re-check the references.** Every fourth run, or when a newer memo covers one. A `?` changes only with a source.

`scripts/bench/` is committed (since `45a5f5c`), so every run scores the same instrument. `020` renames it to `kuiper.ts`, with a fallback to the old token path so older commits still score.

**Page budgets (`024`).** Every site page is held to its template's transfer, LCP and CLS budgets, each from the template's heaviest or slowest page plus a stated margin (`tests/e2e/budgets.ts`). A specification that adds weight to every page of a template states the cost in kB per page; it must fit the template's headroom or ask for a ruling. A budget rises only by a ruling recorded with its measurement, and falls at a re-base without one. Before each tag, the sweep runs: `PERF_SWEEP=1 bun --bun playwright test --project=perf --no-deps`. This rule takes effect when `024` lands.

## 5. Risks

- **The matrix's first run is unknown.** No item has run in Firefox, WebKit or under a screen reader. Each fault becomes a small change. Many faults would lengthen 0.13.0.
- **The suite triples.** 2,981 browser tests (measured by `022`) become about 8,900 across three engines. `022` must shard them, or the loop slows.
- **Ledger contention.** Seven wave-1 specs land through the same five files. Landing one at a time is slow but safe.
- **The rollout is mostly writing.** About 280 hours across `043`–`047`. It decides 0.15.0's date.
- **Row 7's 4 may conflict with the standard.** The header and facts sit above the first example. Reaching y = 350 may mean moving the facts below it.
- **The owner gates five things:** the `019` listen, the lockup, the scoped-schemes questions, the high-contrast swatches, and the CI choice below. Each waits on a reply, not on work.
- **Two pages stand for the catalogue.** Rows 2, 7 and 8 read Button and Dialog. Coverage and the status count (§1) guard against a score that moves while 70 pages do not.

## 6. Questions for the owner

Recommended option first. Answered questions keep their answer and its source.

**Q1. Where does the full matrix run?** Answered: GitHub Actions on the public repository (`decisions.md` at `beeb67e`; `022`'s landing notes hold its nine detailed answers).

**Q2. When does 0.13.0's build start?** Answered by events: the owner's `019` listen passed, 0.12.0's work ended at `dad6f76`, never tagged; the owner ruled on 2026-11-17 that 0.12.0 was never released (`020d`); `release/0.13.0` starts from `dad6f76`.

**Q3. Do old names keep working for one release?** Answered: yes, for every old name, the context keys included (`decisions.md` at `beeb67e`; `020` decision 4). The exceptions the owner chose in `020`: the token file path and the four old keyframes are not kept (`020` Q3, Q5).

**Q4. The scoped-schemes questions.** Answered with the memo's recommendations (`decisions.md` at `beeb67e`): `light-dark()` with a generated hex fallback, `.dark` as an alias for two minor releases, high-contrast primitives measured to 7:1 with swatches the owner approves, and 4.5:1 for non-text in high contrast. `029` and `031` carry them.

**Q5. What is 1.0?**
1. **The bar in `061`:** every target in §1, every page at the standard, every status green. The date follows the bar.
2. **The release after 0.16.0,** whatever stands then.

**Q6. How far does 0.13.0 go before its tag?** Answered (the owner, 2026-12-04): **everything as planned**, `028` through `031`, with `031a` and `031b` before `031`. Nothing moves to 0.14.0. The other options were to tag after `030` and move the `031` set, or to tag once CI is green and move `028` to `031`.

**Q7. What does the tag require of the screen-reader jobs?** Answered (the owner, 2026-12-04): **a reader's own bug may be ledgered.** A failure shown, with evidence, to be a fault in the screen reader or its browser pairing, not in Kuiper, takes a fault-ledger line with its reason, its evidence and a review date, and does not block the tag. Every other job must be green, and every other ledger line still blocks the tag. This amends constitution §4.4 and `022` Q3 ("the tag waits until this list is empty"). Its build is `022af`, in lane E. The other options were every shard green, or speech results advisory.

**Q8. May agents push?** Answered (the owner, 2026-12-04): **yes, landings, never tags.** An agent pushes `release/0.13.0` after each reviewed landing, so the `matrix` run is its evidence. Stale remote branches were pruned the same day: the merged lane-I worktree branch, `claude/elegant-brown-vrunf7` once its unlanded files were carried over, and `release/0.12.0` (`020d` Q1). Tags stay the owner's.

**Q9. May agents start CI by hand?** Answered (the owner, 2026-12-04): **probe runs and re-runs only.** An agent may dispatch a probe run (`022ag`) and re-run failed jobs of a `matrix` run on `release/0.13.0`. The mutation dispatch, and anything that makes or moves a release, stay the owner's. The other options were any dispatch, or only the owner.

**Q10. `022af`'s three owner questions.** Answered (the owner, 2026-12-04), from its spec review: the design lead drafts each upstream report in the reader line's memo, and the owner files it or not, from the owner's own account; public pages name the culprit reader and browser pairing, with the evidence and the review date; both of the spec's narrowings stand (no test reader-lined in every pairing that runs it; markup known to read correctly in every pairing makes the fault Kuiper's). `022af`'s Landing notes carry them.

**Q11. Stacked push runs.** Answered (the owner, 2026-12-05): **cancel superseded runs.** Once a newer push run on the same branch exists, an agent may cancel an older queued or running push run, since the newer run tests a superset. Every reviewed landing is still pushed; only the latest run is waited on. Probe runs and the owner's dispatches are never cancelled this way.

**Q12. Screen-reader decisions.** The owner, 2026-12-05: the design lead decides every screen-reader question (markup choices, probe and comparison runs, which faults are Kuiper's, ledger lines under `022af`) and records the ruling where it shapes the work. Agents may dispatch any probe run, a comparison run with `record=off`, and re-runs, for this purpose. The owner is asked only for what only the owner can do: filing upstream reports, a tag, a push of anything but the release branch.

