# 029a — The chart's surfaces from roles

- **Status:** built 2026-12-05; waits for its change review and its visual review. A small change: no specification review (constitution §5). Its built change is reviewed by someone who did not write it.
- **Date:** 2026-11-15
- **Author:** the spec author for `029`, for the design lead
- **Kind:** small change. It touches one item, `chart`. It changes no prop, no export, no class an app passes, no token and no dependency. Lane I.
- **Queued:** 0.13.0, before the tag, after `023`'s lane-I work. It may land before or after `029`. It must land before the tag, because `029` decision 8 turns this gap into a regression. If it slips, the 0.13.0 changelog names the gap.
- **Found by:** `029`'s author, confirmed by its re-review, R3 ([`../reviews/029-scoped-schemes-spec-2026-11-15.md`](../reviews/029-scoped-schemes-spec-2026-11-15.md), "Re-review, 2026-11-15"; [`029-scoped-schemes.md`](029-scoped-schemes.md) decision 8).

## The defect

LayerChart paints its halos and its neutral lines from its own variables, `--color-surface-100` and `--color-surface-content`. Kuiper's `chart` sets neither (EXECUTED (029), grep over `src/`). So each one falls back to LayerChart's own default (READ, `node_modules/layerchart/dist/components/`):

- `var(--color-surface-100, light-dark(white, black))`, for the marker strokes (`Marker.svelte`), the label halos (`Labels.base.svelte`) and the axis-label halo;
- `var(--color-surface-content, currentColor)`, in 76 places: legends, labels, the highlight band, grid and brush tints;
- one literal, `--stroke-color: white`, on `.lc-highlight-point` (`Highlight.base.svelte:215`).

Two things follow:

1. **A colour that is not a token reaches the page** (constitution §4.3). White and black, not `card`.
   - In the dark scheme a halo is black on a `#221f19` card.
   - A highlight point is ringed in white in both schemes.
2. **After `029`, a regression in Safari 16.4 to 17.4.** `029` decision 8 stops Vite from lowering `light-dark()`. Today Vite lowers these fallbacks, so they work in those browsers. Afterwards they stay native, and an engine without `light-dark()` drops the declaration, so the halos lose their fill there (INFERRED, from substitution; `029` decision 8).

## The fix

`chart-container.svelte`'s figure sets LayerChart's variables to Kuiper roles, with arbitrary-property classes in the token form. These hold no literal, so the literal lint allows them:

| LayerChart variable | Set to | Why |
|---|---|---|
| `--color-surface-100` | `var(--card)` | A chart's ground. The site's examples sit on cards, and LayerChart's own shadcn mapping uses the card (READ, `layerchart/dist/styles/shadcn-svelte.css`) |
| `--color-surface-200` | `var(--muted)` | The step above it, should a component read it |
| `--color-surface-content` | `var(--card-foreground)` | The ink on that ground |

A `.lc-highlight-point` rule in the same class list sets `--stroke-color: var(--card)`, so the one literal goes too.

- Every value is a role, so it is a pair under `029` and follows a scope. In an engine without `light-dark()`, it takes the theme's own hex fallback.
- A chart placed straight on the page, not on a card, can set `[--color-surface-100:var(--background)]` on the figure. The item's doc comment says so.
- The change is visible in two places. In the dark scheme a halo becomes the dark `card`, where it was black. A highlight point's ring becomes the card, where it was white in both schemes. In light, a halo on a card stays white (`card` is `#ffffff`).
- The changelog bullet says "not an interface change". It names the halo and ring colours.

## The check

