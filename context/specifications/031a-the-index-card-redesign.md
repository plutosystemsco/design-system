# 031a — The index card redesign

- **Status:** Ready to build, first in lane T in wave 3, after `029`. Its reviewer found it ready on the third look, with a cross-check that `031a`, `031b` and `031` agree ([`../reviews/031a-the-index-card-redesign-spec-2026-11-15.md`](../reviews/031a-the-index-card-redesign-spec-2026-11-15.md), "Third look"). The owner answered Q1 to Q5 on 2026-11-15, Q1 changed to B the same evening (Landing notes). **Built** on the worktree branch `worktree-agent-ab515d010429a9f7b`, from `release/0.13.0` at `ab13ff4` (2026-12-05); reviewed (a change review and a visual review, 2026-12-05), the design lead's checkpoint made, and every finding answered (Landing notes, "Review response"); its re-checks answered too (Landing notes, "Review response, the re-checks" and "…, the second visual re-check"); it waits for the visual review's next look. History:
  - The spec review, [`../reviews/031a-the-index-card-redesign-spec-2026-11-15.md`](../reviews/031a-the-index-card-redesign-spec-2026-11-15.md), said **revise**. Its first re-check said **ready**, with R1 to R4. Its second re-check, after the owner's answers, said **revise**, with S1 to S6 and ten items for card B. All are answered under "Review response".
  - The owner answered Q1 to Q5 (Landing notes). Q1 changed the same day from A to **B, the matted well**. Q2 chose a **public role**, which this spec had not recommended. Q5 chose to **restrict the pairs**.
  - The design lead ruled on the second re-check's findings under the owner's overnight delegation (Landing notes, "The design lead's rulings"). No question is open.
- **Date:** 2026-11-15
- **Author:** the spec author for `031a`, for the design lead
- **Kind:** a feature in lane T and lane S.
  - **Lane T:** one public colour role, two primitives, one utility and the contrast file's rows.
  - **Lane S:** the Components index, redrawn as card B; the thumbnail script; every thumbnail.
  - **Interface changes:** additive only.
    - `kuiper-theme` gains the role `--sunken`, its utility `bg-sunken`, and the utility `surface-sunken` (decision 1b).
    - The token files gain two primitives and one role per scheme. The contrast file gains `sunken`'s allowed rows and a `restricted` block (decision 1a).
    - No existing name, value or default changes. An installed app is unaffected until it adds `kuiper-theme` again.
  - One changelog bullet (decision 11). No dependency.
- **Lanes:**
  - **T, first:** the primitives, the role, `surface-sunken`, the contrast rows, the validator's new key, and what `build:tokens` writes from them. It queues after `029` and before `031b` and `031` (Knock-ons).
  - **S:** `src/routes/(site)/components/+page.svelte`, `scripts/site/thumbnails.ts`, `src/lib/site/thumbnails/`, and the site's contrast tables and tokens page.
  - **I, by test only:** a new literal-lint rule over item files (test 12). No item's source changes.
  - **Overlap with `030`:** `030` is also lane S, in wave 2. It touches the component pages, `scripts/status/`, `package.json`'s `build` and the release check. It does not touch `/components/` or the thumbnail script (READ, `030`). The two share no file.
- **Written against the renamed and scoped tree.** `020` merged at `44cec73`, so the tree reads `kuiper`: `kuiper-theme`, `tokens/kuiper.tokens.json`. `029` lands before this. So every colour is one `light-dark()` pair, a scheme is set by `data-scheme`, and the index's pictures carry `data-thumb-scheme` (`029` decision 15).
  - The picture forecasts ran on the main tree's existing `build/`, the 0.12.0 site, with `pluto-theme` in place of `kuiper-theme`. No colour it paints is renamed.
- **Depends on:**
  - `029`: the pairs, `data-scheme`, `data-thumb-scheme`, the fallback, decision 7's rule that every colour key gets a utility, and the `--surface-*` copies.
  - `021`: the DTCG files and `$description`.
  - `024`: the `index` template's budget.
  - It honours `019a` decision 3 (transparency signifies depth), `011` decision 6 (fields and `surface-plain`), and `028`'s finding that forced colours paint a transparent border in Chromium and Firefox.
- **Blocks:**
  - **`031b`:** it extends `surface-sunken` and the capture rule, adds `sunken-line`, and writes two disabled rows into the `restricted` block (decision 1b; Knock-ons).
  - **`031`:** it adds `sunken`'s rows under `more` and re-derives three light swatches (Knock-ons).
- **Ranked by:** [`../roadmap.md`](../roadmap.md) §2, 0.13.0, row `031a`, depends on `029`. The owner's Q2 answer grows the row's lanes from S to T and S; the roadmap entry is the design lead's to update.
  - Scorecard rows 6 and 7: held. Row 4, theming: held (one role added).
- **Research it stands on:**
  - [`../research/2026-11-15-index-cards.md`](../research/2026-11-15-index-cards.md), cited as *the memo*, by section. Its §2 Spectrum row is corrected here (review finding 8). Its §6 byte figures are replaced by the pipeline's (decision 9).
  - Its exhibit, [`../research/2026-11-15-index-cards/`](../research/2026-11-15-index-cards/): the mock-ups, `probe.ts`, `probe-bytes.json` and `colour.py`.
  - *The review*, and its probes in the session scratchpad, `031a-review/`.
  - *The revision probe*, in the session scratchpad, `031a-rev/`:
    - `thumbs.ts`: the real thumbnail script with decision 7, at the old 300 px shown width;
    - `thumbs-b.ts`: the same at B's 275 px, and its output, `out-b/`;
    - `analyse.py` and `analyse-b.py`;
    - `views-*.png`: the forms of a view's picture;
    - `b-exhibit.html` and `b-1440-light.png` / `b-1440-dark.png`: card B with the revised pictures.
  - The prior art on recessed grounds (READ):
    - Primer's `adr-010-color-contrast.md`, `colorContrast.config.ts` and `bgColor.json5`;
    - Carbon's `src/pages/elements/color/usage.mdx`.
  - Other specs:
    - `018` decision 13; `029` decisions 6, 7, 10 and 15;
    - `031` decisions 6 and 13 and its rule for new grounds;
    - `031b` decisions 3 and 11;
    - `001` decision 8 and `011` decisions 6 and 11;
    - `019a` decision 3; `024`'s `index` row; `028` decision 2.

## The problem, in the owner's words

The owner found the Components index card's "thumbnail on the page's own paper, inside a white card on that paper, reads as background on background, and white examples sit white on white" (the owner, 2026-11-15; roadmap row `031a`).

Measured, that is exactly what the build does (*the memo* §1; the review, "What holds"; EXECUTED):

- On `/components/` the picture's ground is `background` in both schemes: `rgb(243, 240, 232)` in light and `rgb(22, 20, 15)` in dark.
- The tile is `card`, on a `background` page. So the picture is a window back onto the page.
- A white example, such as Card or Collapsible, meets the tile's white at the stage's edge.
- The ground is in the picture's pixels. The thumbnail script fills each picture with its capture root's ground (READ, `scripts/site/thumbnails.ts`).

So the fix is a new ground for the stage, and new pictures. The owner asked that the new ground be a public role, so apps can use it too (Q2).

## Terms

- **Stage:** the area of a tile that a picture sits on.
- **Mat:** card B's white (light) or `card` (dark) frame, 8 px wide, around the stage.
- **Ground:** the flat colour of a surface.
- **ΔE:** CIEDE2000 colour difference. It is computed from sRGB hex, through CIELAB (D65), with the exact CIE constants.
- **Neutral grounds:** the colour roles an item may paint as a surface. In each scheme they resolve to three values:
  - paper or graphite: `background`, `sidebar`;
  - raised or ink-raised: `card`, `popover`, `secondary`, `raised`, and `code-background` in light;
  - wash or ink-wash: `muted`, `accent`, `sidebar-accent`, and `code-background` in dark.
- **Pair:** a foreground or a line, and the ground it sits on, as the contrast file lists them.
- **Context:** a scheme (light or dark) at a contrast (standard or `more`, `031`).
- **Restricted pair:** a pair the contrast file names as not allowed, in every context. A lint and a browser test keep it out of every item and every site page.
- **Well:** an element painted with `surface-sunken`.
- **View:** a block's or composition's first view, photographed as a page (`018` decision 13). There are 17.
- **Frame median:** the per-channel median of a picture's outer 4 px.
- **Shown width:** the width at which the index displays a 480 × 300 picture.

## What the research found

- **No reference shows a preview on the page's own ground inside a card of another colour** (*the memo* §2, READ; colours EXECUTED from the screenshots):
  - **Atlassian's index** tints its stage `#F8F8F8` below a white card, with a `#DDDEDD` edge.
  - **Carbon** draws its pictures straight onto white tiles. It draws white surfaces `#F3F3F3`.
  - **Spectrum's page** is `#F7F7F7`, and its white cards sit on it with a soft shadow, at ΔE 1.60 (1.07:1). In dark, `#111111` on `#000000`, ΔE 2.96. (Corrected, review finding 8.)
  - **Radix** shows the example on the page's ground with a 1 px edge.
- **`muted` hides parts of six examples** (*the memo* §3; confirmed by the review): the tabs' pill strip, a skeleton row, every avatar fallback, the table's footer, the empty state's media and, in dark, the message's code block.
- **A ground below the page separates the stage:** `#DCD7CA` in light and `#0B0A07` in dark. It is at least ΔE 2.74 from every neutral ground (*the memo* §4).
- **As a public ground, light `#DCD7CA` fails many of the system's pairs.** Measured at standard contrast (EXECUTED; the review, finding 2 and S1):

  | Pair on `sunken` | Kind | Light | Dark | Floor |
  |---|---|---|---|---|
  | `destructive` | text | **4.18** | 9.33 | 4.5 |
  | `success` | text | **4.09** | 9.28 | 4.5 |
  | `caution-text` | text | **3.99** | 14.20 | 4.5 |
  | `input` | non-text | **2.80** | 4.22 | 3 |
  | `caution` (fill) | non-text | **1.40** | 14.20 | 3 |
  | `chart-3` | non-text | **1.40** | 14.20 | 3 |
  | `destructive-fill`, `chart-2` | non-text | 3.91 | 9.33 | 3 |
  | `success-fill`, `chart-4` | non-text | 3.46 | 9.28 | 3 |
  | `chart-1` | non-text | 4.89 | 9.33 | 3 |
  | `chart-5` | non-text | 5.14 | 7.34 | 3 |
  | `foreground` | text | 13.35 | 17.38 | 4.5 |
  | `muted-foreground` | text | 5.14 | 7.34 | 4.5 |
  | `primary` | text | 4.89 | 9.33 | 4.5 |
  | `ring` | non-text | 4.89 | 9.33 | 3 |

- **Under `031`'s high contrast, in light, more fail** (the review, S1, EXECUTED):
  - `primary` text: `blue-more` `#2236C3` reads 6.13, against 7.
  - `muted-foreground`: `ink-soft-more` `#444A55` reads 6.20, against 7.
  - `input` and the lines: `line-more` `#6D6659` reads 3.96, against 4.5.
  - The reused `red` reads 3.91, `green-text` 4.09 and `yellow-text` 3.99 as non-text, against 4.5.
  - Dark passes everything, at 6.09 or more.
- **`031b`'s disabled roles fail its own floors on light `sunken`:** `disabled-foreground` reads 2.76 (floor 3:1), and `disabled-edge` 1.39 (floor 1.5:1) (`031b`'s re-check, R3).
- **How the references treat a recessed ground** (READ unless marked):
  - **Primer's** `bgColor-inset` ("Inset background for recessed content areas like wells or sunken panels") equals `bgColor.muted` in light. Its contrast check runs every status text on it.
  - **Carbon** keeps text tokens the same on every layer, "because they have enough contrast not to need a change with each layer". It changes tokens by context where a layer needs it.
  - **Atlassian's** `elevation.surface.sunken` is light enough that its text passes (RECALLED).
  - **No reference restricts which text sits on a neutral ground.**
- **Kuiper's own contrast file does restrict pairs.** Every coloured ground lists only the foregrounds allowed on it. Until `029` it held a `forbidden` block, "no state tint on muted" (`001` decision 8), measured in light and kept "by rule" in dark (`011` decision 11).

## Decisions

### 1. `sunken`: a public role (the owner, Q2)

