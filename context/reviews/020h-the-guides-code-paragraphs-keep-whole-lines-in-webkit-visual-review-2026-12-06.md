# Visual review of 020h — The guide's code paragraphs keep whole lines in WebKit

- **Date:** 2026-12-06
- **Status:** first reading. **Lands.** No blocker, no major. Two minors (one of them older than this change) and three polish items (two of them older than this change).
- **Reviewer:** a visual reviewer. I wrote neither the specification nor the change.
- **Reviewed:** [`020h-the-guides-code-paragraphs-keep-whole-lines-in-webkit-visual-2026-12-06/`](020h-the-guides-code-paragraphs-keep-whole-lines-in-webkit-visual-2026-12-06/). `before/` is `release/0.13.0` at `355cf88`; `after/` is the branch. 9 pages, 1440 and 390, light and dark, Chromium, Firefox and WebKit: 108 pairs, with `results.json`.
  - **A supplement I took**, [`supplement/`](020h-the-guides-code-paragraphs-keep-whole-lines-in-webkit-visual-2026-12-06/supplement/), from a clean export of the branch at `af45ea9`, built and served in the session scratchpad. Nothing under `src/` changed between `af45ea9` and the head at review time (`5467902`). Shots at device scale 2, each pair "before" (left) and "after" (right). "Before" is the same build with `vertical-align: baseline !important` injected on prose chips: the one property this change adds, taken away.
    - `2x-chips-<engine>.webp`: four chips per engine (the guide's first chip at 1440, a linked chip in `/changelog/` dark, the home page's 13.5 px chip, Button's 13.5 px chip at 390).
    - `2x-wide-chips-390.webp`: chips wider than their column, at 390 (the guide in WebKit, `/changelog/` in Firefox and Chromium dark).
    - `2x-focus-link-chip-changelog.webp`: keyboard focus on `/changelog/`'s first linked chip, `kuiper-theme`. Chromium, Firefox, WebKit (top to bottom), each light and dark at 1440 and 390. `2x-focus-link-chip-webkit-390-before-after.webp` puts WebKit's before and after side by side.
    - `4x-firefox-*-13px-chip.webp`: Firefox's 13.5 px chips, enlarged.
    - The scripts (`vr.ts` to `vr7.ts`) stay in the scratchpad, not committed.
- **Read against:** no written visual bar exists yet (`context/visual-bar.md`, gate G1). So I read against the specification ("the chip must keep its border, its look in Chromium and Firefox"), its Landing notes' claims, and the brief: chips sit well in their lines in all three engines at 2×; no chip low, touching the line below, or clipping its border or focus ring; a chip too wide for its column still reads at 390; every other pixel unchanged.
- **Method:** every changed pair was diffed by script. Where a page's height changed, I aligned before and after by the drift and read the chips side by side. Where the height held, I tested each changed band against a one-pixel shift. In the scratch build, in all three engines at 2×, I measured on six pages (the guide, `/changelog/`, Button, `/start/light-and-dark/`, home, Tokens) every prose chip's box height, its text baseline against the sans baseline beside it (zero-size inline-block probes), and each chip-holding block against whole lines. No screen reader was run.

## The answers, in short

| Question | Answer |
|---|---|
| Is Chromium unchanged? | **Yes.** 36 of 36 pairs identical, 0 changed pixels. In my 2× build every chip's box, baseline and block height is the same with and without the fix. |
| Does WebKit stop drifting? | **Yes, on the guide; nearly, on `/changelog/`.** The guide is 14 px shorter at 1440 and 18 at 390, now Chromium's height to the pixel (15,874 and 21,507). The drift it lost grows steadily down the page: 1 px by y 3,000, 4 by 6,000, 8 by 9,000, 11 by 12,000, 14 by 15,000. `/changelog/` loses 45 and 61 px but stays 14 and 15 px taller than Chromium and Firefox (m1). |
| Does Firefox move only where expected? | **Yes.** 26 of 36 pairs identical. Button loses 1 and 2 px, Dialog 2 and 1, home at 390 1. Home at 1440 changes in one 131 × 19 px box: its `components.json` chip, 1 px higher. |
| Do chips still sit well in their lines at 2×? | **Yes.** Side by side, chip, border, radius, fill and text read the same in all three engines, light and dark (`2x-chips-*`). Measured, a chip's text against the sans baseline beside it: Chromium 0; WebKit 0.08 px lower (was 0); Firefox 0.5 px higher at 13.5 px type (was 0) and 0 at 16 px (p1). |
| Does any chip look low, touch the line below, or clip? | **No.** Every one-line chip is one line tall plus its two hairlines (26 px at 16 px type, 23.6 at 13.5), so its border box ends 1 px inside the line on each side, as before. Chips on consecutive lines keep their 2 px gap. No border is cut. |
| Is the focus ring clipped? | **No.** The ring is 2 px, offset 2 px, whole in every engine and scheme. It is drawn round the link's text box, not the chip, so it reaches about 3 px above the chip's line and 2 px into the line below. That is unchanged by this change (m2). |
| Does a chip too wide for its column still read at 390? | **Yes.** It fills the column, wraps inside its own border, and reads the same before and after (`2x-wide-chips-390.webp`). None has text beside it on a line, so bottom against top makes no visible difference. A full-width chip pushes its trailing punctuation to the next line, as before (p2). |
| Is every other pixel unchanged? | **Yes, apart from sub-pixel moves.** WebKit Dialog 1440, Colour 1440 and Type keep their heights but differ in many pixels. Band by band, each is text below a chip moved by one device pixel or re-antialiased: a one-row shift explains the large majority, and the rest is antialiasing at glyph edges. WebKit home at 390 differs in one heading, "What it brings", moved by a fraction. No layout, colour or element changes. |
| Is this an identity change? | **No.** No face, weight, palette, grid, art style or signature device moves. |

## Findings, most severe first

### Minors

**m1. In WebKit, a linked chip that opens a list item is still 0.08 px taller than its line, so `/changelog/` keeps 14 px of drift.**
Shots: `after/webkit-changelog-1440-*` (38,604 px tall, against Chromium's and Firefox's 38,590) and `after/webkit-changelog-390-*` (58,471 against 58,456). Supplement: the linked `kuiper-theme` chip in `2x-chips-webkit.webp`, second row.
- In WebKit, 184 of `/changelog/`'s 260 linked chips have a border box 26.08 px tall, not 26. All 184 are a link that opens its list item ("`kuiper-theme`: Interface change…"). Each adds 0.078 px to its line. 184 × 0.078 ≈ 14.4 px, the gap to Chromium. The block holding one is 0.003 of a line off whole, far inside the test's 0.02 tolerance, so no check sees it.
- It is not the link's underline: with the link's `text-decoration` set to none, its underline offset set to auto, or its classes removed, the chip is still 26.08 px tall. Bottom alignment cannot help, because the extra height is inside the chip's own box. It was the same at `355cf88`.
- Nothing shows on screen: 0.08 px a line. But the Landing notes say "WebKit: the drift goes", which is true of the guide, not quite of `/changelog/`.
- Fix: in the Landing notes, say that `/changelog/` keeps 14 and 15 px of WebKit drift from linked chips that open a list item, and why. Open a ledger line or a small change to find the cause. Next to try: the chip's own line box (`line-height` on the chip, or `display: inline-flex`), and whether a chip is affected when its link is not the first thing in its item.

**m2. Keyboard focus on a linked chip draws its ring round the link's text, so it crosses into the next line. (Older than this change.)**
Shots: `supplement/2x-focus-link-chip-changelog.webp` (all three engines, both schemes, both widths), and `supplement/2x-focus-link-chip-webkit-390-before-after.webp`.
- The link is inline, so its box is the sans text's 21 to 22 px, not the chip's 26. The ring sits 2 px outside it: from about 3 px above the chip's line to about 2 px into the line below. It runs over the top edge of the next line's chip (`pluto-theme` in the shot) and over the colon after the link. The ring is never clipped, and it still reads clearly as focus.
- 020h does not cause it. With and without the fix, the focus shots are identical in Chromium and Firefox (0 changed pixels), and in WebKit the ring moves 0.05 px.
- Fix, for the polish batch and the design lead: for a link that holds only a chip, draw the ring on the chip (`a:focus-visible > code`), at an offset that stays inside the line's half-leading, or with `outline-offset: 0` over the chip's border.

### Polish

**p1. The chip's text now sits a hair off the sans baseline in Firefox and WebKit.**
Shots: `supplement/4x-firefox-home-13px-chip.webp`, `supplement/4x-firefox-button-13px-chip.webp`; `after/firefox-home-1440-*` (the 131 × 19 px box at y 1,305).
- Firefox at 13.5 px type: `components.json` and `button` sit 0.5 px above the words beside them (1 device pixel at 2×, 1 screen pixel at 1×). At 16 px type: 0. WebKit: 0.08 px low everywhere. Chromium: 0.
- This is the change's stated trade: whole lines for a fraction of a pixel. At 4× the offset can just be seen; at 1× and 2× it reads as on the line. No action is asked. Recorded so the visual bar can name a tolerance (half a CSS pixel) for mono beside sans.

**p2. At 390, a chip as wide as its column pushes the punctuation after it to the start of the next line. (Older than this change.)**
Shot: `supplement/2x-wide-chips-390.webp`, second row: `[data-slot="error-summary-content"]` then ". A class on the root…"; `after/webkit-changelog_0.13.0_upgrade-390-*` at the same place.
- Same before and after. A line that starts with ". " reads as a stray mark.
- Fix, for the polish batch: keep the trailing punctuation with the chip (a no-wrap span round chip and mark in the guide's `inline` snippet), or leave the chip a mark's width short of the column.

**p3. Foundations › Colour's contrast cells read "19.17:1on card". (Older than this change, and not about chips.)**
Shots: `before/` and `after/webkit-foundations_colour-1440-dark-t1.webp` at about y 2,116 to 2,137, x 815 to 1,106. The fault is in the markup, so every engine shows it.
- The built HTML has no space between the ratio and "on" (`19.17:1<!--[0-->on <code>card</code>`). Seen while checking this change's sub-pixel moves on the page.
- Fix, for the polish batch: a space (or a line break) between the ratio and "on" in the Colour table's cell.

## Constitution and identity

- No token, colour or size is added. The fix is one property in `site.css` and one class in the guide.
- Not an identity change. The owner's yes is not needed.

## Verdict

Lands: chips sit as they did in all three engines at 2×, Chromium is unchanged, WebKit's guide now matches Chromium to the pixel, and nothing is low, touching, or clipped. m1 asks only for a truer sentence in the Landing notes and a follow-up for `/changelog/`'s linked chips. m2, p2 and p3 are older than this change and go to the polish batch.
