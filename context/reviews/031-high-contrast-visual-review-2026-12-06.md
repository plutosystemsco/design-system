# Visual review of 031 — High contrast

- **Date:** 2026-12-06
- **Status:** first reading. **Lands after the two majors are fixed.** No blocker. Two majors, seven minors, six polish items.
- **Reviewer:** a visual reviewer. I wrote neither the specification nor the change.
- **Reviewed:** [`031-high-contrast-visual-2026-12-06/`](031-high-contrast-visual-2026-12-06/). `before/` is `release/0.13.0` at `85d2d07`. `after/` is the branch at `4deb71e` (the build stamp in every footer). Full height, lossless WebP; `results.json` counts each pair's differing pixels.
  - Chromium, 1440 and 390, light and dark, each at standard and with `prefers-contrast: more` (`-more`): the page set and every page `031` changes, with Table, Sidebar, Code block, Alert, Chart and Liquid glass.
  - `bar-<width>-<scheme>[-more]`: the bar itself at 320, 360, 390 and 1440.
  - `-forced` and `-more-forced`: Button and the theme page, 1440.
  - `firefox/` and `webkit/`: home, Button and the theme page, 1440, standard and more.
  - **A supplement I took**, [`supplement/`](031-high-contrast-visual-2026-12-06/supplement/), from a clean export of the branch at `9093e87`, built in the session scratchpad. Between `9093e87` and the head at review time (`cd531d6`) nothing under `src/`, `tokens/` or `static/` changed, so it stands for the head.
    - Brand › Colour, `/start/light-and-dark/` and the theme page (`kuiper-theme-*`), 1440 and 390, light and dark, standard and more. Their text changed after `after/` was taken (`c0a3b40`, `501a076`). I read these three pages from `supplement/`, not `after/`.
    - `focus-*`: the focus ring by keyboard on the primary button, an input and a home door, 1440, light and dark, standard and more. No other shot shows focus.
    - The script is `capture.ts` with one added set (`focus`). It is in the scratchpad, not committed.
- **Read against:** no written visual bar exists yet (`context/visual-bar.md`, gate G1). So I read against:
  1. the specification: decision 6's roles, 7 (lines at 4.5:1), 8 (the ring), 9 (solid glass), 12 (the fields), 15 (forced colours) and 17 (the site);
  2. the owner's answers Q2 to Q5, and Q1's swatches as the design lead ruled them and the owner confirmed (2026-12-04);
  3. the brief's points: nothing moves at standard but the toggle and the pages that document high contrast; under more, text at 7:1, lines at 4.5:1, the palette still Kuiper's, solid glass, the bar above, strong focus; the toggle at every width; forced colours wins; the docs explain it clearly.
- **Method:** each pair was diffed by script and every changed band cropped and read side by side at 1:1 or larger. Colours were sampled from the pixels and compared with the tokens. Ratios are WCAG's, from the sampled hex. I also loaded the built site in Chromium at 320, 360, 390 and 1440, both schemes, both contrasts. I read the page's scroll width, the bar's computed fill and backdrop filter, `--ring`, the toggles' boxes and `aria-pressed`. No screen reader was run.

## The answers, in short

| Question | Answer |
|---|---|
| At standard contrast, did anything move but the toggle and the pages that document it? | **No.** On every other page the only differing pixels are the footer's build stamp (about 355 px, 50 by 11). The bar differs only where the toggle sits. The pages that changed at standard are all documentation: the theme page (its new example), the `theme` item page, `read-token` (its intro and code comment), Start › Light and dark, Foundations › Colour, Accessibility and Tokens, Brand › Colour, the changelog and the upgrade guide. Firefox and WebKit agree. |
| Under more, does text read at 7:1 and lines at 4.5:1? | **Yes, as sampled.** Muted text: `#3D424D` on the canvas, 8.84 (light); `#B9B3A5`, 8.81 (dark). The door legends: 8.83 and 8.88 on the light red and green fields, 7.03 on blue. Lines: `#645D50` on the canvas or white, 6.24 (light); `#958E80` on the solid dark glass, 5.05. Every page keeps its height under more: no reflow. |
| Does the palette still read as Kuiper's? | **Yes, as a darker form, in light.** Dark barely moves. In light, blue deepens toward ultramarine; the status red and green become crimson and forest; caution text is olive-brown, as Q1 said. The large fields are where it shows most (m7). |
| Is the glass solid, and does the bar still read as above? | **Yes.** Under more the bar is `rgb(251, 250, 246)` in light and `rgb(34, 31, 25)` in dark, with `backdrop-filter: none`, at every width. Its edge is 6.24 in light and 5.05 in dark, and its shadow stays. Liquid glass and the `/components/` panel go solid too. |
| Are focus rings strong? | **Yes.** A 2 px solid ring, offset 2 px, unchanged in shape. Under more, `--ring` is `#1D2AB8` in light and `#95B2FF` in dark. It reads clearly on a button, an input and a door (`supplement/focus-*`). |
| Does the toggle sit well in the bar at every width? | **Yes.** 32 px with the theme toggle at 320, 48 px from 360, never overflowing (scroll width equals the viewport at all four). It is pressed when more is in force, and its icon fills. Two small rhythm notes (p1, p6). |
| Does forced colours win over more? | **Yes, for every colour.** Button under forced colours is identical with and without more. The theme page differs in one place: the scrim's deeper alpha shows through (m5). |
| Do the documentation pages explain it clearly? | **Mostly.** Start › Light and dark's section is clear and complete for roles. But no page says that the light red and green fields darken. Brand › Colour says "the fills … do not change" while its own Red and Green bands change under them (M1, M2). |
| Is this an identity change beyond the owner's yes? | **No.** The palette change is Q1's 25 swatches and decision 12's two field fills, under the owner's yes of 2026-12-04 in the landing notes. Faces, weights, grid, art style and the signature device are untouched; the four marks keep their colours. |

