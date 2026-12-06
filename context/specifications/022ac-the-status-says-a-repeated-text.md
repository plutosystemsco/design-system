# 022ac — The status says a repeated text

- **Status:** built 2026-12-05; waits for its change review and its visual review. Lane I.
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). Its research is the memos below; no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022w` (the search field's count clears on a keystroke); `022be` (the probe set that chose the fix).
- **Stands on:** [the `022be` probe run](../research/2026-12-05-the-022be-probe-run.md), cited as *the probe memo* (§2, §2.6, §6 item 1); [Chromium's part in VoiceOver with Chrome](../research/2026-12-04-chromiums-part-in-voiceover-with-chrome.md), cited as *the Chromium memo* (§2.1 to §2.3, `space-probe.txt`). The roadmap's `022ac` row and the design lead's ruling there (roadmap §6 Q12): build W2 in `Status`; rows 18 and 20 are Kuiper's and take no reader line.

Terms. _VO chr_ is VoiceOver with Chrome; _N-chr_, _N-ff_ and _VO wk_ are NVDA with Chrome and Firefox and VoiceOver with WebKit. A _repeat_ is a non-empty text equal to the last non-empty text the region held. U+00A0 is the no-break space.

## The defect

`Status` is a polite live region. An app clears it and writes the same text again to say it again: the search field's count after one more letter (S2), the toaster's second "Success: Project saved" (S4). Under VO chr neither repeat is said, in any attempt (run 9's rows 18 and 20).

The cause is Chromium's (READ, *the Chromium memo* §2.3): emptying a region removes its text from the tree and posts no change, so when the same words come back VoiceOver finds the text it last read there, and says nothing. The `022be` probe run reproduced it with other words said between the two writes, by the log and by the caption clips (EXECUTED, *the probe memo* §2.3). But a conforming way around is known: a repeat that ends in a no-break space is read in every run of every pair, 20 of 20 (W2, *the probe memo* §2.5). By `022af` decision 3's third test, the fault is Kuiper's to work around.

## The fix

W2, in `src/lib/registry/ui/status/status.svelte` alone.

1. The region writes what it is given, except a repeat. A repeat of a text written plainly is written with one U+00A0 at its end; a repeat of a text written with it is written plainly. So each write differs from the one before, and the next identical write goes back. A different text, or `""`, is written as given.
2. The rule is a pure function in the component's module script, `said(text, last)`, not exported. The instance keeps the last non-empty text it wrote, in a plain variable.
3. One region, as before: no prop, slot, export, class or attribute changes. The server's HTML is unchanged (the first write is never a repeat).
4. The comment above the region, and the item's page, stop saying that the same text twice is not announced again. They say the region says a repeat, and how.
5. **The changelog** says what an app sees: on a repeat, the region's `textContent` ends in U+00A0, so code or a test that reads it exactly should trim it; Playwright's `toHaveText` and `getByText` fold it into whitespace. A braille display may show one blank cell at its end. It rests on Chromium 156 keeping a trailing no-break space in its tree, where it drops a plain one (EXECUTED, *the Chromium memo*, `space-probe.txt`); a later engine that trims it would undo the fix, and S2 and S4 would show it.

**Not here.** W1 (`aria-relevant` with removals) makes VoiceOver say the old text at every clear, so every toast twice; W3 (two regions) changes the item's DOM and `ref`, and likely fails a third repeat (*the probe memo* §2.4, §2.6). Other items that say "the same text twice is none" in a comment of their own (`stage-card`) keep their own clearing, which W2 leaves correct.

## The check

1. **Unit,** `tests/unit/status-repeat.test.ts`: the module script's `said`, transpiled from the item's source, writes "3 results", then on a repeat "3 results" + U+00A0, then "3 results" again; a different text plainly; `""` as `""`; the instance's sequence through clears. And the comment and the changelog: the item no longer says a repeat is unannounced, and the changelog's `status` bullet names U+00A0 and `textContent`.
2. **Browser,** `tests/e2e/primitives.spec.ts`, S4, every engine: on the status page, Announce, Clear, Announce, Clear, Announce: each region's `textContent` is the message, the message + U+00A0, the message; and its accessible tree text in Chromium keeps the space on the repeat.
3. **Dry facts,** in the speech tests that judge a repeat: S2 (`search-field.sr.ts`), the second count ends in U+00A0; S4 (`toast.sr.ts`), the second polite message does. A dry run asserts them.
4. **Speech,** the next push run: S2 and S4 under VO chr pass, where they fail today in every attempt; the other three pairs still pass them.
5. The suite's status-text assertions still pass: the full Chromium e2e, and each consumer's tests in all six projects.

## Landing notes

Built 2026-12-05 by a lane-I builder on `release/0.13.0` at `e1a86b0`, macOS, Bun 1.4.4, Playwright 1.64.1. Runs used `E2E_PREBUILT=1` on a port of their own, and a rebuild after each source change.

### Seen failing first (EXECUTED)

- **Unit,** `status-repeat.test.ts` on the base item: it failed at once, the item having no module script, so no `said`.
- **Browser,** S4 on the base build, `chromium-light`, `firefox-light`, `webkit-light`: 3 of 3 failed. The repeat was "Copied to the clipboard" in both regions, and in Chromium the tree's texts were the same.
- **Dry speech,** S2 and S4 in Chromium, with their new facts: both failed, on "the second count is "3 results" and U+00A0" and on the announcer saying the same text twice.

### Proven by mutation (EXECUTED, a rebuild, then restored)

- **A plain space** in place of U+00A0: S4 failed in all three engines on the exact text, and in Chromium first on the tree, which drops a trailing plain space (the Chromium memo's `space-probe.txt`, held). So the no-break space is what the tree keeps.

### After the fix (EXECUTED)

- `status-repeat.test.ts`: 9 of 9. The full unit suite: 2,481 of 2,482; the one, the thumbnails' "Button's route stales Button alone", timed out at 5 s and passed on its own with `--timeout 30000`.
- The status tests in `primitives.spec.ts` (S1 to S4), all six projects: 30 of 30. In Chromium the tree holds "Copied to the clipboard" and U+00A0 on the repeat.
- The consumers, all six projects: `search-field.spec.ts`, `toast.spec.ts`, `pagination.spec.ts` and `primitives.spec.ts`: 678 passed, 6 skipped (their own engine skips), 0 failed. No status-text assertion needed a change: `toHaveText` folds the space.
- Dry speech (`SR_DRY=1`), `search-field.sr.ts`, `toast.sr.ts` and `status.sr.ts`, `chromium` and `webkit`: 30 of 30.
- `site.spec.ts`'s "the five named items link their releases" linked `status` to `#v0-3-0` for the same reason; it links `#v0-13-0` now (found by the batch's full Chromium e2e; all six projects pass).
- `component-data.test.ts` named `status` as the item that "arrived in 0.3.0 and never changed after"; it has now changed, so that check takes `table` (0.2.0, named in no later entry) for the same case, and `status` joins the items that read 0.13.0.
- **Ledgers:** `static/r/` and `static/v0.13.0/r/`: `status.json` alone changed. `bun run cost --sizes-only`: `status` JS 3,419 → 3,504 B (brotli 3,151 → 3,205), CSS unchanged; its importers move by the same few bytes. `bun scripts/site/thumbnails.ts --hash-only` rewrote every hash, since the site's chrome (the toaster) imports `status` and so every picture's inputs hold it; no picture changed.
- **The look** (EXECUTED, Chromium, full pages, 1440 and 390, light and dark, base build against this one): the status page moves, by its words: the do, the Accessibility line (two more lines, 5,123 → 5,171 px at 1440, 6,371 → 6,419 at 390) and "Updated 0.13.0" in its header. The page set (home, the components index, Button, Dialog, Foundations › Type and › Colour) and the search-field and toast pages differ only in the footer's commit hash (about 296 px in a 49 × 10 box). The status page's pairs are in [`../reviews/022ac-the-status-says-a-repeated-text-visual-2026-12-05/`](../reviews/022ac-the-status-says-a-repeated-text-visual-2026-12-05/), `before/` the base `e1a86b0`, `after/` this change.
- **The scorecard:** no row moves on this alone; row 3 (h) moves with S2's and S4's speech evidence.

### What the next push run must show

- S2 (search field, the count again) and S4 (toast, repeat) pass under VoiceOver with Chrome, where every attempt failed in run 9: rows 18 and 20 close as Kuiper's, with no reader line.
- Both still pass under NVDA with Chrome and Firefox and VoiceOver with WebKit, and their dry facts hold in every pair.
- If S2 or S4 still fails under VoiceOver with Chrome, the clip shows whether the repeat was said; a Chromium that trims U+00A0 would show here first.
