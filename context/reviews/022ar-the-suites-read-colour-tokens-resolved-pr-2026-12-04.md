# Review of 022ar — the suites read colour tokens resolved

- **Date:** 2026-12-04
- **Status:** in review. Lands: no High or Medium finding. Seven Low write-ins, none blocking.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** `6e38281` on `f52ac09` (`release/0.13.0`), branch `worktree-agent-a8bbdca6995ffbd41`, with its one-page specification, [`022ar`](../specifications/022ar-the-suites-read-colour-tokens-resolved.md). I also read `029` decision 11 and its scope CSS on branch `worktree-agent-a9d6dbe96b0c31aa9` at `80ab6fc` (`git show`), and every hunk of the diff against the code around it.
- **Re-ran:** in the worktree, macOS, Bun 1.4.4, on the production preview (`E2E_PREBUILT=1`).
  - `bun run check` → 2,443 files, 0 errors, 0 warnings, exit 0.
  - `bun run lint` → clean, exit 0.
  - `bun test ./tests/unit` → 2,050 pass, 0 fail, 72 files, 47.6 s, exit 0. No file hit the 5 s test timeout, so none was re-run at 30 s.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, with its four named skips.
  - **The helper's test, all six projects:** `css-colour.spec.ts` → 66 passed (11 cases × 6), 12.2 s.
  - **Check 2, today's tree:** the 21 touched spec files and `expressive.spec.ts`, `chromium-light` and `chromium-dark` → 1,810 passed, 4 failed, 4 skipped, 7.1 min. The 4 are `code.spec.ts` E6 and E7 in each project (E7 "expected to fail, but passed"), the landing notes' same four. 1,810 is the notes' 1,788 plus the helper's 22.
  - **Check 3, `029`'s tree:** a detached scratch worktree of `80ab6fc`, built once, nothing committed, removed after. The same files (without the helper's test before), `chromium-light` and `chromium-dark`:

    | `029`'s tree | Passed | Failed | Skipped |
    |---|---|---|---|
    | Before | 1,464 | **328** | 4 |
    | After `git apply` of `6e38281` | 1,797 | **17** | 4 |

    Before, by file: `keyboard` 162, `code` 37, `doors` 16, `navigation` 14, `blocks`, `on-brand`, `primitives` and `tokens` 12 each, `frames` 11, `brand` and `chat` 10 each, `compositions`, `expressive`, `nav` and `progress` 4 each, `button-group` and `link` 2 each. That is the notes' 328 exactly. After: `frames` 9 (`chromium-dark` only, each failing in `expectFramed` before any token read: `029`'s item 2), `expressive` criterion 12, 4 (the read-token page prints the pair: `029`'s item 1), and `code` E6 and E7, 4. The two "not a hex colour" errors left, one per project, are both at `expressive.spec.ts:259`, parsing the page's printed text, which the specification leaves to `029` T19. `keyboard`, `code` (bar E6/E7) and `doors` go from 162, 33 and 16 failures to 0.
  - **Probes of the root-hung probe** (EXECUTED, a throwaway spec in `tests/e2e/`, deleted after; Chromium, Firefox and WebKit, light). Each compares `cssColour(el, "--pair")` with the colour `el` itself paints from `var(--pair)`:

    | Case | Chromium | Firefox | WebKit |
    |---|---|---|---|
    | `el`'s own `color-scheme: dark` inside a `color-scheme: light` parent | agree, `#93b0ff` | agree | agree |
    | `el` in an open shadow root whose `:host` is `color-scheme: dark` | agree, `#93b0ff` | agree | agree |
    | `color-scheme` left `normal`, `<meta name="color-scheme" content="dark">` | agree, `#93b0ff` | agree | agree |
    | `--cc: currentColor` on an element painted `#ff0000`, `<html>` `#111111` | **`#111111` vs `#ff0000`** | same | same |
    | an author rule `:root > span { color-scheme: light !important }`, `el` in a dark scope | **`#2d48d4` vs `#93b0ff`** | same | same |
    | forced colours, `el` with `forced-color-adjust: none` in a dark scope | **`#2d48d4` vs `#93b0ff`**; `el`'s computed `color-scheme` reads `light dark` | agree, `#2d48d4` (`normal`) | not emulated |

## Acceptance criteria against evidence

The specification's check, item by item.

1. **The helper's own test, holding on both trees.** Met, EXECUTED: 66 of 66 in six projects here, and 22 of 22 in Chromium on `029`'s tree. Every case the specification lists is present: the pair through a `var()`, the raw text throwing in `hexToRgb`, a scope and a nested scope under either system, locator and handle, a hex lower-cased and lengthened, a `.dark` override, 256 alpha bytes, a frame's own scheme, no mutation of `body`'s subtree, forced colours, and the three throws. Two cases are thinner than their titles: findings 3 and 4.
2. **Today's tree: the touched specs pass before and after, with the same counts.** Met for "after", EXECUTED (1,810 / 4 / 4; the 4 are E6 and E7, which the notes show fail on the unchanged tree). "Before" READ from the notes; I did not rebuild `f52ac09`.
3. **`029`'s tree: the hex-parse failures before, none after; what stays is `029`'s own.** Met, EXECUTED (the table above). Every one of the 17 left was read and is `029`'s or E6/E7.
4. **No expectation changes.** Met, READ: every moved read, below.
5. **No colour-token read is missed.** Met, EXECUTED (grep) and READ: below.
6. **The helper fails loudly on a missing or non-colour token, and `colourToHex` reads the engines' forms.** Met, EXECUTED, with two quiet edges: findings 2 and 5.
7. **The forced-colours limit is stated.** Met, READ and EXECUTED. It is stated accurately for the suites (none reads a token under forced colours). It is understated for the helper: finding 1.
8. **Fits a small change.** Met, READ: 17 files, all under `tests/e2e/` but the specification. No item, token, page, chrome, dependency or lockfile.

### Each moved read, against its assertion (READ)

| File | Before | After | Same element | Same assertion |
|---|---|---|---|---|
| `batch-a.ts` `token()` | `cssVar` on `<html>` | `cssColour(page)` | yes | yes; `rgbToHex(hexToRgb(…))` |
| `blocks` (5), `chat` (5), `nav` (1), `navigation` (16), `primitives` (6), `code` (24) | `cssVar(page, …)` | `cssColour(page, …)` | yes, `<html>` | yes, token for token. `chat` L3's own hex parse and `primitives`' `hexChannels` (which upper-cases) read the long lower-case form unchanged |
| `brand` `varRgb` | text on the element, untrimmed, through `hexToRgb` (which trims) | `cssColour(locator)` | yes | yes |
| `brand` `rootRgb`, `on-brand` `rootColour` | text on `<html>` | `cssColour(page)` | yes | yes; every caller wraps `hexToRgb` |
| `code` `expectHairline` | `--border` on the element, in the sides' evaluate | `cssColour(locator, "--border")` beside it | yes | yes, `holdsColour` |
| `code` `own()` (3) | text on the element | `cssColour(locator)` | yes | yes, `hexToRgb` |
| `compositions` stage card | `--destructive` on the line | `cssColour(lines)` | yes | yes |
| `compositions` `focusProblem` | `--ring` on the ringed element, a probe in `<body>` | `cssColour(ringed)` on a handle, then the same checks in a second evaluate | yes | yes; the probe now takes the ringed element's scheme rather than `<body>`'s, which is the intent |
| `compositions` bar link | `--foreground` on `<html>` | `cssColour(page)` | yes | yes |
| `doors` `cssVarAt` → `colourAt` (4) | text on the first match | `cssColour(first match)` | yes | yes; `canvas.slice(0, 7)` reads the long form |
| `doors` current link, Do/Don't heads | `--foreground` on the element | `cssColour(link)`, `cssColour(h)` | yes | yes |
| `doors` glass text | `--foreground`, `--muted-foreground` on `<html>`, per text | read once on `<html>` | yes | yes; the values did not vary per text |
| `frames` alert, dropdown | `--card`, `--popover` on the frame's `document.documentElement` | `cssColour(doc.locator(":root"))` | yes, the frame's root | yes |
| `keyboard` `expectRingOutline` | `--ring` on the ground, or the page's ring when there is none | the ground returned as a handle, `cssColour(ground)` | yes | yes; "no element drawing the ring" still fails on the same `toEqual` |
| `keyboard` `ring()` | `--ring` on `<html>` | `cssColour(page)` | yes | yes |
| `tokens` (8) | text on `<html>`, inside each evaluate | `cssColour(page)` beside it | yes | yes |

The 012 review's guard, that a `--ring` set on the focused element itself is caught, still holds: `keyboard.spec.ts` "the ring helper" passed on both trees.

### No read missed (EXECUTED grep, READ each hit)

`grep -rn "getPropertyValue(" tests/` leaves 31 hits after the change. Each is in the specification's "left" list, or is a property, not a custom property:

- `tokens.spec.ts` 47–48 and `expressive.spec.ts` 175 (durations, `--press-scale`), `brand.spec.ts` 148 (`--motion-light`), `code.spec.ts` 951 (`--focus-offset` and two sizes), `tokens-files.spec.ts` 133 (`--motion-micro`): not colours.
- `brand.spec.ts` 106–108 and `on-brand.spec.ts` 150: the pointer light's inline style.
- `tokens-files.spec.ts` 107–120: the published file's text. Its `read("#dark", "--background")` → `"#16140f"` sits in the same test as the `<html>` read the specification names; `029` rewrites both.
- `code.spec.ts` 1683: the editor fallback's probe, which sets `var(--…)` and reads `color`.
- The `computed()` and `style()` helpers (`navigation` 51, `chat` 24, `code` 65, `on-brand` 541, `brand` 16, `expressive` 146): no caller passes a `--` name. A grep for `(computed|style)(…, "--…")` and for a variable second argument finds none.
- `bar-glass`, `site.spec.ts` 817, `tokens.spec.ts` 204: properties.

`grep -rn "cssVar" tests/` finds nothing. `tests/sr`, `tests/smoke` and `scripts/` read no token in a browser. `tests/helpers/css-vars.ts` parses source text for `var()` names, not colours. `resolvedColour` (`code.spec.ts` 52) and `doors`' and `bar-glass`' probes already resolve. The specification's list is complete.

## Findings, most severe first

1. **Under forced colours the helper returns a wrong arm silently, rather than an unknowable one** (`tests/e2e/pages.ts:773–786`, `css-colour.spec.ts:152–163`) — Low.
   The specification says a scope's arm is "not knowable" under forced colours. In Chromium it is worse than that. An element with `forced-color-adjust: none` in a dark scope still paints the dark arm, but its computed `color-scheme` reads `light dark`, so the helper returns the light arm.
   Failure: Chromium, forced colours on, `<div style="color-scheme:dark"><p style="forced-color-adjust:none; border:1px solid var(--pair)">` → `cssColour(p, "--pair")` is `#2d48d4`; `p` paints `#93b0ff` (EXECUTED). Firefox agrees with itself. No suite reads a token under forced colours today, so no test is wrong.
   Fix: throw in `probeColour` when `matchMedia("(forced-colors: active)").matches`, naming the limit, and make the helper's forced case assert the throw. Then a later test that reads after `emulateMedia({ forcedColors })` fails loudly. Either way, the helper's WebKit forced case passes without emulation and proves nothing there: tag it with `adaptsIn("webkit", …)` as `progress.spec.ts` does.

2. **The root-hung probe departs from `029` decision 11's element probe in two cases it does not throw on** (`tests/e2e/pages.ts:773–786`) — Low.
   The departure is otherwise sound. The token's text arrives with every `var()` substituted, and the probe copies `el`'s own computed `color-scheme`. So it agrees with what `el` paints when `el`'s scheme differs from its parent's, inside a shadow root, under a `<meta name="color-scheme">`, and in a frame (EXECUTED, all three engines). It disagrees in two cases:
   - A token whose text holds `currentColor` (alone, or in `color-mix()`). `CSS.supports` accepts it, and the probe resolves it against `<html>`'s colour, not `el`'s. EXECUTED: `#111111` returned, `#ff0000` painted.
   - An author `!important` rule on `color` or `color-scheme` that matches a `span` child of `<html>`. EXECUTED: `#2d48d4` returned, `#93b0ff` painted.

   Neither occurs in Kuiper: no token in `src/app.css` on either tree uses `currentColor`, and its only `!important` declarations are reduced motion's (READ).
   Fix: throw when the text matches `/currentcolor/i` ("resolves against the element's colour; read the property instead"). Add one line to the doc comment naming the `!important` case.

3. **The `.dark` case does not test what `029`'s `.dark` does** (`css-colour.spec.ts:27, 89`) — Low.
   The fixture's `.dark` only overrides `--hex`. `029`'s `.dark` sets `color-scheme: dark` and re-declares pairs (`src/app.css:199–210` at `80ab6fc`), and the specification claims the helper reads "a `.dark` subtree".
   Failure: none today. The data-scheme cases exercise the same mechanism, so this is coverage, not a defect.
   Fix: give the fixture's `.dark` `color-scheme: dark`, and assert `cssColour(#legacy, "--pair")` is the dark arm under a light system.

4. **The frame case proves one direction, and on `029` the suite's own frame reads are not yet reached in dark** (`css-colour.spec.ts:114–124`; `frames.spec.ts:127, 149`) — Low.
   The helper's frame case puts a dark frame in a light page only. On `029`'s tree in `chromium-dark`, both moved `frames.spec.ts` reads sit behind `expectFramed`, which fails first (`029`'s item 2). So the frame path is proven light-in-dark only by the light project.
   Fix: loop the frame case over both systems, with the frame's root set to the other one. Note in `029`'s landing that the `frames` reads are first exercised in dark once lane S lands.

5. **`colourToHex` clamps and rounds out-of-range input instead of refusing it** (`tests/e2e/pages.ts:743–761`) — Low.
   It refuses `color(display-p3 …)`, `oklch()`, `hsl()`, `none`, a hex and a fifth component (EXECUTED). But `color(srgb 1.2 -0.1 0.5)` → `#ff0080`, and fractional `rgb(1.5, 2.4, 3.6)` → `#020204`. No engine gives these for a hex or a `light-dark()` of hexes, so nothing reads wrong today. A later wide-gamut token would read as a clamped sRGB hex and pass.
   Fix: throw when a channel falls outside 0–255 (or 0–1 for `srgb`) by more than a rounding margin.

6. **Two counts in the specification and the commit are off by one** (`022ar-the-suites-read-colour-tokens-resolved.md`, the table and fix item 5; commit message) — Low.
   `code.spec.ts` had 24 `cssVar(` calls at `f52ac09`, not 23: line 363 holds two. So there were 58 calls, not 57. Every one was moved (`grep cssVar` finds none).
   Fix: "`code.spec.ts` 24" and "58 calls" in the specification.

7. **Handles are not disposed, and one ternary is redundant** (`keyboard.spec.ts:99–101`, `compositions.spec.ts:570–599`, `pages.ts:803–807`) — Low (polish).
   `read.getProperty("ground")` returns a second handle that `read.dispose()` does not free, and `read.dispose()` is skipped if `cssColour` throws. `focusProblem`'s `ringed` handle is never disposed. Each lives until its page closes, so nothing leaks across tests. `cssColour`'s `"asElement" in where ? where.evaluate(…) : where.evaluate(…)` has two identical arms.
   Fix: dispose in a `finally`. Collapse the ternary to `"goto" in where ? … : where.evaluate(probeColour, name)`, with a cast if the types need one.

**A note for `029`, not this change (INFERRED).** `expectRingOutline`'s `GROUND` list (`keyboard.spec.ts:76`) does not include `[data-scheme]`. A focus stop inside a scope, with no ink, field, glass or surface ground between it and `<html>`, would be held to the page's ring, not the scope's. None does today: `keyboard` passes in full on `029`'s tree. If lane S adds scoped examples with focus stops, `[data-scheme]` belongs in that list.

## Constitution checks

- §4.1 source, not a package: untouched. Test files only; nothing an app installs changes.
- §4.3 tokens are the one source: untouched. No token, colour or size is added. The fixture's colours are test data, not component styles.
- §4.4 accessible and proven: no check is weakened. Every assertion is the same (the table above). The suites now read under `029` the colours a scheme actually paints, so `029` can prove its criterion 19.
- §4.5 and §4.6 pinned and named dependencies: no dependency added; `bun.lock` unchanged.
- §5 small change: fits. One shared harness and the specs' reads; no interface for an app. Its check was seen failing first (READ: the helper's test did not load before the helper existed). On `029`'s tree, check 3's "before" is reproduced here, EXECUTED. Reviewed by one who wrote neither.
- §5 the scorecard: no row moves; the landing notes say so.
- §6: nothing committed but this review; nothing pushed; `029`'s branch left at `80ab6fc`.

## Verdict

Lands: `cssColour` returns the arm the element paints in every case the suites use (system scheme, `data-scheme` scopes and nested scopes, `.dark`, frames). No expectation moved. No read was missed. `029`'s 328 hex-parse failures fall to its own 17. The seven Low findings are write-ins.

## Disposition

<after the author answers>
