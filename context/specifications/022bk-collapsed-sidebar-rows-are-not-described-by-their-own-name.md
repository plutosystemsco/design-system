# 022bk — Collapsed sidebar rows are not described by their own name

- **Status:** built 2026-12-05; its change review lands it, with Low 5 noted below. Lane I.
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). No research memo and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022an` (the tooltip described before focus); `022bl` (lane I's build before it).
- **Found by:** `022an`'s change re-check, Low R2 ([review](../reviews/022am-022an-019h-022au-022aj-029a-pr-2026-12-05.md), "Re-check of `022an`"). The roadmap's `022bk` row.

Terms. A _collapsed row_ is a `SidebarMenuButton` while the sidebar shows only icons: the row's words are still its name, and a tooltip shows them beside the icon. A trigger's _description_ is the text its `aria-describedby` names.

## The defect

Since `022an`, a tooltip's trigger is described by a hidden copy of the tip from its first render. A collapsed sidebar row passes its own name as the tip: "Overview", "Runs", "Ada Lovelace". So every collapsed row is described by its own name (EXECUTED in the re-check, on `/example/sidebar/states/`). Before `022an` the double held only while the tooltip was open, and NVDA with Chrome and VoiceOver spoke it at focus; now it holds from the first render, so NVDA with Firefox says it too: "Overview, link, Overview" (the re-check's reading). The description adds nothing: the tip is there for sighted users, whose row shows only an icon.

## The fix

In `src/lib/registry/ui/sidebar/sidebar-menu-button.svelte` alone.

1. A pure function in the module script, `repeatsName(name, tip)`, not exported: true when the tip's words are the name's, spacing and case aside, and the tip is not empty.
2. The row binds the tooltip trigger's element. An effect reads the row's name, its `aria-label` or else its text, and compares it with a string `tooltipContent`. While they match, the row drops `aria-describedby` from the trigger's props, shut and open, so it names no description.
3. A tip that says more than the name keeps its description, as `022an` gives it. A snippet tip keeps it too: its text is the app's to judge. An `aria-describedby` the app passes on the row is the app's own and stays.
4. **No interface change.** No prop, slot, export or class changes. On the server a collapsed row still names the copy; the attribute goes when the row hydrates, before focus can reach it. The tooltip still shows on hover and focus.
5. **The changelog's `sidebar` bullet** says so.

## The check

1. **Browser,** `tests/e2e/navigation.spec.ts`, N5, every engine: on the sidebar page's icon shell, every collapsed row whose tooltip is its name has no accessible description, before focus and with focus on it while its tooltip shows; and the tooltip still shows its name. Seen failing first: each row's description is its name.
2. **Unit,** `tests/unit/sidebar-rows.test.ts`: `repeatsName`, from the item's source, is true for the same words in other spacing or case, and false for a tip that says more, or an empty one.
3. **Dry speech,** `sidebar.sr.ts`, `tooltip.sr.ts` and `app-shell.sr.ts` in Chromium and WebKit: unchanged, still passing.
4. **The next push run:** N-ff no longer says a collapsed row's name twice; the sidebar's and the shell's speech tests unchanged in every pair.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `022bl` (`982f087`), in the same worktree. Runs used `E2E_PREBUILT=1` on a port of their own, and a rebuild after each source change.

### Seen failing first (EXECUTED)

- **N5's new test** on the base item, `chromium-light`, `firefox-light`, `webkit-light`: 3 of 3 failed, on "Overview: no description before focus": received "Overview".
- **`sidebar-rows.test.ts`** on the base item: 4 of 4 failed, the module script having no `repeatsName`.

### After the fix (EXECUTED)

- N5's new test, all six projects: 6 of 6. Every row of the icon shell ("Overview", "Runs", "Mine", the recent runs, "Ada Lovelace") has its name, no description before focus, and none while its tooltip shows its name.
- `sidebar-rows.test.ts`: 4 of 4.
- The tooltip's and the sidebar's consumers, all six projects: `tooltip.spec.ts`, `navigation.spec.ts`, `keyboard.spec.ts`, `axe.spec.ts`, `field-keys.spec.ts` and `site.spec.ts`, filtered to tooltip, sidebar and the shell: 354 of 354. `022an`'s tooltip tests are unchanged and pass: the tooltip's own triggers keep their description.
- Dry speech (`SR_DRY=1`), `sidebar.sr.ts`, `tooltip.sr.ts` and `app-shell.sr.ts`, `chromium` and `webkit`: 22 of 22.
- `bun run check`: 0 errors, 0 warnings.
- **Ledgers:** `static/r/` and `static/v0.13.0/r/`: `sidebar.json` alone changed. `bun run cost --sizes-only`: `sidebar` JS 46,169 → 46,352 B (brotli 40,290 → 40,379), `app-shell` 86,058 → 86,214, CSS unchanged. `bun scripts/site/thumbnails.ts --hash-only`: the `sidebar` and `app-shell` hashes; no picture changed.
- **The look** (EXECUTED, Chromium, full pages, 1440 and 390, light and dark, base against change): the sidebar and app-shell pages differ only in the footer's commit hash. No pixel moves; no visual review is needed.
- **The scorecard:** no row moves (a fix inside an item).

### For the change review

- The comparison is the row's text against a string tip. A row named by `aria-labelledby` is read by its text, which may differ from its name; no example or block does this.
- The server's HTML still holds the description; it goes as the row hydrates, before focus can reach it in practice. A reader that reads the page before hydration would hear the old double, as before this change.
- (The change review's Low 5.) The name is read once, when the trigger or the tip changes, not when the row's text does: a row whose text changes under the same string tip keeps the old verdict. And `textContent` holds `aria-hidden` text, so with `<span>Runs</span><span aria-hidden="true"> 3</span>` and the tip "Runs 3" the description is dropped though the name is "Runs". No example or block does either. A later change may read the name when the tooltip opens and skip `aria-hidden` subtrees.

### What the next push run must show

- The sidebar's and the shell's speech tests unchanged in every pair.
- No speech test reads a collapsed row today; a listen to `/example/sidebar/states/`'s icon shell under NVDA with Firefox would show "Overview, link" alone.
