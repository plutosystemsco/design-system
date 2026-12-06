# Review of 031 — High contrast (the built change), and of 028f

- **Date:** 2026-12-06
- **Status:** in review. `031`: does not land yet (one High, one Medium). `028f`: lands.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `031`: `git diff 85d2d07..cd531d6` on `worktree-agent-a95ba5f2b1f87d29b`, less the merge's incoming changes (`git log --first-parent`: 16 commits of `031`'s own, `a58aee9` to `cd531d6`; `028f`'s `586d149`; and the merge `902f514`, which needed no resolution and regenerated no ledger). Read against [`../specifications/031-high-contrast.md`](../specifications/031-high-contrast.md) as written, its spec review and re-check ([`031-high-contrast-spec-2026-11-15.md`](031-high-contrast-spec-2026-11-15.md)), the Q1 swatch ruling, the owner's Q2 to Q5, the builder's 13 rulings and the design lead's six. `028f`: `586d149`, against [`../specifications/028f-the-disabled-search-fields-label-in-its-disabled-colour.md`](../specifications/028f-the-disabled-search-fields-label-in-its-disabled-colour.md).
- **Re-ran:** macOS, Bun 1.4.4, Playwright 1.64.1, the worktree's preview on its own port (`E2E_PORT=4263`, `E2E_PREBUILT=1` after one build). No screen reader was started. Probes and logs are in the session scratchpad, `rv031/`.
  - `bun run check` → 0 errors, 0 warnings, 2,523 files, exit 0.
  - `bun run lint` → clean, exit 0. The literal lint, `bun scripts/lint-literals.ts` → "0 literal(s) in registry item files; 0 in site files (L29 to L33); 2 allowance(s)" (L24, L27), exit 0.
  - `bun run test:unit` → **2,916 pass, 0 fail**, 89 files, 83 s. No timeout, so no re-run.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0; it skips, by name, the `matrix` run, CI's LCP figures and the tag's cost run.
  - `bun run build` → exit 0. `git status` clean afterwards: `build:tokens` and `build:registry` rewrite nothing.
  - `chromium-light`: `high-contrast`, `theme`, `site`, `frames`, `build-output`, `forced/items` and `polish`, whole files → **465 passed, 0 failed** (1.7 min).
  - `chromium-dark`: `polish.spec.ts` → **10 passed**.
  - `chromium-more` (T8) → **220 passed** (1.3 min). `webkit-more` → **166 passed, 54 skipped** (1.2 min; the skips are the non-component pages, as T8 says).
  - Smoke: `SMOKE_BLOCKS= bun test tests/smoke/theme-shadow-root.test.ts tests/smoke/upgrade.test.ts --timeout 300000` → **26 pass, 0 fail**.
  - `palette.ts` re-run, two ways (below, criterion 12).
  - Five mutations, each restored and `git status` clean after each (below, "Mutations").
  - Probes: Firefox's media events on a blank page; the two toggles by keyboard, together, across a reload and with scripts off, in three engines; the bar from 320 to 1280 px, against `85d2d07` built from `git archive` beside this build; axe's AAA scan on the block views and its incomplete counts; `scripts/bench/kuiper.ts` at `85d2d07` and HEAD.

## Mutations

Each made by this reviewer, run, and restored.

| # | Guard | Mutation | Result |
|---|---|---|---|
| A | T4 | `contrastBlock()` drops the `… .dark` selector item; `build:tokens` and `build:registry` re-run | 4 fail in `high-contrast.test.ts`: the exact selector list, the declared names, the shipped-name mutation, `src/app.css`'s nested block |
| B | T2, T3 | `line-more` back to `#6D6659`, the value before `sunken` became public | 4 fail: T2 "derived `#645D50`, stored `#6D6659`"; T3 "sunken-line on sunken 3.95"; T4 and T5 read the pair |
| C | T8 | In the served CSS, `html[data-contrast=more]` and `html:not([data-contrast=standard])` made to match nothing | 10 of 10 scans fail (`/`, Button, Table, Alert, Colour, both schemes), 1,143 `color-contrast-enhanced` lines. The scan is not hollow |
| D | `028f` | In the served CSS, the disabled label's rule paints `var(--foreground)` | 2 of 2 fail (`chromium-light`, `chromium-dark`): `rgb(11, 15, 23)` where `rgb(127, 128, 128)` is wanted |
| E | T9 | In the served CSS, `html[data-contrast=more] *{forced-color-adjust:none!important}` | **T9 passes, 4 of 4** (Button, Switch, Checkbox, Tabs). So does `028`'s computed check run with `contrast: "more"`, 4 of 4. A probe confirms the leak: under forced colours with more, Button's text computes to `rgb(61, 66, 77)`, `ink-soft-more`, with `forced-color-adjust: none`. Finding 2 |

