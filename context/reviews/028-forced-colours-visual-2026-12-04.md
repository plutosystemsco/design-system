# Visual review of 028 — Forced colours

- **Date:** 2026-12-04
- **Status:** in review; does not land yet (one blocker, three majors)
- **Reviewer:** a visual reviewer; wrote neither the specification nor the change
- **Reviewed:** the screenshots in [`2026-12-04-028-forced-colours-visual/`](2026-12-04-028-forced-colours-visual/), `before/` (the items at `47435f0`) against `after/` (at `9f0ba2f`), 240 each, on the branch at `3eb958b`. Chromium, emulated forced colours.
- **Read against:** no written visual bar exists yet (`context/visual-bar.md`, gate G1). So the shots are read against (1) the specification's own design: decision 2's six system colours, option A (text on a state fill uses the inverted pair, with `forced-color-adjust: none` on that state), the focus ring, and every interactive item drawing a visible edge, state and focus; (2) WCAG 2.2 under forced colours; (3) the synthesis's look rows 16 to 23 where they apply (mostly row 16, fit and finish).
- **Method:** every before and after pair was diffed by script (a pixel counts as changed above a 90 channel sum). Every forced pair was then read by eye, side by side, at 1440 light and dark, and every after at 390 light and dark. Doubtful places were enlarged and their pixels sampled. The tools and crops lived in a scratchpad; none is committed.

## What the shots show

**Outside forced colours, nothing moved.** All 120 `normal` pairs decode to identical pixels: the largest channel difference is 0, except `tooltip-open` at 390 (a sum of 18 and 9 on single pixels, below any threshold, from the tooltip's fade). This agrees with criterion 9.

The one change the design lead ruled outside the mode, `native-select`'s option list taking `bg-popover text-popover-foreground`, is **not visible in any shot**. The list is a native popup, and no shot opens it. So this review cannot confirm it either way (coverage gap 2, below).

**Under forced colours, the change does what decision 2 says, in both schemes.** Before it, 27 of the 30 pages lost a state. After it:

| Page | Before (forced) | After (forced) |
|---|---|---|
| switch | Track and thumb gone; on and off look the same | 1 px track edge; thumb in `ButtonText` at rest, `HighlightText` on a `Highlight` track; disabled in `GrayText` |
| radio-group | No selected dot | `Highlight` dot; invalid ring 2 px; disabled `GrayText` |
| checkbox | Checked mark only, no fill | `Highlight` fill with its check; indeterminate the same with its bar; disabled `GrayText`; invalid 2 px |
| toggle, toggle-group | Pressed and unpressed identical | Pressed inverted (`CanvasText` fill, `Canvas` text), label drawn; disabled pressed inverted in `GrayText` |
| tabs | Every tab boxed alike; active not told | Active inverted, both variants; inactive edges gone; disabled `GrayText` |
| sidebar | Every row's reserved edge painted | Only the current row's start edge, in `Highlight`, and its label bold |
| input, textarea, native-select | Invalid not told | Invalid edge 2 px; disabled `GrayText` at full opacity |
| input-otp | Invalid not told; no caret | Invalid slots 2 px; caret drawn; active slot `Highlight` |
| accordion, native-select carets | `text-muted-foreground` kept on the icon | Caret follows the text colour |
| code-block | Every line's marker painted | Only emphasised and diff lines marked, in `Highlight` |
| meter, progress | Fill erased (meter) or brand colours kept (progress) | `CanvasText` fill in a 1 px `Canvas` track |
| six overlays, toast | Shadow-only edge erased; layer melts into the page | 2 px edge on every layer |
| sign-in, settings | Invalid fields not told | Invalid fields 2 px |
| app-shell, marketing-bar sheets at 390 | Sheet melts into the page | 2 px sheet edge |

Text on the inverted fills is drawn, not lost to Chromium's backplate, on every toggle, toggle-group item, tab and pressed tag, light and dark. Icons follow the text colour everywhere I looked: the toast kinds, the dropdown's checks and caret, the sidebar's row icons, the input-group's search glass. The dark forced set is as good as the light, and in one place better (finding 6).

Focus is visible wherever a shot holds it: the dialog's field, the tooltip's and popover's triggers, the app-shell sheet's search field, the site sheet's close button, and the OTP group. It is drawn in `Highlight`. No shot holds focus on an inverted state, where ruling 2 sets the ring to `CanvasText` (coverage gap 1).

## Findings, most severe first

### Blocker

1. **`input-otp`: the hidden input's digits are drawn over the first slot** (`/components/input-otp/`, States: "Partly filled", "Complete" and "Invalid, with its error"; light and dark, 1440 and 390).
   Under forced colours the real input's text, `color: transparent` inline from bits-ui, is forced to `CanvasText`. Its whole value ("123", "123456") is painted large and bold over the first slot, overprinted on itself, and covers the slot's start edge. The first digit cannot be read. Normal mode is clean. The fault predates `028` (it is in `before/` too), but `028` changes `input-otp`, its draw test reports the item as passing in Chromium, and `030`'s status would publish that pass. The shots refute it in the item's main state, and it is the state criterion 17 asks the checkpoint to look at.
   Fix: hide the input's glyphs under the mode. bits-ui writes `opacity: 1` and `color: transparent` inline, so a class needs `!important`, for example `forced-colors:**:data-pin-input-input:opacity-0!` on the root, or a ruled `forced-color-adjust: none` on that one input (L26 would need an allowance). Then add to the draw test an assertion that no glyph paints outside the slots (the first slot's box, read in a filled case, holds one digit). If the design lead prefers not to fix it here, take `input-otp` out of the pass list with a ledger line and a small change, so the landing does not claim it.

