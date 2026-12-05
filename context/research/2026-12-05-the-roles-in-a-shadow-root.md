# The roles in a shadow root

- **Status:** complete.
- **Date:** 2026-12-05
- **Author:** a lane-T builder
- **Question:** Since `029`, the shadcn-svelte CLI writes `--<name>: var(--<name>)` into an app's `@theme inline` for every colour of `kuiper-theme`. In a shadow root that loads the app's stylesheet, those lines make every colour invalid. Which change to the theme item stops that, keeps `029`'s pairs and scopes working in a page, and mends an app that already holds the lines?
- **Stands on:** [`022bg`'s change review](../reviews/022bg-the-registry-smoke-tests-theme-allowance-pr-2026-12-05.md), Medium 1 (the reproduction, three engines); [`022bg`](../specifications/022bg-the-registry-smoke-tests-theme-allowance.md), "Why the CLI writes them"; [`029`](../specifications/029-scoped-schemes.md) decisions 1, 2, 3 and 7; roadmap row `029d`.
- **What it decides:** [`029d`](../specifications/029d-the-roles-work-inside-a-shadow-root.md)'s fix.
- **Evidence beside it:** [`2026-12-05-the-roles-in-a-shadow-root/`](2026-12-05-the-roles-in-a-shadow-root/): `probe.ts`, `probe2.ts` and `probe3.ts`, and their output, `probe.txt` and `probe2-3.txt`. Each script ran from `tests/smoke/` (it imports `./process.ts` and `./theme-lines.ts`), and was removed from there after.

## How to read this memo

- **READ:** a file at `e1a86b0` (`release/0.13.0`), or under its `node_modules` as `bun.lock` pins it: shadcn-svelte 1.7.1 (`dist/index.mjs`), Tailwind 4.3.3 (`dist/lib.js`, `theme.css`).
- **EXECUTED:** run here, on macOS 26 (Apple silicon), Bun 1.4.4, Playwright 1.64.1 (Chromium 1248, Firefox 1555, WebKit 2370). Each app is a copy of the `kit3` smoke fixture, installed with its own `bun.lock`. The real CLI added `kuiper-theme` from this tree's `vite dev`, through a proxy that could rewrite the item. Each app was then built with `vite build`, with the install guide's line `css: { lightningcss: { exclude: 1048576 } }` (`029` decision 8), and its `build/` served.
- **INFERRED:** our reasoning.

## 1. What the CLI does with a colour

READ, `dist/index.mjs`:

- `ps()` writes `cssVars.light` into `:root` and `cssVars.dark` into `.dark`. Then `_s()` writes `cssVars.theme` into the first top-level `@theme inline` block. With `overwriteCssVars`, which `add` leaves at its default, `true`, a declaration the block already holds is replaced in place, and a new one is appended.
- Then `vs()` walks every key of every group but `radius`, and takes the first group's value. If `bs()` or `xs()` reads the value as a colour, the line is `--color-<key>: var(--<key>)`. Otherwise it is `--<key>: var(--<key>)`. **It writes the line only if the block holds no declaration of that property.** It never replaces one.
- `xs()` reads a colour only from a value that starts with `hsl`, `rgb`, `#` or `oklch`, or contains `--color-`. `bs()` reads a bare HSL triple. `light-dark(…)` and `var(--syntax-…)` are neither.

So at `e1a86b0` the CLI adds **77** self-referencing lines: every pair (`light-dark(…)`) and the 16 code slots (`var(--syntax-…)`). EXECUTED: the "today" app's `@theme inline` holds 77. `022bg` counted 76; `031a` has since added `sunken`. Three keys are single hexes (`caution-foreground`, `groove-light`, `elevation-shadow`): their line is `--color-…`, which the item already writes, so nothing is added for them.

## 2. What Tailwind does with `initial`

READ, `dist/lib.js`:

- `Theme.add(key, value)`: `value === "initial"` deletes the key (`this.values.delete(key)`). A key ending in `-*` clears a namespace; a plain key removes only itself.
- The pass that reads `@theme` sets a declaration whose value is `initial` to `undefined`, so it is never printed.

So `--accent: initial` in `@theme inline` adds no theme variable, prints nothing, and makes no utility. It removes a theme variable of the same name if an earlier `@theme` block declared one. EXECUTED: none of the theme's 80 colour names (`cssVars.light`, less `radius`) is a variable in Tailwind 4.3.3's `theme.css` (`comm -12` of the two sorted lists is empty).

## 3. The four ways to stop the lines, probed

The CLI skips a line in two cases: it reads the value as a colour, or the block already holds the property. That gives the options.

**A. A value the CLI reads as a colour.** INFERRED, not built. The value must start with `#`, `rgb`, `hsl` or `oklch`, or contain `--color-`. A pair kept whole could be written `rgb(from light-dark(…) r g b)`, relative colour syntax. That changes the value of every colour in every app and on the site, needs browsers newer than the hex fallback serves (`029` decision 6), and adds a feature Lightning CSS may lower. Above all, it does not mend an app that holds the lines: the CLI never deletes or replaces a derived line. Rejected.

**B. The item's `@theme inline` holds `--<name>: initial` for each colour.** The CLI's `_s()` writes it, `vs()` then finds the property and adds nothing, and Tailwind drops it. EXECUTED (`probe.ts`, app "initial"): no self-referencing line; 80 `initial` lines.

**C. An unlayered `:host` block restating each colour.** EXECUTED (`probe.ts`, app "hostBlock": today's install, plus `:host { … }` with `:root`'s 77 pairs and code slots). It mends the shadow root in a plain page and in `data-scheme` parts. It breaks the ink surface: a shadow root inside `.surface-ink` on a dark page paints the light page's ink ground, `rgb(22, 20, 15)`, where the surface around it paints `rgb(34, 31, 25)`, in all three engines. A `:host` declaration stops the roles inheriting from the host's ancestors, so any part of the page that sets a role (the ink surface, a field's reset, an app's own wrapper) stops at the shadow boundary. Rejected.

**D. Something else in `@theme inline` under the same name.** Any value but `initial` is printed in `@layer theme { :root, :host { … } }`, matches `:host` in the shadow root, and stops inheritance as C does. The item's own pair there would also repeat every colour. `initial` is the one value Tailwind drops. So D is B.

## 4. B, in three engines

EXECUTED (`probe.ts`, `probe.txt`). A built page with four hosts, each with a shadow root that loads the page's own stylesheet by `<link>`. Each shadow root holds one element, painted `bg-accent text-code-keyword` (or `bg-background` in the ink surface). Beside each host, in the page, the same classes. The page light, then dark (`data-scheme` and `.dark` on `<html>`). Each shadow element's background and text colour, against its sibling's:

| App | Engines | Page | Plain | In a `data-scheme="dark"` part | In a `data-scheme="light"` part | In `.surface-ink` |
|---|---|---|---|---|---|---|
| today | all three | light, dark | transparent / the inherited text colour | transparent | transparent | transparent |
| initial (B) | all three | light, dark | same as the page | same | same | same |
| upgraded (B over today's) | all three | light, dark | same | same | same | same |
| hostBlock (C) | all three | light | same | same | same | same |
| hostBlock (C) | all three | dark | same | same | same | **light page's ink ground** |

The colours matched were `rgb(233, 229, 219)` and `rgb(44, 40, 33)` for `bg-accent`, light and dark; `rgb(112, 50, 185)` and `rgb(196, 164, 254)` for `text-code-keyword`; and the ink grounds `rgb(22, 20, 15)` (light page) and `rgb(34, 31, 25)` (dark page). Today's shadow elements paint `rgba(0, 0, 0, 0)` and lose the code colour (their text is the inherited `color`, not the keyword's). That reproduces `022bg`'s finding, with the code slot.

The built CSS (EXECUTED): today's holds `--accent:var(--accent)`; B's holds neither that nor any `initial`.

## 5. B: the class list, a second add, and an installed app

EXECUTED (`probe2.ts`, `probe3.ts`, `probe2-3.txt`):

- **No class changes.** Tailwind's own class list (`__unstable__loadDesignSystem().getClassList()`, the app's `@tailwindcss/node` 4.3.3) is 27,785 classes with and without the 80 lines: none gained, none lost. `022bg`'s `classesGained()` returns none.
- **A second add is byte-identical** in a fresh app.
- **An app that holds today's lines is mended by `add kuiper-theme -o`.** `_s()` replaces each self-referencing line with `initial` in place, and appends the three hex roles' lines. After that one add, `:root`, `.dark` and `@theme inline` equal a fresh install's, declaration for declaration, and no self-reference is left. The bytes differ from a fresh install's in order only: the replaced lines keep the CLI's old, reversed order.
- **The next add changes one character** in such an app: the block's last line, `--elevation-shadow: initial`, takes its closing `}` on the same line (a postcss raw). The add after that is byte-identical. Nothing is declared differently.
- **Today's item, added over a fixed app, changes nothing** (identical, no self-reference): `vs()` finds every property. So an app that mixes the two releases' adds stays mended.

