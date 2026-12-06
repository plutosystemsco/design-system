# Visual re-check of 031 — High contrast

- **Date:** 2026-12-06
- **Status:** re-check of the fix round. **Lands.** M1 and M2 are fixed. m1 and m2 are fixed. The bar no longer scrolls the page at any width from 768 to 1023. No new blocker or major. Two new minors (n1, n2) and one polish item (n3); each can go to `031f`.
- **Reviewer:** a visual re-checker. I wrote neither the specification nor the change, nor the first visual review.
- **Re-checks:** [the visual review](031-high-contrast-visual-review-2026-12-06.md) (2 majors, 7 minors, 6 polish). Queued as `031f` or for `038`, and not re-judged here: m3, m4, m6, p1 to p6. m5 was answered by amending decision 15. m7 the owner accepted as built (the Landing notes); I do not re-judge it.
- **Shots read:**
  - [`fix-round/`](031-high-contrast-visual-2026-12-06/fix-round/), the builder's evidence: `before/` is `cd531d6`'s build, `after/` the fix round's; `results.json`; 96 pairs. Chromium. The bar at 768, 800, 834 and 1023. The theme page (`kuiper-theme-*`), the `theme` page, `/start/light-and-dark/` and Brand › Colour, full height, at 1440 and 390. Light and dark, standard and more.
  - [`fix-round/recheck/`](031-high-contrast-visual-2026-12-06/fix-round/recheck/), which I took. A build of the head (`bun run build` on a clean export of `2b0dd7a`, in the session scratchpad), served statically, Chromium:
    - `bar-768-<scheme>[-more]-focus`: the bar at 768 on Button, with the "Components pages" button focused by keyboard.
    - `bar-1024-<scheme>[-more]`: the bar at `lg`, where search takes its label again.
  - Not committed, but read: the bar at 320, 360, 390, 767, 768 and 1440 from the same build, with `capture.ts.txt`'s bar set.
- **Read against:** no visual bar is written yet (`context/visual-bar.md`, gate G1). So I read against the first review's findings and fixes, decision 17 (the toggle at every width, no overflow), the change review's finding 1 (the bar from 768 to 1023), and the synthesis's look row 16 (fit and finish).
- **Method:** each pair cropped and read side by side at 1:1 to 3:1. Band heights and ink runs measured from the pixels by script. In the browser I read each bar control's box against the glass panel's content box at every width from 768 to 800, on Button, `/`, `/start/light-and-dark/` and Brand › Colour. I read each "More contrast" frame's height against its document's scroll height. The token claims were checked against `tokens/kuiper.light-more.tokens.json` and `kuiper.dark-more.tokens.json`. No screen reader was run.

## The answers, in short

| Question | Answer |
|---|---|
| M1: does Brand › Colour name what its bands paint under more? | **Fixed.** The Red and Green captions carry a third line: "More contrast, light: #99011F, text #FFFFFF, 8.82:1" and "#01553B … 8.88:1". The hexes match the pixels under more. The line names both the contrast and the scheme, so a reader who asked for more can tell which line the band shows. It shows at standard too, which documents both states. At 390 it wraps (n3) but reads. Adding a line has made two of the four bands taller (n2). |
| M2: is the lede true and clear? | **Fixed.** "The canvas, graphite, and the blue and yellow fields do not change. In light, the red and green fields darken to `red-more` and `green-more` … and a success mark's fill darkens to `green-text`." Each claim matches the override files: light-more overrides only `field-2` and `field-4` among the fields, and sets `success-fill` to `green-text`; dark-more overrides no field. |
| M2: is the start page's second table true and clear? | **Fixed.** `--field-2` and `--field-4` change in light and stay the same in dark. `--glass-tint` becomes `#FBFAF6` in light (the bar samples `rgb(251, 250, 246)`) and `ink-raised` in dark. `--glass-edge` becomes `line-more` and `paper-line-more`. Its lead sentence ("where its legend would read below 7:1") is true: white reads 5.61 on `#C92035` and 4.96 on `#008058`, while every other field reads above 7. At 390 it stacks into cards like the roles table above it. |
| m1: do the theme page's frames grow to full height? | **Fixed.** Each frame is 1,730 px at 1440 and 1,838 px at 390. That is its document's height plus the 2 px edge, so nothing scrolls inside it. All three parts show, "Dark, three deep" included, in both frames, at both widths. |
| m2: does the ContrastToggle note name the contrast? | **Fixed.** "This example changes the page's contrast, so it shows at the page's contrast. Use the contrast toggle in the bar to see the other." (`theme-1440-*-t1`, `theme-390-*-t1`). Only this note and the footer's build stamp differ on that page. |
| Does search as an icon sit well beside the two toggles? | **Yes, from 785.** The 40 px bordered square reads as the field it opens. The two ghost toggles read as switches beside it. The rhythm is the same at every width: 48, 52, then 44 px centre to centre (p1, already queued). At 1024, search takes its label and ⌘K again, with room to spare. From 768 to 784, on every page with a door menu, the cluster is too wide for the panel (n1). |
| Is the standard-contrast bar at 1440 unchanged? | **Yes.** My build's bar at 1440, light and dark, standard and more, matches the first review's `after/bar-1440-*` pixel for pixel. So do 320, 360 and 390. The fix round changed only `search.svelte`, and only at `md` to `lg`. My 768 shots also match the builder's `after/bar-768-*` exactly. |

