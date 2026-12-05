# Benchmark scorecard: Pluto against seven reference systems

- **Status:** an instrument. Re-scored after every specification lands. The scores and the gap table are replaced in place; every past run stays in the run log (§8). Like a placeholder memo, it is completed in place; it commits us to nothing.
- **Date:** 2026-11-15 (first run).
- **Author:** a researcher, at the owner's request that outcomes be "constantly" assessed against the prior art.
- **Question:** On fourteen dimensions a reader or a builder notices, where does Pluto stand against Carbon, Material 3, Spectrum 2, Atlassian, Primer, Radix Themes and GOV.UK, and what would move each score one step?
- **What would answer it:** a fixed rubric; four scripts that measure what can be measured (`scripts/bench/`); a checklist for the rest, each mark with its evidence.
- **What it blocks:** nothing. It feeds the roadmap (§6).

## In short

Kuiper 0.13 as built at `031a`'s branch, on `release/0.13.0` at `ab13ff4` (re-scored after `020`, `027a`, `026`, `021`, `022`, `024`, `025`, `024b`, `024d`, `023`, `027b`, `028`, `029` and `031a`; `029` moved row 4, `021` moved row 5, `025` added row 15, `023` moved row 2 and `027b` moved row 1; `028` met row 3's criterion (e), which holds the row at 1 until (h) is recorded; the first run was Pluto 0.12 at `ea1f9bd`, in the run log). Each score is 0 to 4 (§2).

| # | Dimension | Pluto | Carbon | Material 3 | Spectrum 2 | Atlassian | Primer | Radix Themes | GOV.UK |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Component breadth | **4** | 3 | 2 | **4** | 3 | 3 | 2 | 1 |
| 2 | Guidance depth | **3** | **3** | **3** | **3** | 2 | **3** | 0 | 1 |
| 3 | Accessibility evidence | 1 | **3** | 1 | 0 | 0 | 2 | 0 | 2 |
| 4 | Theming | 3 | 3 | **4** | 2 | 2 | **4** | **4** | 0 |
| 5 | Tokens | **4** | 3 | 1 | 2 | 3 | **4** | 1 | 1 |
| 6 | Navigation and search | **4** | 2 | 3 | 3 | 3 | 3 | 2 | 3 |
| 7 | The part first | 2 | 1 | **4** | 3 | 2 | 2 | **4** | **4** |
| 8 | Page weight and paint | **4** | 0 | 0 | 2 | 2 | 1 | 2 | **4** |
| 9 | Code examples | **3** | **3** | 0 | **3** | **3** | **3** | **3** | 2 |
| 10 | Install and adoption | 3 | **4** | **4** | 3 | **4** | **4** | 3 | **4** |
| 11 | Change communication | **3** | **3** | 1 | 1 | 2 | **3** | 2 | **3** |
| 12 | Design tooling | 0 | 2 | 2 | 2 | 2 | **4** | 1 | 1 |
| 13 | Reach | 1 | **3** | **3** | **3** | 0 | 1 | 0 | 2 |
| 14 | Governance | 3 | **4** | 0 | 1 | 2 | **4** | 1 | 3 |
| | **Total, of 56** | **38** | 37 | 28 | 32 | 30 | 41 | 25 | 31 |
| 15 | Component cost (not in the total) | **2** | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Bold marks the best score in a row. The total is a summary, not a target: the rows weigh differently for Pluto's apps. Row 15 joined with `025` and stays out of the headline total, so every run compares with the first; the run log gives the total of 60 beside it.

**The look rows, 16–23** (the owner, 2026-11-17). Eight rows measure how the site looks: fit and finish, alignment, type, composition, figures, owned pictures, visual appeal, and recognisable without the logo. They join the headline total, which becomes 88. The run log keeps the total of 56 beside it. Their definitions, anchors and provisional scores are in [the visual-identity synthesis](2026-11-17-visual-identity-synthesis.md) §2. Provisionally Kuiper scores 5 of 32, Carbon 28. The proposed spec P0 writes them into §2 here and scores them by script and by blind panel. Until it lands, the table above does not carry them.

**The biggest gaps** (Pluto against the best reference, §5). Tokens, the second, closed with `021`: DTCG 2025.10 with every role's job in the source, a removed-names record checked against every release, and two targets, CSS variables and DTCG JSON (4, tying Primer).

1. **Design tooling, 0 against 4 (Primer).** No design-tool library, no tokens as design variables, no designer path.
2. ~~Tokens, 1 against 4 (Primer).~~ Closed by `021`: 4 against 4.
3. **Accessibility evidence, 1 against 3 (Carbon).** axe in both themes, measured contrast, and since `028` forced-colours rules over the interactive items with a rendered check per item, but no per-component status, no high-contrast scheme, no keyboard table, no screen-reader record.
4. **Theming, 2 against 4 (Material, Primer, Radix).** Light and dark and the expressive mode, but a light island cannot sit in a dark page, and there is no contrast scheme.
5. **The part first, 2 against 4 (Material, Radix, GOV.UK).** The first frame starts at y = 419, but the part's own pixels start at y = 572 at 1440 and y = 661 at 390. The frame's header takes 150 px.

One more row sits two steps behind: reach (1 against 3). Governance is one step behind (3 against 4) since `020`, and change communication ties the best (3) since `020`'s upgrade guide. **Pluto leads** on navigation and search (the 018 work: tree, phone tree, grouped and highlighted search, aliases, previous and next) and ties GOV.UK on page weight: 374 kB and a 0.9 s paint on Button, against 1.9 to 6.0 MB for five of the seven.

## How to read this

- **EXECUTED:** run by a script here, on 2026-11-15, macOS (Darwin 25.5.0, arm64), Bun 1.4.4, the repository's Playwright 1.64.1 Chromium. Numbers come from the JSON the scripts print.
- **READ:** a source says so. The 2026-11-15 memos are cited by short name: *product*, *developer*, *enterprise* (the three site teardowns), *Carbon*, *Material*, *Spectrum*, *Primer*, *Radix*, *GOV.UK* (`2026-11-15-prior-art-*.md`), *scoped* (`2026-11-15-scoped-schemes-and-contrast.md`), *synthesis* (`2026-11-15-site-polish-synthesis.md`). Clones are under `context/prior_art/`, at the commits in its README.
- **INFERRED:** our reasoning.
- **A criterion we could not verify counts as absent,** and is marked `?` in §4. So a reference's score is a floor. This matters most for Atlassian and Spectrum, whose sites publish little accessibility evidence and whose code is not cloned here.