### Major

2. **`input-group`, invalid: the inner control draws its own 2 px box inside the group's** (`/components/input-group/`, States: "Invalid, with its error"; `/view/sign-in/` after an empty submit, the password field; light and dark, 1440 and 390).
   `input`'s new twin, `forced-colors:aria-invalid:border-(length:--focus-width)` (0,2,0 inside the media query), beats `input-group-input`'s bare `border-0` (0,1,0). So the field shows a heavy inner box from the start edge to the addon, inside the group's own 2 px edge. ".example.com" and the "Show" button butt against the inner box's end edge with no gap. This is new in `028`, and it breaks the specification's own specificity rule in reverse: the group's reset needs the same variant as the twin it cancels. Row 16 (iii): text touches another element.
   Fix: in `input-group-input.svelte` (and the textarea control, if it has the same reset), add `forced-colors:aria-invalid:border-0` in the same class string as `border-0`. Teach test 8 the case: a control's reset inside a composite carries every variant its own twins use.

3. **The page set and Firefox are missing** (coverage; G2 and criterion 17).
   G2 asks for the page set (home, the components index, Button, Dialog, Foundations › Type, Foundations › Colour) as well as the touched pages, at 1440 and 390, light and dark. Only Dialog is here as a page, and Button as a stage. Home, `/components/`, Type and Colour are not. Those pages render items `028` changed (buttons, code blocks, the site's sheet), so their forced look may have moved. Criterion 17 also asks the checkpoint to see `switch`, `radio-group`, `tabs`, `meter` and `dialog` in Firefox, where `Highlight` and `HighlightText` read 2.94:1 (`022b`) and outlines take the forced text colour. No Firefox shot exists.
   Fix: capture the four page-set pages forced and normal, both schemes, both widths, before and after; and the five items in `firefox-light` forced, after. Re-run this review on them.

4. **No shot holds focus on an inverted state** (coverage; spec ruling 2, WCAG 2.4.7 and 2.4.11).
   Option A sets the ring to `CanvasText` on an opted-out state, beside a `CanvasText` fill. That is the one ring the specification changes, and the one most likely to merge with its own control. No shot shows a focused pressed toggle, active tab, pressed toggle-group item or pressed tag. Nor is focus shown on a switch, checkbox, radio, tab panel or menu item. The draw test asserts focus changes pixels; this review cannot see that it is legible.
   Fix: capture, forced, light and dark, at 1440: a focused pressed toggle, a focused active tab in each variant, a focused pressed tag, a focused checked checkbox and switch, and a keyboard-highlighted dropdown item.

### Minor

5. **`native-select`, disabled: the caret stays `CanvasText`** (`/components/native-select/`, States: "Disabled"; light and dark, both widths).
   The select's text and edge take `GrayText`, but the caret's span (`contents text-muted-foreground`, ruling 10) inherits the wrapper's colour, which nothing sets when disabled. So a black (or white) caret sits in a dark red (or green) control. `accordion`'s disabled caret follows correctly.
   Fix: on that span, `forced-colors:group-has-[select:disabled]/native-select:text-[GrayText]`.

6. **`input-otp`: in Chromium's light palette the active slot barely differs from its neighbours** (`/components/input-otp/`, the first example, focused; light).
   The active slot's edge is 1 px of `Highlight`, sampled at about `#38356A`, beside 1 px `CanvasText` edges. The two read alike; only the drawn caret tells where the next digit goes. In dark the cyan edge stands out.
   Fix: widen the active slot's `Highlight` edge to `--focus-width` when the slot is not invalid, or draw it as an inset outline so it never collides with decision 8's invalid width.

7. **Resting default-variant toggles, toggle-group items and inactive tabs draw no edge** (`/components/toggle/`, `/components/toggle-group/`, `/components/tabs/`; all four shots).
   Under the mode they read as plain words beside an inverted chip. The spec allows this (decision 6 removes the painted reserve edges, and a ghost control has no edge in normal mode either), and the selected one is clear. But the user cannot see which words are operable. Windows' own toggle buttons and tabs draw a `ButtonText` edge at rest.
   Fix, for the design lead: a 1 px edge under the mode on these resting controls (colour left to the engine), as decision 7 gives the switch's track. Not needed to land.

8. **`button`'s link variant draws a box tight to its text** (`/components/button/`, row five of Variants and "Read the states"; Keyboard "Link"; `app-shell`'s "Go to the home page"; all four shots).
   The variant's transparent border is painted with no padding inside it, so the box's edges touch the letters. It predates `028`, but `button` is a changed item, and decision 6's general rule covers it: a border that only holds space takes `Canvas`.
   Fix: `forced-colors:border-[Canvas]` on the link variant, stacked on its own border class; the underline stays the link's sign.