## New findings

No blocker or major.

### Minors

**n1. From 768 to 784 px, the bar's last button runs past its glass panel.**
Shots: `fix-round/recheck/bar-768-light-focus.webp` and `-light-more-focus`, `-dark-focus`, `-dark-more-focus`. At rest: `fix-round/after/bar-768-light.webp` against `bar-800-light.webp`.
- On every page with a door menu (Button, Colour, Light and dark), the last control at 768 is "Components pages" (or "Start pages", "Brand pages"). Its box ends at 742 px. The panel's content box ends at 728 px, and its visible edge at 737 px. The overhang shrinks with the width: 14 px at 768, 12 at 770, 7 at 775, 3 at 780, 1 at 782, none from 785. The home page has no door menu and fits.
- At rest, the cluster is visibly cramped. The menu icon's ink ends 4 px from the panel's edge. From 800 up it ends 18 px in, close to the lockup's 22 px on the left. Search's border starts 17 px after the word "Foundations", against 33 px at 800.
- On keyboard focus, the menu button's ring crosses the panel's edge, half inside and half outside. It is plainest under more, where the edge is a 4.5:1 line.
- Nothing is lost. The page does not scroll sideways, the button is whole and on screen, and T10's checks pass. T10 checks each control against the viewport, not against the panel. It also matters less than the change review's finding 1: today's iPads in portrait are 810 to 834 px wide, and those widths fit. 768 is the older 9.7-inch iPad.
- Fix, either:
  1. **Recommended:** make the two toggles 40 px from `md` to `lg` (`xs:size-12 md:size-10 lg:size-12`). That frees 16 px, just enough, and it matches the 40 px search square beside them.
  2. Or narrow the door row's gaps from `md` to `lg`.
  - In either case, T10 should assert that every bar control ends inside the glass panel's content box, not just inside the viewport, and that check should be seen failing at 768 first.

**n2. Brand › Colour's four bands are no longer the same height.**
Shots: `fix-round/after/brand-colour-1440-light.webp` against `fix-round/before/brand-colour-1440-light.webp`. Also `-dark`, the `-more` shots, and the 390 shots.
- Before, at 1440, the four bands were 309 to 310 px tall. Now Red and Green are 356 to 357 px, because their captions have the third line. Blue and Yellow are still 309. At 390 it is 399, 447, 424 and 446 (Yellow was already taller there, from its longer note).
- The page that sets out the four colours as equals now shows two of them larger, at standard as well as under more. Within this round's scope it is small. But it pulls the same way as m7, which the owner accepted under more only.
- Fix, recommended: give Blue and Yellow the same third line, "More contrast: unchanged". The bands are equal again. The rule also reads plainly: every band says what more contrast does to it. Or give the four bands one height.

### Polish

- **n3. The new caption line wraps mid-fact.** `fix-round/after/brand-colour-1440-light-more.webp` (the Red and Green captions, about x 860 to 1300): the ratio "8.82:1" drops to a line of its own. `brand-colour-390-light-more.webp`: the break falls between "text" and "#FFFFFF". The two lines above it each fit on one line, so the third one reads as ragged. Fix: a shorter label ("More, light: …"), or keep "text #FFFFFF, 8.82:1" together with `whitespace-nowrap`.

## What reads well

- Brand › Colour's lede now says exactly what changes and what does not, and the band captions show the same hexes. The page that defines the colours is right about them in both contrasts.
- The start page's second table is generated from the override files, like the roles table, and lists exactly the four variables beyond the roles that change.
- The theme page's "More contrast" example is now whole at both widths, with no scroll area inside a scroll area.
- Search as a 40 px icon below `lg` clears the page-level overflow at every width from 768 to 1023, in both schemes and both contrasts. The bar at 1440, and at phone widths, is exactly as the first review saw it.

## Verdict

**Lands.** Both majors are fixed: Brand › Colour names the colour each band paints under more (M1), and the docs say which fills darken (M2). m1 and m2 are fixed too. There is no new blocker or major. n1 (the bar's last button past its panel at 768 to 784), n2 (uneven bands) and n3 (the wrapping caption) can go to `031f`. n1 is the one worth fixing first, as it is one class and one assertion.
