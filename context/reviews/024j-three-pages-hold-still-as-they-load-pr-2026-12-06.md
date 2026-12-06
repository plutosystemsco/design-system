# Review of 024j — Three pages hold still as they load

- **Date:** 2026-12-06
- **Status:** in review; land with fixes. Does not land yet: finding 1 (the `leaf` LCP ruling, and the figure it writes, come first).
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `abec4d2..de87712` (`bb73136` the specification, `de87712` the change): `src/lib/site/page/text-face.ts`, `src/hooks.server.ts`, `tests/e2e/build-output.spec.ts`, and `context/specifications/024j-three-pages-hold-still-as-they-load.md`.
- **Re-ran:**
  - `bun run build` on `de87712` → exit 0, 110 twins.
  - `bun run check` → **0 errors, 0 warnings**, 2,506 files. `bun run lint` → clean. `bun scripts/lint-literals.ts` → 0 literals, 2 allowances.
  - `bun test ./tests/unit` → **2,680 pass, 0 fail**, exit 0 (no timeout, so no `--timeout 30000` re-run was needed).
  - `bun scripts/site/release-check.ts --before-ci` → **exit 0**, with its four named skips.
  - `E2E_PREBUILT=1 bun --bun playwright test --project=chromium-light tests/e2e/build-output.spec.ts` → **33 passed**.
  - `E2E_PREBUILT=1 bun --bun playwright test --project=chromium-light --grep "/start/|/changelog/|native-select|dropdown-menu|[Cc]hangelog|\bStart\b|024c|024j"` → **112 passed**, exit 0.
  - **The check, seen failing.** `abec4d2` built in a scratch copy, with this change's `build-output.spec.ts` (and `text-face.ts`, for the import only) laid over it: the `024j` test **failed with exactly the five lines** the specification names (Geist missing on `/start/` and `/changelog/`, JetBrains Mono on `native-select`, `dropdown-menu` and `/changelog/`); the two on-disk tests passed. On `de87712`'s build it passes.
  - **The Linux replica.** Playwright's `v1.64.1-noble` image, `fonts-dejavu-core` added (`fc-match` then gives DejaVu Sans for `sans-serif` and `system-ui`, DejaVu Sans Mono for `monospace`; without it the image falls back to WenQuanYi Zen Hei), the builder's `probe.ts` unchanged, the base build and the head build. Results below.
  - **LCP pairs on macOS.** Five rounds, before and after interleaved, **the order alternating each round**, under the perf profile; load average 4 to 9. Results below.
  - **Settled pixels.** The builder's `shots.ts` with `dropdown-menu` added: four pages, 1440 and 390, light and dark, from both builds. Results below.
  - Not run: the perf project end to end, Firefox, WebKit, `chromium-dark`, smoke, screen readers. The change is font `<link>`s in four pages' heads.

## The cause

**It holds.** The probe scripts (`probe.ts`, `setup-replica.sh`, `ab.sh`, `shots.ts`) do what the specification says: serve `build/` over `Bun.serve` with gzip as `perf.spec.ts` does, apply the same profile (1280 × 900, 150 ms, 1.6 Mbps, CPU × 4), and record each `layout-shift` with its sources and each font's resource timing.

Re-run in the replica (EXECUTED), one verbose load each, then three interleaved rounds:

| Page | CLS before | CLS after |
|---|---|---|
| `/start/` | 0.0481, 0.0481, 0.0481, 0.0481 | 0.0012 in all four |
| `native-select` | 0.0887, 0.0887, 0.0887, 0.0885 | 0.0008 in all four |
| `/changelog/` | 0.0999, 0.0780, 0.0999, 0.0780 | 0.0008 in all four |
| `dropdown-menu` | 0.1053, 0.1053, 0.1053, 0.0848 | 0.0008 in all four |
| `sidebar` (control) | 0.0008 | 0.0008 |

These are the runner's figures (0.048; 0.089 to 0.109; 0.078 to 0.1). The shifts land when the faces arrive: on `native-select` at 1,757 ms, with JetBrains Mono done at 1,684; on `/changelog/` at 1,703 and 1,997 ms, with Geist done at 1,597 and JetBrains Mono at 1,891. After the change both faces are requested at 177 to 184 ms and done before the first paint.

