# 029c — Scheme chips and a cut snippet at 390

- **Status:** built 2026-12-05; waits for its change review and its visual review. Lane S, with one doc comment in `read-token` and one changelog sentence.
- **Date:** 2026-12-05
- **Author:** the lane-S builder of the 0.13.0 polish batch
- **Kind:** small change (`context/README.md`: fixes with no interface change, no new token or dependency). No research memo and no spec review. Its checks are seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `029`, `020f`.
- **Found by:** [`029`'s visual re-check](../reviews/029-scoped-schemes-visual-2026-12-05.md), R1 (minor) and R2 (polish); [`029`'s change re-check](../reviews/029-scoped-schemes-pr-2026-12-05.md), R1 and R2 (Low). The roadmap's `029c` row.

## The defects

1. **Visual R1.** Three `data-scheme="dark"` chips break as `data-` / `scheme="dark"` at 390 (`/start/light-and-dark/`, two sections; `/start/theme/`, Variables).
2. **Visual R2.** At 390, `/start/install/`'s `vite.config.ts` panel cuts `css: { lightningcss: { exclude: Features.LightDark } },` at its edge, the line the section exists to show, and the comment above it.
3. **Change R1.** T19's forced-colours case (`tests/e2e/expressive.spec.ts`) accepts either arm of the token in every engine, though each engine gives one. A regression that made Chromium read the wrong arm inside a scope would pass.
4. **Change R2.** `readToken`'s doc comment and the `read-token` changelog bullet say a dark part gives the dark value, and that forced colours still give the token's colour. Neither says that under forced colours Firefox resolves every part by its palette's scheme.

## The fixes

1. **Closed by `020f`**, which landed first: every prose chip is one box, so `data-scheme="dark"` moves whole to the next line. No `whitespace-nowrap` of its own.
2. `VITE_LINE` in `src/lib/site/start/install.ts` writes the `css` object one key a line, and the comment over two lines. Its longest line is 41 characters, which fits the panel at 390. The code copied is the same config.
3. T19's forced case expects each engine's value: Chromium and WebKit, the page's own scheme's arm on the page (the brand marks in light, paper in dark) and paper in the dark part; Firefox, the brand marks in both, with a comment naming its forced `color-scheme`. "Never the reader's colour" stays the reason.
4. The doc comment's forced-colours paragraph and the changelog bullet's forced-colours sentence gain the re-check's text: Firefox resolves every part by its palette's scheme, so a part in the other scheme reads the palette's arm (the light value under a light palette); Chromium keeps each part's. Words only: no code changes and no interface changes.

## The checks

1. `inline-code.spec.ts` (`020f`) covers `/start/light-and-dark/` and `/start/theme/` at 390.
2. `site.spec.ts`, "029c: at 390, every line of the install guide's vite.config.ts fits its panel": each code line's text ends inside the region's client box. Seen failing first.
3. T19's forced case, tightened. It is a check made stricter, so it is proven by mutation: with the probe appended to the root rather than the element, the old case passes and the new one fails.
4. Words, read by the change review.

## Landing notes

Built 2026-12-05 by the lane-S builder, after `020f` (`1e021aa`). Runs used `E2E_PREBUILT=1` on a port of their own.

### Seen failing first (EXECUTED)

- **Check 2,** on `020f`'s tree: fails in all six projects, naming the same two lines (Chromium: the comment 229 px past the panel, the `css` line 124 px past).
- **Check 3, by mutation:** `read-token.ts` with `document.documentElement.appendChild(probe)` in place of `at.appendChild(probe)`, built. The old T19 forced case passes in all six projects; the new one fails in `chromium-light` and `webkit-light` (the dark part reads the brand marks), and passes in the dark projects, where both arms there are paper, and in Firefox, where both are the brand marks. The mutation reverted.
- **The engines' values** (EXECUTED at `b7654ac`, a probe under `forcedColors: "active"`): Chromium and WebKit, light: page brand, dark part paper; dark: paper and paper. Firefox, light and dark: brand and brand, `read-page-mark-1` `#2d48d4`.

### After the fix (EXECUTED)

- Check 2 and T19's forced case: 12 of 12 in all six projects.
- **Ledgers:** `bun run build` regenerated `static/r/` and `static/v0.13.0/r/`: `read-token.json` alone changed, its comment. `bun run cost --sizes-only`: `read-token`'s sizes unchanged (602 B JS, 17 B CSS; the comment is stripped); the catalogue moved 381,449 → 381,435 B JS and 18,084 → 18,085 B CSS. `bun scripts/site/thumbnails.ts --hash-only` rewrote the hashes; no picture changes (the page set's pictures do not show the install guide or the comment).

### At the merge with `6585883` (EXECUTED, 2026-12-06)

- `022bi`, landed on the release meanwhile, added a smoke check: the `vite.config.ts` the install guide's run writes equals the kit's fixture (`site-add.test.ts`, "017 criterion 12", kit3 and kit2). With fix 2 the guide's config is ten lines and the fixtures held the one-line form, so the check failed in both kits after the merge (the full smoke run: 166 passed, 4 failed; the other two were `dev-loop.test.ts`'s 10 s timings under a load average near 200).
- The fix is the fixtures': `kit2`, `kit3` and `kit3-node` (which `022bi` says holds the line "as kit3 and kit2 hold it") write the `css` object as the guide does. The config is the same; only its layout changes.

### The look

Shots: [`../reviews/029c-scheme-chips-and-a-cut-snippet-at-390-visual-2026-12-05/`](../reviews/029c-scheme-chips-and-a-cut-snippet-at-390-visual-2026-12-05/), `before/` (`b7654ac`) and `after/` (this change, so `020f`'s chips show too), Chromium, full height, the sticky and fixed layers hidden, 1440 and 390, light and dark, lossless WebP; `results.json` counts each pair's changed pixels. Pages: the page set, `/start/install/`, `/changelog/`, `/components/read-token/`, `/start/light-and-dark/` and `/start/theme/`.

- `/start/install/`: the `vite.config.ts` panel is ten lines, each whole at 390 (+108 px at both widths).
- `/components/read-token/` shows the function's doc comment, so its new sentence adds 86 px; `/changelog/`'s bullet adds a line or two.
- Every page's footer reads `1e021aa`, this tree's commit, where the base reads `b7654ac`; the rest of each page-set diff is `020f`'s.
- **The scorecard:** no row moves.
- **Recaptured 2026-12-06** for the batch's visual review, after `release/0.13.0` moved: [`../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/`](../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/), `before/` (`6585883`) and `after/` (the batch's head, all six changes). `/start/install/` is 108 px taller at both widths (the ten-line panel, each line whole at 390); `/components/read-token/` 130 px at 1440, 151 px at 390. `020e`'s landing notes describe the set.

**The change review's Low 1, applied at landing (2026-12-06):** `read-token`'s doc comment and changelog bullet say Chromium and WebKit keep each part's colour under forced colours; `static/r` rebuilt.