## 6. What B does not change

INFERRED, each to be checked by `029d`'s tests:

- **A page:** the 80 lines print nothing, so a page's built CSS is the same as with the self-references removed. That is the state `029`'s tests measured in a document, where the layered self-reference already lost to `:root`. `022bg`'s review measured scopes in a page with the lines in and out (its "The shadow-root edge").
- **This repository's own `src/app.css` and site:** `src/app.css` never held the derived lines. It gains the 80 `initial` lines, which Tailwind drops, so the site's built CSS should be byte-identical.
- **`kuiper.css`** (`021` decision 13): it takes only the token-made values of `@theme inline` (`kuiperCss()`, READ), so it does not change.
- **Not covered:** a part made *inside* a shadow root. The rules that set `color-scheme` are `html[data-scheme=…], html [data-scheme=…]`, and a selector in a shadow root's stylesheet cannot reach `html` across the boundary (READ, the item's `css` keys; INFERRED for the cascade). So a `data-scheme` attribute inside a shadow root should not switch its scheme. Not probed. The roles inside a shadow root follow the page around its host. That is what B gives, and it is the row's ask.

## 7. The answer

| Question | Answer | Strength |
|---|---|---|
| The failure | All 77 derived colours invalid in a shadow root that loads the app's stylesheet; `bg-accent` and `text-code-keyword` lost, three engines, light and dark | EXECUTED |
| The fix | B: the item's `cssVars.theme` holds `<name>: initial` for every key of `cssVars.light` but `radius` | EXECUTED |
| In a page and in its parts | Unchanged | EXECUTED (shadow vs page sibling); INFERRED (page alone) |
| An installed app | Mended by `add kuiper-theme -o`; equal to a fresh install by declaration | EXECUTED |
| Classes | None gained or lost | EXECUTED |
| C, a `:host` block | Mends a plain shadow root; breaks the ink surface across the boundary | EXECUTED |
| A, a colour-shaped value | Leaves installed lines in place; changes every value | READ, INFERRED |
