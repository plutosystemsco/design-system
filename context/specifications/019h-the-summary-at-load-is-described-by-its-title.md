# 019h — The summary at load is described by its title

- **Status:** landed 2026-12-05, after its change review (lands) and, where it moves pixels, its visual review (lands).
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `019f` (landed 2026-12-05), its decision 4 and the design lead's ruling on its review's finding 3.
- **Found by:** [the `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md), §3.8 and §6 item 6, cited as *the probe memo*. The roadmap's `019h` row.

Terms. _VO chr_ and _VO wk_ are VoiceOver with Chrome and with WebKit; _N-chr_ and _N-ff_ NVDA with Chrome and with Firefox. A summary _at load_ is one rendered with `announce={false}`, which the app focuses itself.

## The defect

`019f` named the summary's root, a group, "Error summary". Its decision 4 accepted a cost: a summary at load, focused, has no alert, so VoiceOver says only "Error summary group", and the title follows only as the person reads on. The probe heard it: "main Error summary group", title 0, in both VoiceOver pairs, 6 of 6 (EXECUTED, *the probe memo* §3.8, `?cg`). Before `019f`, VoiceOver's group phrase carried the title.

The probe's candidate, `?cg&describe-root`, describes the root by its title, and its message when there is one, only while `announce` is false. VoiceOver then says "Error summary There is a problem group": the name, then the title, once, in both browsers, 6 of 6; with a message, the title and the message once each, 6 of 6. NVDA's words do not change in either browser (12 of 12) (EXECUTED, *the probe memo* §3.8).

It also corrects decision 4's guess about NVDA: today NVDA reads the title and the messages as focus lands, not "section" alone (EXECUTED, `?a`, 6 of 6).

## The fix

One attribute in `src/lib/registry/ui/error-summary/error-summary.svelte`. The root gains `aria-describedby={announce ? undefined : describedBy}`, before the app's own props, so an app's value still wins. `describedBy` is `019f`'s: the title's id, then the message's when there is one. The content node keeps its description only while `announce` is true. So one element is described at a time: the alert, or the root.

- **No interface change.** No prop, export, slot or class changes. The ids are `019f`'s, from `$props.id()`, so the server's HTML holds the description.
- **A summary at load that later announces** (`022t` decision 3): the same update gives the new content node its role and description and takes the root's away.
- **The words.** The item's header comment, the comment on `describedBy`, the page's "Your part" sentence and `019f`'s changelog bullet now say the title is said with the name. The page's sentence is longer, so the page moves by those words.
- **The mutation patch** `double-read/7b-error-summary.patch`, which restores the pre-`019` root, now also removes the root's new attribute, by `022t` decision 11's procedure. `expected.json` does not change.

## The check

1. **`error-summary.spec.ts`, "019h › 1."** On `/view/sign-in/errors/` (a summary at load): the root's `aria-describedby` is the title's id, its description "There is a problem", and the content has none; in Chromium the engine's group named "Error summary" has that description (CDP `Accessibility.getFullAXTree`); focused, the root keeps it. After a failed submit: the content is an alert described by the title, and the root has no `aria-describedby`.
2. **`019f` criterion 4's raw-HTML test, restated.** On the item's page, the 3 specimens: 0 live roles; each root a group named "Error summary", described by its title and message (each id held once, inside its summary); no other element with a role or a description. It was "0 descriptions".
3. **A speech test,** `error-summary.sr.ts`, "the summary at load, focused: its name and its title spoken whole": the variants example's second specimen (links only, the probe's shape), focus moved there by script after an `away` window; F1 for "Error summary" and for "There is a problem". Its dry fact: the root's description is its title.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `022an`, in the same worktree. Runs used `E2E_PREBUILT=1` on a port of its own, and a rebuild after each source change.

### Seen failing first (EXECUTED)

- **Checks 1 and 2 on `019f`'s item:** 6 of 6 failed (`chromium-light`, `firefox-light`, `webkit-light`). "019h › 1." on the root's `aria-describedby` (received none); the raw-HTML test on each root's description (received "").
- **Check 3, the speech test,** cannot hear a reader here. Its failure on `019f`'s item is the probe's `?cg` row: VoiceOver says "Error summary group" and no title, in both browsers, 6 of 6, on the same markup (EXECUTED by the probe run, not here).
- **Its dry fact, on `019f`'s item** (the root's attribute removed and the site rebuilt, then restored): `SR_DRY=1`, `chromium` and `webkit`: the new test failed in both, on "the summary at load is described by its title".

### After the fix (EXECUTED)

- `error-summary.spec.ts`, `blocks.spec.ts` and `primitives.spec.ts`, all six projects: 690 passed. `019f`'s other checks hold unchanged: criterion 1 (the alert described by its title), criterion 3 (each described id held once, inside its own summary, on the test view), and `022t` test 6 (a summary at load gains the alert on its first submit).
- `keyboard.spec.ts` and `axe.spec.ts`, filtered to the summary and the three blocks' views, all six projects: every summary and block test passed. (The run also matched pagination's test 53, which failed on `022am`'s tree; that is `022am`'s, fixed and re-run there.)
- The dry speech run (`SR_DRY=1`), `error-summary.sr.ts`, `sign-in.sr.ts`, `sign-up.sr.ts` and `settings.sr.ts`, `chromium` and `webkit`: 34 of 34.
- **The mutation patch** `7b` re-made; `mutations.test.ts` passes; `bun tests/sr/mutations/write-expected.ts` rewrote nothing (main 88, double-read 24 expected failures). The new test judges F1, which no error-summary patch reaches.
- **The look:** the item's page at 1440 and 390, light and dark, base against change. At 1440 the page keeps its height, 7,245 px; two lines differ, the "Your part" sentence, and the footer's commit hash. At 390 the sentence takes one more line (9,170 → 9,194 px) and the page below it moves down. No specimen and no example moves. The shots are in [`../reviews/019h-the-summary-at-load-is-described-by-its-title-visual-2026-12-05/`](../reviews/019h-the-summary-at-load-is-described-by-its-title-visual-2026-12-05/): `before/` is `5d6b335`, `after/` this change.
- `static/r/` and `static/v0.13.0/r/`: `error-summary.json` alone changed. `bun run cost --sizes-only`: `error-summary` JS 12,041 → 12,057 B (brotli 10,794 → 10,799), CSS unchanged; its importers `sign-in` 22,260 → 22,274, `sign-up` 30,073 → 30,091, `settings` 41,024 → 41,034. `bun scripts/site/thumbnails.ts --hash-only` rewrote the manifest; no picture changed.
- `registry.test.ts`, `registry-comments.test.ts`, `api-described.test.ts`, `blocks.test.ts`, `mutations.test.ts` and `changelog-page.test.ts`: 350 of 350. `019f`'s page and changelog checks hold: the sentence keeps "names the box as focus lands", and the bullet keeps `announce={false}`.
- **The scorecard:** no row moves (a fix inside an item).

### What the next push run must show

- The new test, "the summary at load, focused", passes in all four pairs. Under VoiceOver, in both browsers, the window holds "Error summary There is a problem group" (the probe's words). Under NVDA, "Error summary, grouping, There is a problem, heading, level 2, …", as the probe heard with and without the description.
- `019f`'s five summary tests and the refused sign-in's test are unchanged in every pair: their summaries announce, so the root carries no description.