9. **`pagination`, Narrow: "Next" is cut by the card's end edge** (`/components/pagination/`, Narrow; forced, both schemes).
   The pager is wider than the 320 px card's content box. In normal mode the overrun is invisible because the buttons are ghost. Under the mode their edges show, and the card clips the last one. Predates `028`.
   Fix: let the narrow pager wrap, or drop the ghost buttons' inline padding at that width.

10. **At 390, `toggle-group`'s outline and disabled strips run past the stage** (`/components/toggle-group/`, "Outline, small, vertical and disabled"; 390, both modes, before and after).
    "90 days" is cut at the stage's end edge. Not `028`'s, and the same in normal mode. Nothing else overflows at 390 in these shots beyond code panels, which scroll.
    Fix: for G7's polish batch: let the default-size strip wrap or shrink below `sm`.

11. **Coverage gaps that do not stop the landing.**
    - `native-select`'s option list, normal mode: the one ruled change outside the mode has no shot (the native popup is not captured). Capture it where the system draws it (Chromium or Firefox on Linux), or record that it cannot be shot.
    - `pagination`'s current page: every example on the stage at 622 px shows the compact "Page 5 of 12", so the page list and its bold, edged current page (the three classes `027b` added) never appear.
    - `sidebar`'s outline variant's current row (criterion 17 names "both variants"); only the default variant is shot.
    - "An invalid OTP with its active slot" (criterion 17): the active slot is shot only on the empty example.
    - `app-shell`'s account menu (landing note 14 says it is driven); the dropdown's sub-menu and a disabled menu item; a raised toast in the toaster and its "more" pill.
    - Composites named in criterion 11 but not shot: `sign-up`, `breadcrumb` alone, `kuiper-theme`, `live-console`, `product-home`; and `link`, `button-group`, a disabled `search-field` from criterion 12.

### Polish

12. **`meter`'s fill sits off-centre in its track** (`/components/meter/`, every meter; light and dark).
    The track is 8 px with a 1 px edge. The fill is 3 px, with 2 px of ground above it and 1 px below. `progress`'s fill fills its track inside the edge. Fix: zero the meter bar's own inset under the mode (`[&::-webkit-meter-bar]`), so the two graphics match.

13. **`tabs`' line variant draws no `Highlight` edge on its active trigger** (`/components/tabs/`, the line lists).
    Decision 6 stacks a `Highlight` bottom edge beside the fill; under option A it is drawn in `CanvasText` and merges with the fill. So the two variants differ only by corner radius. Fix: drop the class, or amend decision 6's text to say option A supersedes it.

14. **The popover at 390 sits flush on the viewport's start edge** (`/components/popover/`, open; 390, both schemes).
    Its new 2 px edge lies on the screen's first two columns, with no gutter. Fix: a collision padding of `--space-4` on the content.

15. **`input-otp`'s focus ring runs about 125 px past its last slot** (`/components/input-otp/`, first example; both modes, before and after). Row 16 (i): the ring should follow the target's shape. Fix: the root is `w-fit`, so something inside it is wider than the six slots (bits-ui's hidden input is the likely box); find it and bound it to the slots.

16. **The site sheet at 390: the close button covers the first row's caret** (`sheet-open` at 390; both modes, before and after). Site chrome, outside `028` (decision 21). For G7.

17. **Capture artefacts in the screenshot set.** The `tag` stage shots carry the site's sticky bar painted across them at y ≈ 400–455. Five stages stop at the 2,400 px cap (`code-block`, `pagination`, `sidebar` and `toast` at both widths, `button` at 390), cutting their last examples. `sheet-open` at 390 shows the site's navigation sheet, not the item's example sheet it shows at 1440. Fix in the capture script: hide fixed site chrome during element shots, and raise or tile past the cap.

## Against the look rows

- **Row 16, fit and finish:** findings 1 (text over text), 2 and 8 (text touching an edge), 9 (a clipped control) and 15 (a ring off its target). Findings 1 and 9 predate `028`.
- **Row 17, alignment:** no change seen. The 2 px edges grow each toast and overlay by 2 px under the mode only; nothing misaligns.
- **Rows 18 to 23:** not affected. `028` changes no type, composition, figure or picture outside the mode.

## Verdict

Does not land yet: finding 1 (a blocker: `input-otp`'s digits overprint its first slot under forced colours, and the draw test calls it a pass), findings 2 to 4 (majors: `input-group`'s doubled invalid edge, and the page set, Firefox and focus-on-state shots that G2 and criterion 17 require).

## Counts

1 blocker, 3 major, 7 minor (one of them a list of coverage gaps), 6 polish.

## Disposition

_For the builder and the design lead._