- **Two primitives join the base file:** `paper-sunken` `#DCD7CA` and `ink-sunken` `#0B0A07`. Each has its `$description` and `$extensions["co.plutosystems.kuiper"]: { "since": "0.13.0" }`.
- **The role `sunken` joins both scheme files,** aliasing them.
  - Its CSS name is `--sunken`, and its utility `bg-sunken` (`029` decision 7).
  - `kuiper-theme` writes `--sunken: light-dark(#dcd7ca, #0b0a07)` on `:root`, and the fallback's two hex sets each gain one line (`029` decision 6).
  - `kuiper.css` carries it, as a role. Its header gives `surface-sunken`'s declarations to copy (decision 1b; S6).
- **Its `$description`,** equal in both scheme files: "The ground below the page, for a well or an inset region. Paint it with surface-sunken. On it, set text in foreground, muted-foreground or primary. Set status messages, controls, badges and charts on a surface-plain card inside the well."
- **The order of grounds:**
  - Light: `sunken` (OKLCH L 0.880) < `muted` (0.922) < `background` (0.955) < `card` (1.000).
  - Dark: `sunken` (0.145) < `background` (0.192) < `card` (0.241) < `muted` (0.279).
- **The counts** move by two primitives and one role per scheme. `contrastPairs` counts the allowed rows only; restricted rows are counted by test 4, and the bench gains no key. The count tests and the bench are updated in this build, and the landing notes record each.
- **The DTCG paths are additions,** so `kuiper.removed.json` gains nothing (`021` decision 10).
- **No private site variable.** `--sunken` is in `src/app.css`, which every route loads, the view routes included.

### 1a. What may sit on `sunken`: the allowed and the restricted pairs (the owner, Q5; the design lead, S1)

**Allowed on `sunken`,** in every context. These are the contrast file's rows for the ground:

- **Text:** `foreground`, `muted-foreground`, `primary`.
- **Non-text:** `ring`.
- **Lines:** `sunken-line` (`031b`; its decorative floor is 1.1:1).

**Restricted on `sunken`,** in every context. These are the `restricted` block's rows. Each row has a kind (`text` or `nonText`, the contrast file's own spelling), a floor and a reason.

