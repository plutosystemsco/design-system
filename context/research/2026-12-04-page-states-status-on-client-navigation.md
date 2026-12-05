# page-states' loading status on a client-side navigation

- **Status:** complete.
- **Date:** 2026-12-04
- **Author:** a researcher
- **Question:** `022au` (`roadmap.md` §2, 0.13.0). The change review of `022aj` (finding 1, High) saw page-states' loading status inserted and filled in one frame on a client-side navigation. What exactly does the loading view do on a client-side navigation and on a full load? Whose fault is it: the page-states block's, the `Status` item's, or both? What are the fixes, ranked, and what does each mean for apps that installed page-states? Does SvelteKit's route announcer conflict with any of them? What dry-run fact should `022aj` carry when it is rebuilt?
- **Stands on:** [the change review of run 9's small changes](../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md), cited as *the review* (findings 1 and 7); `022aj`'s held build, branch `held-022aj`, commit `2ebb49a`, and its one-page specification there; [the ninth matrix run](2026-12-04-the-ninth-matrix-run.md), cited as *run 9's memo* (rows 22 and 23, §4.9, §4.10); [`022`](../specifications/022-the-test-matrix.md) (the rules L1 and X0, decision 11); [`022q`](../specifications/022q-the-speech-suites-own-faults.md) (which deferred the client-side navigation); [`026`](../specifications/026-toast.md) (decisions 10 and 17, the announcers' schedule); [`027`](../specifications/027-batch-a.md) (`027b`'s search field and pagination statuses).
- **What it blocks:** the `022au` small change, then `022aj`'s rebuild.
- **Evidence beside it:** [`2026-12-04-page-states-status-on-client-navigation/`](2026-12-04-page-states-status-on-client-navigation/). `probe.ts.txt` is the probe (a Playwright file, run from `tests/sr/` and then removed). `probe-today.jsonl`, `probe-one-frame.jsonl` and `probe-two-frames.jsonl` are its output on today's item and on two trial patches; `*.run.txt` are the runs' pass lines. `trial-two-frames.diff` is the trial patch that passes. `summarise.py.txt` prints a `.jsonl` file as a table.

## How to read this memo

- **READ:** a file of this repository at `f52ac09`, a file of an installed package (`@sveltejs/kit` 3.1.0, `svelte` 5.57.3), a clone under `context/prior_art/` at the commit `prior_art/README.md` records, or a named page, fetched on 2026-12-04.
- **EXECUTED:** run here on 2026-12-04: macOS, Bun 1.4.4, Playwright 1.64.1, the site built from `f52ac09`, `SR_DRY=1 E2E_PREBUILT=1`, all three browser projects.
- **INFERRED:** our reasoning.

Terms. A _client-side navigation_ is SvelteKit's router changing the page without loading a new document. A _live region_ is an element whose changes a screen reader speaks without focus moving there. A _rendered frame_ is one pass of the browser's rendering steps: style, layout and paint, and with them the update of the accessibility tree. A _window_ is one named capture of phrases (`022q`).

## 1. What the loading view does

### 1.1 The parts

- **READ.** page-states is a **block**: `registry.json` gives it `"type": "registry:block"`. It ships `+page.svelte` and `+error.svelte` as pages, and three components. The loading wrapper is one of them: `src/lib/registry/components/page-states-loading.svelte`, a `registry:component` of the block. It depends on the `status` item, a `registry:ui`.
- **READ.** The block's own `+page.svelte` is the empty state. It does not use the loading wrapper. The loading view, `src/routes/(view)/view/page-states/loading/+page.svelte`, is the site's: it renders `<PageStatesLoading loading label="Loading projects">` (line 14). An app gets the wrapper and writes its own page around it.
- **READ, the wrapper** (`page-states-loading.svelte`):
  - lines 28–31, its comment: "The status region renders empty, and its text arrives after mount, so the region is in the page before its text changes. Mount this component before loading starts and drive `loading`, rather than mounting it at the moment loading begins."
  - lines 32–35: `let mounted = $state(false); onMount(() => { mounted = true; });`
  - line 61: `<Status text={loading && mounted ? label : ""} />`
- **READ, the `Status` item** (`src/lib/registry/ui/status/status.svelte`). Lines 19–24, its comment: "A polite live region, rendered empty from the first render, so it is in the page before its text changes. A region announces only if it was there before its text changed: mount it first, then set the text." Lines 25–35: a `div` with `role="status"`, `aria-live="polite"`, `aria-atomic="true"`, holding `{text}`. `text` defaults to `""` (line 8).
- **READ, the block's page** (`src/routes/(site)/components/page-states/+page.svelte`, lines 29–30 and 44–51) repeats the rule as a don't: "Mount the loading wrapper at the moment loading starts. Mount it first, then drive `loading`." and "a region mounted and filled at once may be silent."

### 1.2 Why the gate does nothing on a client-side navigation

- **READ, SvelteKit 3.1.0** (`src/runtime/client/client.js`). On a client-side navigation, `navigate()` applies the new route's props (`apply_navigation_result`, line 2190). Svelte then flushes: the new page's components are created and inserted, and their `onMount` callbacks run. `finish_navigation()` (line 2261) awaits that flush, restores scroll, resets focus to `<body>` (`reset_focus`, line 2271), and runs every `afterNavigate` callback (line 2283).
- **READ, the announcer** (`src/runtime/components/root.svelte`, lines 11–18 and 45–56). An `afterNavigate` callback in SvelteKit's root sets `title = document.title`. The announcer is a `div` with `aria-live="assertive"` and `aria-atomic="true"`, mounted after hydration, empty until the first client-side navigation.
- **INFERRED.** `onMount` runs after the component's DOM is inserted, but in the same task. Setting `mounted = true` there schedules one more flush, which Svelte runs before it yields. So on a client-side navigation the status is inserted, and its text set, before the browser renders a frame. The gate separates the two in time only when something else separates them: on a full load, the parser inserts the region and the browser renders it before the module script hydrates.

### 1.3 Seen in three engines (EXECUTED)

The probe lays, in the page, a frame counter (`raf`, counted at the start of each `requestAnimationFrame`), a rendered-frame counter (`rendered`, counted by a message posted from each frame, which runs once that frame's rendering steps are over), and one `MutationObserver` on the document. Each observer callback logs the status's text (`null` while it is absent) and the announcer's text, whenever either changes. On the client-side path it lays a hidden link of its own in the empty-state view and clicks it in the page, as `2ebb49a` does. On the full-load path it lays the same probe with `addInitScript` and loads the loading view.

Today's item (`probe-today.jsonl`):

| Browser | Path | First callback with the status | Its text then | Rendered frames before the text | The announcer's "Projects" |
|---|---|---|---|---|---|
| WebKit | client | 3 | "Loading projects" | 0 (same callback) | callback 4, same frame |
| Chromium | client | 3 | "Loading projects" | 0 (same callback) | callback 4, same frame |
| Firefox | client | 3 | "Loading projects" | 0 (same callback) | callback 4, same frame |
| WebKit | full | 2 | "" | 3 | not written |
| Chromium | full | 2 | "" | 4 | not written |
| Firefox | full | 2 | "" | 2 | not written |

- **EXECUTED.** Both facts of `2ebb49a` held on the client path in all three browsers: the URL was the loading view's, and a mark on `window` survived, so no page loaded.
- **EXECUTED.** The review's finding 1 is confirmed. On a client-side navigation the status enters the DOM already holding "Loading projects", in one observer callback and one frame. SvelteKit's assertive announcer gets "Projects" in the next callback, in the same frame. To the accessibility tree that is a polite region inserted with its text, then an assertive region changed.
- **EXECUTED.** On a full load the status is parsed empty, and its text arrives two to four rendered frames later, from hydration. That is why the old `page.goto` test, and NVDA's passes of it in run 9 (*run 9's memo*, row 22, NVDA pairs passing), told the item from its regression.
- **READ** ([TetraLogical, "Why are my live regions not working?"](https://tetralogical.com/blog/2024/05/01/why-are-my-live-regions-not-working/), 2024-05-01, updated 2026-04-07): "the intended behaviour is **not** to announce any initial content" of a live region, `role="alert"` aside; "make sure that the browser 'sees' the empty live region container first", then add the content "after a short delay". So a polite status inserted with its text is, by design, not spoken. Where a reader speaks it, that is the reader's leniency, not the item's guarantee.

## 2. Whose fault it is

- **INFERRED: the page-states block's, in `page-states-loading.svelte`.** Its gate claims to put the region in the page before its text. It does so only on a full load. On a client-side navigation `onMount` gives no rendered frame, so the gate is empty (§1.2, §1.3). Its comment then asks the app to avoid the case: "rather than mounting it at the moment loading begins". But that is the normal case. A SvelteKit page that loads its data (a streamed promise in `{#await}`, or a fetch started in `onMount`) mounts its loading wrapper at the moment of the navigation, with `loading` already true. An app cannot mount a page's wrapper "before loading starts" without moving it into a layout, which the block does not show. So the item's guarantee fails in the path apps take, and its advice cannot be followed there.
- **INFERRED: not the `Status` item's behaviour.** `Status` renders what it is given. Its rule, "mount it first, then set the text", is right, and its consumers that follow it work: the search field's status is present from the first render and is written only after a typing pause (READ, `search-field.svelte` lines 64–95); pagination's is written only after a press (READ, `pagination.svelte` lines 121–130); the toaster's announcers wait two frames after they are in the document, and two frames after a navigation (READ, `026` decisions 10 and 17; `toast-queue.ts` lines 282–288, 810–832). stage-card and live-console clear and then write on the next frame (READ, `stage-card.svelte` lines 47–54, `live-console.svelte` lines 81–87); their regions were mounted long before.
- **INFERRED: but `Status`'s comment is imprecise, twice.** "Rendered empty from the first render" holds only when the consumer passes `""` first; `text` is rendered from the first render. And "mount it first" does not say how long first must be. In the DOM, "first" can be the same task. For the accessibility tree it must be at least one rendered frame (§5). page-states' gate is that exact misreading. A comment-only fix to `status.svelte` belongs to a separate lane-I item, so that `022au` touches one item.
- **So an app that copied page-states has the fault** (INFERRED) wherever it renders `<PageStatesLoading loading …>` in a page reached by a client-side link: every such page, unless the app keeps the wrapper in a layout and drives `loading`. An app that copied only `status`, and writes text after a user's act or a later event, does not. An app that mounts a `Status` with its text already set has the same silence, by its own use.

## 3. The fixes, ranked

### A. Defer the wrapper's first text by two frames (recommended)

- **The change** (one file, `page-states-loading.svelte`): `onMount` sets `mounted` from a second `requestAnimationFrame` callback, nested in a first, and cancels the pending frame on destroy. Line 61 is unchanged. The comment says why: on a client-side navigation `onMount` runs in the same task as the insertion, and the second frame is the first one after a rendered frame. The trial patch is `trial-two-frames.diff` (about five lines; not committed to the item).
- **Why two frames, not one** (EXECUTED, `probe-one-frame.jsonl`): with one frame, the status was inserted empty and its text came in a later callback, after the announcer, in all three browsers. But the rendered-frame count did not move between them: the text is written in the next frame's animation callbacks, which run before that frame renders. So the accessibility tree still first sees the region with its text. With two frames (`probe-two-frames.jsonl`), the status was inserted empty and one or two frames were rendered before its text, in all three browsers, on both paths. The announcer's "Projects" came first, in an earlier frame.
- **Precedent** (READ): `026` decision 10, "the first write waits two animation frames after the announcers are in the document, so a toaster mounted in the browser still has its regions ready before their text changes", and decision 17, "polite writes two frames later, so they follow SvelteKit's title".
- **Cost** (INFERRED): about five lines in one component. No prop, no token, no dependency. The status speaks about 33 ms later on every path. A full load is unchanged in kind: the server's status is still empty. If `loading` turns false within those two frames, the status stays empty, which is right. In a background tab, animation frames pause, so the text waits until the tab is shown; the toaster behaves the same. `scripts/cost/report.json` takes new sizes at landing (`bun run cost --sizes-only`).
- **For apps that installed page-states** (INFERRED): their copy keeps the fault until they take the fix. No interface changes, so no migration note is required. The changelog's Fixed bullet should show the five lines, because `add page-states` again would also overwrite the block's two pages, which apps edit.
- **What it does not settle** (READ, *run 9's memo* §4.10, row 23): toast S8 writes a polite toast two frames after SvelteKit's title. VoiceOver with WebKit said "Route", the title, and never the toast; VoiceOver with Chrome said one or the other; NVDA passed. Whether VoiceOver drops it, or guidepup's poll misses it, is open until §4.6's caption-panel probe. page-states after fix A is the same shape: an assertive title, then a polite message two frames later. So fix A makes the region sound and the order right, but VoiceOver's verdict on it may follow S8's.
- **The docs.** The block page's don't (§1.1) stays true as advice and becomes unneeded as a rule. Rewording it moves pixels on the page, which needs a visual review. INFERRED: leave the page alone in `022au`, and change only the component's comment; reword the page with 0.14.0's page-standard work.

### B. A status that persists across navigations, in a layout

- **The change:** one loading status rendered in the app's root layout, present in the first HTML, and the wrapper writes its label there (through a context the layout provides) instead of rendering its own `Status`. This is Primer's model: "a single global live region that is available across every page of your application", which "exists in the initial HTML payload" (READ, [`primer/live-region-element`](https://github.com/primer/live-region-element), README, fetched 2026-12-04).
- **Cost** (INFERRED): an interface change. The wrapper gains a required provider, or falls back to its own region when none is mounted (two behaviours to test). Apps must mount the provider in a layout. A changelog entry and a migration note. A full specification, and the layout edit falls in `app-shell` (lane I) or a new item (lane N).
- **It still needs a deferral** (INFERRED). A persistent region is never inserted, but a write in the same task as the navigation lands in the same frame as the assertive announcer, which may cut it off (§4). So B needs A's schedule as well, and adds a provider to it.

### C. A status owned by the app shell, on the toaster's schedule

- **The change:** page-states speaks through the toaster's polite announcer, which `app-shell` already mounts in the first HTML and which already holds polite writes until two frames after `toast.navigated()` (READ, `026` decisions 10, 17 and 23). It would need a new non-visual call on the toast module (an "announce only" path; today every toast call also shows a toast).
- **Cost** (INFERRED): the largest. A new interface on `toast`; page-states would depend on `toast` and on an app wiring `navigating()` and `navigated()`; apps without `app-shell` must mount a `<Toaster>`. A full specification across two items.
- **Gain** (INFERRED): one schedule for every polite message after a navigation, so a toast and a loading status cannot collide. Worth it only if the speech runs show that A's status and a toast, or A's status and the title, still collide.

### D. Defer every `Status`'s first text, in the item

- **The change:** `Status` renders `""` until two frames after mount, whatever `text` is.
- **Cost** (INFERRED): a change to the behaviour of 13 registry consumers (READ, `grep '<Status'`). A visible status given text at mount (`settings-delete.svelte` line 100; the status page's own "Saved" example) would lose its server-rendered text and flash empty, a layout shift and a no-JavaScript loss. It needs a way to tell hydration from a client mount. A specification, lane I, the widest test churn. Not recommended. The comment fix of §2 is the part of D worth taking.

### E. Keep `page.goto` and change nothing

The test passes for the right reason on a full load, but apps reach the state client-side, where the item fails (§1.3). Constitution §4.4 asks for the fix, not a recorded limit. Rejected.

## 4. SvelteKit's announcer against each fix

- **READ** (`root.svelte`, `client.js`; [SvelteKit, "Accessibility"](https://svelte.dev/docs/kit/accessibility), fetched 2026-12-04): after each client-side navigation SvelteKit writes the new page's title to its assertive announcer, and focuses `<body>`. Both happen in `finish_navigation()`, after the new page's `onMount`, in the same task.
- **Today** (EXECUTED, §1.3): the status's text is written first, then the assertive title, in the same frame. A reader that speaks the polite region at all may have it cut off by the assertive one. That is the review's finding 7.
- **Fix A** (EXECUTED, §3 A): the title is written first; the status's text one or two rendered frames later. The polite message queues behind the assertive one instead of being cut off. No conflict in mechanism. The risk left is VoiceOver dropping the second of two close announcements, as in toast S8 (§3 A).
- **Fix B** (INFERRED): same as A, once it takes A's deferral; without it, the same frame as the title, as today.
- **Fix C** (INFERRED): no conflict; its hold already follows the title (`026` decision 17).
- **For every fix** (INFERRED): SvelteKit's focus on `<body>` may make VoiceOver speak the page ("Projects web content …", as run 9's full loads did). That is the app's path too. The rebuilt test should read it as such, not as the status.

## 5. The dry-run fact, and how `022aj` is rebuilt

### 5.1 The fact

The review proposed: "the status is in the page, empty, at least one frame before its text arrives (a `requestAnimationFrame`-stamped observer laid before the window)."

- **EXECUTED.** Counted in animation frames, that fact passes a one-frame deferral (`probe-one-frame.jsonl`: `raf` moved 1 → 2 between insertion and text in Chromium and WebKit), though no frame was rendered between them (`rendered` stayed at 1). So the fact must count **rendered frames**: a counter stepped by a task posted from each animation frame, which runs only after that frame's rendering steps.
- **The fact, stated:** laid before the window, with `rendered` as above: the status (`[data-slot="page-states-loading"] + [data-slot="status"]`) is first seen with empty text, and its "Loading projects" is first seen at a `rendered` count at least one greater than at its insertion.
  - Today's item fails it in all three browsers (0, the same callback). EXECUTED.
  - The one-frame trial fails it (0). EXECUTED.
  - The two-frame trial passes it (1 or 2). EXECUTED.
  - The review's regressed item, with no gate, gives today's DOM (the review, EXECUTED), so it fails too.
- **A second fact, recommended:** the announcer's text is first seen before the status's text. It guards finding 7: a change that writes the status in the same frame as the title fails it. Fix A passes it in all three browsers; today's item fails it. EXECUTED.

### 5.2 The order of work

1. **`022au`, a small change in lane I, after `028` lands.** Fix A in `page-states-loading.svelte`, and its comment. Its check is an end-to-end test that travels with lane I: a sibling of test 18 in `tests/e2e/blocks.spec.ts`, reaching `/view/page-states/loading/` by a client-side link and asserting §5.1's fact, and the second fact, in Chromium, Firefox and WebKit. Seen failing first on today's item (§1.3 shows it will). Proven by mutation: the one-frame version fails it.
2. **`022aj`, rebuilt in lane E, after `022au` lands.** Take `2ebb49a`'s client-side link and its two facts. Add §5.1's two facts, from an observer and counters laid by `page.evaluate` before `sr.after`, and read after the window. Seen failing first: the rebuilt test on the tree before `022au`. Mutations: the one-frame item and the no-gate item each fail the fact. Keep L1, "Loading projects", whole, in the after window. Take the review's finding 7 text into the landing note's "next push run" list: "'Projects' alone in the window is SvelteKit's announcer; it comes first, so the status follows it." Add: "If VoiceOver says 'Projects' and never the status, the row is the same shape as toast S8 (*run 9's memo* §4.10) and waits on that probe."
3. **The next push run** is the evidence: L1 in both VoiceOver pairs and both NVDA pairs. If VoiceOver drops the status as it drops S8's toast, the next step is decided with §4.10's probe result: a reader's own fault, ledgered under `022af`; or a suite fault; or fix C, as a specification.

## 6. Prior art

- **Primer** (READ). Its loading guidance: "The element with `role="status"` must always be rendered, not just when the message should be announced", and "If the completed process results in navigating to a new page, just rely on the browser's default focus behavior" (`primer-design/content/ui-patterns/loading.mdx`, lines 282 and 301). Its live-region element is one global region, in the first HTML, for every page (§3 B). Primer's answer to the route change is a region that never mounts with the page. That is fix B.
- **Carbon** (READ). `Loading` renders a `div` with `aria-live="assertive"` around an SVG titled with its description, from its first render (`packages/react/src/components/Loading/Loading.tsx`, lines 211–221); `InlineLoading` the same, assertive unless inactive (`InlineLoading.tsx`, lines 145–146). Its guidance says "Screen readers hear 'loading' when a spinning icon appears on the screen" (`carbon-website/src/pages/components/loading/accessibility.mdx`, line 56). That is a region inserted with its text, the case TetraLogical says is not to be announced (§1.3). Carbon names no route-change rule. A counter-example: it relies on readers being lenient, and on an assertive region.
- **GOV.UK** (READ). It has no loading component and no client-side router: its services load whole pages, so the browser's page load is the announcement. Where its scripts need a status, they create the region empty when the component initialises and write to it later: Exit this page's `role="status"` span (`exit-this-page.mjs`, lines 116–123, text set on use), and the character count's polite region (`character-count.mjs`, lines 183–193; written on input, after initialisation). Its file upload's polite status is created already holding "No file chosen" (`file-upload.mjs`, lines 135–141). That text is not meant to be announced. GOV.UK's discipline is mount first, write on a later event: the rule `Status` states.
- **INFERRED.** None of the three gives a component-level answer for a loading region mounted by a client-side route. Primer moves the region out of the page. GOV.UK has no client-side routes. Carbon accepts the insertion. Kuiper's own toaster (`026`) is the nearest answer: a region present early, and a two-frame schedule after the navigation. Fix A brings that schedule to the one component that mounts with the page.

## 7. Recommendation

- **Fix A**, the two-frame deferral in `page-states-loading.svelte`, with its comment rewritten to say why. The block's page is left alone (no pixels move).
- **Kind:** small change. One item, no interface change, no token, no dependency. Its check (§5.2, step 1) is seen failing first, and a reviewer who did not write it reviews the built change.
- **Lane:** I. It builds after `028`'s landing frees the lane. `022aj` is rebuilt in lane E after it (§5.2, step 2).
- **Interface:** none. The props and the server HTML are unchanged. The status's text arrives two frames after mount, not in the mount's own task. The changelog's Fixed bullet shows the lines for apps that installed page-states.
- **Queued beside it, not in it:** `Status`'s comment, which should say "first" means at least one rendered frame, and that `text` is rendered from the first render (§2). A comment-only small change in lane I. Fix C waits on the speech evidence of §5.2, step 3.
- **The scorecard:** no row moves on `022au` alone. Row 3 (h) moves with `022aj`'s speech evidence, as the roadmap row says.