**`tests/e2e/chart.spec.ts`, "the chart's surfaces are roles".** It is seen failing first. It runs on the production preview in all three engines (`022`'s projects, or the launchers, as `029` T10 says), with the system light and dark:

1. On the chart page's examples, each `[data-slot="chart"]` computes `--color-surface-100` to the `card` role's resolved colour, and `--color-surface-content` to `card-foreground`'s. *Fails today:* both are empty.
2. The two-series example, hovered so its highlight points render: each `.lc-highlight-point` has `stroke` equal to the `card` role. Each `.lc-marker` and `.lc-labels-text` present has its stroke equal to the `card` role too. *Fails today:* `rgb(255, 255, 255)`, or `rgb(0, 0, 0)` in dark.
3. **The same, with `light-dark(` renamed in the served CSS**, as `029` T12 does. The strokes still equal the `card` role's fallback hex. *Fails today, once `029` has landed:* the strokes are empty.

The change review reads the diff and this test's failing run. Once `029` has landed, the scorecard loop records no movement: this closes a gap rather than earning a criterion.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `022au` and `022aj`, in the same worktree, on `029`'s landed tree. Runs used `E2E_PREBUILT=1` on a port of its own, and a rebuild after each source change.

### What was built

- `chart-container.svelte`'s figure takes one more class string: `[--color-surface-100:var(--card)] [--color-surface-200:var(--muted)] [--color-surface-content:var(--card-foreground)] [&_.lc-highlight-point]:[--stroke-color:var(--card)]`, with a comment. Tailwind's utilities layer comes after layerchart's `components` layer, and the descendant selector outranks its `:where(.lc-highlight-point)`, so the ring rule wins either way.
- The header comment says a chart straight on the page can set `--color-surface-100` to the page's own role in its class. It does not spell the class `[--color-surface-100:var(--background)]` as the fix says: the literal lint reads that text in a comment as the system colour `Background` (and "ring" as a ring utility), so the comment says it in words. The changelog bullet spells the class.

### A departure from the check, stated

**Check 2 reads a probe point, not a drawn one.** No example draws a highlight point: layerchart 2.9's `Highlight` draws points only when its `points` prop is set (READ, `Highlight.base.svelte` line 34, `points = false`), and the examples pass `area` alone. No example draws a `Marker` or `Labels` either. So test 1 lays an SVG `circle` with the class `lc-highlight-point` in each chart's SVG, reads its `--stroke-color` resolved where it is read, and removes it; the same rules reach it that reach a drawn point. The halos and marker strokes are checked through the variables they read, check 1. The change is visible on the page in the axis tick labels' halos, which read `--color-surface-100` (below).

### The check: `tests/e2e/chart.spec.ts`

On the `variants` and `two-series` examples (four charts), in the project's scheme, every engine: (1) each chart's `--color-surface-100`, `-200` and `-content` are set and resolve to `--card`, `--muted` and `--card-foreground`, and a highlight point's ring resolves to `--card`; (2) the same with `light-dark(` renamed in the served CSS, `029` T12's way, after a check that the fallback is in force.

### Seen failing first (EXECUTED)

- **On the base item,** `chromium-light`, `chromium-dark`, `firefox-light`, `webkit-light`: 16 of 16 failed, on "--color-surface-100 is set" (received "").
- **The ring alone** (the variable assertions made soft for one run, not kept), `chromium-light`, `chromium-dark`, `webkit-light`: in the dark scheme it failed, received `#ffffff` against the card's `#221f19`, with and without `light-dark()` (4 of 4). In light it passes on the base, since the light card is `#ffffff`, as the fix says.

### After the fix (EXECUTED)

- `chart.spec.ts`, all six projects: 24 of 24.
- The chart's other checks (`axe`, `primitives`, `frames`, `on-brand`, `theme`, `keyboard`, `forced-colors` and `scoped-schemes`, filtered to the chart), all six projects: 54 of 54. The dry speech run, `chart.sr.ts`, `chromium` and `webkit`: 2 of 2.
- `bun scripts/lint-literals.ts` and `literals.test.ts`: 0 literals in item files, 2 allowances.
- **The look, a visual review is needed.** The item's page at 1440 and 390, light and dark, base (`5d6b335`) against change. Light: each pair differs only in the footer's commit hash. Dark: the axis tick labels' halos, which were black, are the dark card (`#221f19`); about 7,000 px change per shot, all in the tick labels of the four charts. Nothing else moves; the page keeps its height. The shots are in [`../reviews/029a-the-charts-surfaces-from-roles-visual-2026-12-05/`](../reviews/029a-the-charts-surfaces-from-roles-visual-2026-12-05/): `before/`, `after/`, `crops/` (the first chart's ticks at 1440, dark) and `thumbnails/` (`chart-dark.webp`, the one thumbnail that changed when every thumbnail was re-made from the build; every other picture was byte-identical).
- `static/r/` and `static/v0.13.0/r/`: `chart.json` alone changed. `bun run cost --sizes-only`: `chart` JS 137,422 → 137,474 B, CSS 5,359 → 5,444 (brotli 120,337 → 120,368 and 4,434 → 4,474). `bun scripts/site/thumbnails.ts --no-build` re-made `chart-dark.webp`; the manifest was rewritten.
- **The scorecard:** no row moves; this closes a gap, as the check says.

### What the next push run must show

`chart.spec.ts` green in all six projects on Linux, in particular WebKit's T12-style run, the engine the Safari 16.4 to 17.4 fallback stands for.
