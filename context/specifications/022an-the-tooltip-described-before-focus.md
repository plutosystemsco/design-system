# 022an — The tooltip described before focus

- **Status:** built 2026-12-05; held by its change review (Medium 1); rebuilt 2026-12-05 by the design lead's ruling; waits for its re-review. Lane I.
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022ak` (the probe set). The roadmap row's condition: a small change while the trigger's `aria-describedby` names one node; a specification otherwise.
- **Found by:** [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md), row 6 and §4.5; settled by [the `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md), §3.5 and §6 item 2, cited as *the probe memo*. The roadmap's `022an` row.

Terms. _N-ff_ is NVDA with Firefox; _N-chr_ NVDA with Chrome; _VO chr_ and _VO wk_ VoiceOver with Chrome and with WebKit. A trigger's _description_ is the text its `aria-describedby` names.

## The defect

Tooltip T1 focuses the trigger "Deploy" and expects its name and the tip, "Deploys main to production". N-ff says only "Deploy, button", every attempt since run 5 (READ, *run 9's memo*, row 6).

The cause is the timing (READ, bits-ui 2.20.2, `tooltip.svelte.js` lines 562–577 and 590–600). The trigger's focus handler opens the tooltip. The trigger's `aria-describedby` is derived from the open state, so it reaches the DOM at Svelte's next flush, one microtask later, in the focus event's own task. Before focus the trigger has none. The probe page's `?later` is that timing; N-ff drops the tip there, 3 of 3. Its `?before`, a description present before focus, is spoken in all four pairs, 12 of 12 (EXECUTED, *the probe memo* §3.5). So the fault is Kuiper's (`022af` decision 3, third test).

## The fix

Three files of `tooltip`, under `src/lib/registry/ui/tooltip/`.

1. **`tooltip.svelte`.** The record the root already shares under `kuiper:tooltip` (and `pluto:tooltip`) gains `description`, an id from `$props.id()`: `<uid>-description`. One per root, the same on the server and the client.
2. **`tooltip-content.svelte`.** Beside its portal, it renders a hidden copy of its content: `<span id={description} data-slot="tooltip-description" hidden>`. It is in the server's HTML and never leaves the page. `hidden` keeps it out of sight, out of layout and out of a reader's browse mode; a description may name a hidden node, and its text is still the description (the accessible-name computation's rule for a referenced node).
3. **`tooltip-trigger.svelte`.** It renders bits-ui's trigger through its own `child` snippet, which takes bits-ui's props and sets `aria-describedby` to the copy last, then renders the app's `child` with them, or a `<button>` holding `children`, as bits-ui would. An app that passes its own `aria-describedby` keeps bits-ui's behaviour with its value.

**One node, unchanged through focus** (the roadmap row's condition, and the design lead's ruling on the change review's Medium 1). bits-ui writes the tooltip's id into the trigger's `aria-describedby` while it is open, at Svelte's flush in the focus task (`svelte-toolbelt`'s `mergeProps`: a later value wins unless it is `undefined`). The first build let it: shut, the trigger named the copy; open, the tooltip. For a tooltip shut at load, that switched the description, at focus, to a node created in the same task: the probe's `?later`, which NVDA with Firefox does not speak (the review, Medium 1). Now the copy is set after bits-ui's props, so the trigger names the copy shut and open. The attribute does not change as focus arrives, and the trigger never names two nodes, so the readers that already speak the tip say it once.

- **No interface change.** No prop, export, slot or class an app passes changes. The context record gains a field; its two old fields are unchanged. `aria-describedby` was already a pass-through on the trigger. An app's own `child` snippet still gets bits-ui's props, with the description in them.
- **The look:** the copy is `display: none`; no example moves. The item's page moves only by words: its Accessibility line now says the text describes the trigger shut or open; and the API table's `children` row for `TooltipContent` is drawn from the markup, which now renders `children` in two places. It reads "The content of the `<span>` or bits-ui's `Tooltip.Content`." (below).
- **Who else gets it:** `sidebar`'s trigger and its collapsed menu buttons use `tooltip`, so their triggers are described before focus too, by the same text the tooltip shows.
- **The changelog:** a `tooltip` bullet, "no interface change". It also says that while the tooltip is open its text is in the page twice, so a strict-mode `getByText` on the tip finds two elements, and that the context gains `description`.

## The check

New file `tests/e2e/tooltip.spec.ts`, test 1, in every engine, on three examples: `states` (open at load, not focused: T1's page), `keyboard` and `variants` (shut at load). For each trigger:

1. **Before focus:** its `aria-describedby` names one id, held by one element, whose text is the tip; `toHaveAccessibleDescription` is the tip; in Chromium, the engine's own tree (CDP `Accessibility.getFullAXTree`) gives the button that description.
2. **At the focus event:** a capture-phase listener, laid before focus and run before bits-ui's handler, reads the node the trigger names then. Its text is the tip. This is the `?before` condition itself.
3. **Open:** the tooltip is visible, and the trigger names one node holding the tip.
4. **After Escape,** focus kept: one node, the tip.

The speech evidence is T1 under N-ff in the next push run. T1 and T2 are unchanged.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `022am`, in the same worktree. Runs used `E2E_PREBUILT=1` on a port of its own, and a rebuild after each source change.

### Seen failing first (EXECUTED)

- **Test 1 on the base item:** 9 of 9 failed (`chromium-light`, `firefox-light`, `webkit-light`; three examples), on "before focus": the trigger named nothing.
- **The focus-event half alone** (the before-focus assertions made soft for one run, not kept), `keyboard`: in `firefox-light` it failed at the focus event, received `""`, which is `?later`'s timing; in `chromium-light` the engine's description failed first, received `""`.

### After the fix (EXECUTED)

- `tooltip.spec.ts`, all six projects: 18 of 18. The `variants` case first failed on the computed description, "Run Ctrl Enter" against the text "Run CtrlEnter" (the shortcut's keys are separate boxes); the case now states both, its text and its description.
- The tests that touch the tooltip and its consumers, all six projects (`keyboard.spec.ts`, `field-keys.spec.ts`, `axe.spec.ts`, `nav.spec.ts` and `site.spec.ts`, filtered to tooltip, sidebar and app-shell): 276 of 276. `keyboard.spec.ts`'s check that the open tooltip is the node the trigger names holds.
- The dry speech run (`SR_DRY=1`), `tooltip.sr.ts`, `sidebar.sr.ts` and `app-shell.sr.ts`, `chromium` and `webkit`: 22 of 22.
- **The look:** the item's page at 1440 and 390, light and dark, base against change: 4 of 4 differ, each by the API table's `children` row for `TooltipContent` (one line longer: 6,787 → 6,808 px at 1440; 7,857 → 7,879 at 390) and the rows below it, which move down. The examples do not move. A few rows of the sticky glass bar differ too, from the page sliding under it. The shots are in [`../reviews/022an-the-tooltip-described-before-focus-visual-2026-12-05/`](../reviews/022an-the-tooltip-described-before-focus-visual-2026-12-05/): `before/` is the base, `5d6b335`; `after/` is this change; full pages, Chromium, the system scheme.
- `static/r/` and `static/v0.13.0/r/`: `tooltip.json` alone changed. `bun run cost --sizes-only`: `tooltip` JS 32,675 → 32,711 B, CSS 406 → 413 (brotli 29,024 → 29,104 and 336 → 359); its importers `sidebar` JS 45,802 → 46,000 and `app-shell` 85,724 → 85,829, CSS unchanged. `bun scripts/site/thumbnails.ts --hash-only` rewrote the manifest; no picture changed (a thumbnail shows no description).
- **The scorecard:** no row moves (a fix inside an item).

### For the change review

- **The API row's words.** "The content of the `<span>` or bits-ui's `Tooltip.Content`" is true, and generated (`api.server.ts` names each element that renders `children`). It reads oddly to a stranger. Rewording it means a doc comment the generator does not take, or a change to the site's generator (not lane I's). Left as it is; a finding the review may rank.
- **A tip with an id inside it** would hold that id twice, in the copy and the open tooltip. No example or consumer has one; a tooltip holds short text.

### What the next push run must show

- T1 under N-ff: "Deploy, button, Deploys main to production", and it passes T1. Row 6 closes.
- T1 under N-chr, VO chr and VO wk: the tip once, as before; T2 unchanged in every pair.
- `sidebar`'s speech tests unchanged in every pair.

### After the change review (2026-12-05)

The change review ([`../reviews/022am-022an-019h-022au-022aj-029a-pr-2026-12-05.md`](../reviews/022am-022an-019h-022au-022aj-029a-pr-2026-12-05.md)) held this change by its Medium 1: for a tooltip shut at load, the first build's description switched at focus to bits-ui's new content node, the probe's unheard `?later`; T1 runs on an example held open, so it cannot show it. **The design lead's ruling:** the copy describes the trigger while open too, so one node stays unchanged through focus. Rebuilt on `release/0.13.0` at `3472cf1` (the batch's other five changes landed there), by cherry-picking `da78285`; the ledgers took the release's copies and were regenerated.

- **The fix:** `tooltip-trigger.svelte`, as in fix 3 above. The comments in the trigger and the root say shut or open.
- **Test 2, new, seen failing on `da78285`:** in `tooltip.spec.ts`, on the two examples shut at load (`keyboard`, `variants`): the id the trigger names before focus is the id at the focus event, open, and after Escape. On `da78285`'s build it failed in `chromium-light`, `firefox-light` and `webkit-light`, 6 of 6, on "open": received bits-ui's `bits-c1`, expected `s1-description`.
- **`keyboard.spec.ts`'s tooltip test,** "Tab from the top opens the tooltip …", asserted that the node the trigger names is the visible tooltip. Under the ruling it names the hidden copy, so the test now asserts one id, a visible tooltip, and the named node holding the tooltip's text. It failed in 3 of 3 before this restatement.
- **The review's Lows:** the changelog sentences on `getByText` in strict mode and on the context's `description` field; the page's Accessibility line ("Shut or open, its text describes its trigger …, from a hidden copy that is in the page before focus arrives"). The API row's wording is the site generator's (lane S), left as a note.
- **The look:** the tooltip page at 1440 and 390, light and dark, against the base: the Accessibility line takes two more lines (1440: 6,787 → 6,856 px; 390: 7,857 → 7,951) and the API row as before. `after/` in the visual folder is re-shot from this build.
- **Cost** (`bun run cost --sizes-only`, from the release's report): `tooltip` JS 32,675 → 32,808 B, CSS 406 → 413 (brotli 29,024 → 29,083 and 336 → 359); `sidebar` JS 45,802 → 46,095; `app-shell` 85,724 → 85,892; CSS unchanged in both.