## Acceptance criteria against evidence

1. **The tokens** — met. EXECUTED: T1 and T2 pass (unit). Four contexts; 25 `-more` primitives, each hex equal to the derivation (criterion 12).
2. **The ratios** — met. EXECUTED: `highContrastRows` gives 105 light and 115 dark rows, 220, 0 below target; `unclassifiedRoles` is empty; the light deuteranopia chart floor prints 4.1. Recomputed here with `contrastTable(…, "more")`: 72 rows a scheme (38 text, 34 non-text), 0 below. `031b`'s disabled floors under `more`, recomputed: `disabled-foreground` 3.14 / 3.96 / 3.47 / 3.14 on `disabled` / `card` / `background` / `muted` (light), 4.14 / 4.64 / 5.20 / 4.14 (dark); `disabled-edge` 1.58 to 1.99 (light), 1.64 to 2.06 (dark). Each is at or above `031b`'s 3 and 1.5, and below its enabled twin (`input` on `card` 6.51 and 5.05), so a disabled control stays quieter. The exemptions hold: the four marks are the logotype; `groove-light` and `elevation-shadow` are `#00000000` in both schemes; `raised` is `card`'s primitive in both (`#FFFFFF`, `#221F19`) at both contrasts. Two guard gaps for later (findings 3 and 4).
3. **The CSS** — met. EXECUTED: T4, T5 and T11 pass; mutation A shows T4 has teeth. READ: 32 variables, the fallback's two sets last, the glass rule twice, outside the `@supports`.
4. **The axis** — met in Chromium. EXECUTED: T6 passes in `chromium-light`, its emulated-fallback cases included; scopes, the `.dark` alias, a field and ink follow. Firefox and WebKit were not re-run here; the notes' gate ran all six projects (READ).
5. **The setting** — met. EXECUTED: T7 and T10 pass in `chromium-light`. A probe in three engines: both toggles are `<button type="button">`, named "Dark theme" and "More contrast"; Tab goes from one to the other; Enter on the contrast toggle sets `data-contrast="more"`, `aria-pressed="true"` and the key; Space on the theme toggle then sets dark and leaves the contrast alone; a reload keeps both; cumulative layout shift is 0. With scripts off and `contrast: "more"`, `<html>` has no `data-contrast` and T6's scripts-off case reads high contrast, so the media query alone serves. But the bar overflows at 768 to 833 px (finding 1).
6. **AAA on every page** — met as specified. EXECUTED: T8, 220 in Chromium and 166 in WebKit, 0 violations; mutation C fails it. axe leaves 6 nodes a page incomplete (`pseudoContent`, the bar), which `glassRows` measures instead (8.43 and 7.86). The block views and open overlays are outside T8 (finding 6); the views pass by probe.
7. **Forced colours undisturbed** — met by the code, not proven by the check. EXECUTED: T9 passes. READ: no rule of `031` sets a system colour, a `forced-colors` rule or `forced-color-adjust`. But mutation E shows T9 cannot see forced colours lose to high contrast (finding 2).
8. **The CLI and builds** — met. EXECUTED: the smoke files pass (26); T13 passes in `chromium-light`.
9. **Standard contrast unchanged** — met. EXECUTED: `tokens-unchanged.test.ts` and the standard rows of `contrast.test.ts` pass. The bench's `contrastPairs` stays 133 (ruling 12). The pixels are the visual review's.
10. **The changelog, the guide and the docs** — met. EXECUTED: T14 (unit) and T15 (`chromium-light`) pass.
11. **Weight** — met. READ: +2.0 kB gzipped per page (+649 B stylesheet, +1,064 B the theme chunk, +75 B the head script), above decision 16's 1.0 to 1.4 kB estimate. Each template keeps more than 30 kB of `024`'s headroom, and `budgets.test.ts` passes (EXECUTED, unit). The estimate was the spec's; the stop rule was "does not fit", and it fits.
12. **The swatches are the owner's** — met, to the byte. EXECUTED: `palette.ts`, copied to the scratchpad (it writes `palette.json` beside itself) with its one stale call, `readTokens(path)`, changed to `readTokens(root)` for `021`'s reader. Run against a `git archive` of `85d2d07`: (a) with `tree.draft.json` as committed, (b) with the drafts emptied so only the landed scheme and contrast files speak, `031a`'s restricted block in both schemes. Both give the 25 hexes of decision 5, equal to the committed `palette.json` and to the 25 primitives in `tokens/kuiper.tokens.json`: 220 rows, 0 below, nothing unclassified, 32 variables.
13. **The suites** — met here for what was run (above). The full three-engine run is the notes' (READ) and CI's.
14. **Tests first, and the checkpoint** — tests first met by the notes' logs (READ). The checkpoint look is the design lead's; rulings 1 to 6 are recorded. The bar at md widths should be in it (finding 1).
15. **The scorecard** — owed after landing. EXECUTED: `scripts/bench/kuiper.ts` reads `theming.prefersContrast` 0 → 7 and `dataContrast` 0 → 10 (`85d2d07` → HEAD), the evidence row 4 (c) and row 3 (f) need. The predicted movement, row 4 3 → 4 and row 3 (f), stands.