## The preload

Right on every count (EXECUTED, the head build and the replica's resource timing):

- `rel="preload" as="font" type="font/woff2" crossorigin`, the form SvelteKit writes.
- **The exact hashed file the CSS asks for.** `geist-latin-wght-normal.BgDaEnEv.woff2` and `jetbrains-mono-latin-wght-normal.B9CIFXIH.woff2` are the files in `_app/immutable/assets/0.*.css`, the only stylesheet that names them.
- **Before the scripts.** Lines 6 and 7 of `/changelog/`'s head, then `start.*.js`'s `modulepreload`.
- **No double download.** One resource entry per face on every page, before and after. A CORS preload matches the stylesheet's CORS font fetch.

## Acceptance criteria against evidence

1. **The check, seen failing first, then passing** — met: EXECUTED, five lines on `abec4d2`'s build, passing on `de87712`'s.
2. **The perf job on Linux: 3 failed before, 26 passed after** — met for CLS: EXECUTED, the four pages in the replica above. The full perf project in the replica is READ (the builder's run), not re-run.
3. **Check, lint, literal lint, unit, `release-check --before-ci`, the pages' Chromium tests green** — met: EXECUTED, counts above (`chromium-light` only).
4. **No budget, probe or harness file changes** — met: READ, the diff touches three code files and the specification.
5. **No settled pixel moves** — met, and widened to the fourth page: EXECUTED, finding 4.
6. **The per-page choice, against the two broader versions** — met: READ. The builder's two rejected versions are described with figures (+96 to +312 ms; `sidebar` and `chart` then over their budgets). I did not rebuild them. The reasoning holds: a preload is a bandwidth cost on every page that carries it, and the measured shift is on four pages.
7. **The LCP cost, measured fairly** — met, with a caveat: the builder's macOS pairs ran before-then-after in a fixed order. My pairs alternate the order and agree:

| Page | Before, ms (median of 5) | After, ms | Cost | Builder's cost |
|---|---|---|---|---|
| `/start/` | 888 | 988 | +100 | +124 |
| `native-select` | 1,048 | 1,200 | +152 | +124 |
| `/changelog/` | 1,228 | 1,396 | **+168** | +184 |
| `dropdown-menu` | 1,092 | 1,196 | +104 | +120 |
| `sidebar` (control) | 1,248 | 1,244 | −4 | −8 |

The replica's three rounds (noisier, a Docker VM) give the same shape: +172, +128, +228, +92, and the control +44.

## Findings, most severe first

1. **Medium: `/changelog/` fails the local `leaf` LCP gate, and the figure its recommended ruling would write is not measured** (`tests/e2e/budgets.ts:342`; the specification's Landing notes, "The question").
   Failure: on the head build `/changelog/` reads 1,356 to 1,408 ms under the profile (EXECUTED, above) against `leaf`'s 1,160. On a quiet machine, `029`'s 1,120 plus the measured 168 to 184 is about 1,290 to 1,300 (INFERRED). The release machine's perf project fails `024 paint: leaf: /changelog/` until a ruling, and the specification's own run shows it (1,400). Option 1 says to re-measure back to back on a quiet machine, but that has not been done, so the number a ruling would write does not exist yet.
   Fix: record the design lead's answer to "The question" in the Landing notes before landing. If option 1: measure `/changelog/` base and head back to back on a quiet machine, as `029` did. Write that median, and a ruling naming this landing, into `leaf`'s `lcp` figure in `budgets.ts` in the same landing. Amend the "No budget … file changes" line and the Kind line to say so. If option 3: make the two edits under "The options" below, and leave `/changelog/` in `024g`'s row.

2. **Low: a renamed page loses its preload, and nothing notices** (`src/lib/site/page/text-face.ts:53-68`; `tests/e2e/build-output.spec.ts:698-707`).
   The table keys on route ids. The test keys on paths, written out, so a changed route id on the same path fails the test (good). A renamed path does not. Failure: rename `src/routes/(site)/components/dropdown-menu/`. The row's regex then matches nothing. `"/components/dropdown-menu/"` is no longer in `SITEMAP`, so the test never asks for it and passes. `dropdown-menu` is not a perf probe, so its 0.085 returns on Linux unseen. (The three probes are guarded indirectly: `budgets.test.ts` requires a probe to be one of its template's pages, and the CI perf job would then fail CLS.)
   Fix: in the `024j` describe block, before the loop: `const paths = SITEMAP.map((s) => s.path); for (const p of [...CODE_PAGES, "/start/"]) expect(paths, \`024j: ${p} left the sitemap; move its row in FACES_BY_ROUTE\`).toContain(p);`. Optionally, for each listed path, `expect(facesFor("/(site)" + p.replace(/\/$/, ""))).toEqual(expected(p))`, which ties the table to the written-out list in one line each.

3. **Low: a new page that wraps in DejaVu gets no guard, and the follow-up is not filed** (the specification, "Nine more pages shift on Linux"; `context/roadmap.md` untouched).
   Failure: a new component page whose facts line sits within a few pixels of wrapping (for example a long stock name with three modes) shifts on Linux. It is not a probe, and the release sweep runs on macOS, so neither sees it. The nine pages the builder measured (`/foundations/tokens/` 0.136 down to `/start/light-and-dark/` 0.030) are in the same state today. The specification calls this evidence for `024g` and for a Linux sweep before a tag, but no roadmap line carries it.
   Fix: at landing, add to `roadmap.md` row `024g` (or a new lane-S row): "a CLS sweep of every page in the Linux replica (024j landing notes) before a tag; nine pages over 0.02 on 2026-12-06". Add one sentence to `text-face.ts`'s header: "A page added to this table was measured in the Linux replica (024j landing notes); a page that wraps there and is not listed shifts on Linux until `024g`."

4. **Low: the pixel evidence covered three of the four pages it touches** (the specification, Landing notes, "Pixels").
   `dropdown-menu` gains the code face too, and was not shot. I shot all four pages, 1440 and 390, light and dark, from both builds (EXECUTED). **16 of 16 are pixel for pixel the same** over the whole page. One caveat on my harness: my base build was made outside git, so its footer lacks the "commit" and "built" lines, and each "after" picture is 44 px taller at the foot. Above that, nothing differs. Two runs of the head build were also identical, so the shots are deterministic.
   Fix: the "Pixels" paragraph reads "four pages, sixteen shots, byte for byte the same (twelve by the builder, sixteen by the change review)".

5. **Low: a comment names the wrong cause** (`src/lib/site/page/text-face.ts:55-56`).
   "the two component pages whose stock name is longest" is not so: `use-highlighted-code`'s stock name has 20 characters, and these two have 13. What sets them apart is the facts line's whole width (its modes too), which sits 2 px short of a row in DejaVu Sans Mono.
   Fix: "024j: JetBrains Mono re-wrapped the facts line's `<code>` on the two component pages whose facts line sits within 2 px of a row in DejaVu Sans Mono (024j's Linux sweep)."

## The options in "The question"

Weighed, not decided. Common ground: the CI runner reports LCP and does not gate it (`ci: null`), so on CI only CLS decides. Each option keeps `/start/`, `native-select` and `dropdown-menu` the same. They differ only on `/changelog/`.

1. **Land all four, and raise `leaf`'s LCP figure.**
   - Gains: the `perf` job goes green now, and the matrix run can be the release's evidence again.
   - Costs: about 170 to 185 ms on `/changelog/` for every reader under the profile, until `024g` lands.
   - Costs: the guard loosens on all 14 `leaf` pages, and 13 of them do not pay the cost. The budget would go from 1,160 to about 1,300 (INFERRED), so a 140 ms regression on `/foundations/tokens/` or `/start/install/` would pass.
   - Costs: it needs one more quiet-machine measurement (finding 1), and a ruling that moves a budget, as `029` did.
   - `024g` is held behind `031` in lane T, so the raised figure may stand for a while. The re-base after `024g` takes the fall back without a ruling (`024` decision 4).
2. **Hold all four for `024g`.**
   - Gains: no LCP cost anywhere, and it fixes the nine non-probe pages too.
   - Costs: the `perf` job stays red on three probes for as long as `024g` takes. `024g` is held, owner-gated (it changes `--font-sans`, `--font-mono` and the theme apps install), and not yet specified.
   - Costs: a red job hides new failures, and `release-check` wants a green matrix push run before a tag.
   - Costs: `024g`'s fallbacks must be tuned against DejaVu as well as Arial, and `024c`'s review measured `local("Arial")` missing on Linux. That makes it harder, so slower.
   - Holding the three pages that cost nothing against their budgets gains nothing.
3. **Land three now, and leave `/changelog/` to `024g`.**
   - **Cleanly separable in this diff.** Delete the `/(site)/changelog` row in `FACES_BY_ROUTE` (`text-face.ts:65-67`). In the test, drop `p === "/changelog/" ||` from `expected` and `"/changelog/"` from `CODE_PAGES`, and shorten the title. Then edit the comments that name `/changelog/` (`text-face.ts`'s header; the test's describe comment) and the specification's tables. Nothing else depends on the row. The base build shows the remaining expectations already hold for every other page.
   - Gains: no budget moves, and three of three probes stop failing for the cost of 100 to 150 ms on pages with room (`/start/` 988 against 1,090; `native-select` 1,200 and `dropdown-menu` 1,196 against 1,270, measured at load).
   - Costs: the `perf` job stays red on one probe, `leaf`'s `/changelog/` (CLS 0.078 to 0.1). That is the same release cost as option 2, for that one page.
   - There is no half step. Geist alone on `/changelog/` leaves JetBrains Mono's 0.024, over the 0.02 floor (the builder's block test), and still costs about 120 ms against a budget with 40 ms of room.

In short: option 3 is clean to cut. But it only defers `/changelog/`'s decision, and it keeps CI red to do so. Option 1 trades a looser `leaf` guard for a green job now. Option 2 is option 3 with three more red probes and no gain. Whichever is chosen, finding 1's measurement is what the ruling should cite.

## Constitution checks

- §4.1 source, not a package: met. `hooks.server.ts` and `text-face.ts` are site code. No registry item, item source or theme CSS changes.
- §4.3 tokens are the one source: met. No colour or size. `--font-sans` and `--font-mono` are untouched (that is `024g`'s).
- §4.4 accessible, and proven: met for what this touches. The four pages' axe, theme, spacing and inline-code tests passed in `chromium-light`. Holding text still as it loads helps readers who track a line.
- §4.5, §4.6 pinned and named dependencies: met. No dependency; `bun.lock` untouched.
- §5 small change: the Kind line says it touches four pages through one hook. That is `024c`'s precedent, which touched every component page the same way. It stays a small change unless option 1 brings a budget ruling into the same landing (finding 1). Then the Kind line should say so.
- §5 visual review: none needed. No settled pixel moves (finding 4: 16 of 16). Only the frames before the faces arrive change, and that is the fix.
- §5 scorecard: not re-run by the builder. No item, count or page text changed. Row 8 reads Button, whose route row is unchanged (INFERRED: no movement). The landing re-runs it.
- §6: no prior art copied. Nothing pushed. This review is committed alone.

## Verdict

Does not land yet: finding 1. Land with fixes once the design lead's answer to "The question" is in the Landing notes, with a quiet-machine `/changelog/` figure if the answer is option 1. Findings 2 to 5 are write-ins.

## Disposition

By the builder, 2026-12-06, after the owner chose option 1. Details are in the specification's Landing notes: "The owner's answer", "`leaf`'s figure, measured back to back", "The change review's fixes" and "The gate, after the merge and the fixes".

1. **Fixed.** `/changelog/` measured base and head back to back, twice, at a 1-minute load of 5.5 to 7.4: base 1,204 and 1,208, head 1,380 and 1,384 (+176). `leaf`'s figure is now 1,384, with decision 1's 10% margin (spread 1.7%): **1,530 ms**. The ruling names the 024j landing notes. `budgets.test.ts` holds the figure, the budget and the ruling. The local perf project at load 2 to 4: **26 passed**, `/changelog/` 1,360. The base alone now reads over the old 1,160.
2. **Fixed** as written. The sitemap check and the `facesFor` check, seen failing by mutation.
3. **Fixed.** `roadmap.md` row `024k`, and the sentence in `text-face.ts`'s header.
4. **Fixed.** The "Pixels" paragraph cites the review's 16 of 16.
5. **Fixed** as written.
