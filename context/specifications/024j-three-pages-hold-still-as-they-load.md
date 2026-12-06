# 024j — Three pages hold still as they load

- **Status:** built; awaiting its change review, and the design lead's ruling on `leaf`'s LCP (Landing notes, "The question"). No settled pixel moves, so there is no visual review (Landing notes, "Pixels").
- **Date:** 2026-12-06
- **Author:** the lane-S builder
- **Kind:** small change (AGENTS.md: a fix with no interface change, no new token or dependency). It touches four pages (the three probes and `dropdown-menu`, which has `native-select`'s facts line), through the one hook `024c` added. No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `024c` (the hook and `text-face.ts`). Lane S: `src/lib/site/page/text-face.ts`, `src/hooks.server.ts`, `tests/e2e/build-output.spec.ts`.
- **Found by:** the `perf` job of push runs 47602820289 and 47675993018, 2026-12-06 (`roadmap.md`, row `024j`).

## The defect

The `perf` job fails CLS on three probes, in both runs and on the retry (READ, the job logs):

| Page | CLS, 3 runs | Budget |
|---|---|---|
| `/start/` | 0.048, 0.048, 0.048 | 0.02 (`landing`) |
| `/components/native-select/` | 0.109, 0.089, 0.089 (0.088 in the earlier run) | 0.022 (`component`) |
| `/changelog/` | 0.1, 0.078, 0.1 (0.107, 0.107, 0.082 earlier) | 0.02 (`leaf`) |

On macOS the same build reads 0.0003, 0.0001 and 0.005 (EXECUTED). The difference is the fallback face. The site's stacks are `"Geist Variable", system-ui, sans-serif` and `"JetBrains Mono Variable", ui-monospace, monospace`. On the runner, Ubuntu 24.04, they fall back to DejaVu Sans and DejaVu Sans Mono, which are wider than macOS's. Lines that fit in the fallback on macOS wrap in DejaVu, then un-wrap when the face arrives.

**What moves (EXECUTED).** Playwright's own Ubuntu 24.04 image (`mcr.microsoft.com/playwright:v1.64.1-noble`), with `fonts-dejavu-core` added so `fc-match sans-serif` gives DejaVu Sans, as on the runner. Each page loaded under the perf profile, with a `layout-shift` observer and its `sources`:

- **`/start/`, 0.047 at 1,277 ms.** Geist was not preloaded. It finished at 1,251 ms; the first paint was at 892. A block above "Two commands" is one line shorter in Geist, so the main column and the page's side nav move up 22 px.
- **`native-select`, 0.109 at 1,768 ms.** Geist was preloaded (`024c`) and in by 661 ms. JetBrains Mono finished at 1,706. The facts line's last entry, "Based on shadcn-svelte's `native-select`", sits on a second row at (307, 260), 283 px wide, and moves to the end of the first row at (643, 234), 281 px wide. The page tools and the Examples section move up 26 to 28 px. The entry's `<code>` is 2 px wider in DejaVu Sans Mono, and the row has no 2 px to spare. This is `024c`'s shift, from the other face.
- **`/changelog/`, 0.053 at 1,716 ms, then 0.024 at 2,002 ms.** Neither face was preloaded. Geist finished at 1,573: the intro paragraphs re-wrap, and "Upgrade to 0.13.0" and the list under it move up 24 px. JetBrains Mono finished at 1,874: a list item with `<code>` chips ("`kuiper-theme`: Interface change. Renamed from `pluto-`…") loses a line, and the item under it moves.

**Proof.** With a face's file blocked (`page.route(…).abort()`), it never swaps (EXECUTED, one load each). Geist blocked: 0.0012, 0.0010 and 0.0014 on the three pages. JetBrains Mono blocked: `native-select` 0.0008, `/changelog/` 0.054 (Geist's shift alone), `/start/` unchanged. IBM Plex Sans blocked: no shift goes away.

The replica gives the runner's figures. `bun --bun playwright test --project=perf`, with `CI=true` and `E2E_PREBUILT=1`, in that container, on this tree's build: **3 failed, 23 passed**. `/start/` 0.048, `native-select` 0.109 then 0.089, `/changelog/` 0.1 then 0.078: the runner's own figures.

## The fix

Each page preloads the face that moved it, ahead of its scripts, through `024c`'s hook. `text-face.ts` gains `CODE_FACE` (JetBrains Mono's latin file) and a table, `FACES_BY_ROUTE`, whose first matching row wins:

| Route | Faces preloaded |
|---|---|
| `/(site)/components/native-select`, `/(site)/components/dropdown-menu` | Geist and JetBrains Mono |
| every other component page, `/(site)/components/<name>` | Geist (as at `024c`) |
| `/(site)/start` | Geist |
| `/(site)/changelog` | Geist and JetBrains Mono |
| every other route | none |