## Findings, most severe first

### Majors

**M1. Brand › Colour's Red and Green bands change under more, and their captions do not.**
Shots: `supplement/brand-colour-1440-light-more.webp` and `supplement/brand-colour-390-light-more.webp`, the four bands at the top of the page. Compare `supplement/brand-colour-1440-light.webp`.
- Under more, in light, the Red band paints `#99011F` and the Green band `#01553B`, because the bands are field-2 and field-4 (decision 12).
- Their captions still read "Light: #C92035, text #FFFFFF, 5.61:1" and "Light: #008058, text #FFFFFF, 4.96:1". The colour shown is not the colour named, on the page that defines the brand's colours.
- Fix, either:
  1. **Recommended:** paint the bands from the brand's primitives, not from the field variables, so the definition holds in both contrasts. Each band's large title is large text. White on `#C92035` (5.61) and on `#008058` (4.96) passes AAA's 4.5:1 for large text, and the caption sits on solid glass under more.
  2. Or keep the fields, and give each caption a third line under more: the high-contrast hex and its ratio.

**M2. The docs say the fills do not change; in light, two of them do.**
Shots: `supplement/brand-colour-1440-light.webp` (the "More contrast" section's lede) and `supplement/start-light-and-dark-1440-light.webp` (the roles table).
- Brand › Colour: "Light grows darker and dark grows lighter. The fills, the canvas and graphite do not change." In light, field-2 and field-4 take `red-more` and `green-more`, and light `success-fill` takes `green-text`. The home doors, the `/components/` hero and Brand › Colour's own bands show it (`after/home-1440-light-more.webp`, `after/components-1440-light-more-t1.webp`).
- Start › Light and dark's table is complete for roles. It says "Every other role keeps its colour", but it does not name the four non-role variables that change: the two fields and the two glass variables (decision 6). No page names the fields' change.
- Fix: in Brand › Colour, say which fills change: "The canvas, graphite, and the blue and yellow fields do not change. In light, the red and green fields darken to `red-more` and `green-more`, so their legends read 7:1." In Start › Light and dark, add the fields and the glass under the table, generated from the override files as the table is.

### Minors

**m1. The theme page's two "More contrast" frames clip the example they show.**
Shots: `supplement/kuiper-theme-1440-light-t3.webp` at about y 750 to 900 (and `-dark`, `-more`); `supplement/kuiper-theme-390-light-t3.webp` at about y 4500 to 5200.
- Each frame is a fixed 800 px tall (`h-200`, `more-contrast.svelte`). The scopes page it holds is taller. At 1440 its third part, "Dark", is cut off below its heading. At 390 the cut comes earlier, and a reader on a phone meets a scroll area inside a scroll area.
- Fix: size each frame to its document's height, as the block viewer does, or frame a shorter page.

**m2. The `theme` page's ContrastToggle example says it changes the theme.**
Shot: `after/theme-1440-light-t1.webp`, the "More contrast" example's note (about y 1300).
- The frame's generic note, "This example changes the page's theme, so it shows in the page's theme. Use the theme switch in the bar to see the other", sits under an example that changes the page's contrast.
- Fix: let an example name what it changes, so this one reads "This example changes the page's contrast … Use the contrast toggle in the bar …".

**m3. Under more, the caution alert's yellow bar is the weakest part of its frame.**
Shots: `after/alert-1440-light-more.webp`, the caution alert (about x 405 to 720, y 860 to 960); `after/alert-1440-light.webp` for comparison.
- At standard, the yellow start bar is the alert's one strong edge. Under more, the other three sides take `line-more` at 4.5:1, and the 2 px yellow bar (`#E2B000`, 2.0:1 on white) reads as the faintest line. The words "Caution:" carry the meaning, so nothing fails. But the cue that sets caution apart is reversed.
- Fix, for the design lead: widen the bar under more, or keep the frame's other sides at the standard hairline on the caution variant.

**m4. Under more, a chart's gridlines match its axis, and its ticks touch the labels.**
Shots: `after/chart-1440-light-more-t1.webp` and `after/chart-1440-dark-more-t1.webp`, the bar chart (about x 430 to 980, y 700 to 1005).
- The gridlines take `line-more` at 4.5:1, so the grid reads as heavily as the data. The Wed bar (497) now sits on the 500 line, and its top is hard to read.
- The x-axis ticks run into the top of each day label ("Mon", "Tue"…). It was there at standard too, but too faint to see.
- Q4 put every line at 4.5:1. That is the owner's ruling, so this is for `038`, which re-measures charts under both contrasts: consider exempting gridlines as decorative, and shorten the ticks.

**m5. Under forced colours with more, the scrim's deeper alpha shows through.**
Shots: `after/kuiper-theme-1440-light-forced-t2.webp` against `after/kuiper-theme-1440-light-more-forced-t2.webp`, the scrim example's "A row of the page" (about y 411 to 490); the same scrim swatch in `-t1` (about y 1856 to 1886).
- Chromium keeps a colour's alpha when forced colours replaces it. Under more the scrim is `ink-scrim-deep`, so the rows behind it read `#999999` (2.85:1) instead of `#808080` (3.95:1). Everything else is identical, and Button is identical in both.
- The rows are inert behind a scrim, so the harm is small. But decision 15 says the high-contrast values "do nothing" under forced colours, and T9 did not see this.
- Fix: correct decision 15's sentence, or hold the scrim's alpha under `forced-colors: active`. Neither is urgent.

**m6. Under more, every inline code chip is outlined at 4.5:1, which crowds dense prose and tables.**
Shot: `supplement/start-light-and-dark-1440-dark-more.webp`, the section's prose and its roles table.
- Each chip's edge is `border`, so under more each one gets a strong outline. Where chips crowd (two or three to a cell), the outlines compete with the words.
- Q4 rules every line to 4.5:1, so this is for the design lead's checkpoint look: a chip is read by its fill and its face, so its edge could be exempt as decorative.

**m7. In light, the four fields lose their even weight under more.**
Shots: `after/home-1440-light-more.webp` (the doors), `after/components-1440-light-more-t1.webp` (the hero), `supplement/brand-colour-1440-light-more.webp` (the bands).
- Blue and yellow keep their fills. Red and green become `#99011F` and `#01553B`, about L 0.43 and 0.40 beside blue at 0.48. At hero scale the four read as two bright and two dark.
- This is decision 12 as built, and within the owner's Q1 yes. Q1's "What you will notice" named the olive-brown yellow text and the darker blue, but not the fields. So show the owner the home page and the `/components/` hero at more in the checkpoint look. No change is asked here.

### Polish

- **p1. The bar's spacing is uneven at 360 and wider.** `after/bar-390-light.webp`: the two 48 px toggles sit 52 px apart, centre to centre, then the 32 px menu button sits 44 px after them. Making the menu 48 px from `xs` too, as the toggles are, would even it.
- **p2. The ⌘K chip loses its shape on solid light glass.** `after/bar-1440-light-more.webp` (about x 1205 to 1235): the white chip on `#FBFAF6` has no visible edge. The key text reads at 16:1, so this is shape only.
- **p3. The menu icon reads grey beside its neighbours.** `after/bar-390-light-more.webp` (about x 330 to 365): the icon's three bars fall between pixel rows and sample at about 3.6:1, where the sun and the contrast icon sample above 16:1. It is the same at standard and before `031`; it shows more under more. Not this change's.
- **p4. Brand › Colour's "More contrast" swatches are 12 px dots.** `supplement/brand-colour-1440-dark.webp`: at this size "the same hues, darker" is hard to judge, and a light swatch is shown on the dark ground (and the other way round). Q1's exhibit showed them large, each on its own scheme's ground.
- **p5. Two of Brand › Colour's before-ratios use a different ground from the specification's.** `supplement/brand-colour-1440-light.webp`: "Dark: destructive on destructive-tint, 6.42:1 to 7.01:1" and success "6.38:1". These measure the source on the high-contrast tint; decision 5 gives 5.21 and 5.19, on the standard tint, which is what a dark-scheme reader sees today. Name the ground, or use the standard tint.
- **p6. The unpressed contrast icon reads half grey.** `after/bar-390-light.webp`: the regular `CircleHalf` draws its half as hatching, which reads as a mid-grey half beside the solid sun and moon. Pressed, it fills. The state does read; at 32 px the hatching just looks faint.

## What reads well

- At standard nothing moved but what should. The theme page's first tile, its picture included, matches `before/` pixel for pixel (ruling 9).
- Under more, nothing reflowed. Every page keeps its exact height in both schemes.
- The glass goes solid with a firm edge, and the bar still floats on its shadow at every width.
- Table, Sidebar, Code block and Dialog read cleanly under more. Rules, frames, the groove and the selected row's edge are all firm, and the selected row keeps its fill.
- The dark set is almost unchanged, as promised, and reads as Kuiper.
- Chromium, Firefox and WebKit sample the same hexes under more.
- Start › Light and dark's section is a good model: what it is, how it differs from forced colours, where it is set, how to hold a page at standard, and the generated table.

## Verdict

Lands after the two majors are fixed: Brand › Colour must show and name the same colour under more (M1), and the docs must say that the light red and green fields darken (M2). The minors and the polish can go to the release's polish batch or the design lead's checkpoint look.
