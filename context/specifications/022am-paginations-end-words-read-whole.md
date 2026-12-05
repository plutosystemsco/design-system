# 022am — Pagination's end words read whole

- **Status:** landed 2026-12-05, after its change review (lands) and, where it moves pixels, its visual review (lands).
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `027` (`027b`, the item); `022ak` (the probe set).
- **Found by:** [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md), row 5 and §4.4; settled by [the `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md), §3.4, cited as *the probe memo*. The roadmap's `022am` row.

Terms. _N-chr_ is NVDA with Chrome; _N-ff_ NVDA with Firefox; _VO chr_ and _VO wk_ VoiceOver with Chrome and with WebKit. A _static text_ is a text leaf of the browser's accessibility tree.

## The defect

Pagination's P3 speech test moves focus to "Previous page". N-chr says "Previouspage, button", in every attempt since run 7 (READ, *run 9's memo*, row 5). The name Chrome computes is right, "Previous page" (EXECUTED there, `name-probe.txt`).

The cause is the markup's two texts. `pagination.svelte`'s `endWords` renders the word shown, then a visually hidden span holding `endSuffix`, " page". Chromium's tree holds two static texts, "Previous" and "page": it drops the leading space (EXECUTED, the check below, on the base). N-chr joins the two with no space.

The probe page's variant J hides the word shown from the tree and puts the whole name in the hidden span. It reads "Previous page, button" whole in all four pairs, 12 of 12 (EXECUTED, *the probe memo* §3.4). So a conforming markup avoids the fault, and the fault is Kuiper's (`022af` decision 3, third test).

## The fix

One snippet, `endWords`, in `src/lib/registry/ui/pagination/pagination.svelte`. Both ends take variant J:

- the word shown, `s.previous` or `s.next`, in a span with `aria-hidden="true"`;
- the whole name, `{s.previous}{s.endSuffix}` or `{s.next}{s.endSuffix}`, in the `sr-only` span.

A comment above the snippet says why.

- **No interface change.** The accessible name is the same string as before, the word and `endSuffix`. No prop, string, slot or export changes; a translated `endSuffix` still joins its word as before.
- **No pixel moves.** The hidden span is out of flow, as before; the word shown is now a span, where it was an anonymous flex item. The item's page is byte-identical at 1440 and 390, light and dark (below).
- **The placeholder** that holds an omitted end's width renders the same snippet inside `aria-hidden` and `inert`, so its width is unchanged.
- **The changelog.** `pagination` is new in 0.13.0, so this is a sentence in its bullet.

## The check

New test 15b in `tests/e2e/pagination.spec.ts`, in the `links` and `buttons` examples, every engine. For "Previous page" and "Next page":

1. The control is found by its role and exact name.
2. Its texts that a reader's tree keeps (none under `aria-hidden`, none blank) are exactly one, the whole name.
3. In Chromium, from the engine's own tree (CDP `Accessibility.getFullAXTree`): one node of that role and name, holding exactly one static text, the whole name.

The speech evidence is P3 under N-chr in the next push run. P3 is unchanged.

## Landing notes

Built 2026-12-05 by a lane-I builder, on `release/0.13.0` at `5d6b335`, in its own worktree. Runs used `E2E_PREBUILT=1` on a port of its own, and a rebuild after each source change.

### Seen failing first (EXECUTED)

- **15b on the base item:** 6 of 6 failed (`chromium-light`, `firefox-light`, `webkit-light`; both examples), on "Previous page: its texts": received `["Previous", " page"]`.
- **The engine's half alone** (the DOM assertion made soft for one run, not kept), `chromium-light`: it failed too, received `["Previous", "page"]`. The space is gone in Chromium's tree, as the defect says.

### After the fix (EXECUTED)

- `pagination.spec.ts`, all six projects: 130 passed, 2 skipped (as on the base: the forced-colours test where it does not run).
- **A test that read the control's words:** `keyboard.spec.ts`, `027b` test 53, "pagination, Tab from before it", read each stop's `textContent`, and failed in all six projects with "PreviousPrevious page" and "NextNext page". Its helper now reads the words a reader's tree keeps, none under `aria-hidden`, as 15b does; its expectations are unchanged. Test 53's three pagination rows, and search-field's and tag's, all six projects: 102 passed. The other checks that touch pagination (`batch-a`, `forced-colors`, `axe`, `keyboard` and `site`, filtered to it and the tooltip), all six projects: 276 passed.
- The dry speech run (`SR_DRY=1`), `pagination.sr.ts`, `chromium` and `webkit`: 6 of 6.
- **The look:** the item's page (`/components/pagination/`), full height, at 1440 and 390, light and dark, base against change: 4 of 4 byte-identical. No pixel moves; no visual review is needed.
- `static/r/` and `static/v0.13.0/r/`: `pagination.json` alone changed. `bun run cost --sizes-only`: `pagination` JS 12,648 → 12,670 B (brotli 11,362 → 11,333), CSS unchanged. `bun scripts/site/thumbnails.ts --hash-only` rewrote the manifest; no picture changed.
- **The scorecard:** no row moves (a fix inside an item; row 3 (h) moves with the speech evidence).

### What the next push run must show

- P3 under N-chr says "Previous page, button" and passes F1. Row 5 closes.
- P3 under N-ff, VO chr and VO wk still passes; N-ff says "Previous page, button" where it said "Previous, page, button".
- P1 and P2 unchanged in every pair.
