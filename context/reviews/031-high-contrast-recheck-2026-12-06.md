# Re-check of 031 — High contrast: the fix round, and 028f's

- **Date:** 2026-12-06
- **Status:** dispositioned. `031`: lands. `028f`: lands (as before).
- **Reviewer:** a reviewer; not the author. I wrote neither the specification, the change, nor the change review.
- **Reviewed:** the fix round, `c6eb95c..2b0dd7a` on `worktree-agent-a95ba5f2b1f87d29b` (the Landing notes, "The fix round, 2026-12-06"). It is read against the change review's seven findings ([`031-high-contrast-pr-2026-12-06.md`](031-high-contrast-pr-2026-12-06.md)). The visual review's findings are the visual re-checker's. Here I read only their code, for new defects.
- **Re-ran:** macOS, Bun 1.4.4, Playwright 1.64.1. The worktree's preview ran on its own port (`E2E_PORT=4281`, `E2E_PREBUILT=1` after one build). Mutations ran in a scratch copy of HEAD (`git archive`, its own build and port), never in the worktree. No screen reader was started. Probes and logs are in the session scratchpad, `rc031/`.
  - `bun run check` → 0 errors, 0 warnings, 2,523 files, exit 0.
  - `bun run lint` → clean, exit 0. The literal lint → 0 in item files, 0 in site files, 2 allowances (L24, L27).
  - `bun run test:unit` → **2,919 pass, 0 fail**, 89 files, 82 s. No timeout, so no re-run was needed.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0. It skips, by name, the fault ledger's tag lines, the `matrix` run, CI's LCP figures and the cost run.
  - `bun run build` → exit 0. `git status` was clean afterwards.
  - `chromium-light`: T9 (108 tests: 54 cases, the drawn check and the new colour comparison), T10 (10 tests) and `polish.spec.ts` whole (10 tests) → **128 passed, 0 failed**.
  - `firefox-light`: T7 → **11 passed**, the follow-the-system case included. It no longer has an `ENGINE_ONLY` entry.
  - Beyond the brief: T10 in `firefox-light`, `webkit-light` and `chromium-dark` → **30 passed**. T8's views and open states in `chromium-more` → **80 passed**.

## Re-proofs and mutations

Each mutation was made by this reviewer in the scratch copy, run, and restored (`cmp` against the saved file).

| # | Guard | Mutation | Result |
|---|---|---|---|
| H | T10 | `search.svelte` back to `c6eb95c^` (the bar fix reverted), rebuilt | **4 fail.** "at 768": `scrollWidth` 830. "at 800": 831. The sweep on Button fails at 768, 784, 800, 816 and 832 (830 to 833). The sweep on `/` fails at 768 and 784 (794, 795). Restored and rebuilt, the scratch copy matches HEAD's `src`. |
| E | T9 | The change review's mutation E, `html[data-contrast=more] *{forced-color-adjust:none!important}`, added to the served CSS | **4 of 4 fail** in the new colour comparison (Button, Switch, Checkbox, Tabs). Example: `div[site-bar]: rgb(11, 15, 23) … \| none`. The drawn check beside it passes 4 of 4, as the review found. |
| F1 | T9 | Under forced colours and more, one element (Button's Delete, `form > [data-slot=button][class*=bg-destructive]`) gets `color: Highlight` | **Fails**: `button[button]: rgba(5, 0, 73, 0.8) \| … \| auto` is new. |
| F2 | T9 | The same element drawn as a disabled button: `color`, `border-color` and `outline-color` all `GrayText` | **Passes, both tests.** Finding 8. |
| F3a | T9 | One icon's `<svg>` in the Add button gets `color: var(--primary)` | **Fails** in the drawn check (`028`'s F): "an icon's path in button[button] has fill rgb(29, 42, 184), not its text colour rgb(0, 0, 0)". |
| F3b | T9 | The same icon gets `color: Highlight` | **Passes, both tests.** Finding 8. |
| T7 | T7 | The two `reducedMotion` emulations removed from the follow-the-system case | `firefox-light` **fails**: `data-contrast` stays "standard" where "more" is expected. `chromium-light` passes. With the lines restored, Firefox passes. |
| L3 | T16 | `unclassifiedRoles` given back `...c.line` (the old classifier) | The new "a line role in the standard line rows alone is named" test **fails**. The other 4 pass. |
| L4 | T16 | Dark `raised` re-pointed from `{primitive.ink-raised}` to `{primitive.paper}` | "raised and card resolve to the same hex" **fails**: wanted `#221F19`, got `#F3F0E8`. |

## The change review's findings

1. **High: the bar overflowed from 768 to about 833 px. Fixed as asked, and seen failing first.**
   - The fix is the review's option (a). Below `lg`, search is its 40 px icon button.
   - T10 adds 768, 800, 834 and 1023. A new sweep runs from 320 to 1440 px, in 16 px steps, on `/` and on Button.
   - Mutation H shows the new checks fail on the old bar, with the review's own figures (830 to 833 on Button, 794 and 795 on `/`).
   - It passes in Chromium, Firefox and WebKit (light), and in Chromium dark.
   - A probe (EXECUTED) swept 320 to 1440 in 8 px steps under `contrast: more`, light and dark, on `/` and Button. No width overflowed.
   - **Search still works below `lg`.** A probe in Chromium, Firefox and WebKit, at 390, 768, 834, 1023 and 1024 px (EXECUTED):
     - Below 1024 the button is 40 px wide and its "Search" text is visually hidden. At 1024 it is 128 px and the text shows.
     - At every width there is exactly one button whose accessible name is "Search".
     - Tab reaches it: the 3rd stop at 390, the 7th from 768 up.
     - Enter opens the palette.
     - Control+K opens the palette at 800 px, with more contrast on, in both schemes. Only the ⌘K hint is hidden below `lg`.
