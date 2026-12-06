# 020e — The site's CSS reads no scripts

- **Status:** built 2026-12-06; waits for its change review and its visual review. Lane S (one line in the site's root stylesheet).
- **Date:** 2026-12-06
- **Author:** the lane-S builder of the 0.13.0 polish batch
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in the site's one root stylesheet). No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `020a` (the rule and its check).
- **Found by:** `028`'s build. The roadmap's `020e` row.

Terms. _Automatic detection_ is Tailwind's scan of every file `.gitignore` does not exclude for words that look like class names. Each word that names a utility becomes a rule in the built CSS, whether or not a page uses it.

## The defect

`020a` stopped Tailwind reading `context/` and `tests/` into the site's stylesheet. It still reads `scripts/`. A script's comment, lint sample or cost fixture that names a class adds that rule to every page. EXECUTED on this branch, `src/routes/layout.css` without the fix, through `@tailwindcss/oxide`'s scanner: 16 classes in the site's CSS are named only under `scripts/`. Among them are `bg-red-500` and `text-white` (from the literal lint's comment, `scripts/lint-literals.ts`), `p-[13px]`, `bg-[red]` and `[margin:13px]` (its samples), and `w-32`, `border-x`, `drop-shadow`, `duration-300` and `whitespace-normal`. With `bg-red-500` and `text-white` come two theme variables no token defines, `--color-red-500` and `--color-white`.

## The fix

One line in `src/routes/layout.css`, beside `020a`'s two: `@source not "../../scripts";`, and its comment names `scripts/`. `src/app.css`, the theme an app installs, is not touched (lane T). No token, no interface and no item changes. No page uses a class only a script names, so no page should move; the shots below say whether one does.

## The check

1. **The unit check,** `tests/unit/css-sources.test.ts` (`020a`'s): `scripts` joins its excluded folders, so "no class in the site's CSS is found only under scripts/" runs, and the stylesheet must hold the new line. A fixture, `tests/unit/fixtures/css-sources/scripts-excerpt.ts`, copies the literal lint's comment, so the check proves it reads `scripts/`'s classes (`bg-red-500`, `text-white`). Seen failing first.
2. **The build,** `tests/e2e/build-output.spec.ts`, "020a": the built CSS holds no `.bg-red-500` and no `.text-white`.
3. **The look:** before-and-after shots, below.

## Landing notes

Built 2026-12-06 by the lane-S builder, sixth of the polish batch, after `028a`.

### Seen failing first (EXECUTED)

- `css-sources.test.ts` with `layout.css` as on `release/0.13.0`: **2 failed, 5 passed.** "No class … only under scripts/" names the 16 classes; "the root stylesheet holds …" finds two `@source not` lines, not three.
- The built CSS without the fix (the stopped build's capture) holds `.bg-red-500{background-color:var(--color-red-500)}` and `.text-white{color:var(--color-white)}`; with it, neither.

### After the fix (EXECUTED)

- `css-sources.test.ts`: 7 of 7.
- **Ledgers:** no item's source changes, so `static/r/` and the cost report do not move. `layout.css` is in every picture's hash, so `bun scripts/site/thumbnails.ts --hash-only` rewrote every hash; no picture changes.

### The look

Shots: [`../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/`](../reviews/020e-020f-029c-031c-028e-028a-polish-batch-visual-2026-12-06/), one folder for the whole batch (`020f`, `029c`, `031c`, `028e`, `028a` and this). `before/` is `release/0.13.0` at `6585883`; `after/` is the batch's head, merged with it. Chromium, full height with the sticky and fixed layers hidden, 1440 and 390, light and dark, lossless WebP (a page taller than 16,000 px in tiles `-t1`, `-t2`, …). `results.json` gives each pair's sizes and, where the heights match, its changed pixels. Pages: the page set (home, `/components/`, Button, Dialog, Foundations › Type and › Colour); the pages the batch touches (`/changelog/`, `/start/light-and-dark/`, `/start/theme/`, `/start/install/`, `/foundations/tokens/`, and the `read-token`, `kuiper-theme`, `code-editor`, `code-languages`, `search-field`, `spinner`, `status` and `toggle-group` pages); and Button, Search field and Toggle group under forced colours (`-forced`).

- This change moves no pixel of its own: the 16 rules it drops style nothing a page draws, and every height and pixel change in the set is one of the other five's, named in their landing notes. Each page's footer reads the head's commit where the base reads `6585883`.
- **The scorecard:** no row moves.