| Pair | Kind | Floor | Light, standard | Reason |
|---|---|---|---|---|
| `destructive` | `text` | 4.5 | 4.18, measured | status text: on a `surface-plain` card |
| `success` | `text` | 4.5 | 4.09, measured | status text |
| `caution-text` | `text` | 4.5 | 3.99, measured | status text |
| `input` | `nonText` | 3 | 2.80, measured | control edge: controls go on a card |
| `caution` | `nonText` | 3 | 1.40, measured | status fill |
| `destructive-fill` | `nonText` | 3 | by rule (3.91; under `more` 3.91 against 4.5) | status fill |
| `success-fill` | `nonText` | 3 | by rule (3.46; under `more` 4.09 against 4.5) | status fill |
| `chart-1` to `chart-5` | `nonText` | 3 | `chart-3` 1.40, measured; the rest by rule | charts go on a card |
| `disabled-foreground` | `text` (disabled; `031b`'s floor) | 3 | 2.76, measured | `031b`'s floor |
| `disabled-edge` | `nonText` (disabled; `031b`'s floor) | 1.5 | 1.39, measured | `031b`'s floor |

How the block works:

- **Measured** means the pair fails its floor in that context, and the row records the ratio.
- **By rule** means the pair passes there but is restricted anyway. An item cannot change its colours by scheme or by contrast, so a pair restricted in one context is restricted in all. Dark is by rule throughout.
- `031` adds each row's `more` readings when it lands. `031b` writes the two disabled rows when its roles land, since they do not exist at `031a`'s landing.
- **The block is a ground's contract, a new key with a new purpose.** It passes `029`'s T8 ("No `tints` or `forbidden` key remains") by its letter. Its purpose is not the retired tint rule (S1 "What holds").

*Why restrict, and not darken or lighten.* The routes were compared in the previous revision, with figures:

- **(b) Lightening `sunken` until every pair passes** brings it within ΔE 1.68 of `muted`.
- **(c) Darkening the status roles** shifts the brand's status colours by ΔE 2 to 3.5. It also moves `029`'s tints and `031`'s swatches.
- **(c′) Darkening them inside the well only** needs four more primitives and more `031` swatches.

The owner chose (a), restrict (Q5). The design lead extended it to the status fills and the charts (S1), for the same reason as the text: an item cannot change by context.

*Is it honest under §4.4?*

- Every item meets AA, and tests 12 and 13 prove it.
- A ground that lists the foregrounds allowed on it is the contrast file's contract for every coloured ground.
- It departs from the references, which let every text sit on their recessed ground. This spec says so.

*What it means for an app:* charts, status badges, status messages and controls go on a `surface-plain` card inside a well, or on `card` or `background`. A well holds text, links, focus rings and dividers.

### 1b. `surface-sunken`: one declaration list, written by two specifications (S2, S6)

`kuiper-theme` gains one utility, `surface-sunken`, in the `surface-*` family. Its full declaration list, in order, once `031b` has landed:

```css
@utility surface-sunken {
  /* 031a: surface-plain's restorations, generated from SURFACE_ROLES (011 decision 6) */
  --foreground: var(--surface-foreground);
  --muted-foreground: var(--surface-muted-foreground);
  --card-foreground: var(--surface-card-foreground);
  --primary: var(--surface-primary);
  --ring: var(--surface-ring);
  --primary-foreground: var(--surface-primary-foreground);
  /* 031a: the ground and its text */
  background-color: var(--sunken);
  color: var(--foreground);
  /* 031b: the ground and the lines inside the well */
  --background: var(--sunken);
  --border: var(--sunken-line);
  --groove-line: var(--sunken-line);
  --sidebar-border: var(--sunken-line);
}
```

**Who writes which lines:**

- **`031a` writes the restorations and the two paint lines.** The restorations come from the same `SURFACE_ROLES` list that writes `surface-plain`, less the roles the well sets itself (`border` now; after `031b`, also `background`, `groove-line` and `sidebar-border`). So the two cannot drift, and no role is written twice.
  - Until `031b` lands, that list includes `border`, so `031a`'s utility also writes `--border: var(--surface-border)`.
  - A well inside a field then gets the theme's text, not the field's legend (S2). Without the restorations, white on light `sunken` reads 1.44:1, and the dark legend on dark `sunken` 1.08:1.
- **`031b` writes the four line and ground lines**, after the restorations, so each wins over any restoration of the same name.
  - `031b` replaces `031a`'s `--border` restoration with `--border: var(--sunken-line)`.
  - `031b` extends `surface-plain` to restore `--background`, `--groove-line` and `--sidebar-border` too.
  - Those three are not added to `surface-sunken`'s restorations, since `031b` sets them to the well's own values just after.
- **A card inside a well takes `surface-plain`.** That restores the page's `--background`, `--border`, `--groove-line` and `--sidebar-border`, so a divider on the card reads as it does on any card. Without it, a dark divider on a card in a well reads 1.02:1 (`031b`'s re-check, R1). The role's words say "on a `surface-plain` card".

**Other rules for the utility:**

- **In items, `sunken` is painted only through `surface-sunken`** (test 12). Apps may use `bg-sunken`, but the role's words point to `surface-sunken`.
- **`kuiper.css` carries no utilities** (`021` decision 11). So its header comment, and the role's row on `/foundations/tokens/`, give the declaration list above to copy, for apps without Tailwind (S6).
- **Test 1 asserts the list, and its order.**

### 2. The stage's ground differs from every neutral ground by at least ΔE 2.5: a regression guard

**The rule.** In each scheme, `sunken` is at least ΔE 2.5 from every neutral ground, and its relative luminance is below `background`'s.

**The margins** (EXECUTED, `colour.py`, exact CIE constants; reproduced by the review):

| Scheme | `sunken` against | ΔE | Contrast |
|---|---|---|---|
| light | `background` | 5.92 | 1.26 |
| light | `card` (and every raised role) | 10.46 | 1.44 |
| light | `muted` (and every wash role) | 3.41 | 1.14 |
| dark | `background` | 2.74 | 1.08 |
| dark | `card` (and every raised role) | 6.36 | 1.21 |
| dark | `muted` (and every wash role) | 9.20 | 1.35 |

**Where each edge falls in card B** (the review's second re-check, item 5):

- **From `md`, the stage meets only the mat,** on all four sides: ΔE 10.46 in light and 6.36 in dark.
- **The tile's outline is the mat against the page,** all round: ΔE 4.92 in light and 3.69 in dark.
- B therefore has no edge drawn by stage against page. A's weak dark top edge (2.74) is gone.
- **Below `md`, the row's picture box sits on the page:** ΔE 5.92 in light and 2.74 in dark. That is now the only place the thin dark step shows.

**What the floor is, and is not:**

- **It is a regression guard.** A later token change cannot bring the stage onto a ground an example paints.
- **It is not a proof of visibility.**
  - In dark, the system's own smallest step is `card` to `muted`, ΔE 2.96. The page step, 2.74, is below it.
  - The dark stage and page sit at about 0.24 and 0.56 cd/m², where CIEDE2000 is not validated.
  - `#0B0A07` lies below code 16, so limited-range video crushes it.
  - So the checkpoint looks at the phone rows in dark on a dim LCD (criterion 10).

**Rendered** (EXECUTED, the revision probe at B's width): the frame median sits within ΔE 1.11 (light) and 0.69 (dark) of `sunken` in every picture, and at least ΔE 6.13 and 2.94 from the page.

**The 3:1 non-text rule does not apply to the stage itself.** It is not a control. The tile is a link, named by its title. The pictures are decorative.

### 3. The card: B, the matted well (the owner, Q1)

**The anatomy, from `md`.** The tile is 293 px wide at 1440 and above (measured, the review). Its 1 px border and 8 px mat leave a 275 px stage.

| Part | Today (`018`) | B |
|---|---|---|
| Tile (`a[data-slot="component-tile"]`) | `card` fill, one radius, 1 px `border` hairline (10% alpha), `md:py-0` | `card` fill (the mat), one radius, **1 px transparent border**, **`md:p-2`** (8 px) |
| Stage (`span`, new `data-slot="tile-stage"`) | `background`, square corners from `md`, 1 px hairline below | **`sunken`**, **the one radius** (`md:rounded`), `overflow-hidden` so the picture is clipped to it, **no border** |
| Picture | 480 × 300 WebP on `background`, shown 291 × 182 at 1440 | 480 × 300 WebP **on `sunken`**, **shown 275 × 172 at 1440** (scale 0.573) |
| Words | `md:p-4` | **`md:px-2 md:pt-3 md:pb-2`**: 16 px from the tile's edge, aligned with the stage's inner content |
| Grid | 2 columns at `md`, 3 from `lg`, `gap-4` | unchanged |

**Measured tile widths** (the review, EXECUTED):

| Viewport | Tile | Stage (tile − 18) |
|---|---|---|
| 768 | 345 | 327 |
| 1023 | 463 | 445 |
| 1024 (three columns start) | 218 | 200 |
| 1180 | 266 | 248 |
| 1280 | 297 | 279 |
| 1440 and above | 293 | 275 |

- **The corners are not concentric.** The stage's 8 px radius sits 8 px inside the tile's 8 px radius. Under the one-radius rule, that is accepted. The exhibit shows it (`b-1440-*.png`), and the checkpoint looks at it.
- *Why B:* the owner's choice ("I like this structure"). It frames each picture with the mat on all four sides, so the stage never meets the page from `md`.

### 4. Below `md`: one row form

- Each row keeps `018`'s shape: a 96 × 60 picture at its start, the words beside it, and the groove between rows.
- The picture's box takes `sunken`, the one radius and a 1 px transparent border.

### 5. Edges and depth

- **No visible edge on the tile or the stage.** The grounds draw them (decision 2).
- **A 1 px transparent border sits on two boxes:** the tile from `md`, and the row's picture box below `md`. The inset stage has none.
- **Under forced colours** (Chromium and Firefox), the transparent borders are painted, so the tile and the row's box are outlined. The mat and the stage both become `Canvas`; the picture keeps its own ground. WebKit paints none, and `028` does not run there.
- **Nothing is translucent,** at rest or hovered. The 10% hairline goes. A fully transparent border is allowed by `019a` decision 3.

### 6. How white examples stay visible, and what a well carries

- **The stage differs from every surface an example can paint,** by decision 2's margins.
- **Examples are not changed.** Their own fills and edges are photographed as they are. The share of pixels within ΔE 1 of `card` runs from 4.31% to 54.75% (the review).
- **Wash-filled parts stay visible:** ΔE 3.41 above the stage in light, 9.20 in dark.
- **Restricted pairs inside the pictures.** A picture may show `destructive` text, a chart or an `input` edge, drawn on the example's own field or panel. The picture is decorative, so WCAG does not bind it. Test 13 checks live markup; on the index, the stage holds only an image.
- **`avatar-group`'s `border-background` cut-out.** Inside a well, `031b`'s `--background: var(--sunken)` makes the cut-out match the well, so no paper ring shows. The capture rule carries the same line, so the pictures match.
- `site.css`'s `.site-thumb` rule is unchanged. Its box takes `bg-sunken` from the stage.

### 7. The pictures: the stage repainted, two colours split, views drawn as a window, the floor at B's width

**Four changes to `scripts/site/thumbnails.ts`.**

1. **One style rule, on the example stage only.** Before photographing an example, the script adds:

   ```css
   [data-slot="frame-stage"] {
     background-color: var(--sunken) !important;  /* 031a */
     --background: var(--sunken);                  /* 031b */
     --border: var(--sunken-line);                 /* 031b */
     --groove-line: var(--sunken-line);            /* 031b */
     --sidebar-border: var(--sunken-line);         /* 031b */
   }
   ```

   - It never touches `html` or `body`, so a view's own page keeps its ground.
   - `031a` writes the first line. `031b` adds the other four (`031b` decision 11).
   - It holds no colour literal.
2. **Two colours, where today there is one.**
   - **The trim colour** stays as today: the capture root's own computed ground. For an example, that is `sunken`. For a view or an open overlay, it is the page's.
   - **The canvas fill** is always the resolved `--sunken`. The script resolves it once per scheme, before the loop, from a probe element on `/components/`. It stops with an error naming the scheme if the read fails.
3. **A view is drawn as a window of its own page.**
   - The trimmed content is centred, and a rectangle of the view's own ground is drawn behind it.
   - The rectangle extends 16 px past the content on each side, and is kept at least 8 px inside the picture's edge.
   - Its corners take the one radius at the shown scale: **`--radius` × 480 / shown width**, which is 14 px at B's 275 px (review item 4).
   - **The window is drawn for views only.** Examples and open overlays get none.
4. **The 9 px floor is measured at B's shown width at 1440** (review item 3).
   - `SHOWN` becomes `275 / 480`, from `300 / 480`. So the picture's smallest text is at least 9 px as the 1440 tile shows it.
   - The script reads the shown width from one constant, named for decision 3. A later change to the tile changes it there.
   - **Forecast** (the revision probe, `thumbs-b.ts`, EXECUTED, 148 pictures): 42 of 148 `text-sizes.json` entries change, and the least is still 9.00.
   - Pictures near the floor are drawn larger, so their crops are tighter. Card's "Rerun" and `chat`'s "No m…" lose more of their right edge (`b-1440-light.png`). The checkpoint names each.
   - Frame medians are unchanged: at most ΔE 1.11 and 0.69 from `sunken`.
   - The views keep their page: the least share is 6.7% (`name-strip`, light). The longest stage-coloured run across a view's middle lines is 13 px.

**A finding older than this spec, carried to `034`.** At three columns below 1280 the stage is narrower than 275 px: 200 px at 1024 and 248 px at 1180. A picture at the floor then shows its smallest text at about 6.5 px at 1024 (9 × 200 / 275). Today's tiles already show it at about 6 px there (`018`'s `SHOWN` assumed 300 px). `031a` keeps the floor at 1440. The narrow three-column range is `034`'s to fix, by a later column break or a smaller-text rule, and is recorded in its row.

**What was compared** (EXECUTED; `views-light.png`, `views-dark.png`):

- the draft's `html, body` rule, which repaints views;
- trim only, which gives paper slabs;
- the window, which is chosen;
- the whole 800 × 500 frame, which puts 14 px text at about 4.6 px. Rejected.

**Every pair is regenerated, once per wave.** `028`, `029`, `031b`, `031` and this spec each stale every picture. So the pictures are a ledger: each landing records its own stale count, and the pictures are made once, at the wave's last landing.

### 8. The index's markup

In `src/routes/(site)/components/+page.svelte`:

- **The tile:**
  - `md:border-border` becomes `md:border-transparent`;
  - `md:py-0` becomes `md:p-2`.
- **The stage `span`:**
  - `border-border bg-background` becomes `border-transparent bg-sunken`;
  - `md:rounded-none` is removed, so the stage keeps `rounded`, the one radius, at every width;
  - `md:border-b` is removed, and `md:border-0` stays;
  - it gains `data-slot="tile-stage"`.

  The stage holds only an image, so it uses the bare utility. The site is not an item, so test 12 does not bind it; test 13 does.
- **The words `span`:** `md:p-4` becomes `md:px-2 md:pt-3 md:pb-2`.
- **Unchanged:** the pictures, the first row's CSS background, `data-thumb-scheme`, the lazy loading and the `<noscript>` picture.

### 9. The budget

- **The `index` template:** 395 kB transfer, 3,060 ms LCP, 0.02 CLS (`024`). It was measured at 355 kB and 2,776 ms.
- **The pictures, measured with the real script:**

  | Run | Before | After | Change | Light | Dark | Per picture |
  |---|---|---|---|---|---|---|
  | The review's run, the draft's rule (150) | 656,730 B | 665,940 B | +1.40% | +1.12% | +1.70% | −12.4% to +23.1% |
  | Decision 7 at 300 px shown (148) | 647,178 B | 657,266 B | +1.56% | +1.48% | +1.64% | −5.7% to +23.1% |
  | **Decision 7 at B's 275 px (148)** | 647,178 B | 653,900 B | **+1.04%** | +0.85% | +1.24% | −26.6% (`name-strip`, dark) to +33.7% (`tabs`, dark) |

  - The last row is the forecast. The builder's run is the record.
  - The probe's build predates `kuiper-theme`, so the theme item's pair is absent.
- **The role on every page:** under 0.1 kB gzipped (INFERRED). B adds two padding classes.
- The builder re-measures `index` under `024`'s profile at the checkpoint. If it exceeds its budget, the design lead rules.

### 10. The component pages' own stages are not changed (the owner, Q4)

- The example frames keep `bg-background` until `034`.
- `034` can move them with `surface-sunken`. Test 13 then checks that no example puts a restricted pair on the stage.
- `034` also inherits the three-column floor finding (decision 7).

### 11. Interface and changelog

- **`kuiper-theme`'s bullet:** "Adds `--sunken`, a ground below the page for a well or an inset region (`bg-sunken`, `surface-sunken`). On it, set text in foreground, muted-foreground or primary. Set status messages, controls, badges and charts on a surface-plain card inside the well. Run `add kuiper-theme` again to receive it."
- **The token files:** two primitives and one role per scheme, as additions. The contrast file gains `sunken`'s rows and the `restricted` block.
- **Migration:** none.
- **The site:** the index's change is listed under the site's own changes for the release.

## Knock-ons, for the other specifications to follow

**Lane T order: `031a`, then `031b`, then `031`.**

**`031` (high contrast).** By its own rule, a new public ground comes with its rows (`031` decision 6). So `031` must:

1. Add `sunken` to its `more` rows for every **allowed** pair: `foreground`, `muted-foreground` and `primary` at 7:1; `ring` at 4.5:1; `sunken-line` as one of its line rows.
2. **Re-derive three light swatches** that fail on `sunken`, and send each to the owner before it lands. `031` has derived them exactly, by its rules 1 to 7 (`031` decision 5); the review's estimates are in brackets:

   | Swatch | Today | On `sunken` | `031`'s derived value | On `sunken` |
   |---|---|---|---|---|
   | `ink-soft-more` | `#444A55` | 6.20 | `#3D424D` (`#3C424D`) | 7.01 |
   | `line-more` | `#6D6659` | 3.96 | `#645D50` (`#645D50`) | 4.53 |
   | `blue-more` | `#2236C3` | 6.13 | `#1D2AB8` (`#1C2AB8`) | 7.04 |

   Each darkening also raises that swatch's ratio on every other ground.
3. **Add the `more` readings to every `restricted` row.** The rows stay restricted, and get no `-more` value on `sunken`. The status fills and charts fail 4.5:1 there in light: `red` 3.91, `green-text` 4.09, `yellow-text` 3.99. They are recorded as measured.
4. **Dark needs nothing new.** Every dark `-more` swatch passes on `#0B0A07`, at 6.09 or more.

**`031b` (transparency signifies depth).** As its decision 11 now reads, `031b` must:

1. Add the public role `sunken-line` (`#C7C3B8`, `#22211E`; 1.23:1 on `sunken`), with the contrast row `[sunken-line, sunken]` at its decorative floor of 1.1:1.
2. Write its four lines into `surface-sunken`, after `031a`'s restorations, replacing `031a`'s `--border` restoration (decision 1b). The same four go into the capture rule (decision 7).
3. Extend `surface-plain` to restore `--background`, `--groove-line` and `--sidebar-border`, so a `surface-plain` card inside a well reads as a card (`031b`'s re-check, R1).
4. Write two rows into `031a`'s `restricted` block, when its disabled roles land: `disabled-foreground` (2.76, floor 3:1) and `disabled-edge` (1.39, floor 1.5:1), restricted in every context. Tests 12 and 13 read the block, so they cover both rows with no change of their own.
5. Revise its order sentence: `031a` first, not "before or after".

## Scope

**In:**

- the two primitives, the role, `surface-sunken` (`031a`'s lines), and what `build:tokens` writes (`src/app.css`, `registry.json`, `static/r/`, `kuiper.css` with its header's copyable list, the DTCG files);
- the contrast file's `sunken` rows and `restricted` block;
- `scripts/tokens.ts`'s contrast types and validator: the new key, each row's kind and floor, measured and by-rule readings (S5);
- `scripts/contrast.ts`: reading the block, and `deltaE2000`;
- the site's contrast tables (`src/lib/site/foundations/tables.ts`), which follow the file (`029` decision 10): `sunken`'s allowed rows, and its restricted rows marked as such;
- the role's row on `/foundations/tokens/` and in the search index, with `surface-sunken`'s declarations to copy;
- one literal-lint rule (test 12);
- `src/routes/(site)/components/+page.svelte`;
- `scripts/site/thumbnails.ts`;
- every picture, `manifest.json` and `text-sizes.json`, once per wave;
- `CHANGELOG.md`'s one bullet;
- the tests below.

**Out:**

- any item's source;
- the component pages' frames, and the three-column floor (`034`);
- `sunken-line`, the four line and ground redeclarations, `surface-plain`'s extension, and the disabled rows (`031b`);
- the `more` rows and swatches (`031`).

## Tests to write first

Each is written before the change and seen failing for the reason given. E2E tests run against the production preview, in `022`'s three engines. Forced-colours readings run in Chromium and Firefox. A test that passes today is proven by mutation.

| # | Name | File | Asserts | Fails today because |
|---|---|---|---|---|
| 1 | `sunken` is a role, and `surface-sunken` is its list | `tests/unit/tokens-dtcg.test.ts` | The primitives `paper-sunken` `#DCD7CA` and `ink-sunken` `#0B0A07`; `role.sunken` in both scheme files with equal `$description`; `--sunken: light-dark(#dcd7ca, #0b0a07)` on `:root` and in the fallback; `color-sunken` in `cssVars.theme`; `kuiper.css` carries the role, and its header holds `surface-sunken`'s list. `surface-sunken`'s declarations are, in order: `surface-plain`'s restorations, generated from `SURFACE_ROLES` less the roles the well sets itself (decision 1b); `background-color: var(--sunken)`; `color: var(--foreground)`; and, once `031b` has landed, its four lines, last | no such tokens |
| 2 | ΔE is computed right | `tests/unit/contrast.test.ts` | `deltaE2000` reproduces Sharma, Wu and Dalal's (2005) 34 pairs to 4 decimal places. `deltaE2000("#F3F0E8", "#E9E5DB")` is 2.51 and `deltaE2000("#0B0A07", "#221F19")` is 6.36 | no function |
| 3 | `sunken` differs from every neutral ground | `tests/unit/index-stage.test.ts` (new) | In each scheme: ΔE ≥ 2.5 from every neutral ground, and darker than `background`. The message calls the floor a regression guard. *Mutation:* `ink-sunken` set to `#16140F` fails | no role |
| 4 | `sunken`'s pairs | `tests/unit/contrast.test.ts` | The allowed rows pass in every context present, at their kind's floor. The `restricted` block holds decision 1a's rows, each with its kind and floor. Every measured reading equals the computed ratio and stays below its floor. A measured row that starts to pass fails the test, so the block cannot go stale. The validator rejects a row with no kind | no rows |
| 5 | B's grounds, edges and geometry | `tests/e2e/index-cards.spec.ts` (new) | On `/components/`, light and dark, by computed `background-color`. At 1440: ΔE(stage, tile) ≥ 2.5; ΔE(tile, page) ≥ 2.5 (4.92 and 3.69). The stage's box is inset 8 px (± 0.5) from the tile's padding box (the inside of its 1 px border) on the left, top and right, and its `border-radius` equals `--radius`. At 390: ΔE(row picture box, page) ≥ 2.5. It covers the first row's tiles and the six of Surfaces | the stage is `background`; no inset |
| 6 | every picture's frame is `sunken` | same | Each displayed picture's frame median is within ΔE 1.5 of `--sunken` resolved, and at least ΔE 2.5 from `background`, in each scheme (forecast: at most 1.11 and 0.69; at least 6.13 and 2.94). *Mutation:* today's picture fails | today's frames are on the page |
| 6a | a view keeps its own page | same | For each of the 17 views, in each scheme: **share**, at least 5% of pixels within ΔE 1.5 of `background` (forecast least 6.7%); **run**, along the middle row and middle column, between the first and last pixel that is not `sunken`, no run over 16 px within ΔE 1.5 of `sunken` (forecast at most 13 px). *Mutations:* the draft's `html, body` rule fails the share on 16 of 34 pictures and the run on 14 | passes today; proven by the mutations |
| 7 | white examples stay visible | same | `card`, `utils`, `collapsible`, `input` and `skeleton`: at least 2% of pixels within ΔE 1 of `card`, and the frame median at least ΔE 2.5 from `card` | passes today; mutation: Card on `card` fails |
| 8 | solid, and edged under forced colours | same | No tile, mat or stage has a background or border colour with alpha strictly between 0 and 1. This is read at rest, and with the tile hovered across its padding, at both widths, in both schemes. Under forced colours, each tile at 1440 and each row box at 390 paints a 1 px edge; the inset stage paints none | the tile's border is the 10% hairline |
| 9 | the pictures are fresh | `tests/unit/thumbnails.test.ts` (existing) | "each recomputed hash equals the manifest's"; and no `text-sizes.json` entry is below 9, now measured at 275 px | stale until the wave's last landing |
| 10 | the budget holds | `tests/e2e/perf.spec.ts` (existing) | `index` within 395 kB, 3,060 ms and 0.02 | a guard |
| 11 | *withdrawn* | — | — | — |
| 12 | items paint `sunken` only through `surface-sunken`, and put nothing restricted in a well | `scripts/lint-literals.ts`, a new rule; `tests/unit/lint-literals.test.ts` | See below the table | no rule |
| 13 | no restricted pair is rendered on `sunken`, and text in a well reaches its floor | `tests/e2e/sunken-pairs.spec.ts` (new) | See below the table | passes today; proven by the mutations |

**Test 12 in full** (S4).

- **Every form of `sunken` outside `surface-sunken` fails in an item file:**
  - `bg-sunken`, with any variant prefix (`hover:`, `dark:`, `data-[…]:`, `md:` and the rest);
  - `from-`, `via-`, `to-`, `fill-`, `stroke-`, `border-`, `text-`, `ring-`, `outline-` and `shadow-sunken`;
  - the variable forms `bg-(--sunken)` and `bg-[var(--sunken)]`;
  - `var(--sunken)` in a quoted string of a `.ts` file, as L17 and L21 already read.

  `kuiper-theme`'s own files are exempt.
- **The restricted classes are derived from the `restricted` block.** For each restricted role, the rule takes its text, fill, border, stroke and chart forms. So `031b`'s two disabled rows join by themselves.
- **The restricted items are derived from the registry.** An item is restricted if its own files, or its registry dependencies' files, hold any restricted class. Today that includes:
  - `badge`, `button` (`border-input`), `toggle`, `tabs`, `input-group`, `code-block`, `live-console`, `sidebar`, `stage-card` and `chart`;
  - every form control.

  A new item joins by itself.
- **Inside an element carrying `surface-sunken`,** in the same file, a restricted class, or a restricted item's component, fails.
- **Fixtures:** one file per form, and one per restricted item kind. Each fails, naming the rule and the class or item.

**Test 13 in full** (S2, S3).

- **Where it runs:** every item example page and every site page in the sitemap, light and dark, standard and `more` (once `031` lands), at 1280 and 390.
- **What it measures:**
  - **Text:** each text element whose ground computes to `--sunken`. Its ground is its own painted background if it has one, else its nearest painted ancestor's. Its colour must not be a restricted role's. It must also reach its pair's floor: 4.5:1 at standard, 7:1 under `more`. That catches field legend text in a well that lacks the restorations (S2).
  - **Borders:** each element with a visible border, measured against the nearest painted ground *outside* the element. An `Input`'s own fill is white, and its edge meets the well. The border colour must not be a restricted role's.
  - **Fills and charts:** each element whose background or SVG fill or stroke is a restricted role, measured against the ground outside it.
- **The mutations that test 12 cannot see.** Each is a fixture whose own file holds no restricted class:
  - `<div class="surface-sunken"><Badge variant="destructive">`;
  - `<div class="surface-sunken"><Input>`;
  - a field (`field-2`) holding `<div class="bg-sunken">` with text, which fails the text floor.

  These live in separate fixture files. Each fails, naming the element and the pair.
- **What it does not see.** It checks only the states the examples render. Today it finds only the index stages, which hold images, so it reports the ground elements it checked.
- **False positives.** One example would be an icon in `destructive`, which reads 4.18 and passes 3:1 as non-text. Such a case is resolved by moving the element onto a `surface-plain` card, never by an exemption.

Axe's colour-contrast check, run on every page in every scheme (`022`, `030`), also catches restricted text in light.

## Acceptance criteria

1. `sunken` exists as decision 1 says, in both schemes, as one pair, with its primitives and words. `kuiper.css` carries it, with the copyable list in its header. The counts are updated and recorded (test 1).
2. `surface-sunken` holds decision 1b's list in order: `031a`'s lines now, and `031b`'s once it lands (test 1).
3. In each scheme, `sunken` is at least ΔE 2.5 from every neutral ground, and darker than `background` (test 3).
4. The contrast file lists `sunken`'s allowed rows, which pass, and its `restricted` block, with a kind, floor and reading per row. The validator, the site's contrast tables and the tokens page read them (test 4).
5. **The index is card B.** From `md`, the tile is a mat with `md:p-2`, and the stage has the one radius, inset 8 px.
   - At 1440, the stage differs from the mat, and the mat from the page, by at least ΔE 2.5 each.
   - Below `md`, each row's picture box is on `sunken`, at least ΔE 2.5 from the page (test 5).
6. No item paints `sunken` except through `surface-sunken`. No item or site page renders a restricted pair on it, and text in a well reaches its floor (tests 12 and 13).
7. Every picture's frame median is within ΔE 1.5 of `sunken`, and at least 2.5 from the page. Every view keeps its own page. White examples hold their white (tests 6, 6a and 7).
8. No tile, mat or stage is translucent. The tile and the row box are outlined under forced colours (test 8).
9. The pictures are regenerated once, at the wave's last landing. No picture sets text below 9 px at 275 px shown (test 9).
10. **The checkpoint.**
    - The design lead looks at the index at 1440, 1024, 768 and 390, in both schemes and under forced colours.
    - The phone rows in dark are also looked at on an LCD at low brightness. If the 390 picture box reads weak in dark, the design lead may move `ink-sunken` to `#080705` (ΔE 3.34 to the page), recorded in the landing notes.
    - The design lead looks at the non-concentric corners, and the crops near the floor: Card's "Rerun" and `chat`'s "No m…".
    - The builder lists every picture that changed in a way other than its ground, every view's window (`name-strip` named), and the 42 or so pictures re-fitted at 275 px.
    - A ruling goes in the landing notes.
11. The `index` template is within its budget, and the figure is recorded (test 10).
12. `CHANGELOG.md` holds decision 11's bullet. `kuiper.removed.json` is unchanged.
13. The benchmark scorecard is re-run after landing, and its movement recorded.
14. Unit, `check`, `lint`, the literal lint, the release check, e2e in every project and smoke all pass.

## Build order

1. Tests 1 to 4 and 12 are written, and seen failing.
2. **The token edit,** in lane T after `029` and before `031b` and `031`:
   - the primitives, the role and its words;
   - `surface-sunken` (`031a`'s lines);
   - the contrast rows, the `restricted` block, and the validator's types;
   - the lint rule;
   - `kuiper.css`'s header;
   - then `bun run build:tokens`.

   Tests 1 to 4 and 12 pass. The count tests are updated.
3. Tests 5 to 8 are seen failing, and tests 6a and 13 are proven by their mutations.
4. Decision 8's markup and decision 7's four script changes. The site's contrast tables and the tokens page.
5. The pictures are made once, at the wave's last landing. Test 9 passes, and the figures are recorded.
6. Tests 5 to 8 pass. Tests 10 and 13 and the full suites run.
7. The checkpoint (criterion 10).
8. The changelog bullet, the scorecard re-run and the landing notes.

## Risks

- **A public ground with restricted pairs is a rule apps can break.**
  - The system's own items cannot break it (tests 12 and 13).
  - An app can: by setting a chart, a status badge or an error directly in a well. That fails AA in light, or under high contrast.
  - The role's words, `/foundations/tokens/`, `kuiper.css`'s header and the changelog all say to use a `surface-plain` card inside the well.
- **Dark is the narrow margin, now only below `md`.** There, the row's picture box sits on the page at ΔE 2.74. From `md`, the mat carries every edge (decision 2). The fallback is the design lead's: `#080705` (criterion 10).
- **Pictures near the floor crop tighter at 275 px** (decision 7). The checkpoint names them.
- **The three-column range keeps a floor gap** of about 6.5 px at 1024. It predates this spec, and is carried to `034`.
- **`031` re-derives three swatches the owner has seen,** and they go back to the owner.
- **Pictures are a ledger.** Several specs in the wave stale every picture, so they are made once.
- **The index and the component pages show examples on different grounds** until `034`.

## Open questions for the owner

None. Q1 to Q5 are answered (Landing notes). The second re-check's findings were ruled by the design lead under the owner's overnight delegation.

## Review response

The review, [`../reviews/031a-the-index-card-redesign-spec-2026-11-15.md`](../reviews/031a-the-index-card-redesign-spec-2026-11-15.md).

### The first review

1. **High, views repainted.** Accepted. The rule now covers the stage only. The colours are split. Views are drawn as a window (decision 7). Test 6a guards it.
2. **High, a public `sunken` fails AA.** Accepted. Then the owner chose a public role (Q2), and the finding became a requirement. It is met by restricting the pairs (decision 1a; Q5).
3. **High, high contrast.** Accepted. With the public role, `031` is touched. Knock-ons give its rows and three swatches.
4. **Medium, test 6 under WebP.** Accepted. Test 6 now reads the frame median.
5. **Medium, test 5 sampled content.** Accepted. Test 5 reads computed colours.
6. **Medium, the dark floor.** Accepted. The floor is a regression guard; the checkpoint uses a dim LCD. B now carries the edges from `md`.
7. **Low, bytes.** Accepted. All real-script runs are quoted (decision 9).
8. **Low, Spectrum.** Accepted, and corrected.
9. **Low, write-ins.** Accepted.

### The first re-check (R1 to R4)

- **R1:** applied, then made moot. The role lives in `src/app.css` on every route. The fill is still read once per scheme from `/components/`.
- **R2:** applied. Test 6a has its run check. `name-strip` is named at the checkpoint.
- **R3:** applied. The window is drawn for views only.
- **R4:** applied, and widened. The role has its own row on the tokens page and in search.

### The second re-check (S1 to S6, and card B)

- **S1, High: five more failing pairs under `031`.** Accepted, as the design lead ruled. The status fills, `caution` and every chart colour are restricted on `sunken` in every context, like the text (decision 1a). The allowed set is `foreground`, `muted-foreground`, `primary`, `ring` and `sunken-line`. `031` re-derives three swatches, not two: `ink-soft-more`, `line-more` and `blue-more` (Knock-ons). Risks say three.
- **S2, Medium: `surface-sunken` and fields.** Accepted.
  - `surface-sunken` writes `surface-plain`'s restorations first, then `background-color: var(--sunken)` and `color: var(--foreground)`. Then come `031b`'s four lines.
  - One combined list says which spec writes which line (decision 1b). Test 1 asserts the order.
  - Test 13 checks the text floor in a well, with a field fixture.
- **S3, Medium: test 13's grounds and mutations.** Accepted.
  - Text is read against its own ground, else its nearest painted ancestor's. Borders and fills are read against the ground outside the element.
  - The two fixtures, a destructive `Badge` and an `Input`, each inside `surface-sunken`, are in separate files. A field fixture is added for S2.
  - The test's words state what it cannot see, and that false positives move onto a card.
- **S4, Medium: test 12's list.** Accepted.
  - The restricted items are derived from the registry, through dependencies.
  - The restricted classes are derived from the `restricted` block.
  - Every prefixed, variable and gradient form of `sunken` is caught.
- **S5, Low: the block's shape.** Accepted.
  - Each row has a kind and a floor, with measured or by-rule readings per context.
  - `scripts/tokens.ts`'s types and validator, and the site's contrast tables, are in Scope.
  - `contrastPairs` counts allowed rows only.
  - The block is called a ground's contract, not a rename that "keeps" `029`'s check.
- **S6, Low: `kuiper.css`.** Accepted. Its header, and the tokens page, give `surface-sunken`'s list to copy.
- **Card B, items 1 to 10.** Each applied:
  1. Decision 3 is B: `md:p-2`, `md:rounded` on the stage with `overflow-hidden`, words `md:px-2 md:pt-3 md:pb-2`. The non-concentric corners are noted.
  2. The picture box is 275 × 172 at 1440 (scale 0.573), and 200 wide at 1024.
  3. **The floor:** `SHOWN = 275 / 480`, as the design lead ruled. The forecast was regenerated with the real script: 42 of 148 text sizes change, the least is 9.00, and bytes are +1.04%. The gap at 1024 (about 6.5 px) predates `031a`, and is carried to `034` as a finding.
  4. The window's radius is `--radius` × 480 / shown width, 14 px.
  5. The edges are given per side (decision 2). B removes A's weak dark top edge.
  6. Decisions 5 and 8 are updated. Test 8 adds a hover reading across the padding.
  7. Test 5 reads stage against mat, mat against page, and the inset geometry at 1440; and stage against page at 390.
  8. Tests 6, 6a and 7 are re-measured on the B forecast: they hold.
  9. Bytes: +1.04% on the B forecast (decision 9).
  10. The words are changed in decision 2, decision 3, Risks, criteria 5 and 10, Q1 (now answered), and the Kind and Status lines.

### `031b`'s re-check, carried here

- **R1:** a card inside a well takes `surface-plain`. `031b` extends `surface-plain` to restore `--background`, `--groove-line` and `--sidebar-border`. The role's words say "on a `surface-plain` card". The combined list (decision 1b) matches `031b`'s.
- **R3:** `disabled-foreground` (2.76) and `disabled-edge` (1.39) are restricted on `sunken` in every context. `031b` writes the rows when its roles land, and tests 12 and 13 read them from the block.

## Landing notes

### Owner answers, 2026-11-15

- **Q1:** A, the sunken band. **Changed the same day to B, the matted well.** The owner, sending `png/b-1440-light.png`: "I like this structure". The card is a white mat; the sunken stage is set into it with its own radius.
- **Q2:** **Public role**. This is not the recommended option.
- **Q3:** #0B0A07.
- **Q4:** leave the component pages' stages until 034.
- **Q5** (asked after Q2's answer): **restrict the pairs**, the recommended option. The four pairs that fail on light `sunken` (`destructive` 4.18, `success` 4.09, `caution-text` 3.99, the `input` edge 2.80) are listed as restricted in both schemes and guarded by tests 12 and 13. No public colour changes.

What the answers changed:

- **Q2** makes `sunken` a public role, in the token file, `cssVars`, `kuiper-theme` and `kuiper.css`.
- **Q5**'s restriction holds §4.4 for every item (decision 1a).
- **Q1's switch to B** rewrites decisions 2, 3, 5, 7 and 8, tests 5 and 8, criteria 5 and 10, and Risks.
- **Q3 and Q4** confirm the decisions as drafted.

### The design lead's rulings on the second re-check, 2026-11-15 (the owner's overnight delegation)

1. **S1:** the status fills and chart colours are restricted on `sunken` too, in every scheme and contrast, with `caution`'s fill. The allowed set is `foreground`, `muted-foreground` and `primary` text, `ring`, and the line roles. Under high contrast, `031` re-derives `ink-soft-more`, `line-more` and `blue-more`. Charts and status badges live on `card` and `background`, not in wells.
2. **S2:** `surface-sunken` restores the field roles as `surface-plain` does, then sets `background-color: var(--sunken)` and `color: var(--foreground)`. There is one combined declaration list with `031b`, saying who writes which lines.
3. **S3:** test 13 measures text against the element's own ground, and borders against the ground outside the element. The two mutation fixtures go in separate files.
4. **S4:** test 12 derives its control list from the registry, and catches prefixed and variable forms.
5. **S5 and S6:** as written. `kuiper.css`'s header and the tokens page give `surface-sunken`'s declarations to copy.
6. **B:** the reviewer's items 1 to 10. The 9 px floor is set at B's 1440 shown width, 275 px, and the forecast was regenerated. The 1024 gap (about 6 px) predates `031a`, and is a finding carried to `034`.

`031b`'s re-check added two more: cards in a well take `surface-plain` (R1), and the two disabled pairs are restricted (R3).

**Confirmed by the owner, 2026-12-04.** Every ruling the design lead made here under the overnight delegation of 2026-11-15 to 16 stands, as written above ("Confirm them all", asked at the morning status).

### The build, 2026-12-05

Not landed. Built on the worktree branch `worktree-agent-ab515d010429a9f7b`, from `release/0.13.0` at `ab13ff4` (`029` landed). It waits for its change review, its visual review and the design lead's checkpoint look. The build held lane T (the token files, `scripts/tokens.ts`, `scripts/build-tokens.ts`, `src/app.css`, the theme item) and lane S (the index, the thumbnail script, every picture, the Foundations pages and the theme page's contrast example); its lane-I part is the literal lint's rule and its test. No item's source changed.

**The owner's written yes for this identity-adjacent change** (a public colour role, and a new card), from "Owner answers, 2026-11-15" above, confirmed on 2026-12-04:

- Q1, card B: "I like this structure" (the owner, sending `png/b-1440-light.png`).
- Q2: "**Public role**". Q3: "#0B0A07". Q5: "**restrict the pairs**".
- And on 2026-12-04, of every ruling made under the overnight delegation, `031a`'s among them: "Confirm them all".

No other identity change: faces, weights, grid, art style and the signature device are untouched. The palette gains two primitives, `paper-sunken` `#DCD7CA` and `ink-sunken` `#0B0A07`, as the owner answered.

**Commits**, in order:

1. `0d9fc2c` tests 1 to 4 and 12, seen failing.
2. `91dfce7` the sunken role, `surface-sunken`, the restricted block and L28 (lane T, and the lint).
3. `1c5bbaa` tests 5 to 8 and 13, seen failing or proven by mutation.
4. `4cdbaf6` the index as card B, and every picture on sunken (lane S).
5. `c767979` the site's contrast tables, the tokens page's well, the changelog.
6. `66a561c` the cost report's sizes, regenerated.
7. `ec25127` the visual review's evidence.
8. `21d47d8` two browser tests count the new role.
9. This record and the scorecard.

**What was built:** decisions 1, 1a, 1b (`031a`'s lines), 2, 3, 4, 5, 7, 8, 9 and 11, as written; decision 10 by leaving the component pages' frames alone.

- **Tokens.** `paper-sunken` and `ink-sunken` close the base file's primitives, each described, from 0.13.0. `role.sunken` follows `raised` in both scheme files, with decision 1's words, equal in both. `kuiper-theme` writes `--sunken: light-dark(#dcd7ca, #0b0a07)` on `:root` and `.dark`, `#0b0a07` and `#dcd7ca` in the fallback's two sets, and `color-sunken` in `cssVars.theme`. `kuiper.removed.json` is unchanged.
- **`surface-sunken`**, generated from `SURFACE_ROLES` less `WELL_ROLES` (empty until `031b`), then `background-color: var(--sunken)` and `color: var(--foreground)`. `kuiper.css`'s header gives the list, in order, to copy.
- **The contrast file**: the four allowed rows, and a `restricted` block of twelve rows, each `{ pair, kind, floor, why, readings: { light, dark } }`. `scripts/tokens.ts` types and validates it: a role pair, a kind of `text` or `nonText`, a floor above 0, a reason, one reading per scheme, each a number or `"by rule"`, and no pair both allowed and restricted. `scripts/contrast.ts` gains `restrictedRows` and `deltaE2000` (with `lab`).
- **L28**, in `scripts/lint-literals.ts`: any paint form of `sunken` outside `surface-sunken` fails in an item file, but in the theme's own; inside an element carrying `surface-sunken`, a class that paints a restricted role, or the component of a restricted item, fails.
- **The index**: decision 8's classes, with `data-slot="tile-stage"`. **The thumbnail script**: decision 7's four changes; the shown width is one constant, `TILE_STAGE_WIDTH = 275`.
- **The site**: Foundations › Colour and the theme page's contrast example list each scheme's restricted pairs after its pairs, marked "Restricted", and say why; `sunken` joins Colour's Surfaces group. Foundations › Tokens gains "A well", `surface-sunken`'s declarations read from the theme item, with a copy button; the role's row and its search entry come from the token file.
- **The changelog**: decision 11's bullet, a tokens bullet and the site's line.

**Rulings at the build** (the builder, under the owner's delegation of choices among a specification's options, `roadmap.md` §2; the design lead may reverse any):

1. **The readings are the contrast file's own arithmetic, truncated** (`001` decision 12): `destructive` 4.17, `success` 4.09, `caution-text` 3.98, `input` 2.80, `caution` 1.39 and `chart-3` 1.39 in light. Decision 1a's table rounds: 4.18, 3.99, 1.40. Test 4 holds each reading equal to `contrastRatio`, so the file cannot drift from the code.
2. **The block's shape.** Readings are keyed by scheme, `light` and `dark`. `031` adds its contexts' readings and widens the validator's list of contexts; `031b` adds its two rows. The validator rejects a reading for an unknown context, which is how a typo is caught.
3. **Test 12 lives in `tests/unit/literals.test.ts`**, the lint's existing test; the specification named `lint-literals.test.ts`, which does not exist. The rule is **L28**, with two messages: "sunken outside surface-sunken" and "restricted in a well". Its fixtures are `tests/unit/fixtures/031a-sunken/`: five forms and five well cases.
4. **The restricted items**, derived from the registry through `registryDependencies`, transitively, the theme's own files never counting: 47 today, among them every item the specification names and every form control (`theme`, `button`, `toggle`, `toggle-group`, `button-group`, `tag`, `tabs`, `alert`, `alert-dialog`, `badge`, `error-summary`, `progress`, `toast`, `field`, `input`, `textarea`, `input-group`, `native-select`, `checkbox`, `radio-group`, `switch`, `input-otp`, `search-field`, `code-block`, `code-editor`, `code-languages`, `chart`, `dropdown-menu`, `sheet`, `dialog`, `sidebar`, `pagination`, `message-log`, `composer`, `stage-card`, `marketing-bar`, `stage-hero`, `live-console`, `cta-band`, and the eight blocks). A component counts when the file imports it from a restricted item's folder or file.
5. **Test 13 reads colours, so a hex an allowed role shares is allowed.** In light, `chart-1` is `primary`'s blue and `chart-5` is `muted-foreground`'s grey; their pixels cannot be told apart. The browser check allows those hexes; L28 tells the roles apart by name. Its messages name every role a hex writes ("destructive, destructive-fill, chart-2" in dark).
6. **Test 13's pages** are the sitemap's 110 and the blocks' 31 views, at 1280 and 390, in each project. A component page renders its examples inline, so "every item example page" is read through it. The three mutations are a test view, `/view/sunken-fixtures/?fixture=`, one component file each; `blocks.test.ts` lists it. Its words cite no internal document (`015` criterion 29).
7. **`surface-sunken` prints before `rounded-action`**, not after `surface-plain`. `generated.test.ts` holds every utility after `rounded-action` to L22's expressive list; the well binds every mode.
8. **The pictures are made now, not at the wave's last landing.** Test 9's hash check and tests 6, 6a and 7 need this landing's pictures to pass at this landing, and the gate requires all thumbnails regenerated. `031b` and `031` stale them again; each regenerates.
9. **The changelog bullet** ends with "See also the code-map `kuiper-theme` bullet under "Also since 0.11.0", below.", which `020d`'s test 16 asks of every first-part `kuiper-theme` bullet; its count is 3 → 4. **No upgrade guide section:** decision 11 says "Migration: none", and the change is additive.
10. **Two files outside the lanes, one entry each:** `scripts/bench/kuiper.ts` counts the allowed pairs only, `restricted` excluded (decision 1, "the bench gains no key"); `tests/e2e/engine-only.ts` lists test 8's forced half as not in WebKit, with `028`'s reason, as `toast` and `tag` do. Neither is the shared harness the brief named.
11. **Test 7's mutation** paints both the stage and the canvas `card`. With the stage alone `card`, the trim removes it and the canvas stays sunken, so the frame is not "Card on card".
12. **The theme page's contrast caption** reads "N pairs, then 12 restricted", so a restricted row is not counted as a pair.

**Tests first.** Evidence in the session scratchpad, `031a/unit-before.txt` and `031a/e2e-before-index-cards.txt`.

- **Seen failing on `ab13ff4`:** tests 1 to 4 and 12, **136** of 658 in their four files, with the 4 count pins of `021` T2, T4 and T5, each for the specification's reason (no role, no function, no block, no rule). *Corrected from 132 by the change review, Low 6.* The count pins moved with them (primitives 52 → 54, roles 63 → 64, colours 232 → 236, `contrastTable` 56 → 60 per scheme, 112 → 120 in all, the pluto allowlist's vendor key 1,180 → 1,194).
- **Seen failing on the token step's build, before the index's markup**, in Chromium light and dark: test 5 (no stage, no inset), test 6 (84 frames on the page), test 8 (no stage; with it, the 10% hairline). Tests 6a and 7 passed, as the specification says.
- **Proven by mutation:**
  - 6a: the draft's `html, body` rule, applied to the views, fails the share on **16 of 34** pictures and the run on **14**, exactly the specification's forecast.
  - 7: Card on card fails, frame ΔE 0.74 (light) and 0.00 (dark) from `card`.
  - 13: every page passes, and each fixture fails, naming the element and the pair: `<span badge> "Failed": text … (destructive) on sunken`; `<input input>: border … (input) on sunken`; `<p> "Words on the well…": text #ffffff on sunken #dcd7ca reads 1.43, below 4.5`. In all six projects.
  - 9: test 9 now also reads the script's 275 px constant; it passes on this tree.
- Test 10 is a guard (below).

**Figures.**

- **Tokens:** 54 primitives, 64 roles per scheme, 236 colours in the DTCG files. `contrastTable` 60 rows per scheme, 120 in all, 118 pass, the 2 `chart-3` exceptions. Restricted: 12 rows per scheme, 24 in all. `kuiper.ts`, `ab13ff4` → `ec25127`: primitives 52 → 54, roles 63 → 64, contrast pairs 125 → 129 (the four allowed rows; restricted rows uncounted), `lightDarkFn` 169 → 171, e2e specs 45 → 47.
- **Sunken against the neutral grounds** (test 3, `deltaE2000`): light 3.41 (`muted`) to 10.46 (`card`), dark 2.74 (`background`) to 9.20 (`muted`); darker than the page in both.
- **The literal lint:** 0 literals, 2 allowances (L24, L27).
- **Cost** (`bun run cost --sizes-only`): the theme floor's CSS 9,088 → 9,127 bytes gzipped (+39); every item within budget.
- **The pictures:** 164 regenerated, 711,600 → 718,792 bytes, **+1.01%** (forecast +1.04%); light +0.98%, dark +1.04%; per picture −26.5% (`name-strip`, dark) to +33.7% (`tabs`, dark), as forecast. **46 of 164 text sizes re-fitted** at 275 px, the light and dark pictures of `avatar`, `badge`, `breadcrumb`, `button-group`, `checkbox`, the three fonts, `input`, `input-otp`, `kbd`, `label`, `marker`, `native-select`, `popover`, `radio-group`, `read-token`, `status`, `switch`, `tag`, `textarea`, `theme` and `tooltip` (forecast 42; `tag`, `button-group` and the other items since the forecast add the rest), the least 9.00.
- **Weight on every page:** the root stylesheet gains `--sunken`, its two fallback lines, `color-sunken` and `surface-sunken`: under 0.1 kB gzipped, as decision 9 says.

**Checkpoint (criterion 10).** The design lead's look is owed. Its evidence is the visual review's folder: the index at 1440, 1024, 768 and 390, in both schemes and under forced colours (1440 and 390), and Firefox's and WebKit's index at 1440. For the look:

- *Superseded by the review response below (the visual review, M2): the list here was read from `text-sizes.json` and missed every picture already at the floor; the true list is read from the drawn scale.* **Pictures that changed other than by their ground:** the 17 views, each now a window of its own page on sunken with the one radius (`name-strip` the least share of its page); the 46 re-fitted at 275 px, larger and so tighter in their crops (their names are under "Figures"). Decision 7 names two crops for the look, Card's "Rerun" and `chat`'s "No m…"; neither item's text size moved in this run, so both are as the base drew them, now on sunken. The contact sheets in `thumbnails/` show every picture before and after.
- The non-concentric corners, from `md`; the phone rows in dark, ΔE 2.74 to the page, for the dim-LCD look; the fallback `#080705` is the design lead's.
- The three-column floor at 1024 (about 6.5 px) is unchanged and carried to `034`.

**The visual review's evidence:** [`../reviews/031a-the-index-card-redesign-visual-2026-12-05/`](../reviews/031a-the-index-card-redesign-visual-2026-12-05/). `before/` is `ab13ff4`; `after/` is this branch. Full height in 8,000 px tiles, no cap, the bar and every sticky layer hidden, every lazy picture loaded, lossless WebP (`capture.ts.txt`, `package.py.txt`):

- Chromium, 1440 and 390, light and dark: the Components index, Button, the home page, Foundations › Colour and › Tokens, and the theme page.
- The index at 1024 and 768, light and dark, and under forced colours at 1440 and 390.
- `firefox/` and `webkit/`: the index at 1440, light and dark, for the design lead's look.
- `thumbnails/`: every picture, before and after, as contact sheets per scheme.
- `results.json` counts each pair's differing pixels. Button and the home page differ by the footer's build hash alone (329 to 331 pixels). The index is 217 px shorter at 1440 (the words' padding); Colour and the theme page grow by the restricted rows; Tokens by "A well".

**The gate,** on `21d47d8`'s tree, rebuilt, macOS, with other worktrees' builds running:

- `bun run check`: 2,478 files, **0 errors, 0 warnings**. `bun run lint`: clean. `bun scripts/lint-literals.ts`: 0 literals, 2 allowances (L24, L27).
- `bun test ./tests/unit`: **2,391 pass, 5 fail of 2,396**, the 5 timeouts at 5 s under the machine's load, in `queries.test.ts` (1) and `thumbnails.test.ts` (4). Re-run with `--timeout 30000`: those two files **18 pass, 0 fail**.
- `bun scripts/site/release-check.ts --before-ci`: **exit 0**, skipping the ledger, the matrix run, the runner's LCP figures and the cost run, as before CI.
- **`031a`'s tests with `029`'s and `028`'s suites, in all six projects** (`index-cards`, `sunken-pairs`, `scoped-schemes`, `theme`, `frames`, `expressive`, `upgrade`, `build-output`, `forced-colors`, `forced/`): **3,199 passed, 2 failed, 347 skipped.** The 2 are `upgrade.spec.ts`'s "a paragraph that holds code keeps its line height" in `webkit-light` and `webkit-dark`, WebKit's inline code chip on macOS, failing on the base as `029`'s review response (Low 3) records.
- **The full Chromium suite** (`chromium-light`, `chromium-dark`; 4,502 tests in 22.8 min): **4,367 passed, 9 failed, 126 skipped.** The 9: `code.spec.ts` E6 at full height and E7, in each project, as on the base; two role-count pins, 63 in `expressive.spec.ts` (029's read of every role) and `tokens-files.spec.ts` (021 T16), in each project, fixed in `21d47d8` (the two files then **195 passed** in both projects); and `expressive.spec.ts` criterion 3's `/components/card/` in `chromium-dark`, a 30 s wait under load, which passed in that re-run.
- **The perf probes, the `index` template.** Its budget is now **385 kB and 2,720 ms locally**, 0.02 CLS (`tests/e2e/budgets.ts`, `index`: 349.5 kB and 2,472 ms, each + 10%); decision 9's and test 10's 395 kB and 3,060 ms are `024`'s first figures. *Corrected by the change review, Medium 1:* the builder's own A/B swapped `build/`, but `vite preview` serves `.svelte-kit/output/`, so its "base" runs served the head. The figures are the review's true back-to-back, five alternating rounds, each tree serving its own `.svelte-kit/output/`: LCP medians **base 2,700, 2,688, 2,716, 2,692 and 2,708 ms; head 2,676, 2,676, 2,696, 2,692 and 2,688 ms**, every probe within 2,720; transfer **344.1 → 344.8 kB**; CLS 0. The change costs 0.7 kB and no measurable paint time. No ruling is needed; the template's own nearness to its local budget, with or without `031a`, is the design lead's to watch.
- **Test figures** (Chromium, both schemes): 82 frames, at most **ΔE 1.11** (light) and **0.69** (dark) from `sunken`, at least **6.13** and **2.94** from the page; the views keep at least **6.8%** of their page (`name-strip`, light) and the longest stage run across a view's middle is **13 px** (`marketing-bar` and `product-home`, dark). Each as the revision probe forecast.
- Not run: the full smoke suite, and the full Firefox and WebKit suites beyond the files named; the `matrix` push run is their evidence.

**The scorecard** (roadmap §4, steps 1 to 3; [`../research/benchmark-scorecard.md`](../research/benchmark-scorecard.md), its run log of 2026-12-05 for `031a`). **No row moves**, as this specification predicted: rows 1–14 hold at **38** (40 of 60 with row 15). Row 4, theming, holds at 3: one role added, no criterion turns on it. Row 5 holds at 4. Rows 6, 7 and 8 hold (`site.ts --only kuiper`: Button 370 kB, LCP 1,040 ms, CLS 0, the part at 572 and 661). Row 15 holds at 2. `kuiper.ts`: primitives 52 → 54, roles 63 → 64, contrast pairs 125 → 129. Step 4, the re-rank, is the design lead's.

**What is left:**

- The change review and the visual review, by agents who wrote neither.
- The design lead's checkpoint look (criterion 10), and its rulings.
- The roadmap's re-rank (§4, step 4).
- `031b` next in lane T: `sunken-line`, its four lines in `surface-sunken` and the capture rule, `surface-plain`'s extension, and its two restricted rows; then `031`.

### The design lead's checkpoint, 2026-12-05 (criterion 10)

Ruled by the design lead on the evidence of the visual review's folder, and recorded here by the builder:

- **`ink-sunken` stays `#0B0A07`.** The owner's written yes covers it (Q3). The fallback `#080705` is not taken.
- **The 390 row's picture box gets back its hairline edge**, the existing line role, `border-border`, so the dark well reads on the dark page at 390. From `md` the stage keeps no edge, as decision 5 says. The hairline is 10% ink until `031b` makes the line solid; test 8 allows exactly that one border, and reads it.
- **The builder's rulings 1 to 12 stand**, ruling 8 (the pictures now, not at the wave's last landing) among them.
- Nothing goes to the owner.

### Review response, 2026-12-05

The change review ([`../reviews/031a-the-index-card-redesign-pr-2026-12-05.md`](../reviews/031a-the-index-card-redesign-pr-2026-12-05.md), `7002b09`: land with fixes; 0 High, 3 Medium, 4 Low) and the visual review ([`../reviews/031a-the-index-card-redesign-visual-2026-12-05.md`](../reviews/031a-the-index-card-redesign-visual-2026-12-05.md), `37583a1`: does not land yet; 0 blocker, 2 major, 5 minor, 4 polish), answered with the design lead's rulings of this round. First, `release/0.13.0` at `a8a3d52` (019f landing A, lane E's `022at` to `022az`) was merged (`d7b7c04`): no conflict, and `build:tokens`, `build:registry` and the site's build left `git status` clean, so no ledger moved in the merge; the pictures and the cost report were regenerated after this round's changes (below).

**The change review.**

1. **Medium 1, the notes' base LCP figures were the head's.** Closed in the notes, the design lead's ruling: no new measurement. The builder's A/B swapped `build/`, but `vite preview` serves `.svelte-kit/output/`, so its "base" runs served the head. "The gate" now gives the review's true back-to-back: base 2,688 to 2,716 ms, head 2,676 to 2,696 ms, transfer 344.1 → 344.8 kB. The change costs 0.7 kB and no measurable paint time; no ruling is needed.
2. **Medium 2, L28 failed the card the role's words prescribe.** Closed (`5ce1552`). A well's region now ends at a nested element carrying `surface-plain`, and at a `Card` (the `card` item's components): status text, a badge or a control on such a card inside a well passes. A restricted item placed directly in a well still fails, beside a card or not. Its fixture, `well-card.svelte`, must pass; it was seen failing on the first L28 (`text-destructive`, `<Badge>`, `<Input>`, and the `Card`'s badge). Ruling 13 below.
3. **Medium 3, the checkpoint.** Closed by the design lead's checkpoint above: `ink-sunken` stays `#0B0A07`; the 390 row's picture box gets back its hairline; rulings 1 to 12 stand.
4. **Low 4, L28's missing forms.** Closed (`5ce1552`), each with a refusal case seen failing first:
   - `var(--sunken)` anywhere in a `.svelte` file: a `style` attribute, a `style:` directive, a `<script>`, and a `<style>` block (which also fails as a style block); `form-style.svelte` and an inline case;
   - an arbitrary property, `[background-color:var(--sunken)]`;
   - a well whose opening tag holds `=>` before its class (`well-arrow.svelte`): the rule now reads markup through a small scanner that ends a tag only at a `>` outside quotes and `{…}`, and blanks `<script>` and `<style>` first;
   - `var(--destructive)` inside a well (`well-var.svelte`): any restricted role through `var()`.
5. **Low 5, the contrast file's reformatting.** Closed (`72d64e6`): `field`, `glass` and `glassOverGlass` return to one object per line; the diff against `ab13ff4` is additions only.
6. **Low 6, two records.** Closed in the notes: "136 of 658, with the 4 count pins of `021` T2, T4 and T5"; and the `index` budget is now 385 kB and 2,720 ms locally (`budgets.ts`), decision 9's 395 kB and 3,060 ms being `024`'s first figures.
7. **Low 7, test 8 read 12 tiles.** Closed: test 8 reads every tile (82), at rest and with each tile hovered across its padding in turn, at 1440 and 390, and under forced colours every tile and every row box.
- **Outside this change:** `tests/smoke/registry-add.test.ts` fails 2 of 20 on the base too; it is queued as `022bg` in lane E.

**The visual review.**

1. **M1, `alert-dialog`'s picture cut its title's start.** Closed. Every crop now starts at the content's left edge, an open overlay's too, so a cut falls at a line's end; an overlay keeps its foot as before unless it opens from the top. `alert-dialog` is photographed on a 600 px page (a new `width` on its `THUMB_STATE`), where the dialog is 320 px wide and its actions stack, so the picture holds it whole: "Delete pluto-sandbox?", "Its 412 runs…", "Delete project" and "Cancel". **The check:** the thumbnail script records each crop in `src/lib/site/thumbnails/crops.json`, and `thumbnails.test.ts` holds that no open overlay is cut on its leading edge, and that no crop cuts a word or a small control. Seen failing first on a run of the old crop (`alert-dialog` cut on its leading edge, "Delete" and "412"; and Card, `chat`, `four-dot`, `label`, `progress`, `toggle` and `button` cut at their trailing edges), then passing on every picture.
2. **M2, the re-fitted list, and the cut words.** Closed.
   - **The list is read from the drawn scale** (`crops.json`: `scale` against `scaleAt300`, the old 300 px floor on the same measurements), not from `text-sizes.json`. **65 of 82 items' pictures, 130 of 164, are drawn larger than the old 300 px floor would draw them**; the 17 whose scale did not change are `avatar`, `breadcrumb`, `button-group`, `checkbox`, the three fonts, `kbd`, `popover`, `radio-group`, `skeleton`, `spinner`, `status`, `switch`, `tag`, `theme` and `tooltip` (their content fits above the floor, or at 2×). `text-sizes.json` cannot show it: a picture already at 9 px stays at 9 while drawn 9% larger, so the first round's "46" counted only the pictures whose smallest text moved. 31 items' crops stepped back from a cut; 17 items hide words at an edge: `accordion`, `code-editor`, `code-languages`, `cta-band`, `dialog`, `empty`, `error-summary`, `hero`, `link`, `liquid-glass`, `marker`, `marketing-footer`, `message`, `progress`, `stage`, `stage-card` and `utils`. The pictures: 711,600 → **662,214 bytes against `ab13ff4` (−6.94%)**, smaller than the first round's because tighter crops leave more of the plain stage; the least text 9.00 px.
   - **No picture cuts a word or a small control at its edge.** The script's `fitClip`: the crop's right and bottom edges step back past a word or a small control (a button, a badge, a check, an icon, a dot) by up to a quarter of the crop; past that, a word a long line still carries past the edge is hidden for the photograph by a patch of its own ground, so the line ends at its last whole word; a small control the edge still cuts, or a wide form control it leaves as a sliver, goes whole with its label; a short text the edge would leave at one word goes whole ("3" is not "3 of 12 files"). Each picture's hidden words and trimmed share are in `crops.json`. Ruling 14 below.
   - Of the review's list: Card keeps "Open logs" and "Share", whole; `chat` is photographed on a 360 px page, where its header, "New chat" and "No messages yet" share the first screen; `four-dot` shows three whole columns (`text-xs` to `text-base`); `progress` its bar and button, the "3 of 12 files" line hidden whole; `label` "Accept the" ends whole; `toggle` and `toggle-group` end on whole buttons; `empty` keeps its outline, "Create" hidden; `pagination` ends at "…"; `marketing-footer`'s paragraph ends at whole words; `stage-hero` reads "Work runs"; `page-states` "No projects"; `read-token`'s canvas panel still runs past the edge (a drawing, not a word); `button` ends on its third row, with no sliver.
3. **m1, `--destructive` broke in Tokens' role table.** Fixed: a token's name never breaks (`whitespace-nowrap` on `CopyName`'s code).
4. **m2, `surface-plain` broke in "A well".** Fixed: the section's inline code never breaks.
5. **m3, the theme page's Result column.** Fixed: the contrast example's columns are Number, Pair, Result, Ratio, Minimum, then Kind and the two swatches, so the pair, its result and its ratio stay in view and the swatches scroll.
6. **m4, the dark well at 390.** Fixed by the design lead's checkpoint: the row's picture box keeps the hairline.
7. **m5, tile titles in one row did not share a top.** Fixed: `md:content-start` on the tile.
8. **Polish**, left as notes, each with the builder's view:
   - *p1, restricted rows look like passing rows.* Agree: a group row, "Restricted on sunken", and "measured" or "by rule" beside each ratio, as the file records. A Foundations page change for `043`–`047`'s rollout.
   - *p2, `sunken`'s description names roles in prose.* Accept: the description is the token file's text, and every role's words are set as prose on both pages; setting role names as code there is a site-wide rendering change.
   - *p3, "A well" shows no well.* Agree: a small live well with a `surface-plain` card, in both schemes, belongs on the page; better after `031b`, whose lines a well draws.
   - *p4, two pictures near blank.* Agree, pre-existing (`composer`, `empty`): their first examples photograph poorly; a better first state for each is for the polish batch.

**Rulings at this round** (the builder, under the owner's delegation of choices among a specification's options; the design lead may reverse any):

13. **A well's region ends at a card.** Decision 1a's "Inside an element carrying `surface-sunken` … fails" reads "… outside a `surface-plain` element or a `Card` within it". `Card` counts because it is drawn on `card`, where every restricted pair passes; when `031b` makes `card` carry `surface-plain`, the element rule covers it too.
14. **How a picture avoids a cut.** Decision 7 says pictures near the floor crop tighter. This round's crop starts at the content's start, steps back from a cut by at most a quarter of the crop, and hides what it still cuts by word, never mid-word. Hiding is a photograph's treatment of an example's own overflow, like the capture rule's sunken stage; it is recorded per picture. A view whose first screen lies far past a 9 px crop would show little; `chat`, the one such view, is photographed on a 360 px page instead (ruling 15).
15. **Two pictures are taken on a narrower page:** `alert-dialog` on a 600 px page, the one overlay that cannot fit whole at the floor on the 1,000 px page; and `chat`'s view on a 360 × 640 page, where at 800 px its empty state lay past the crop and test 6a's 5% share failed (4.8% and 3.5%). Each is a `THUMB_STATE` entry, `open.width` and the new `page`.
16. **Test 8's one allowed translucent border** is the 390 row box's hairline, read as exactly `--border`; `031b`'s solid line retires the allowance.

**The re-check's evidence:** [`../reviews/031a-the-index-card-redesign-visual-2026-12-05/recheck/`](../reviews/031a-the-index-card-redesign-visual-2026-12-05/recheck/): the index at 1440 and 390, Tokens and the theme page at 1440, light and dark, against `after/` (the first round's), lossless WebP, full height; and `thumbnails/after2-light.webp` and `after2-dark.webp`, every picture as this round draws it.

**The gate, after the response,** on this round's tree, rebuilt:

- `bun run check`: 2,482 files, **0 errors, 0 warnings**. `bun run lint`: clean. `bun scripts/lint-literals.ts`: 0 literals, 2 allowances (L24, L27).
- `bun test ./tests/unit`: **2,429 pass, 2 fail of 2,431**, the 2 timeouts at 5 s in `thumbnails.test.ts` ("the component page template stales every example item", "the site layout stales every example item") while other agents' runs loaded the machine. Re-run with `--timeout 30000`: that file **13 pass, 0 fail**.
- `bun scripts/site/release-check.ts --before-ci`: **exit 0**, skipping the ledger, the matrix run, the runner's LCP figures and the cost run, as before CI. `build:tokens` and `build:registry` write nothing; the cost report is unchanged (no item, theme or `utils` file changed in this round).
- **The smoke suite** (the design lead's ruling of 2026-12-05: `bun run build`, then `bun run test:smoke`), on `924375c`'s tree (the later commits change only the pictures, their records and this file): **149 pass, 9 fail of 158**, in 415 s. The 9 are the base's known failures, none `031a`'s:
  - `code-add` test 9, apps A and B (`.dark .surface-ink`'s `--background` is `029`'s pair), queued as `022bi`;
  - `compositions-add` test 6, apps A and B (the lint's allowances add `029`'s L27; no L28 violation), `022bi`;
  - `site-add`, 3 tests (the install guide's blocks), `022bi`;
  - `registry-add` test 4, apps A and B (derived `@theme inline` lines beyond 16), fixed by `022bg`, not yet landed. **`031a` adds one line to this existing failure**, `--sunken: var(--sunken)`, the CLI's derived line for the new pair, as for every other role since `029`; it adds no failure of its own.
- **`031a`'s tests with `029`'s and `028`'s suites, in all six projects** (`index-cards`, `sunken-pairs`, `scoped-schemes`, `theme`, `frames`, `expressive`, `upgrade`, `build-output`, `tokens-files`, `css-colour`, `forced-colors`, `forced/`): **3,280 passed, 2 failed, 350 skipped.** The 2 are `upgrade.spec.ts`'s WebKit line-height test, as on the base.
- **The full Chromium suite** (4,502 tests, 17.6 min): **4,372 passed, 4 failed, 126 skipped.** The 4 are `code.spec.ts` E6 at full height and E7, in each project, as allowed. (A first attempt ran while the builder's own `svelte-kit sync` and registry build rewrote the preview's output, and failed by the thousand; it was stopped and run again alone.)
- **The scorecard** is not moved by this round: no token, item, count or Button and Dialog page changes; the pictures and the index's tile padding are rows 16 to 23's, not yet scored.

**What is left:** the change review's and the visual review's re-checks; then the landing, the roadmap's re-rank (§4, step 4), and `031b` next in lane T.

### Review response, the re-checks, 2026-12-05

The visual review's re-check (`fb3e365`: does not land yet; 1 blocker, 2 majors, 2 minors, 2 polish) and the change review's re-check (`42ff4ae`: lands from its side; one new Low), answered with the design lead's rulings of this round. First, `release/0.13.0` at `20538e8` (`022bg`, `019f`'s landing B) was merged (`1bd05b3`), with the three conflicts the change re-check foretold: the scorecard keeps both run-log rows, `019f`'s first; `scripts/cost/report.json` took the branch's copy and was regenerated (`bun run cost --sizes-only`: 4 items' sizes refreshed); the thumbnails' manifest took the branch's copy and was regenerated by this round's picture run.

**The visual re-check.**

1. **R1, blocker: Tokens' role table cut "Its job" to a letter a line.** Closed (`c417173`). `CopyName` keeps no `nowrap`; the Role column keeps at least 11 rem (`md:min-w-44`), so a one-hyphen name such as `--destructive` holds whole and a longer one wraps at its hyphens; "Its job" keeps at least 14 rem (`md:min-w-56`). With those, four columns measured 678 px against the page's 606 px column at 1440, so the light and dark swatches now share one column, light above dark ("Light, then dark"); at 1440 the table is 606 px, with Its job 285 px. **The check,** `tests/e2e/tokens-fit.spec.ts`: no cell on Tokens is narrower, as the reader sees it inside its scrolling region, than its longest word, at 1440, 1024 and 390, in all six projects; and from `md` no table is wider than its region. Seen failing on the previous page (Its job's words in a −7.6 px visible cell). Tokens is recaptured at 1440 and 390, both schemes (`recheck2/`).
2. **R2, major: patches inside wrapped paragraphs made up sentences.** Closed by the design lead's rule (`fitClip`): when a line must lose words, the picture ends its whole paragraph or heading at that line, a patch of the block's own ground over everything below the cut line, its painted boxes included. No ellipsis. In code a cut line goes whole, and the block that ends is the code's list or panel. **The check:** `crops.json` records each picture's `runOn`, a visible word on a later line of a block a cut ended, and `thumbnails.test.ts` holds it empty everywhere. Seen failing with the rule's patch switched off: `hero` ("your … line"), `message` ("the … approaches") and `marketing-footer` ("commit, … absent"). Now `hero` reads "Say what", `message` "Throw points at a unit square and count", `accordion`'s first paragraph ends at "a WebAssembly instance", `link` and `stage` end their paragraphs at their cut lines.
3. **R3, major: three pictures lost what they show.**
   - `marketing-footer`: photographed on a 360 × 640 page, where its title wraps whole and its paragraph fits whole too, so nothing is hidden and nothing reads on. The ruling said to drop the paragraph; at this size it is whole, so it stays.
   - `empty`: cropped to its own content (`THUMB_STATE`'s new `crop`, `[data-slot="empty"]`): the icon, "No projects", the first line of its description, and "New project", the heading and the description each ending at their cut line.
   - `dialog`: photographed on a 420 px page, where it is 388 px wide, inside the picture's width at the 9 px floor, so no edge cuts it and no button is a sliver. At 420 px it is 341 px tall against the 237 px the floor allows (at 640 px and wider, 448 × 285 against 392 × 237), so no page size holds the title, the close button and both actions together. The design lead ruled to keep its top (ruling 17): the title, the close button, the description and the field, whole.
4. **R4, minor: four-dot lost its largest mark.** Closed: photographed on a 420 px page, where its sizes wrap, so `text-xs` to `text-5xl` all show, the largest whole.
5. **R5, minor: utils showed a cut expression.** Closed by rule 2: the cut code line goes whole and ends its list, so the picture is the first row, `cn("p-2", "p-4") returns "p-4"`, whole.
6. **R6 and R7, polish:** left as notes. R6 (`progress` without its value): agree; a narrower page would show it, for the polish batch. R7 (`label` "Accept the", `error-summary` "…password do"): under rule 2 each ends at a whole word with nothing after it; a narrower page would settle each.

**The change re-check.**

- **R1, Low: L28 counted any `surface-plain` as a card.** Closed (`187e1c3`), as ruled: a well's region ends only at an element whose `class` carries `surface-plain` and an opaque `bg-card`, `bg-background` or `bg-popover`, or at a `Card`; class tokens are read from the `class` attribute alone. Two fixtures that must fail, a bare `surface-plain` div (`well-plain-bare.svelte`) and a `title` naming the classes (`well-plain-title.svelte`), were seen failing on the previous L28.

**Rulings at this round** (the builder, under the delegation; the design lead may reverse any):

17. **The dialog's picture keeps its top** (the design lead's ruling, 2026-12-05, option 2 of the question below). On an index card the title bar and the close button say "dialog" at a glance, and the 9 px floor stays. Under the R2 rule nothing after the cut stays visible, so no half action shows: the picture holds "Rename project", the close button, "The new name shows everywhere the project is listed.", "Name" and the field, "Dart throws"; "Save" and "Cancel" lie below it (`THUMB_STATE`: `width: 420, top: true`; `crops.json` records "Save" hidden whole at the bottom edge). The picture and the manifest were regenerated; the other pictures stand, so the manifest was rewritten with `--hash-only`.
18. **Tokens' swatches share a column.** The ruled least widths cannot fit four columns in the page's column at 1440; one swatch column, light above dark, is the smallest change that keeps both least widths and every value.
19. **`THUMB_STATE` gains `crop`, and `page` serves examples too:** `empty` is cropped to its content; `four-dot` and `marketing-footer` are photographed on narrower pages; `dialog` on a 420 px page.

**For the design lead** (a choice among ways to meet R3's dialog ruling; recommended first). *Answered on 2026-12-05: option 2, ruling 17 above.*

1. **Keep the dialog's foot, as now:** the field and both actions whole, the title and close button above the picture. The picture shows what the dialog asks of the reader.
2. **Keep its top:** the title, the close button, the description and the field; the actions below the picture.
3. **Let an overlay's picture fall below the 9 px floor** where it cannot hold it whole: at 7.5 px the dialog fits at 640 px, title to actions. This changes decision 7's floor, so it is the design lead's alone.

**The re-check's evidence:** `recheck2/` (Tokens at 1440 and 390, light and dark) and `thumbnails/after3-light.webp` and `after3-dark.webp` (every picture as this round draws it).

**The gate, after the re-checks,** on this round's tree, rebuilt:

- `bun run check`: 2,487 files, **0 errors, 0 warnings**. `bun run lint`: clean. `bun scripts/lint-literals.ts`: 0 literals, 2 allowances (L24, L27).
- `bun test ./tests/unit`: **2,472 pass, 0 fail**, 79 files; none timed out.
- `bun scripts/site/release-check.ts --before-ci`: **exit 0**, skipping the ledger, the matrix run, the runner's LCP figures and the cost run, as before CI.
- **`031a`'s browser tests in all six projects** (`index-cards`, `sunken-pairs`, `tokens-fit`): **928 passed, 0 failed, 2 skipped** (test 8's forced half in WebKit, as `engine-only.ts` lists).
- **The smoke suite** (`bun run build`, then `bun run test:smoke`): **151 pass, 7 fail of 158**: exactly `022bi`'s seven (`code-add` test 9 and `compositions-add` test 6, apps A and B; `site-add`'s three). `registry-add` passes now that `022bg` has landed, with `--sunken`'s derived line among those it allows. `031a` adds no failure.
- The pictures: 164 regenerated, the manifest included after the merge; 711,600 → **660,260 bytes** against `ab13ff4` (−7.21%); no word or small control cut, no run-on line; 15 items hide words at an edge; the least text 9.00 px. The cost report regenerated after the merge; every item within budget.

### Review response, the second visual re-check, 2026-12-05

The visual review's second re-check (`c16897e`: does not land yet; 0 blockers, 2 majors, 1 minor, 2 polish), answered with the design lead's rulings of this round, which refine the rule of the first re-check.

1. **S1, major: `link` and `stage` read on across a cut.** Closed. The ruling: a line that loses words for any reason, under a patch or past the crop's edge, ends its block; nothing below it in that block stays visible. `fitClip` now groups each paragraph's or heading's words into lines, and a line that loses any word, hidden or lying past the right edge, ends the block, with a patch of the block's own ground over every later line. **The check** reads each line's full text against what is drawn, not only the patch list: `runOn` in `crops.json` names a block that shows a line after one that shows fewer words than it holds; `thumbnails.test.ts` holds it empty. Seen failing first, with the check in place and the old ending, on `link` ("Every colour in an item comes from a token, in both themes. Before you add one, read how … colour"), `stage` and `hero`. Now `link` shows its first line alone, and `stage` its heading and first line.
2. **S2, major: the rule emptied code panels.** Closed. The ruling: in code each line is its own block. A numbered line (CodeMirror, or a code block with line numbers) that would be cut is hidden whole, with its number, by a strip across the panel; the lines above and below it stay. An unnumbered line (a shell command) loses only its tail, so `stage-card`'s shell panel shows `pip install` with the URL hidden; if its head would leave a bracket or a quote open, it goes whole, so `utils` hides its middle row (`cn("bg-primary",`) and keeps its first and third. **The check:** `codeWrong` in `crops.json` names a code line drawn otherwise than its rule says (a line that lost no word not shown whole; a numbered line that lost a word partly shown; an unnumbered line's head shown or hidden against its rule); `thumbnails.test.ts` holds it empty. Seen failing first on `code-editor` and `code-languages` (every line below the first hidden) and `stage-card` (`pip install` hidden). Now `code-editor` and `code-languages` show lines 3 and 4 whole, lines 1 and 2 (each longer than the picture) hidden with their numbers.
3. **S3, minor: `--destructive` broke after its "--".** Closed (`e723ef9`): `CopyName` keeps a custom property's "--" and its first word in a no-wrap span; a longer name still breaks at its inner hyphens. `tokens-fit.spec.ts` asserts no role name's first three characters span two lines; seen failing first on `--destructive` and its three kin.
4. **S4 and S5, polish:** left as notes. S4 (`hero` reads "Say what"): agree; a narrower page with the heading whole would read better, for the polish batch. S5 (the swatch pairs carry no "Light" and "Dark" words at 1440): agree; label both widths alike in the same batch.
5. Two small fixes the run showed: a hidden word's own patch is not drawn over a larger patch that already covers it (it painted `utils`' chip ground back over the row's patch); an underlined word's patch reaches its underline (`empty`'s link left its line).

**Left for the look:** `stage-card` still shows the top edge of its second panel at the picture's foot, a box, not a word or a control.

**The evidence:** `recheck3/` (Tokens at 1440 and 390, light and dark) and `thumbnails/after4-light.webp` and `after4-dark.webp`; `src/lib/site/thumbnails/crops.json` holds every picture's record.

**The gate, after the second re-check,** on this round's tree, rebuilt:

- `bun run check`: 2,487 files, **0 errors, 0 warnings**. `bun run lint`: clean. `bun scripts/lint-literals.ts`: 0 literals, 2 allowances (L24, L27).
- `bun test ./tests/unit`: **2,473 pass, 0 fail**, 79 files; none timed out. The thumbnail tests alone: **15 pass**.
- `bun scripts/site/release-check.ts --before-ci`: **exit 0**, skipping the ledger, the matrix run, the runner's LCP figures and the cost run, as before CI.
- **`031a`'s browser tests in all six projects** (`index-cards`, `sunken-pairs`, `tokens-fit`): **928 passed, 0 failed, 2 skipped** (test 8's forced half in WebKit).
- **The smoke suite** (`bun run build`, then `bun run test:smoke`): **151 pass, 7 fail of 158**, exactly `022bi`'s seven. `031a` adds no failure.
- The pictures: 164 regenerated, the manifest rewritten; 711,600 → **659,054 bytes** against `ab13ff4` (−7.38%); no word or small control cut, no run-on line, no code line drawn against its rule; 19 items hide words at an edge; the least text 9.00 px.