SvelteKit writes font preloads before its module preloads, so each face is among the first requests after the HTML. No byte is added: every site page already loads all three faces (EXECUTED, 110 pages unthrottled).

`dropdown-menu` is not a probe. It has `native-select`'s facts line ("Based on shadcn-svelte's `dropdown-menu`"), and it shifted 0.085 on Linux. No other component page shifts by more than 0.0065 there (EXECUTED, the sweep below), so no other needs the code face.

**Why only these pages.** A preload shares the throttled line with the stylesheet, so it delays the first paint. Under the profile, JetBrains Mono first costs a component page 130 to 200 ms of LCP (EXECUTED: the version that preloaded it on all 82, below). The table pays that only on the pages it holds still.

**Not chosen.**

- **Both faces on every page.** Built and measured first: LCP **+96 to +312 ms** on the six pages measured, most of them pages that do not shift. It would also hold the nine other pages that shift on Linux (INFERRED: the same two swaps; not swept).
- **The code face on every component page.** Built and measured second: `sidebar` +144, `button` +160, `label` +204, `chart` +128 ms, for pages that do not shift. `sidebar` and `chart` then failed their local LCP budgets (1,332 against 1,270; 1,076 against 1,010).
- **Metric-matched fallback faces.** These would hold every page still at no LCP cost. They change `--font-sans` and `--font-mono`, tokens in the theme every app installs. That is `024g`, a specification in lane T. Its check must use DejaVu, the fallback the runner has, not Arial (`024c`'s review measured `local("Arial")` missing on Linux).
- **Re-flowing the facts line or the changelog's text.** This would leave the swap and move settled pixels. `024c` ruled it out.

## The check

1. **Seen failing first,** `tests/e2e/build-output.spec.ts`, new: **"024j: three pages hold still as they load › every component page, /start/ and /changelog/ preload Geist's latin file, and native-select, dropdown-menu and /changelog/ JetBrains Mono's, each once before the first script; no other page preloads either"**. It writes the table out itself, rather than reading `FACES_BY_ROUTE`. On today's build it fails with exactly five lines (EXECUTED): Geist missing on `/start/` and `/changelog/`, and JetBrains Mono missing on `native-select`, `dropdown-menu` and `/changelog/`. It replaces `024c`'s test of the Geist preload, which said that no other page preloads it. `024c`'s "the text face's source file is on disk" stays, and a twin checks the code face's file.
2. **The perf job on Linux.** The replica above: 3 failed before the fix, 26 passed after.
3. After the fix, check 1 passes. `check`, `lint`, the literal lint, unit, `release-check --before-ci` and the three pages' Chromium tests stay green. The perf project's local LCP is the question below.

No budget, probe or harness file changes.

## Landing notes

Built by the lane-S builder on `release/0.13.0` at `abec4d2`, 2026-12-06. The machine's load average was 12 to 99 on 10 cores throughout. So each cost below comes from interleaved pairs of loads, the build before the fix against the build after, where the load falls on both sides.

Three versions were built, in this order: both faces on every page; then the code face on every component page; then this one. The first two are under "Not chosen".

### The figures

**CLS, the Linux replica** (Playwright's noble image with DejaVu; `CI=true E2E_PREBUILT=1 bun --bun playwright test --project=perf`), medians of 3:

| Page | Before | After |
|---|---|---|
| `/start/` | 0.048 | 0.001 |
| `/components/native-select/` | 0.109, then 0.089 on the retry | 0.001 |
| `/changelog/` | 0.1, then 0.078 on the retry | 0.001 |
| every other probe | `/brand/` 0.02; the rest 0.014 or less | the same, to 0.001 |

Before: **3 failed, 23 passed** (7.7 min). After: **26 passed** (5.8 min). Transfer moves by 0.1 kB at most on any probe (the preload links in the HTML). `dropdown-menu`, one throttled load each: 0.085 before, 0.0008 after.

**LCP, macOS, under the profile.** Three interleaved pairs, medians:

| Page | Before, ms | After, ms | Cost |
|---|---|---|---|
| `/start/` | 876 | 1,000 | +124 |
| `/changelog/` | 1,220 | 1,404 | +184 |
| `native-select` | 1,032 | 1,156 | +124 |
| `dropdown-menu` | 1,064 | 1,184 | +120 |
| `sidebar` (unchanged; the control) | 1,204 | 1,196 | −8 |

**The local perf project** (`E2E_PREBUILT=1 bun --bun playwright test --project=perf --no-deps`), run on the pre-fix build and then on this one, 15 minutes apart, at load 72 then 14:

- **Before: 3 failed, 23 passed.** LCP over budget on `code-editor` (1,064 against 1,050), `code-languages` (1,132 against 1,050) and `/changelog/` (1,184 against 1,160). That is the machine's load: `024`'s and `029`'s figures for these pages sit under their budgets.
- **After: 4 failed, 22 passed.** The same three: `code-editor` 1,100, `code-languages` 1,064, `/changelog/` **1,400**. And `/components/` 2,772 against 2,720. That page did not change (2,716 before), so the fourth is load.
- CLS reads 0 on every probe, before and after. macOS's fallbacks do not shift these pages much.

### The question (for the design lead)

The fix costs about 120 to 185 ms of LCP on the four pages it touches, under the profile. `024c` accepted 44 to 96 ms for Geist alone. Three of the pages have room under their budgets: `/start/` against `landing`'s 1,090 ms, and `native-select` and `dropdown-menu` against `component`'s 1,270 (INFERRED from their before figures plus the cost). **`/changelog/` does not.** `leaf`'s budget is 1,160 ms, from `/changelog/`'s 1,008 plus 15%. `029`'s back-to-back runs read it at 1,120 (READ, `budgets.ts`). Plus 184, that is about 1,300. The CI runner reports LCP and does not gate it (`ci: null`), so the `perf` job goes green. The local gate will fail `leaf` on LCP until a ruling. The page needs both faces: Geist alone leaves JetBrains Mono's 0.024, over the 0.02 floor.

1. **(Recommended) Land this, with a ruling that raises `leaf`'s LCP figure by the measured cost.** Re-measure `/changelog/` back to back, base and head, on a quiet machine, as `029` did, and write the figure and the ruling into `budgets.ts`. `024g` would make the preloads unneeded, and the figure would fall at the re-base after it.
2. **Hold this and build `024g` first.** It costs no LCP, and it holds every page that Linux moves, not only these. It is a lane-T spec with owner choices (it changes `--font-sans`, `--font-mono` and the theme that apps install). The `perf` job stays red until it lands.
3. **Land the other three pages now, and leave `/changelog/` to `024g`.** The `perf` job stays red on one probe until then.

### Nine more pages shift on Linux

They are not probes, so the `perf` job does not see them. The release sweep runs on macOS, so it does not see them either. Under the replica, one throttled load each of all 110 pages (EXECUTED, before the fix), the pages over 0.02 besides the three: `/foundations/tokens/` 0.136, `/brand/products/` 0.116, `/components/dropdown-menu/` 0.085 (held still by this change), `/start/theme/` 0.073, `/changelog/0.13.0/upgrade/` 0.070, `/foundations/accessibility/` 0.067, `/foundations/colour/` 0.042, `/start/modes/` 0.033, `/start/light-and-dark/` 0.030. After the fix, all but `dropdown-menu` read the same (EXECUTED). Each is a Geist or JetBrains Mono swap. A reader on Linux sees them jump. This is evidence for `024g`, and for a sweep on Linux before a tag.

`/brand/` reads 0.02 on the runner before and after: exactly its budget. One more pixel of shift there fails the job. The IBM Plex swap on the landings is `024h`'s.

### Pixels

No settled pixel moves. The three pages, at 1440 and 390, light and dark, were screenshotted after `document.fonts.ready`, from the build before the fix and the build after it. All twelve are **byte for byte the same** (EXECUTED). What changes is the frames before the faces arrive, which is the fix. So there is no visual review, and no screenshots are kept in `reviews/`.

### The gate

- `bun run check`: **0 errors, 0 warnings**, 2,506 files. `bun run lint`: clean. `bun scripts/lint-literals.ts`: 0 literals, 2 allowances.
- `bun test ./tests/unit`: **2,680 pass, 0 fail**. An earlier run, at higher load, timed out 4 thumbnail-hash tests at 5 s. `bun test ./tests/unit/thumbnails.test.ts --timeout 30000` then passed 16 of 16.
- `bun scripts/site/release-check.ts --before-ci`: **exit 0**, with its four named skips.
- `E2E_PREBUILT=1 bun --bun playwright test --project=chromium-light --project=chromium-dark --grep "/start/|/changelog/|native-select|dropdown-menu|[Cc]hangelog|\bStart\b|024c|024j"`: **207 passed, 14 skipped** (the forced-colours tests that run in light only). That covers the four pages' axe, theme, spacing, inline-code and site tests, and all of `build-output.spec.ts`'s `024c` and `024j` tests.
- The perf project: above. Green on Linux; locally, the LCP question.
- Not run: Firefox, WebKit, smoke and the screen-reader suites. The change is font `<link>`s in four pages' heads.
- **The scorecard** was not re-run by the builder: no item, count or page text changed. Row 8 reads Button, which this change does not touch. The landing re-runs it (AGENTS.md).
