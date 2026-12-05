# 022aj — page-states reached by a client-side link

- **Status:** built 2026-12-04 (`2ebb49a`, held by its change review, finding 1); rebuilt 2026-12-05 on `022au` with two more facts; waits for its change review. Lane E (one speech test), built by the lane-I builder with `022au`, in the speech test's file alone.
- **Date:** 2026-12-04
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes one test, `tests/sr/page-states.sr.ts`, and no item. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022` decision 11 (the test), `022q` (which deferred the client-side navigation), `022aa` (`appears()`'s bound), `022au` (the item's fix; [the memo on it](../research/2026-12-04-page-states-status-on-client-navigation.md), cited as *the 022au memo*, §5).
- **Found by:** [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md), cited as *the memo*: row 22, §4.9, §8 item 3. The roadmap's `022aj` row.

Terms. A _client-side navigation_ is SvelteKit's router changing the page without loading a new document. A _window_ is one named capture of phrases (`022q`).

## The defect

**What failed (READ, the memo, row 22).** page-states' test, "the loading state's status says Loading projects", failed L1 in both VoiceOver pairs, 3 of 3 attempts, in all three samples. Each window held "Projects web content. You are currently on web content. To enter the web area, press Control-Option-Shift-Down Arrow." That is VoiceOver reading a newly loaded page.

**Why (READ, the test).** The window's action was `page.goto("/view/page-states/loading/")`, a full page load. The status takes its text as the loading component mounts. So the status is filled while VoiceOver reads the new document. No app reaches its loading state that way. A loading state follows a client-side navigation. `022q` deferred that change; this is it (the memo §4.9). The class is _suite_: the test is at fault, and whether the item then passes is the next run's evidence.

**What the item does (READ, `page-states-loading.svelte`).** The status renders empty, and its text arrives after mount, so the region is in the page before its text changes. A client-side navigation is the case it is built for.

## The fix

All in `tests/sr/page-states.sr.ts`. Nothing in `src/` or `static/` changes.

1. **Before the window,** the test lays two things in the empty-state view: a mark on `window`, which a page load would wipe, and a link to the loading view. The link is `hidden`, so it is not in the reader's tree, and is the test's own: the empty-state view has no link to its loading view, and the view is not lane E's to change.
2. **The window's action** activates the link with `click()` in the page. Neither focus nor the pointer moves, so the window hears no focus change of the test's making. SvelteKit's router takes the click (`@sveltejs/kit` 3.1.0, `client.js`: a click on any anchor under `document.documentElement`), and the loading view mounts.
3. **The wait** is for the loading component, `[data-slot="page-states-loading"]`, bounded by `appears()`. The old wait, the view's ready mark, belongs to the layout, which stays across a client-side navigation, so it would prove nothing.
4. **Two facts** follow the window: the URL is the loading view's, and the mark survived (no page load). A dry run fails on either.
5. **The judgement is unchanged:** L1, "Loading projects", whole, in the after window.

**What the window may also hear.** On a client-side navigation SvelteKit's route announcer, an assertive live region, says the new page's title. Both views are titled "Projects" (EXECUTED, below: the announcer held "Projects" after the click). Every SvelteKit app that installs page-states hears the same. L1 asks only that "Loading projects" is spoken whole.

6. **Two more facts (the rebuild, `022au`).** Before the window the test also lays a rendered-frame counter (a task posted from each animation frame, which runs after the frame renders) and a `MutationObserver` that logs the status's and SvelteKit's announcer's text whenever either changes. After the window, two facts read the log (*the 022au memo* §5.1):
   - the status is first seen empty, and at least one rendered frame passes before its "Loading projects";
   - SvelteKit's announcer has "Projects" before the status has its text.

   So a dry run tells the item from its regression: the held build passed on the regressed item (the review's finding 1), and this one does not.

## The check

The four facts, in the dry speech run. With the facts added and the old `page.goto` kept, the test fails in a dry run; with the link, it passes in all three browsers. On the item before `022au`, the two new facts fail; on `022au`'s item, all four hold.

## Landing notes

Run in this worktree on `52b6f41` with `022ai`, macOS, Playwright 1.64.1. The site was built once; each run is `SR_DRY=1 E2E_PREBUILT=1 E2E_PORT=4291`.

**Failing first (EXECUTED).** The old body with the no-page-load fact added, `chromium`: 1 failed, the dry run's DOM facts `["the loading view was reached without a page load"]`.

**After (EXECUTED).**

- `page-states`, dry, `webkit`, `chromium` and `firefox`: 3 passed.
- A throwaway probe after the window, removed before the commit: in all three browsers the status held "Loading projects", SvelteKit's announcer held "Projects", and focus was on `<body>`.
- `sr-static.test.ts` and `sr-items.test.ts`: 13 of 13.

**What the next push run must show.** page-states under each pair:

- the after window no longer holds "Projects web content … press Control-Option-Shift-Down Arrow";
- if it holds "Loading projects" whole, L1 passes, and row 22 is closed in both VoiceOver pairs;
- if it does not, the window's phrases are the next memo's evidence on the item, with a test that now reaches the state as an app does. "Projects" alone in the window would be SvelteKit's announcer, which an app's navigation also makes;
- NVDA's two pairs passed the old test; they should still pass.

**The scorecard:** no row moves (a test change).

### The rebuild on `022au` (2026-12-05, EXECUTED)

Built by the lane-I builder after `022au`, in its worktree, on `2ebb49a`'s test: its link, its wait and its two facts are kept word for word; the counter, the observer and the two new facts are added. Only `tests/sr/page-states.sr.ts` changes, with this record and the roadmap row. Runs used `SR_DRY=1 E2E_PREBUILT=1` on a port of its own, `chromium`, `webkit` and `firefox`.

- **Seen failing first,** on the item before `022au` (its fix reverted, the site rebuilt): 3 of 3 failed, each on both new facts, "the status is first seen empty, and a rendered frame passes before its text" and "SvelteKit's announcer has the title before the status has its text".
- **Mutations** (a rebuild each, then restored):
  - **one frame** (`mounted` from a single animation frame): 3 of 3 failed, on the first new fact alone; the announcer came first.
  - **no gate** (`text={loading ? label : ""}`): 3 of 3 failed, on both new facts.
- **After,** on `022au`'s item: 3 of 3 passed.
- `sr-static.test.ts`, `sr-items.test.ts`, `sr-harness.test.ts` and `mutations.test.ts`: 129 of 129. `bun tests/sr/mutations/write-expected.ts` rewrote nothing (no patch touches page-states).

**What the next push run must show,** as the held build's list says, and (*the 022au memo* §5.2):

- the after window no longer holds "Projects web content … press Control-Option-Shift-Down Arrow";
- "Loading projects" whole, so L1 passes, in all four pairs; row 22 closes in both VoiceOver pairs;
- "Projects" alone in the window is SvelteKit's announcer; it comes first, so the status follows it;
- if VoiceOver says "Projects" and never the status, the row is the same shape as toast S8 (*the memo* §4.10) and waits on that probe;
- NVDA's two pairs, which passed the old test, still pass;
- the four facts are checked only in a dry run; a real run judges L1.

**The scorecard:** row 3 (h) moves with this speech evidence, as the roadmap row says.