**What "Pluto 0.12" means here.** (0.12.0 was never released; the tree's `package.json` read 0.12.0.) Source facts are read at `ea1f9bd` with `git show`. The site was measured as built in `build/` at 2026-11-15 13:53 local, served gzipped by `scripts/bench/serve.ts`. That build holds the working tree, including uncommitted `019` work on the error-summary page and the app shell. No row's score depends on that difference (INFERRED: the Button and Dialog pages, the twins' structure and every count below are the same at `ea1f9bd`).

**Terms.** A *specimen* is the component drawn on the page, live or as a picture. The *stage* is the part of Pluto's frame the specimen renders in. A *twin* is a page's Markdown copy at `index.md`. *Transfer* is the encoded bytes the page fetched.

## 1. Method

**What is compared.** Each system's own documentation site and its public source, as a reader or a builder meets them. For Material 3 that is m3.material.io, not the per-platform docs it links to; this costs it on code examples (row 9).

**Two components.** Button, which every system has, and one overlay: Dialog (Carbon's Modal, Atlassian's Modal dialog, Spectrum's Standard dialog; GOV.UK has none, so its Error summary). Rows 2, 7 and 8 read these pages.

**Three kinds of row.**

- **Scripted** (rows 1, 2, 7, 8): a script prints a number; the anchor turns it into a score. Rows 2 and 6 also take a check by eye of a surprising mark.
- **Checklist** (rows 3–6 and 9–14): fixed criteria, each present or absent, with the evidence cited. Pluto's marks come mostly from `scripts/bench/pluto.ts`.
- Every criterion and anchor is in §2, so a second scorer reaches the same score.

**The loading profile** (rows 7 and 8). Chromium at 1440 × 900, a cold cache, 1.6 Mbps down, 750 kbps up, 150 ms round trip, the CPU slowed 4×: the perf suite's profile (`015` decision 23; `tests/e2e/perf.spec.ts`). Three runs, the median kept. Transfer counts every response, all frames, until the network has been quiet for 1.5 s. Positions are read on a second, unthrottled load, at 1440 × 900 and at 390 × 844 with touch. Cookie banners are hidden, never accepted, as the teardowns did.

## 2. The rubric

Each score is 0 to 4. A checklist row counts its criteria and maps the count to a score as its row says.

**1. Component breadth.** How many of 40 parts most systems name the system documents. The 40 and the slugs that count as each are `REFERENCE_PARTS` in `scripts/bench/targets.ts` (accordion, alert, avatar, badge, breadcrumbs, button, button group, card, checkbox, combobox, date picker, dialog, drawer, menu, empty state, file upload, form field, link, list, spinner, progress, side navigation, pagination, popover, radio, search, segmented control, select, separator, skeleton, slider, number input, switch, table, tabs, text input, textarea, toast, tooltip, tag). *Script:* `breadth.ts`. *Anchors:* 0 under 12; 1 12–19; 2 20–26; 3 27–33; 4 34 or more.

**2. Guidance depth.** Ten elements, marked on Button and on the overlay across every tab: usage (when to use); do and don't; anatomy; keyboard (a heading or table of keys, not an example named "Keyboard"); content (writing rules); accessibility; props described (a props table whose description column is at least 80% full); states; changes (a changelog tab or an "updated" fact); evidence (research, known issues, or a statement of what is not checked). *Script:* `depth.ts`. *Anchors,* on the mean count of the two pages: 0 under 2; 1 under 4; 2 under 6; 3 under 8; 4 at 8 or more.

**3. Accessibility evidence,** published or in public source. (a) An automated scan of every component in every scheme it ships. (b) Open and interactive states scanned too. (c) Keyboard behaviour per component as keys and actions. (d) A per-component status, generated from tests or reviews. (e) Forced-colours rules across the interactive components. (f) A high- or increased-contrast scheme. (g) Colour pairs' contrast computed and tested. (h) Screen-reader testing recorded. *Anchors:* 0–1 → 0; 2–3 → 1; 4–5 → 2; 6–7 → 3; 8 → 4.

**4. Theming.** (a) Light and dark. (b) Any subtree takes either scheme, both directions. (c) A contrast scheme. (d) A density or scale setting. (e) A second axis beyond the scheme: brand themes, accents, a mode. *Anchors:* the count, with 4 or 5 → 4.

**5. Tokens.** (a) One source generates every output. (b) Each semantic token's job is written down. (c) That description lives in the token source. (d) DTCG format, or a DTCG export. (e) Contrast pairs encoded and tested. (f) Lifecycle recorded: introduced, renamed, deprecated, removed. (g) Published to more than one target (CSS, JS or JSON, a design tool). *Anchors:* 0–1 → 0; 2–3 → 1; 4 → 2; 5–6 → 3; 7 → 4.

**6. Navigation and search.** (a) A left tree of the section on leaf pages (`site.ts` counts its links). (b) The phone menu holds that tree. (c) Search over components and foundations. (d) Results grouped, matches highlighted. (e) Search finds sections in pages, or other names (aliases). (f) Previous and next, or breadcrumbs, on leaf pages. *Anchors:* 0–1 → 0; 2 → 1; 3 → 2; 4–5 → 3; 6 → 4.

**7. The part first.** Where the first specimen's pixels start on the Button page, in page pixels from the top: S at 1440 × 900, P at 390 × 844. A picture counts, where a site has no live example. *Script:* `site.ts` (`exampleAt1440`, `exampleAt390`). *Anchors:* 4: S ≤ 350 and P ≤ 500. 3: S ≤ 500 and P ≤ 844 (inside the phone's first screen). 2: S ≤ 900 (inside the desktop's first screen). 1: S ≤ 1,350. 0: later, or none.

**8. Page weight and paint.** The Button page under the profile (§1). Transfer: 4 ≤ 500 kB; 3 ≤ 1,000; 2 ≤ 2,000; 1 ≤ 4,000; else 0. Largest contentful paint (LCP): 4 ≤ 1.5 s; 3 ≤ 2.5; 2 ≤ 4; 1 ≤ 8; else 0. *Score:* the mean of the two, rounded down. *Script:* `site.ts`.

**9. Code examples.** (a) Live examples on component pages. (b) The code shown is the code run. (c) A copy button. (d) Editable in place, or opens in a sandbox or playground. (e) Props set by controls. (f) Each example viewable in every scheme, in place. *Anchors:* 0 → 0; 1–2 → 1; 3 → 2; 4–5 → 3; 6 → 4.

**10. Install and adoption.** (a) An install command on each component page, or one documented package install. (b) A developer getting-started path. (c) Exact versions reproducible. (d) Dependencies resolved for you. (e) A starter, template or framework guide. (f) A designer path: a kit, a design start page, a prototyping tool. *Anchors:* 0–1 → 0; 2 → 1; 3 → 2; 4–5 → 3; 6 → 4.

**11. Change communication.** (a) Dated release notes. (b) Breaking changes marked, with what to do. (c) A change history or "updated in" fact on each component page. (d) Migration or upgrade guides. (e) Generated notes or a feed: changesets, a token diff, RSS. (f) A public roadmap or "upcoming" list. *Anchors:* 0–1 → 0; 2 → 1; 3 → 2; 4–5 → 3; 6 → 4.

**12. Design tooling.** (a) An official design-tool library of the components. (b) Tokens published as design-tool variables. (c) A stated process that keeps library and code in step. (d) Designer tools: plugins, a theme builder, AI or MCP access. *Anchors:* the count. With no (a), a community kit or a prototyping kit scores 1.

**13. Reach.** (a) More than one framework or platform. (b) Right-to-left layout supported in the styles. (c) Internationalisation: guidance, or built-in strings an app can translate. (d) A published browser and assistive-technology support statement. *Anchors:* the count.

**14. Governance.** (a) A written process for proposing and accepting changes. (b) A lifecycle status shown per component. (c) A deprecation path that names the replacement. (d) A written rule for what is a breaking change. (e) Public decision records. (f) A feedback channel on every page. *Anchors:* 0–1 → 0; 2 → 1; 3 → 2; 4–5 → 3; 6 → 4.

**15. Component cost** (since `025`; outside the headline total). (a) Per-item size published: the documentation site shows, for the current release, a size figure for each component (or each entry point), on its page or on one size page. (b) Size budgets enforced: a per-component limit fails a build, a required check or a release when exceeded; a report without a limit, or an alert that does not fail, is not a budget. (c) Runtime cost published: the site shows a per-component runtime figure (render, hydration or interaction time) produced by a script, for the current release. (d) Large-data cases: at least one component is measured by script with 1,000 or more rows, options or items, and that figure is published on the site or held by a budget. *Anchors:* the count. The rubric and the references' scores are *cost* §7 and §9.5 (`2026-11-15-component-cost.md`).

## 3. Scores

The table is in "In short". Pluto's raw numbers for this run (EXECUTED, `pluto.ts --rev ea1f9bd`):

- **Registry:** 75 items: 57 ui, 8 blocks, 4 lib, 3 fonts, 2 hooks, 1 theme. 8 versioned registries under `static/`.
- **Tokens:** 48 primitives; 2 schemes of 61 roles; 61 of 61 roles have words in `src/lib/site/foundations/words.ts`; 0 `$value`, 0 `$type`, 0 descriptions in the token file; 129 contrast rows in `contrast`.
- **Theme:** 0 `light-dark()`, 0 `prefers-contrast`, 0 `.light` reset; `surface-ink` gives a dark island; 1 `forced-colors` rule in `src/app.css`, 0 in item files.
- **Tests:** 25 e2e specs, among them `axe`, `keyboard` and `forced-colors` (the last for the site's nav only, `018`); light and dark Chromium projects; no screen-reader tooling at `ea1f9bd`.
- **Twins (75 component pages):** usage 100%; do and don't 100%; anatomy 0%; a keyboard table 0%; content rules 0%; an "Updated" fact 100%; median 3 accessibility bullets; median 2 examples; median 610 words of prose; 25% of 1,062 prop rows described.
- **Change:** 11 releases in `CHANGELOG.md`, 26 marks of "interface change", 0 migration pages, no feed.
- **Reach:** Svelte only; item files hold 21 physical-side classes (`ml-`, `pr-`, `left-` …) and 53 logical ones (`ms-`, `pe-`, `start-` …); 0 RTL tests; 2 `Intl` uses.
- **Governance:** 18 specifications, 36 reviews, 73 owner decisions; 0 deprecated items; no CONTRIBUTING file; a "Suggest a change on GitHub" link in every page's footer.

## 4. Evidence

`✓` present, `–` absent, `?` not verified (counts as absent).

### Row 1. Component breadth (EXECUTED, `breadth.ts`)

| | Documented | Of 40 | Score | Missing |
|---|---|---|---|---|
| Pluto | 72 (ui and blocks) | 35 | 4 | combobox, date picker, file upload, slider, number input |
| Carbon | 42 | 33 | 3 | avatar, badge, combobox, empty state, separator, skeleton, textarea (some live inside other pages) |
| Material 3 | 37 | 24 | 2 | accordion, alert, avatar, breadcrumbs, combobox, empty state, file upload, form field, link, pagination, popover, select, skeleton, number input, table, textarea |
| Spectrum 2 | 68 | 37 | 4 | drawer, pagination, skeleton |
| Atlassian | 55 | 31 | 3 | accordion, button group, combobox, file upload, list, search, segmented control, separator, number input |
| Primer | 62 | 32 | 3 | date picker, drawer, file upload, search, separator, slider, number input, toast |
| Radix Themes | 56 | 25 | 2 | accordion, breadcrumbs, button group, combobox, date picker, drawer, empty state, file upload, form field, side nav, pagination, search, number input, toast, tag |
| GOV.UK | 37 | 17 | 1 | 23, by design: no dialog, menu, popover, tooltip, switch … |

Pluto's 72 include 9 compositions and 8 blocks, which match none of the 40. After `027a` (`9395b46`): `link` and `button-group` each add a part; `progress` matches "progress / meter", which `meter` already held. After `026` (merged at `445d663`): `toast` matches "toast / snackbar". After `027b` (`7575cd0`): `pagination`, `search-field` and `tag` each add a part, 35 of 40, so the score is 4 (34 or more), tying Spectrum 2. GOV.UK's 30 patterns are not counted (READ, *GOV.UK* §3).

### Row 2. Guidance depth (EXECUTED, `depth.ts`)

| | Button, of 10 | Overlay, of 10 | Words (Button + overlay) | Score |
|---|---|---|---|---|
| Pluto | 6 | 6 | 895 + 1,143 | 3 |
| Carbon | 8 | 7 | 11,036 + 6,039 | 3 |
| Material 3 | 6 | 6 | 3,189 + 2,895 | 3 |
| Spectrum 2 | 7 | 5 | 2,148 + 1,013 | 3 |
| Atlassian | 6 | 5 | 16,893 + 23,505 | 2 |
| Primer | 7 | 6 | 2,693 + 3,596 | 3 |
| Radix Themes | 0 | 0 | 764 + 645 | 0 |
| GOV.UK | 4 | 3 | 1,855 + 1,417 | 1 |

- **Pluto has:** usage, do and don't, accessibility, described props (every row since `023`), changes (the "Updated" fact), evidence ("Firefox, Safari and screen readers are not checked yet"). **It lacks:** anatomy, a keyboard table, content rules, states.
- **Corrected by eye:** Radix's Dialog "content" mark is its `Dialog.Content` API heading, not writing guidance; removed (0 for that page).
- **The check rewards structure, not reasoning.** GOV.UK's reasons, research and real example content (READ, *GOV.UK* §1) score low here. Its words-per-page are still twice Pluto's.

### Row 3. Accessibility evidence

| | a scan | b states | c keys | d status | e forced | f contrast scheme | g pairs tested | h screen reader | Count | Score |
|---|---|---|---|---|---|---|---|---|---|---|
| Pluto | ✓ | – | – | – | – | – | ✓ | – | 2 | 1 |
| Carbon | ✓ | ✓ | ✓ | ✓ | ✓ | – | – | ✓ | 6 | 3 |
| Material 3 | – | – | ✓ | – | ✓ | ✓ | ? | – | 3 | 1 |
| Spectrum 2 | ? | ? | ✓ | – | ? | – | – | ? | 1 | 0 |
| Atlassian | ? | ? | – | – | ? | – | ? | ? | 0 | 0 |
| Primer | ? | ? | ✓ | ✓ | ? | ✓ | ✓ | ✓ | 5 | 2 |
| Radix Themes | – | – | – | – | – | – | – | – | 0 | 0 |
| GOV.UK | ✓ | ✓ | – | – | ✓ | – | ? | ✓ | 4 | 2 |

- **Pluto.** (a) axe on every site page at 360, 768 and 1280, in both themes (READ, `tests/e2e/axe.spec.ts`; `playwright.config.ts`). (b) Only 5 items' example views in the other theme and a few overlays open; no hover, pressed, disabled or invalid state is driven (READ, *synthesis* §3.4). (c) Accessibility notes are prose bullets, median 3 (EXECUTED). (e) One `forced-colors` rule, for glass; `forced-colors.spec.ts` checks the site's nav only (EXECUTED, at `ea1f9bd`). Since `028`: `forced-colors:` rules in 27 items, 161 classes (`kuiper.ts`: `forcedColorsRulesItems` 3 → 161), and a rendered check per item over 54 items in Chromium and Firefox, computed in WebKit (EXECUTED, `028`'s Landing notes): (e) is met. (g) 129 contrast rows, recomputed by `tests/unit/contrast.test.ts` (READ). (h) None at `ea1f9bd`; a VoiceOver script exists in the working tree for `019` (EXECUTED, `scripts/a11y/`, untracked).
- **Carbon.** (a, b) IBM Equal Access checks in 42 test files, tagged default, advanced states and keyboard (EXECUTED grep; READ, *Carbon* §3.3). (c) Keyboard sections (EXECUTED, `depth.ts`). (d) A generated "Accessibility status" page, tested or partial or not tested (EXECUTED, fetched). (e) The `high-contrast-mode` mixin in 30 of 91 component style folders (EXECUTED grep). (h) Manual JAWS, VoiceOver and NVDA in the definition of done (READ, *Carbon* §2.1). (g) Contrast is prose (READ, *Carbon* §1.1).
- **Material 3.** (c) Keyboard sections (EXECUTED). (e) `forced-colors` in 17 of 33 Material Web folders (EXECUTED grep). (f) Medium- and high-contrast schemes (READ, *Material* §2). (a) No axe in the Material Web clone (EXECUTED grep). (g) Contrast comes from a generator, not a test (READ, *scoped* §2).
- **Spectrum 2.** (c) Keyboard sections on Button (EXECUTED). (f) The `high` contrast mode is declared and used by no token (EXECUTED in *Spectrum* §1). The rest is not on its pages (EXECUTED: no "high contrast", "forced colours" or screen-reader names on the Button and Dialog pages) and its component code is not cloned.
- **Atlassian.** No keyboard section found (EXECUTED); its colour page says two themes, light and dark (EXECUTED, fetched); no named screen readers or contrast modes on its usage or accessibility pages (EXECUTED). Code not cloned.
- **Primer.** (c) Keyboard section on Button (EXECUTED). (d) A status page with an accessibility review per component (READ, *Primer* §4). (f) High-contrast themes; (g) contrast CI, 7:1 in high contrast (READ, *Primer* §2). (h) "How to test" with screen-reader steps on each Accessibility tab (READ, *product* §3).
- **Radix Themes.** No axe, `forced-colors` or contrast check in the clone (EXECUTED grep; *Radix* §1); no accessibility section on its pages (EXECUTED).
- **GOV.UK.** (a, b) axe over every example of every component, 436 hidden test-only examples (READ, *GOV.UK* §2). (e) `forced-colors` in 8 of 43 components, the controls among them (EXECUTED grep). (h) AT findings recorded, if scattered (READ, *GOV.UK* §2).

### Row 4. Theming

| | a light, dark | b any subtree | c contrast scheme | d density | e second axis | Score |
|---|---|---|---|---|---|---|
| Pluto | ✓ | ✓ | – | – | ✓ | 3 |
| Carbon | ✓ | ✓ | – | ? | ✓ | 3 |
| Material 3 | ✓ | ✓ | ✓ | ✓ | ✓ | 4 |
| Spectrum 2 | ✓ | ? | – | ✓ | – | 2 |
| Atlassian | ✓ | ? | – | ? | ✓ | 2 |
| Primer | ✓ | ✓ | ✓ | – | ✓ | 4 |
| Radix Themes | ✓ | ✓ | – | ✓ | ✓ | 4 |
| GOV.UK | – | – | – | – | – | 0 |

- **Pluto.** (b) Since `029`: `data-scheme="light"` or `"dark"` on any element, nested to any depth, both ways; every colour a `light-dark()` pair, no `dark:` in any item (EXECUTED, `kuiper.ts`: `lightDarkFn` 169, `dataScheme` 15; `029`'s T10 to T14 in three engines on a production build). Before, a dark island (`class="dark surface-ink"`) but no light island, and the `dark:` variant leaked into a light subtree (READ, *scoped* §1). (e) The expressive mode (READ, `tokens/pluto.tokens.json`).
- **Carbon:** four themes, zones on any element (READ, *Carbon* §1.1). **Material:** tokens settable on any selector, `light-dark()` in labs, contrast schemes, density guidance (READ, *Material* §2, *scoped* §2; EXECUTED, `/foundations/layout/grids-spacing/density` in its sitemap), dynamic colour. **Spectrum:** light, dark, wireframe; desktop and mobile scale (READ, *Spectrum* §1). **Atlassian:** the root carries `data-theme="dark:dark light:light motion:motion shape:shape spacing:spacing typography:typography"` (EXECUTED). **Primer:** 14 themes, attributes on any element (READ, *Primer* §1, *scoped* §2). **Radix:** `.light` and `.dark` on any Theme, scaling, 25 accents (READ, *Radix* §2). **GOV.UK:** one scheme (READ, *product* §1).

### Row 5. Tokens

| | a one source | b jobs written | c in the source | d DTCG | e pairs tested | f lifecycle | g targets | Count | Score |
|---|---|---|---|---|---|---|---|---|---|
| Pluto | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 7 | 4 |
| Carbon | ✓ | ✓ | ✓ | ✓ | – | ✓ | ✓ | 6 | 3 |
| Material 3 | ✓ | ✓ | ? | – | ? | – | ✓ | 3 | 1 |
| Spectrum 2 | ✓ | – | – | ✓ | – | ✓ | ✓ | 4 | 2 |
| Atlassian | ✓ | ✓ | ✓ | ? | ? | ✓ | ✓ | 5 | 3 |
| Primer | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 7 | 4 |
| Radix Themes | ✓ | ✓ | – | – | – | – | ✓ | 3 | 1 |
| GOV.UK | ✓ | ✓ | – | – | – | ✓ | – | 3 | 1 |

- **Pluto** (since `021`, `b37dcf4`): DTCG 2025.10, a resolver over a base file and one file per scheme, valid against the published schemas (Ajv 8.17.1) and read by Terrazzo 2.10.0 (`tz check`, no errors); 61 of 61 roles and 16 of 16 code slots described in the source (c); `tokens/kuiper.removed.json` lists the 24 removed names and a test checks it against every release under `static/` (f), with `since` on every token; published as `kuiper.css` and as DTCG JSON, the source and each scheme flattened, at `/r/tokens/` (g); 129 pairs tested (EXECUTED, `kuiper.ts`, the unit suite). Before `021`: one file, bespoke shape; words in the site; no rename record; CSS only.
- **Carbon:** DTCG 2025.10 with a resolver; a test fails a token without a description; deprecation in the description (READ, *Carbon* §1.1). **Spectrum:** UUIDs, lifecycle, semantic diff, DTCG and Figma exporters; 106 of 2,523 rows described (READ and EXECUTED, *Spectrum* §1, §3). **Atlassian:** every token listed with its job and "Introduced v …" (EXECUTED, `/components/tokens/all-tokens`). **Primer:** DTCG JSON5, `$description` and LLM rules, `removed.json`, contrast CI, Figma variables (READ, *Primer* §1, §4). **Radix:** twelve-step scales with step jobs, no contrast test (READ, *Radix* §1). **GOV.UK:** Sass settings, named colour uses, deprecation warnings (READ, *GOV.UK* §5).

### Row 6. Navigation and search

| | a tree (links) | b phone tree | c search | d grouped, highlighted | e sections or aliases | f prev/next or crumbs | Score |
|---|---|---|---|---|---|---|---|
| Pluto | ✓ (76) | ✓ | ✓ | ✓ | ✓ aliases | ✓ both | 4 |
| Carbon | ✓ (134) | ✓ | ✓ | ? | ? | ? | 2 |
| Material 3 | – (8, a rail) | ✓ | ✓ | ✓ | ? | ✓ | 3 |
| Spectrum 2 | ✓ (137) | ✓ | ✓ | ? | ? | ✓ | 3 |
| Atlassian | ✓ (106) | ✓ | ✓ | ✓ | ? | ? | 3 |
| Primer | ✓ (177) | ✓ | ✓ | ✓ | ? | ? | 3 |
| Radix Themes | ✓ (70) | ? | ✓ | ? | ✓ sections | ? | 2 |
| GOV.UK | ✓ (39) | ✓ | ✓ | – | ✓ aliases | ? | 3 |

Link counts EXECUTED (`site.ts`, `leftNavLinks`). Pluto's tree, phone tree (`all-pages.svelte`), grouped search with `<mark>` and aliases, breadcrumb and `prev-next.svelte` are READ at `ea1f9bd`. The others are READ from *enterprise* §3, *developer* §6 and *product* §3–5.

### Row 7. The part first (EXECUTED, `site.ts`)

| | h1 at 1440 | Specimen S at 1440 | Specimen P at 390 | Score |
|---|---|---|---|---|
| Pluto | 132 | 572 (frame card at 419) | 661 | 2 |
| Carbon | 136 | 1,052 | 968 | 1 |
| Material 3 | 179 | ≈ 8, a picture (no live example) | ≈ 289, a picture | 4 |
| Spectrum 2 | 198 | 466 | 562 | 3 |
| Atlassian | 171 | 591 | 648 | 2 |
| Primer | 161 | 679 | 1,007 | 2 |
| Radix Themes | 128 | 290 | 384 | 4 |
| GOV.UK | 191 | 333 | 437 | 4 |

Material's specimen is read from the screenshot, since no live example exists to select (READ, the run's `material-1440.png`, `material-390.png`). Pluto's frame card starts at 419, meeting `018`'s target (above 450); the stage, where the part is drawn, starts 153 px lower, under the frame's title, its description and the Light | Dark switch.

### Row 8. Page weight and paint (EXECUTED, `site.ts`, 3 runs, medians)

| | Transfer, kB (main frame) | Requests | LCP, ms | CLS | Score |
|---|---|---|---|---|---|
| Pluto | 374 (374) | 87 | 912 | 0 | 4 |
| Carbon | 5,958 (2,511) | 344 | 22,120 | 0 | 0 |
| Material 3 | 3,375 (3,289) | 38 | 9,324 | 0.009 | 0 |
| Spectrum 2 | 1,859 (476) | 245 | 1,860 | 0.015 | 2 |
| Atlassian | 4,030 (4,030) | 33 | 836 | 0.005 | 2 |
| Primer | 3,146 (3,146) | 164 | 5,912 | 0.001 | 1 |
| Radix Themes | 1,930 (1,930) | 263 | 1,924 | 0 | 2 |
| GOV.UK | 479 (161) | 34 | 684 | 0.01 | 4 |

Runs varied by under 1% in transfer and under 10% in LCP. Pluto is served from this machine, the others over the internet, both under the same throttle; treat LCP as ± 20%. Atlassian sits 30 kB over the 4,000 kB band.

### Row 9. Code examples

| | a live | b code = run | c copy | d sandbox or edit | e controls | f every scheme | Score |
|---|---|---|---|---|---|---|---|
| Pluto | ✓ | ✓ | ✓ | – | – | ✓ | 3 |
| Carbon | ✓ | – | ? | ✓ | ✓ | ✓ | 3 |
| Material 3 | – | – | – | – | – | – | 0 |
| Spectrum 2 | ✓ | ✓ | ✓ | – | ✓ | – | 3 |
| Atlassian | ✓ | ✓ | ✓ | ✓ | – | – | 3 |
| Primer | ✓ | ✓ | ✓ | ✓ | – | – | 3 |
| Radix Themes | ✓ | ✓ | ✓ | ✓ | – | – | 3 |
| GOV.UK | ✓ | ✓ | ✓ | – | – | – | 2 |

READ: *enterprise* §3–4, *developer* §4–5, *product* §3–5, *Carbon* §3.2. Material 3's component pages hold no code (EXECUTED in *enterprise* §3.2); its code lives in per-platform docs. Atlassian's canvas stays light in the dark site (READ, *enterprise* §3.4). Radix's "View in Playground" seen on its page (EXECUTED, screenshot).

### Row 10. Install and adoption

| | a install | b dev start | c pinned | d deps | e starter or guide | f designer path | Score |
|---|---|---|---|---|---|---|---|
| Pluto | ✓ | ✓ | ✓ | ✓ | ✓ | – | 3 |
| Carbon | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 4 |
| Material 3 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 4 |
| Spectrum 2 | ✓ | ✓ | ✓ | ✓ | ✓ | ? | 3 |
| Atlassian | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 4 |
| Primer | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 4 |
| Radix Themes | ✓ | ✓ | ✓ | ✓ | ✓ | – | 3 |
| GOV.UK | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 4 |

- **Pluto:** the `add` command on every page, from this site or GitHub; `/start/install/` from an empty SvelteKit app; versioned registries at `/v<version>/r`; `registryDependencies` resolved by the CLI (READ, `src/lib/site/site.ts`; EXECUTED, the twins). No designer path: Brand has SVG downloads of the mark, not a design kit.
- **Designer paths:** Carbon's design resources page (EXECUTED); Material's "Resources" chip with a Figma mark on Button (EXECUTED, screenshot); Atlassian's "Figma libraries" (EXECUTED); Primer's "Figma libraries" (EXECUTED); GOV.UK's Prototype Kit (EXECUTED, its sitemap). Spectrum's `/getting-started/for-designers/` is in its sitemap but returns 404 today (EXECUTED). Radix's Figma file is "unofficial", by a community member (EXECUTED, its resources page).

### Row 11. Change communication

| | a dated | b breaking marked | c per page | d migration | e generated or feed | f roadmap | Score |
|---|---|---|---|---|---|---|---|
| Pluto | ✓ | ✓ | ✓ | ✓ | – | – | 3 |
| Carbon | ✓ | ✓ | ✓ | ✓ | ✓ | ? | 3 |
| Material 3 | ✓ | ? | – | ✓ | – | – | 1 |
| Spectrum 2 | ? | ✓ | – | ? | ✓ | – | 1 |
| Atlassian | ✓ | ✓ | ✓ | ? | ? | – | 2 |
| Primer | ✓ | ✓ | – | ✓ | ✓ | – | 3 |
| Radix Themes | ✓ | ✓ | – | ✓ | – | – | 2 |
| GOV.UK | ✓ | ✓ | ✓ | ✓ | – | ✓ | 3 |

- **Pluto:** dated releases, "interface change" marked 26 times, an "Updated" fact on 75 of 75 pages (EXECUTED). The 0.13.0 entry's "delete these lines" list is written by hand (READ, *Primer* §4). After `020`: a migration page, "Upgrade to 0.13.0" at `/changelog/0.13.0/upgrade/`, built from the rename table; `kuiper.ts` counts 2 route files (EXECUTED). (d) is met; 3.
- **Carbon:** "Last updated" per page (EXECUTED, `depth.ts`); a deprecations page with "What to use instead" and "Migration" (EXECUTED, fetched); notes generated from commits (READ, *Carbon* §5.1). **Material:** "Differences from M2" on Button (EXECUTED, screenshot); dated "What's new" on Colour (READ, *enterprise* §3.2). **Spectrum:** semver criteria, a diff and a changeset generator (READ, *Spectrum* §3); its "What's new" returns 404 today (EXECUTED). **Atlassian:** a Changelog tab per component (EXECUTED). **Primer:** changesets, a token diff in CI, deprecation pages (READ, *Primer* §4). **Radix:** a releases page with upgrade guides (READ, *developer* §9). **GOV.UK:** a history page per component, notes grouped breaking, recommended, new, fixes, a roadmap and an "upcoming" page (EXECUTED, its sitemap; READ, *GOV.UK* §5).

### Row 12. Design tooling

| | a library | b variables | c kept in step | d tools | Score |
|---|---|---|---|---|---|
| Pluto | – | – | – | – | 0 |
| Carbon | ✓ | ? | ? | ✓ | 2 |
| Material 3 | ✓ | ? | ? | ✓ | 2 |
| Spectrum 2 | ? | ✓ | ? | ✓ | 2 |
| Atlassian | ✓ | ? | ? | ✓ | 2 |
| Primer | ✓ | ✓ | ✓ | ✓ | 4 |
| Radix Themes | community only | – | – | – | 1 |
| GOV.UK | prototype kit only | – | – | – | 1 |

- **Pluto:** 0 mentions of Figma in the site or README (EXECUTED, `pluto.ts`).
- **Carbon:** "Figma kits, tools, templates, and plugins", "Carbon Figma and AI tools" (EXECUTED, fetched). **Material:** the Material Theme Builder; a Figma resource on every component (READ, *Material* §2; EXECUTED, screenshot). **Spectrum:** a Figma exporter and MCP servers (READ, *Spectrum* §3). **Atlassian:** "Figma libraries" and "With AI" in its nav (EXECUTED). **Primer:** Figma libraries, "Contributing to Figma", Figma variables built from the tokens, an LLM guide (EXECUTED, its nav; READ, *Primer* §1).

### Row 13. Reach

| | a platforms | b RTL | c i18n | d support statement | Score |
|---|---|---|---|---|---|
| Pluto | – | – | – | ✓ | 1 |
| Carbon | ✓ | ✓ | ✓ | ? | 3 |
| Material 3 | ✓ | ✓ | ✓ | ? | 3 |
| Spectrum 2 | ✓ | ✓ | ✓ | ? | 3 |
| Atlassian | – | ? | ? | ? | 0 |
| Primer | ✓ | ? | ? | ? | 1 |
| Radix Themes | – | – | – | ? | 0 |
| GOV.UK | ✓ | – | ✓ | ? | 2 |

- **Pluto:** Svelte only; 21 physical-side classes in item files, no RTL test; built-in strings in English; each component page states what is and is not checked (EXECUTED).
- **Carbon:** React, Web Components and more (READ, *Carbon* §3.2); RTL CSS in 29 style files; `translateWithId` in 61 React files (EXECUTED grep). **Material:** Compose, MDC-Android, Flutter, Web; "Bidirectionality & RTL"; "Global writing" (EXECUTED, its sitemap). **Spectrum:** React Spectrum and Spectrum Web Components; "Bi-directionality" and "Internationalization" pages (EXECUTED). **Primer:** React and Rails (READ, *product* §3). **Radix Themes:** React only; 0 RTL rules in its CSS (EXECUTED grep). **GOV.UK:** HTML and Nunjucks for any back end; an `i18n` module used by 6 components; 0 RTL rules (EXECUTED grep).

### Row 14. Governance

| | a process | b status | c deprecation | d breaking rule | e decisions | f feedback | Score |
|---|---|---|---|---|---|---|---|
| Pluto | ✓ | – | ✓ | – | ✓ | ✓ | 3 |
| Carbon | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 4 |
| Material 3 | – | ✓ | ? | – | – | ? | 0 |
| Spectrum 2 | ? | – | ✓ | ✓ | ? | – | 1 |
| Atlassian | ? | ✓ | ✓ | ? | – | ✓ | 2 |
| Primer | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | 4 |
| Radix Themes | ✓ | – | ? | ? | – | ✓ | 1 |
| GOV.UK | ✓ | ✓ | ✓ | ✓ | ? | ✓ | 3 |

- **Pluto:** the pipeline in the constitution (§5) and `context/README.md`; 73 decisions, 36 reviews; "Suggest a change on GitHub" (EXECUTED). No status, by the owner's ruling (READ, `decisions.md`, 2026-11-15). After `020`: a deprecation path that names the replacement, `meta.deprecated.replacement` on the `pluto-theme` alias, with the guide and the changelog saying when it goes (READ, `registry.json`; EXECUTED, `kuiper.ts`, `deprecatedItems` 1). (c) is met; 3. "Interface change" is decided per specification, with no written rule (READ, *Carbon* §5.1).
- **Carbon:** statuses, a deprecations page, a versioning table, ADRs, a feedback link (READ, *Carbon* §5; EXECUTED, fetched). **Material:** a status chip per platform (READ, *enterprise* §3.2). **Spectrum:** `replacedBy`, written semver criteria (READ, *Spectrum* §3). **Atlassian:** "Release phases", "Caution" and "Deprecated" lozenges in the tree (EXECUTED), "Was this page helpful?" (READ, *enterprise* §3.4). **Primer:** contribution guides, status page, deprecation pages, changesets, ADRs, "Give feedback" (READ, *Primer* §4, *product* §3). **Radix:** "Report an issue" on every page (EXECUTED, screenshot). **GOV.UK:** contribution criteria, lifecycle statuses, versioning and managing-change docs, a discussion per component (EXECUTED, its sitemap; READ, *GOV.UK* §4–5).

### Row 15. Component cost (EXECUTED, `bun run cost`)

| | a size published | b size budgets | c runtime published | d large data | Score |
|---|---|---|---|---|---|
| Kuiper | – | ✓ | – | ✓ | 2 |
| Carbon | – | – | – | – | 0 |
| Material 3 | – | – | – | – | 0 |
| Spectrum 2 | – | – | – | – | 0 |
| Atlassian | – | ? | – | ? | 0 |
| Primer | – | – | – | – | 0 |
| Radix Themes | – | – | – | – | 0 |
| GOV.UK | – | – | – | – | 0 |

- **Kuiper:** since `025`, every item is installed into a minimal SvelteKit app by the CLI and measured over a floor app: initial JS and CSS, lazy JS and assets, gzipped, with hydration and, for 32 interactive items, the main interaction under a 4× CPU slowdown. Each figure has a budget in `scripts/cost/budgets.json`; `tests/unit/cost.test.ts` fails `bun run test` when a figure is over its budget or was not measured, and the release check refuses a tag without one full, quiet run on the release machine (EXECUTED). (b) is met. `table` at 1,000 rows is measured and its hydration held by a budget (EXECUTED); (d) is met. No page shows a figure yet: (a) and (c) wait for `030`'s facts line.
- **The references:** *cost* §9.5, re-scored on the scorecard's own sites. Material Web's size table is on material-web.dev, a per-platform site, and older than its release, so Material 3 scores (a) –. Primer's sizes go to job summaries with no limit; Spectrum's React Aria suite has 10,000-row and 10,000-option cases, run locally only; GOV.UK posts size changes on pull requests. None fails a build or publishes a figure on its documentation site. Atlassian's private monorepo leaves (b) and (d) unknown. References not re-checked since *cost*.

## 5. Gaps: Pluto against the best reference

| # | Dimension | Pluto | Best | Who | Gap | What the best does |
|---|---|---|---|---|---|---|
| 12 | Design tooling | 0 | 4 | Primer | **−4** | Figma library, tokens as Figma variables, a contribution path for the library, an LLM guide. |
| 5 | Tokens | 4 | 4 | Primer | 0 | Closed by `021`. Primer also keeps pairing rules in each token and an LLM guide. |
| 3 | Accessibility evidence | 1 | 3 | Carbon | −2 | Tagged automated checks per state, a generated status page, forced-colours rules in 30 components, manual screen-reader passes. |
| 4 | Theming | 3 | 4 | Material, Primer, Radix | −1 | A contrast scheme (`031`) or a scale. Either scheme on any subtree since `029`. |
| 7 | The part first | 2 | 4 | Material, Radix, GOV.UK | −2 | The specimen at y ≈ 290–330, inside the first phone screen. |
| 13 | Reach | 1 | 3 | Carbon, Material, Spectrum | −2 | Several platforms, RTL styles, translatable strings. |
| 1 | Breadth | 3 | 4 | Spectrum | −1 | 37 of the 40 parts. |
| 2 | Guidance depth | 3 | 3 | Carbon, Material, Spectrum, Primer | 0 | Closed by `023`. The best add anatomy and a keyboard table on the same pages. |
| 10 | Install and adoption | 3 | 4 | five systems | −1 | A designer's way in. |
| 14 | Governance | 3 | 4 | Carbon, Primer | −1 | Statuses and a written breaking-change rule; Kuiper names the replacement since `020`. |
| 11 | Change communication | 3 | 3 | Carbon, Primer, GOV.UK | 0 | Kuiper has a migration guide since `020`; the best also generate notes or a feed. |
| 8 | Page weight and paint | 4 | 4 | GOV.UK | 0 | |
| 9 | Code examples | 3 | 3 | six systems | 0 | Nobody has all six; Pluto lacks a sandbox and controls. |
| 6 | Navigation and search | 4 | 3 | five systems | **+1** | Pluto leads. |

## 6. What would move each Pluto score one step

Each line names the smallest change that moves the row by one, and what is already planned. Constitution §4.2 still holds: a part is added when an app needs it.

1. **Breadth 3 → 4:** 5 more of the 11 missing parts (toast, pagination, combobox, date picker, tag are the commonest). Only by need.
2. **Depth 3, met by `023`** (every prop row described). **3 → 4:** two more elements on both pages: a keyboard table from data the tests read, and an anatomy figure.
3. **Accessibility evidence 1 → 2:** one more criterion, now that `028` met (e). Planned for 0.13.0: the status generated from the test report (d) (READ, `handoff.md`, "Next"), or `022`'s screen-reader run recorded (h). Six criteria make 3: both of those, and hover, pressed, disabled and invalid states driven in the axe pass (b).
4. **Theming 3 → 4:** the high-contrast scheme (`031`). Met 3 with `029`'s scoped schemes both ways, option B of *scoped* §6 (`light-dark()` and `data-scheme`).
5. **Tokens 4:** hold, since `021`. The fixtures under `tests/fixtures/021-before/`, the record's test and the validator guard it.
6. **Navigation and search 4:** hold. Keep `nav.spec.ts` and `search.spec.ts` guarding it.
7. **The part first 2 → 3:** the stage above y = 500 at 1440 and inside the phone's first screen: about 80 px to find. Put the frame's title and the Light | Dark switch on one row, or move the first frame's description below its stage.
8. **Weight 4:** hold under `perf.spec.ts`'s budgets.
9. **Code examples 3 → 4:** both missing criteria: an "Open in StackBlitz" SvelteKit link (d) and generated controls for items whose props are unions and booleans (e) (*enterprise* gap 11, *Radix* idea 1).
10. **Install 3 → 4:** a designer path: a design start page, or a design-tool library (row 12 moves with it).
11. **Change communication 3 → 4:** met 3 with `020`'s guide. Two more criteria make 4: generated notes or a feed (e), and a public "upcoming" list (f); both are planned in `049`.
12. **Design tooling 0 → 1:** tokens exported as design-tool variables (b) gives 1; an official component library gives 2. Both are the owner's call (§7).
13. **Reach 1 → 2:** right-to-left: convert the 21 physical-side classes in item files to logical ones and add one RTL test (b). Translatable built-in strings (c) make 3.
14. **Governance, held at 3:** met 3 with `020`'s `meta.deprecated` naming the replacement (c). A written interface-change rule (d, `048`) makes five criteria, still 3; 4 needs a status per item (b), which the owner ruled out on 2026-11-15. The row is at its 1.0 target.

## 7. Questions this raises for the owner

These are not decisions. They are recorded here so the design lead can ask them, with options, when a specification needs them.

- **Is a design-tool library in scope?** It is the largest gap, and no constitutional rule asks for one. Options: (a) tokens as design variables only, generated from the token file, so tooling never becomes a second source (recommended, INFERRED: one script, and §4.3 holds); (b) a full component library; (c) none, and accept the 0.
- **Is reach in scope?** Pluto's apps are Svelte (constitution §1), so (a) of row 13 may never apply. Options: (a) right-to-left and translatable strings when an app names the need, and logical classes in new item code meanwhile (recommended, INFERRED: constitution §4.2, and the cheap half costs nothing later); (b) both now; (c) neither, and accept the 1.

## 8. How to re-run

Run after every specification lands, and before a tag. About 30 minutes, most of it the throttled loads. Nothing here is part of `bun run test`, and no script writes to the repository.

1. **Build the site at the commit to score.** `bun run build`. The scripts serve `build/` and read its twins; each prints the build's time, so check it is after the commit.
2. **Kuiper's evidence:** `bun scripts/bench/kuiper.ts --rev <commit> --json <out>/kuiper.json`. Reads source with `git show`, so it scores the commit even with a dirty tree; at a commit before `020` it reads `tokens/pluto.tokens.json`. About 5 s. (Before `020`, this script was `pluto.ts`.)
3. **Breadth:** `bun scripts/bench/breadth.ts --rev <commit> --json <out>/breadth.json`. Needs the network. Read each system's `miss` list before scoring: slug matching is by pattern. About 1 minute.
4. **Weight, paint, positions, chrome:** `bun scripts/bench/site.ts --runs 3 --shots <out>/shots --json <out>/site.json`. About 15 minutes. `--only kuiper` re-measures Kuiper alone; `--layout-only` skips the throttled loads. Look at each `*-1440.png` and `*-390.png`: a cookie wall or a moved page shows there first.
5. **Depth:** `bun scripts/bench/depth.ts --json <out>/depth.json`. About 8 minutes. A mark that surprises gets a look at the page (Radix's `Dialog.Content` is one).
6. **Component cost** (row 15, since `025`): `bun run cost`. It rebuilds and re-measures only the items whose hashes changed; a change to the theme, `utils`, a package or the harness is a full run, about 30 to 35 minutes on a quiet M1 Pro. A full run (`--full`) before every tag. Score row 15 from `scripts/cost/report.json` and `budgets.json`, and from the component pages once `030` shows the figures.
7. **Score.** Scripted rows (1, 2, 7, 8) follow their anchors. For the checklist rows, re-mark Kuiper from `kuiper.json` and the changed specification. Re-verify the references' marks when a newer memo covers them, or every fourth run; turn a `?` into ✓ or – only with a source.
8. **Write it down.** Replace the table in "In short", §4's changed cells and §5–6. Add a row to §8's log. If a rubric criterion or anchor changes, say so in the log row, and re-score every system on that row.

Use any `<out>` folder outside the repository, such as the session scratchpad. When a reference URL moves, fix it in `scripts/bench/targets.ts` and note it in the log.

**The scripts** (all new; bun and the repository's Playwright; no new dependency):

- `scripts/bench/targets.ts`: the eight systems, their Button, overlay and index URLs, the specimen selectors, the 40 reference parts.
- `scripts/bench/serve.ts`: serves `build/` gzipped; argument parsing.
- `scripts/bench/site.ts`: rows 6 (tree links), 7 and 8.
- `scripts/bench/depth.ts`: row 2.
- `scripts/bench/breadth.ts`: row 1.
- `scripts/bench/kuiper.ts`: Kuiper's marks for rows 3, 4, 5, 10, 11, 12, 13 and 14 (`pluto.ts` before `020`).

### Run log

| Date | Pluto at | Build | By | Pluto scores, rows 1–14 | Total | Notes |
|---|---|---|---|---|---|---|
| 2026-11-15 | `ea1f9bd` (0.12.0, after `018`) | 2026-11-15 13:53, working tree with `019` in progress | a researcher | 3 2 1 2 1 4 2 4 3 3 2 0 1 2 | 30 | First run. References live on 2026-11-15. Carbon's URLs now sit under `/building-blocks/core/components/`; Spectrum 2's under `/web/rsp/components/`. |
| 2026-11-15 | `020`'s landing tree, on `release/0.13.0` from `f9e1c1a`, before its commit | 2026-11-15, the same tree | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3 | 32 | After `020`. `kuiper.ts` (working tree): `migrationPages` 0 → 2 (the guide's two route files), so row 11 (d) is met, 2 → 3; `deprecatedItems` 0 → 1 (`pluto-theme`, naming `kuiper-theme`), so row 14 (c) is met, 2 → 3. `breadth.items` reads 76: the count includes the alias entry; row 1 reads `breadth.ts`, which matches parts, and holds. `site.ts --only kuiper`: Button 381 kB, LCP 992 ms, the part at 572 (1440) and 661 (390), 76 nav links, search and theme present; rows 6, 7 and 8 hold. Tokens and every other count as at `ea1f9bd`. References not re-checked. |
| 2026-11-15 | `6c00a12` (`020`, committed on its build branch) | the same tree as the row above | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3 | 32 | `kuiper.ts --rev 6c00a12`: `migrationPages` 2, `deprecatedItems` 1, 12 releases, 33 interface marks, 9 versioned registries; tokens 48 primitives, 61 roles, 61 described, 129 contrast rows. The scores of the row above stand. |
| 2026-11-15 | `9395b46` (`027a`, committed on its build branch, on `release/0.13.0` from `0372323`) | 2026-11-16 03:21 UTC, at that commit | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3 | 32 | After `027a` (link, button group, progress). `breadth.ts --only kuiper --rev 9395b46`: 68 documented, **31 of 40** (29 before; `link` and `button group` hit), score 3 held (34 or more is 4); with `026`'s toast it would read 32, and `027b` brings 35. `kuiper.ts --rev 9395b46`: 79 entries, 60 `registry:ui`; tokens, theming and every other count as at `6c00a12`. `site.ts --only kuiper`: Button 383 kB (was 381), LCP 1,020 ms, the part at 572 (1440) and 661 (390), 79 nav links, search and theme present; rows 6, 7 and 8 hold. Every page grew by about 0.9 kB, of which 0.67 kB is `registry.json` in the shared chunk; the Button page's 382 kB budget was already exceeded at `0372323` (382.5 kB), see `027`'s landing notes. `depth.ts` not run: it reads the Button and Dialog pages, which `027a` did not change. References not re-checked. |
| 2026-11-15 | `027a`'s landing tree: the commit "027a: the review's fixes", on the merge of `release/0.13.0` at `421cea7` | 2026-11-16, that tree | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3 | 32 | Supersedes the row above for `027a`'s movement (the review's finding 6). `site.ts --only kuiper`: Button **374 kB** of its 382 kB budget (`020a`'s CSS that reads only code is in it), LCP 912 ms, the part at 572 (1440) and 661 (390), 79 nav links, search and theme present; rows 6, 7 and 8 hold. `breadth.ts --only kuiper`: 68 documented, 31 of 40, score 3 held. Tokens and every other count as at `9395b46`. `depth.ts` not run: Button and Dialog unchanged. References not re-checked. |
| 2026-11-15 | `367ac57` (`026`, the toast, on its build branch from `44cec73`; its `app-shell` edit deferred) | 2026-11-16 03:26 UTC, the commit's tree | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3 | 32 | After `026`. `breadth.ts --rev 367ac57`: Kuiper documents 66 and covers 30 of 40 (was 29): "toast / snackbar" is no longer missing; row 1 holds at 3 (4 needs 34). `kuiper.ts --rev 367ac57`: 77 registry entries (58 ui, the alias among the 77), 76 pages, 32 e2e specs, forced-colours rules in items 0, tokens unchanged (48 primitives, 61 roles, 129 contrast rows), 12 releases, 33 interface marks. `site.ts --only kuiper`: Button 382 kB (base 381.5 kB, now 382.1 kB by byte count; the `026` Landing notes give each page's change), LCP 1,056 ms, the part at 572 (1440) and 661 (390), 77 nav links, search and theme present; rows 6, 7 and 8 hold. `depth.ts`: Button 5 of 10 (728 words), Dialog 5 of 10 (909 words); row 2 holds. The machine ran under heavy load (load average 75 to 130); LCP is from 3 throttled runs. References not re-checked (only `breadth.ts` and `depth.ts` re-read them; no reference count changed). |
| 2026-11-16 | `445d663` (`026`'s merge of `release/0.13.0` at `874c5da`, after `027a`) | 2026-11-16, that tree | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3 | 32 | After `026` on `027a`. `breadth.ts --rev 445d663`: Kuiper documents 69 and covers 32 of 40 (`027a`'s 31 and the toast); missing combobox, date picker, file upload, pagination, search, slider, number input, tag; row 1 holds at 3 (4 needs 34). `kuiper.ts --rev 445d663`: 80 registry entries (61 ui, the alias among the 80), 79 pages, 36 e2e specs, forced-colours rules in items 0, tokens unchanged (48 primitives, 61 roles, 129 contrast rows), 12 releases, 33 interface marks. `site.ts --only kuiper`: Button 375 kB, LCP 892 ms, the part at 572 (1440) and 661 (390), 80 nav links, search and theme present; rows 6, 7 and 8 hold. `depth.ts`: Button 5 of 10 (730 words), Dialog 5 of 10 (909 words); row 2 holds. This row replaces the `367ac57` row above for the merged tree, which held 30 of 40 before `027a`. References not re-checked. |
| 2026-11-15 | `b37dcf4` (`021`, committed on its build branch) | the same tree | a builder | 3 2 1 2 4 4 2 4 3 3 3 0 1 3 | 35 | After `021`. `kuiper.ts --rev b37dcf4`: tokens in the new shape: 48 primitives, light and dark, 61 roles, 61 described, `groups` 15 (was 13 top-level keys in the old file, a changed meaning), 317 `$value`, 317 `$type`, 286 descriptions, 129 contrast rows. Row 5 (c), (d), (f) and (g) are met: 3 → 7 criteria, 1 → 4. Row 12 holds at 0: decision 16 (c)'s Penpot import was not run in the build, so (b) has no evidence yet. `kuiper.ts --rev ea1f9bd` prints the first run's token counts unchanged. No page's layout changed but `/foundations/tokens/`, so `site.ts` was not re-run; rows 6, 7 and 8 hold. References not re-checked. |
| 2026-11-16 | `c5df65b` (`021`'s merge of `release/0.13.0` at `a30ffa7`, after `027a` and `026`) | 2026-11-16 05:45 UTC, that tree | a builder | 3 2 1 2 4 4 2 4 3 3 3 0 1 3 | 35 | After `021` on `027a` and `026`. `kuiper.ts --rev c5df65b`: 80 registry entries (61 ui), 12 releases, 34 interface marks, 2 migration pages, 9 versioned registries; tokens in the DTCG shape as at `b37dcf4` (48 primitives, light and dark, 61 roles, 61 described, `groups` 15, 317 `$value`, 317 `$type`, 286 descriptions, 129 contrast rows). `site.ts --only kuiper`: Button 375 kB, LCP 868 ms (3 runs: 892, 868, 864), the part at 572 (1440) and 661 (390), 80 nav links, search and theme present; rows 6, 7 and 8 hold. Row 5 is 4 and row 12 0, as at `b37dcf4`; rows 1 and 2 as at `445d663` (`breadth.ts` and `depth.ts` not re-run: `021` adds no part and changes neither Button nor Dialog). This row replaces the `b37dcf4` row for the merged tree. References not re-checked. |
| 2026-11-16 | `35c37e4` (`024`, committed on its build branch, on `release/0.13.0` at `874c5da`) | 2026-11-16, at that commit | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3 | 32 | After `024` (budgets per template; tests only). `kuiper.ts --rev 35c37e4`: every count as at `874c5da`. `site.ts --only kuiper`: Button 374 kB, LCP 888 ms, CLS 0, the part at 572 (1440) and 661 (390), 79 nav links, search and theme present; rows 6, 7 and 8 hold. Button's page budget is now `component`'s, 445 kB and 1,270 ms (`024`'s landing notes), inside row 8's band 4. `breadth.ts` and `depth.ts` not run: no item or page changed. References not re-checked. |
| 2026-11-16 | `025`'s landing tree, on its build branch from `44cec73`, before its commit | none: `025` changes no page | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3; row 15: 2 | 32; 34 of 60 | After `025`. Row 15 joins, outside the headline total, with *cost* §7's rubric and §9.5's scores (every reference 0). Kuiper (b) ✓: 71 items and 1 case budgeted in `scripts/cost/budgets.json`, held by `tests/unit/cost.test.ts` and the release check; (d) ✓: `table.1000-rows`' hydration, 477 ms, under its 618 ms budget; (a) and (c) – until `030` shows them: 2. `bun run cost --full` twice at the landing tree: 3,286 s and 3,349 s; the second run held one figure over budget before its re-measure and none after. Rows 1 to 14: `025` adds no item and changes no page, token or rendered text, so `site.ts`, `depth.ts` and `breadth.ts` were not re-run (roadmap §4, step 1). `kuiper.ts` (working tree, `build/` of 2026-11-16 05:15): 76 items, `migrationPages` 2, `deprecatedItems` 1, 12 releases, 33 interface marks, 9 versioned registries; tokens 48 primitives, 61 roles, 61 described, 129 contrast rows; as at `6c00a12`, so rows 1 to 14 hold. References not re-checked. |
| 2026-11-16 | `c213a0d` (`025`, committed on its build branch) | the same tree as the row above | a builder | 3 2 1 2 1 4 2 4 3 3 3 0 1 3; row 15: 2 | 32; 34 of 60 | `kuiper.ts --rev c213a0d`: 76 items, `migrationPages` 2, `deprecatedItems` 1, 12 releases, 33 interface marks, 9 versioned registries; tokens 48 primitives, 61 roles, 61 described, 129 contrast rows. At the commit, `tests/unit/cost.test.ts` passes 33 of 33 and the release check's cost step passes: the report's hashes equal the commit's. The scores of the row above stand. |
| 2026-11-16 | `025`'s merge of `release/0.13.0` at `a6fc673`, after its fixes (`fbc996d`), before its commit | none: `025` changes no page | a builder | 3 2 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 35; 37 of 60 | After `025` on `027a`, `026` and `021`. Row 15 holds at 2: (b) 75 items and 3 cases budgeted, held by `tests/unit/cost.test.ts` (sizes) and the release check (runtime), as ruled at landing; (d) `table.1000-rows` hydrates in 448.8 ms under its 618 ms budget. `bun run cost --full`: 2,546 s, load median 20.7; one figure over before the re-measure, none after. The four new items: `link` 5.5 kB, `button-group` 3.6 kB, `progress` 3.6 kB, `toast` 21.7 kB (shows in 111.1 ms). Rows 1 to 14 as at `c5df65b`. References not re-checked. |
| 2026-11-16 | `025`'s second merge, of `release/0.13.0` at `506cfc1` (`022`, `023a`, `024`), before its commit | none: `025` changes no page | a builder | 3 2 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 35; 37 of 60 | `022` and `024` stale no cost figure; the first merge's full run stands, and the release check's cost step passes. Row 15 holds at 2; rows 1 to 14 as the base's, `022`'s and `024`'s rows give them. References not re-checked. |
| 2026-11-16 | `024b`'s tree on `release/0.13.0` at `506cfc1`, before its commit | 2026-11-16, that tree | a builder | 3 2 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 35; 37 of 60 | After `024b` (the site stops shipping the whole registry). `site.ts --only kuiper`: Button **364 kB** (was 375 kB), LCP 892 ms (876, 892, 896), 87 requests, the part at 572 (1440) and 661 (390), 80 nav links, search and theme present; rows 6, 7 and 8 hold. Every page is about 11.7 kB lighter (gzip 6): the shared client chunk falls from 16,918 to 5,262 B (`024b`'s landing notes). `024b` adds no item and changes no item source, token or rendered text, so `kuiper.ts`, `breadth.ts`, `depth.ts` and `bun run cost` were not re-run; the release check's cost step passes on the rebase onto `467a0e8`. References not re-checked. |
| 2026-11-16 | `023` (`7ee3bcd`, with its review's fixes `1217f52`), merged with `release/0.13.0` at `70336f4` (after `025`, `024b`, `024d`), before the merge's commit | 2026-11-16, that tree | a builder | 3 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 36; 38 of 60 | After `023` (prop doc comments; the API table's default moved under its description). `depth.ts --only kuiper`, reading the description without the marked default: Button **6 of 10** (903 words), Dialog **6 of 10** (1,143 words); "props described" is now met on both; mean 6, so row 2 is **2 → 3**, as predicted, tying Carbon, Material 3, Spectrum 2 and Primer. `kuiper.ts` (working tree): **100% of 1,127 prop rows described** (was 25% of 1,062); every other count as at `c5df65b`, but **14 interface marks**: the count read the phrase, so `c5df65b`'s 34 held 20 negations ("no interface change"), and it now counts the bold mark alone (14 before `023` and after; the change review's finding 4). The instrument changed: `kuiper.ts` found a twin's description by position (the fourth cell); it now finds the "What it does" header, since the table has three columns, and drops a trailing "Default `…`" from the cell. `depth.ts` leaves out Kuiper's default line (`data-slot="api-default"`) when it reads the description column. `site.ts --only kuiper`: Button 365 kB (`024b`'s cut, plus `023`'s +0.9 kB), LCP 880 ms, CLS 0, the part at 572 (1440) and 661 (390), 80 nav links, search and theme present; rows 6, 7 and 8 hold. `breadth.ts` not run: no part added. Row 15 holds at 2. References not re-checked. On `506cfc1` before the merge, the same instruments read the same scores (36), Button 376 kB, LCP 920 ms. |
| 2026-11-16 | `7575cd0` (`027b`, its build `98b7fe3` merged with `release/0.13.0` at `70336f4`, after `024b` and `024d`), with its gate's fixes | 2026-11-16, that tree | a builder | 4 2 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 36; 38 of 60 | After `027b` (pagination, search field, tag). `breadth.ts --only kuiper --rev 7575cd0`: 72 documented, **35 of 40** (32 before; `pagination`, `search` and `tag / chip` hit); missing combobox, date picker, file upload, slider, number input; **row 1: 3 → 4** (34 or more), tying Spectrum 2, as `027` §17 predicted. `kuiper.ts --rev 7575cd0`: 83 registry entries (64 ui, the alias among the 83), 82 pages, 41 e2e specs, 12 releases, 34 interface marks; tokens as at `c5df65b`. `site.ts --only kuiper`: Button 365 kB, LCP 896 ms (912, 896, 880), 87 requests, the part at 572 (1440) and 661 (390), 83 nav links, search and theme present; rows 6, 7 and 8 hold. `depth.ts` not run: Button and Dialog unchanged. Row 15 holds at 2: `pagination`, `search-field` and `tag` measured and budgeted (`027`'s landing notes give the figures). References not re-checked. |
| 2026-11-16 | `a172965` (`027b`'s landing tree: the review's fixes `4267037`, merged with `release/0.13.0` at `62eda90`, after `023` and `024c`) | 2026-11-16, that tree | a builder | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | `027b` on `023`. `breadth.ts --only kuiper --rev a172965`: 72 documented, **35 of 40**, row 1 at 4, as at `7575cd0`. `kuiper.ts --rev a172965`: 83 registry entries (64 ui), 82 pages, 1,158 prop rows, 100% described (`023`), 41 e2e specs, forced-colours rules in items 3 (`progress`'s, and the current page's underline), 12 releases, 14 interface marks (the script's count on `023`'s changelog), 2 migration pages; tokens unchanged. `site.ts --only kuiper`: Button 366 kB, LCP 1,012 ms (1,008, 1,012, 1,020; the machine at a load of 14 to 44), 87 requests, the part at 572 (1440) and 661 (390), 83 nav links, search and theme present; rows 6, 7 and 8 hold. Row 2 is `023`'s 3. `depth.ts` not re-run: `027b` changes neither Button nor Dialog. Rows 1 to 14 total 37 (`023`'s row 2 and `027b`'s row 1). References not re-checked. |
| 2026-11-16 | `026` D1 (`f0cb2b4`, with its review's fixes `77a25e9`), merged with `release/0.13.0` at `d79ce59` (after `022b`–`d` and `027b`), before the merge's commit | 2026-11-16, that tree | a builder | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | After `026` D1 (the toaster mounts in `app-shell`; D1's change review, finding 4). `kuiper.ts` (working tree) against `--rev d79ce59`: **interface marks 14 → 15**, the new `app-shell` bullet; 83 registry entries (64 ui), 82 pages, 2 migration pages, 12 releases, every other count as at the base. Row 11 already scores 3 and holds. No row moves: D1 adds no part (`breadth.ts` and `depth.ts` not re-run), and its JS reaches only the shell's own views, which no site template counts (the perf project, 26 of 26, before the merge), so rows 6 to 8 hold without `site.ts`. Row 15 holds at 2 (`app-shell`'s `js` budget raised with its record). References not re-checked. |
| 2026-11-16 | `022i`, `022j` and `022k` (lane E small changes from the first `matrix` run), on `e24a04b` | 2026-11-16, the working tree | the design lead | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | After a workflow step and three test edits. `kuiper.ts` (working tree) against `--rev e24a04b`: only the governance counts move (specifications 50 → 52, reviews 71 → 72, before `022k`'s files). No row moves: no item, page, token or rendered text changes, so `breadth.ts`, `depth.ts` and `site.ts` are not re-run. The `024b`–`024e` set's run waits for the re-base sweep (`roadmap.md` §3). References not re-checked. |
| 2026-11-16 | `022l`, `022f`'s widening, `022o`, `022m` and `022n` (lane E and lane I, from the matrix runs and the WebKit-on-Linux probes), at `f91b44d` | 2026-11-16, that tree | the design lead | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | `kuiper.ts --rev f91b44d` against `--rev 0933f1b`: only the governance counts move (specifications 53 → 57, reviews 73 → 77). No row moves: two items change behaviour in WebKit (`code-editor`'s Enter, `search-field`'s cancel button) with no part, page or interface mark added, and the rest are tests and the workflow. Row 3's criterion (h), the engine and reader matrix, waits for a green run with speech verdicts. References not re-checked. |
| 2026-11-16 | `020c`, `022p`, `022q`, `022r` and `022s` (from the fourth matrix run and the first speech verdicts), at `9af3248` | 2026-11-16, that tree | the design lead | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | `kuiper.ts --rev 9af3248` against `--rev c5cdd65`: only the governance counts move (specifications 57 → 61, reviews 77 → 80). No row moves: one page's inline code, two items' speech (`search-field`'s status, `tag`'s empty list) with no part, page or interface mark added, and the rest are tests and the workflow. Row 3's criterion (h) waits for run 5's speech verdicts. References not re-checked. |
| 2026-11-16 | `022t` (lane I, from the first speech verdicts), at `035aec2` | 2026-11-16, that tree | the design lead | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | `kuiper.ts --rev 035aec2` against `--rev b01e754`: only the governance counts move (specifications 62 → 63, reviews 81 → 83). No row moves: one optional prop on `error-summary`, described from birth, and its five components raising it; row 2's described props stay complete. Row 3's criterion (h) waits for the next run's speech verdicts. References not re-checked. |
| 2026-11-17 | `022v`, `022w`, `022x`, `022y` and `022z` (from runs 5 and 6), with `022t`, at `206a4fb` | 2026-11-17, that tree | the design lead | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | `kuiper.ts --rev 206a4fb` against `--rev b01e754`: only the governance counts move (specifications 62 → 71, reviews 81 → 90). No row moves: two items' speech (`code-block`'s status, `search-field`'s count) and one optional prop, with no part, page or interface mark added; the rest are tests and the workflow. Row 3's criterion (h) waits for the next run's speech verdicts. References not re-checked. |
| 2026-11-17 | `020d` (lane S, 0.12.0 was never released), on `release/0.13.0` at `7ec5488`, before its commit | 2026-11-17, that tree | a builder | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | After `020d`. `kuiper.ts` (working tree) against `--rev 7ec5488`: **releases 12 → 11** (the `## 0.12.0` heading folds into 0.13.0's) and **versioned registries 9 → 8** (`static/v0.12.0/` deleted); interface marks 15, migration pages 2, and every other count unchanged. No row moves: row 11's rubric (dated releases, marks, the Updated fact, a migration page, notes or a feed, an upcoming list) counts neither, and its evidence now reads the 0.13.0 entry's "delete these lines" list. The built site changes on four pages only (the changelog, the upgrade guide, and `kbd`'s and `product-home`'s Updated facts, 0.12.0 → 0.13.0); `/v0.12.0/` leaves the build. References not re-checked. |
| 2026-11-17 | `020d`, `019b`, `032c`, `022ab` and `022aa` (after run 7), at `74023ee` | 2026-11-17, that tree | the design lead | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | `kuiper.ts --rev 74023ee` against `--rev 7ec5488`: releases 12 → 11 and versioned registries 9 → 8 (`020d`: 0.12.0 was never released), interface marks 15 → 16 (`019b`), specifications 71 → 74, reviews 90 → 93. No row moves: row 11's migration criteria still hold with the guide's new "From 0.11.0" section; the rest are one item's markup, the record, and tests. Row 3's criterion (h) waits for the next run's speech verdicts. References not re-checked. |
| 2026-11-17 | `017a`, `022ad`, `019e` (`019b` reverted) and `024i` (after run 8), at `b0a502a` | 2026-11-17, that tree | the design lead | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | `kuiper.ts --rev b0a502a` against `--rev db8fb65`: interface marks 16 → 15 (`019b`'s bullet gone with its revert), specifications 74 → 78, reviews 93 → 97. No row moves: one site page's speech, one revert to the pre-`019b` markup, a build-name helper, and the harness. Row 3's criterion (h) waits on `019f`. References not re-checked. |
| 2026-12-04 | `8330f65` (`028`, forced colours, on its branch merged with `release/0.13.0` at `6683ee3`) | 2026-12-05 04:57 UTC, that tree | a builder | 4 3 1 2 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 37; 39 of 60 | After `028`. `kuiper.ts --rev 8330f65` against `--rev 6683ee3`: **`forcedColorsRulesItems` 3 → 161** (27 items' `forced-colors:` classes), e2e specs 43 → 44, logical-side classes 66 → 69, reviews 101 → 103; every other count unchanged. **Row 3's criterion (e) is met** (forced-colours rules across the interactive items, with a rendered check per item): Kuiper meets (a), (e) and (g), 3 criteria, so row 3 **holds at 1** (2–3 → 1). `028` predicted 2 only once `022`'s screen-reader run is recorded for (h), which it is not yet. `site.ts --only kuiper` (3 runs): Button 369 kB, LCP 1,020 ms (1,020, 1,024, 1,016), CLS 0, 87 requests, the part at 572 (1440) and 661 (390), 83 nav links, search and theme present; rows 6, 7 and 8 hold. `depth.ts --only kuiper`: Button 6 of 10 (905 words), Dialog 6 of 10 (1,143 words); row 2 holds. `breadth.ts` not run: no part added. Row 15 holds at 2 (`bun run cost --sizes-only`: every item within budget). References not re-checked. |
| 2026-12-05 | `98d9428` (`029`, scoped schemes, both steps, on its branch merged with `release/0.13.0` at `bd96698`) | 2026-12-05, that tree | a builder | 4 3 1 3 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 38; 40 of 60 | After `029`. `kuiper.ts` against `--rev bd96698`, run at `1bb5d9d`, whose counts `98d9428`'s two later commits (a test and the alert page's words) leave unchanged: **`theming.lightDarkFn` 0 → 169, `dataScheme` 0 → 15**; primitives 48 → 52, roles per theme 61 → 63, contrast pairs 129 → 125 (the four tint rows and three forbidden rows retire, two text pairs join), interface marks 15 → 19, e2e specs 44 → 45. **Row 4's criterion (b) is met** (any subtree takes either scheme, both ways, proven by T10 to T14 in Chromium, Firefox and WebKit on a production build): (a), (b) and (e), so row 4 **moves 2 → 3**, as `029` predicted. `site.ts --only kuiper` (3 runs): Button 370 kB (was 369), LCP 1,028 ms (1,020, 1,040, 1,028), CLS 0, 87 requests, the part at 572 (1440) and 661 (390), 83 nav links, search and theme present; rows 6, 7 and 8 hold. `depth.ts` and `breadth.ts` not run: Button and Dialog's pages and the item count are unchanged. Row 15 holds at 2 (`bun run cost --sizes-only`: every item within budget; the theme floor's CSS 7,477 → 9,088 bytes gzipped). References not re-checked. |
| 2026-12-05 | `019f`'s landing B tree (lane I, the error summary every reader reads once; `019d` folded in), on `eab2e0c` (landing A, on `release/0.13.0` at `ab13ff4`), before its commit | 2026-12-05, that tree | a builder | 4 3 1 3 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 38; 40 of 60 | After `019f`. `kuiper.ts` (working tree) against `--rev eab2e0c`: **interface marks 19 → 20** (the new `error-summary` bullet); specifications and reviews unchanged (no new file), and every other count unchanged. No row moves, as criterion 18 predicts: row 11 already scores 3, and row 2's described props stay complete (`label` is described from birth; the API table shows its row and default). `breadth.ts`, `depth.ts` and `site.ts` are not re-run: no part is added, and the item's page gains only its sentences and one API row. Row 15: `bun run cost --sizes-only`, `error-summary` JS 11,859 → 12,041 B of its 12,900 B budget; `sign-in`, `sign-up` and `settings` each about 80 to 105 B more. Row 3's criterion (h) waits for a green speech run, which VoiceOver with Chrome's message double still prevents (`019f` decision 8). References not re-checked. |
| 2026-12-05 | `21d47d8` (`031a`, the index card redesign, on its branch from `release/0.13.0` at `ab13ff4`) | 2026-12-05, that tree | a builder | 4 3 1 3 4 4 2 4 3 3 3 0 1 3; row 15: 2 | 38; 40 of 60 | After `031a`. `kuiper.ts --rev ec25127` against `--rev ab13ff4` (`21d47d8` adds two test pins and moves no count): primitives 52 → 54, roles per theme 63 → 64 (`sunken`), described 63 → 64, contrast pairs 125 → 129 (the four rows allowed on `sunken`; the `restricted` block is not counted, `031a` decision 1), `lightDarkFn` 169 → 171, e2e specs 45 → 47. No row moves, as `031a` predicted: row 4 holds at 3 (one role added; no criterion turns on it), row 5 at 4. `site.ts --only kuiper` (3 runs): Button 370 kB, LCP 1,040 ms (1,048, 1,040, 1,040), CLS 0, 87 requests, the part at 572 (1440) and 661 (390), 83 nav links, search and theme present; rows 6, 7 and 8 hold. `depth.ts` and `breadth.ts` not run: Button and Dialog's pages and the item count are unchanged. Row 15 holds at 2 (`bun run cost --sizes-only`: every item within budget; the theme floor's CSS 9,088 → 9,127 bytes gzipped). The index's own page: 344.8 kB (was 344.1), within `index`'s 385 kB. References not re-checked. |

## 9. Limits

- **Presence, not quality.** A checklist cannot see that GOV.UK's reasons are better written than a longer page's. The words column in row 2 is the only hint.
- **Two components** stand for the whole of rows 2, 7 and 8.
- **Unverified counts as absent.** Atlassian's and Spectrum's accessibility and reach scores are floors. Clone their code before trusting the gap.
- **Live sites change.** The references were read on one day. Re-verify before quoting a reference's score.
- **One browser.** Everything ran in Chromium.
- **A total hides weight.** Pluto's apps are Svelte and owned as source, so rows 12 and 13 may matter less to them than rows 3 and 5 (INFERRED).

No code was copied from prior art. Nothing in the repository was changed except this file and the new `scripts/bench/` files.