**The Firefox skip in T7 is Playwright's.** EXECUTED, on a blank page with no Kuiper code: after `emulateMedia({ contrast: "more" })`, Chromium 156 and WebKit 27.2 fire one `change` on `matchMedia("(prefers-contrast: more)")`; Firefox 157 fires none, though `matches` is true. The very next emulation of another feature (`colorScheme`, or `reducedMotion`) releases the held event: one `change`. So Firefox's event machinery works; Juggler does not re-evaluate media features when contrast alone changes. The ledger entry is right to call it an emulation limit (finding 5 offers a way to run it anyway).

**The CI cost of the three `-more` projects is reasonable.** EXECUTED: `--list` gives `chromium-*` 6,075 tests, of which `chromium-more` is 220 (3.6%); `firefox-*` and `webkit-*` 6,040 each, of which 166 run. Locally each `-more` project took 1.2 to 1.3 min. Across CI's eight shards an engine, that is under 20 s a shard.

## Findings, most severe first

### 031

1. **High — the bar overflows the page from 768 to about 833 px** (`src/lib/site/chrome/bar.svelte:99-100`). At md and up the bar holds the lockup, the four doors, search, both toggles and, on most pages, the "Components pages" menu button; the second 48 px toggle and its gap push it past the viewport.
   Failure: EXECUTED, Chromium, Firefox and WebKit alike. `document.documentElement.scrollWidth` on Button, Colour and Light and dark: 830 at 768 (+62), +51 at 780, +31 at 800, +12 at 820, none at 834. On the home page, +26 at 768 and +15 at 780. The menu button sits at 798 to 830 px, part off screen, on an iPad held upright (768, 810, 820). The same probe on `85d2d07`, built beside this: +10 at 768 only, on the pages with the menu button, and none on the home page. So `031` turns a 10 px fault at one width into a 62 px overflow across 65 px of widths, the home page included. T10 checks 320, 360, 390 and 1440, so it cannot see md. Decision 17 promised "no horizontal overflow".
   Fix: make the bar fit from 768 to 1023. Options, recommended first: (a) below `lg`, collapse search to its icon button (saves about 80 px; the base's 10 px fault goes too); (b) keep both toggles 32 px from `md` to `lg` (`xs:size-12 md:size-8 lg:size-12`) — 32 px alone, not enough without (a) or a shorter door row. Add 768, 800, 834 and 1023 to T10's widths, on Button and on `/`, asserting `scrollWidth` equals the viewport, and see it fail on this head first. The visual review should look at the bar at 768.

2. **Medium — T9 does not show that forced colours win over high contrast** (`tests/e2e/forced/items.spec.ts`, "031 T9"). It runs `028`'s drawn check with `contrast: "more"` and expects 0 faults. The drawn check reads whether focus, state and edges are drawn, not whose colours draw them.
   Failure: mutation E, a high-contrast rule `html[data-contrast=more] * { forced-color-adjust: none !important }`, makes every author colour paint through forced colours (Button's text `rgb(61, 66, 77)`, its edge transparent). T9 passes 4 of 4; `028`'s computed check, run with `contrast: "more"`, passes 4 of 4. The spec's T9 asks that "every result equals the forced-only run"; equal fault counts of 0 is weaker.
   Fix: in T9, for each case, read every visible element's computed `color`, `background-color`, `border-*-color`, `outline-color` and `forced-color-adjust` under forced colours alone and under forced colours with more, and expect the two lists equal. Prove it with mutation E (it must fail), and keep the drawn check beside it. The code is right today (no rule of `031` touches forced colours, READ); this is a guarantee without its check.

3. **Low — T16 counts the standard `line` section as a row** (`scripts/contrast.ts:868`). `unclassifiedRoles` names roles in `c.line`, whose rows are `031b`'s 1.1:1 floor, which `highContrastRows` does not measure at 4.5 under `more`.
   Failure: INFERRED. A new line role added to both scheme files and to `line` only passes T16, and is never held to 4.5:1 under more. Today every role in `line` is also in `nonTextAdded`, so nothing slips.
   Fix: classify against the pairs `highContrastRows` and the standard `contrastTable` actually measure, plus `restricted` and `exempt`; or require every role in `line` to be in `nonTextAdded`. Add the mutation the spec names ("a new role with no row fails") for a line-only role.

4. **Low — `raised`'s exemption is not pinned** (`tokens/kuiper.contrast.json`, `more.exempt.raised`). "Measured as card" holds because the two share a primitive in both schemes; nothing fails if a later change splits them.
   Fix: T16 asserts that `raised` and `card` resolve to the same hex in all four contexts, or the exemption goes and `raised` gets `card`'s rows.

5. **Low — the Firefox skip of T7's follow-the-system case can be lifted** (`tests/e2e/theme.spec.ts`, `tests/e2e/engine-only.ts`). The ledger also says "a real change of the system's setting does fire", which nothing here shows.
   Fix: after `emulateMedia({ contrast: "more" })`, emulate `reducedMotion: "reduce"` and back; Firefox then fires the held `change` (EXECUTED, the probe above). Run the case in all three engines and drop the `ENGINE_ONLY` entry; or keep it, cite this probe, and say "the event fires on the next media emulation" in place of the unshown claim.

6. **Low — T8 scans the sitemap at rest only** (`tests/e2e/axe-more.spec.ts`). `axe.spec.ts` also scans the block views and open states (the app shell's sheet, the account menu, settings); under `more` they are not scanned, and the block viewer's frames are excluded.
   Fix: run the same AAA rules on the views and open states `axe.spec.ts` scans, in `chromium-more`. A probe found 0 violations on `/view/chat/`, `hero`, `settings`, `sign-in`, `sign-up`, `page-states` and `app-shell` in both schemes (EXECUTED), so this adds evidence, not fixes.

### 028f

7. **Low — the test does not wait for the scheme it emulates** (`tests/e2e/polish.spec.ts:180`). It calls `emulateMedia({ colorScheme })` and reads at once. The label's colour and the probe's are read in the same task, so if the theme store has not yet flipped `data-scheme`, both read the old scheme, agree, and the test passes without having checked that scheme. A probe with a 100 ms wait saw the flip (`rgb(127, 128, 128)` light, `rgb(139, 136, 129)` dark), so the check works today; it can pass hollow under load.
   Fix: before each read, `await expect(page.locator("html")).toHaveAttribute("data-scheme", colorScheme)`.

## Constitution checks

- §4.1 source, not a package: kept. The store, the toggle and the head script are source in the `theme` item; nothing reaches back at run time.
- §4.3 tokens are the one source: kept. Every high-contrast colour is a `-more` primitive or an existing one, aliased by the override files; the literal lint reports 0 and 0. No system colour is named.
- §4.4 accessible by default, and proven: improved, with finding 1 against it. AAA under more on every sitemap page in Chromium and the component pages in WebKit (EXECUTED); a pressed, named toggle reachable by key (EXECUTED). Finding 1 is an overflow this change makes; finding 2 is a check that cannot fail for the fault it is named for.
- §4.5 and §4.6: no dependency added; `phosphor-svelte` was already the `theme` item's.
- §5 the pipeline: tests first, by the notes' logs (READ), and by mutation where a test passed first. The owner's yes for the palette is recorded (2026-12-04), and Q1's swatches reproduce to the byte. The scorecard runs after landing.
- §6 never break an installed app silently: the interface changes are additive and each has a changelog bullet and a guide step (T14); `THEME_SCRIPT`'s change is in `020`'s one hash step.

## Verdict

`031`: Does not land yet: finding 1 (the bar overflows from 768 to about 833 px, a regression from 10 px at one width) and finding 2 (T9 cannot see forced colours lose to high contrast). Findings 3 to 6 are write-ins.

`028f`: Lands. Finding 7 is a write-in.

## Disposition

Waiting on the builder.