2. **Medium: T9 could not see forced colours lose to high contrast. Fixed as asked, and seen failing first.**
   - Each case gains a second test. It reads every visible element's colours (`color`, `background-color`, four border colours, `outline-color`) and its `forced-color-adjust`, under forced colours alone and under forced colours with more.
   - Mutation E now fails 4 of 4.
   - So does a single element's author-leak of a new colour (F1).
   - An icon given an author colour is caught by the drawn check that runs beside it (F3a).
   - **The two refinements were checked:**
     - *Settled reads:* each side is read until two reads 250 ms apart agree. A lasting difference is the same in every read, so this can only drop a passing flicker, not a steady difference.
     - *SVGs read through the parent:* an SVG is left out of the comparison. A non-system author colour on an icon is still caught by `028`'s check F, which runs under more in the drawn test (F3a).
   - What can still pass is narrower than the Medium: a rule that, under forced colours and more, gives an element **system** colours that another element of the same tag and slot already has, or gives an icon a system colour (F2, F3b). That is finding 8, a Low. `031` itself adds no `forced-colors` rule and names no system colour (the change review, READ), so nothing slips today.
3. **Low: T16's line roles. Fixed, and seen failing first.** The classifier no longer counts `031b`'s 1.1:1 `line` rows. A new test checks that every standard line row is a line row under more. The named mutation fails on the old classifier (L3).
4. **Low: `raised` pinned. Fixed.** T16 asserts that `raised` and `card` resolve alike in all four contexts. It is a standing guard and passes today. L4 shows it fails when the two are split.
5. **Low: the Firefox skip of T7. Fixed, by the review's first option.** The case emulates reduced motion and back after the contrast. That releases the `change` event Playwright's Firefox holds back. The `ENGINE_ONLY` entry is gone, and the case runs and passes in `firefox-light`. Without the two lines it fails in Firefox (T7 above), so in Firefox it is a real check, not a pass by default.
6. **Low: T8 on the views and open states. Fixed.** The 31 block views and nine open states from `axe.spec.ts` are scanned under more in Chromium, in both schemes: 80 of 80 pass. This adds evidence; it was not a fix.
7. **Low (`028f`): wait for the emulated scheme. Fixed.** The check waits for `data-scheme` before each read. It closes a race under load, so no check can show it failing first. This is accepted, and `polish.spec.ts` passes (10).

## New findings

8. **Low: T9's colour comparison matches by kind, not by element** (`tests/e2e/forced/items.spec.ts`, the second "031 T9" test). Each side becomes a set of lines of the form "tag[slot]: colours". An element that takes the exact colours of another element of its kind adds no new line. SVGs are left out entirely.
   Failure (EXECUTED):
   - F2: under forced colours and more, Button's enabled Delete is drawn in `GrayText`, exactly like the page's disabled buttons. Both T9 tests pass.
   - F3b: one icon is painted `Highlight` while its text is `ButtonText`. Both T9 tests pass, because `028`'s check F accepts any system colour.
   Both faults need a rule that names system colours under forced colours. `031` has none.
   Fix: on the cases whose content does not move, compare counts of each line (a multiset) or each element by its path, and keep the set only for the cases that stream (the message log, the live console). Or name the test for what it checks ("no colour under more that forced colours alone do not draw"). For icons, compare the parent-relative fill: does the icon's fill equal its parent's `color` in both runs?
9. **Low: the More contrast example now shows the site's frame-sizing code** (`src/lib/site/examples/kuiper-theme/more-contrast.svelte`, from `2cad7f6`, the visual review's m1). The `fit` function (about 25 lines, a `ResizeObserver` that sizes the iframe) is not hidden. So `kuiper-theme`'s page shows it in the example's code, and a reader copies it (READ: it appears twice in the built page).
   Fix: wrap the module-level helper in `// site:hide` and `// site:show`, and the `{@attach fit}` in `<!-- site:hide -->` where the format allows. Or move `fit` to a site-only module, so the shown example stays the two frames.

## Constitution checks

- §4.1 source, not a package: kept. The bar fix is site chrome. The example's helper is site code (finding 9 is about what is shown, not what is installed).
- §4.3 tokens are the one source: kept. The fix round adds no colour. The literal lint reports 0 and 0.
- §4.4 accessible by default, and proven: improved. The overflow is gone in three engines. Search keeps its name and keyboard reach. T9 now sees forced colours lose to high contrast. T7 runs in Firefox.
- §5 the pipeline: each fix that could be seen failing was, here (H, E, T7, L3) or by its own guard (L4). `028f`'s race fix cannot be, as noted.
- §6: nothing was pushed or tagged. This file is the only commit.

## Verdict

`031`: Lands. The High and the Medium are fixed and re-proven by mutation, and the four Lows are fixed. Findings 8 and 9 are new write-ins. `028f`: Lands.
