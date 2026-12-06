# 020h — The guide's code paragraphs keep whole lines in WebKit

- **Status:** specified 2026-12-06, not built. Ledgered meanwhile (`tests/fault-ledger.ts`, two Kuiper lines). Lane S (site chrome: the guide's prose code).
- **Date:** 2026-12-06
- **Author:** the `031b` builder, from `031b`'s change review, finding 10
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, on one page). It changes how the upgrade guide's inline code sits in its line in WebKit. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `020b` and `020c`, whose test this is.
- **Found by:** `031a`'s build (its Landing notes saw it on its base) and `031b`'s gate and change review (2026-12-06), on macOS WebKit.

Terms. A _chip_ is the guide's inline `code`: an inline-block box with a 1 px border and a negative block margin, so its border does not add to its line's height (`020c` review, finding 5). A _whole line_ is the paragraph's height divided by its line height, within 0.02 of a whole number.

## The defect

`tests/e2e/upgrade.spec.ts`, "020b: the guide fits its column › a paragraph that holds code keeps its line height", fails in `webkit-light` and `webkit-dark`, on `release/0.13.0` at `6585883` and after. In WebKit five paragraphs of the guide's older steps measure 14.03, 16.04, 13.03, 7.02 and 12.03 lines; `031b`'s section adds a sixth, "Add the updated items…", at 7.02 lines (EXECUTED, both builds). Chromium and Firefox pass. The excess grows with the paragraph's length, about 0.002 of a line per line: WebKit's line box around an inline-block chip comes out a fraction of a pixel taller than the line height, and the fractions add up.

## The fix

To be chosen by the builder, measured in all three engines: the chip's box held to the line (for example `vertical-align` and a block size that do not reach past the line's strut in WebKit), not the test's tolerance widened. The chip must keep its border, its look in Chromium and Firefox, and `020c`'s other checks.

## The check

`upgrade.spec.ts:299` in `webkit-light` and `webkit-dark`, seen failing first (it fails today), then passing, with Chromium and Firefox still passing. The two ledger lines for it are removed in the same change: a ledgered test that passes turns the run red (`tests/ledger.ts`).
