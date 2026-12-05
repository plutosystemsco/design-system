# 022au — page-states' loading view mounts its status before loading begins

- **Status:** landed 2026-12-05, after its change review (lands) and, where it moves pixels, its visual review (lands).
- **Date:** 2026-12-05
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency, in one item). Its research is the memo below; no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `028` (lane I's last build before it); `026` decisions 10 and 17 (the two-frame schedule it borrows). `022aj` is rebuilt on it.
- **Stands on:** [page-states' loading status on a client-side navigation](../research/2026-12-04-page-states-status-on-client-navigation.md), cited as *the memo*: fix A, §3 A, and the facts of §5.1. Found by `022aj`'s change review, finding 1 ([review](../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md)).

Terms. A _client-side navigation_ is SvelteKit's router changing the page without loading a new document. A _rendered frame_ is one pass of the browser's rendering steps, with which the accessibility tree is updated.

## The defect

`page-states-loading.svelte` gates its status's text on `mounted`, set in `onMount`, so "the region is in the page before its text changes". On a full load that holds: the server's status is empty, and hydration fills it two to four rendered frames later. On a client-side navigation it does not. `onMount` runs in the task that inserts the component, and the flush it schedules runs before the browser renders. So the status enters the DOM already holding "Loading projects", in one observer callback, in all three engines (EXECUTED, *the memo* §1.3). A polite region inserted with its text need not be announced (READ, *the memo* §1.3, TetraLogical). And SvelteKit's assertive title announcement is written after it, in the same frame, which may cut it off (*the memo* §4).

Apps reach their loading state client-side. So this is the block's fault, not the test's (*the memo* §2).

## The fix

Fix A, in `src/lib/registry/components/page-states-loading.svelte` alone. `onMount` sets `mounted` from a second `requestAnimationFrame`, nested in a first, and cancels the pending frame on destroy. One frame is not enough: its callbacks run before that frame renders, so the tree still first sees the region filled (EXECUTED, *the memo* §3 A). The second frame is the first after a rendered one. The comment above it now says why, and drops the advice to mount the wrapper before loading starts, which an app's page cannot follow.

- **No interface change.** No prop, slot, export or server HTML changes. The status speaks about two frames later on every path. If `loading` turns false within them, the status stays empty.
- **The order.** SvelteKit's announcer has the page's title first; the status's text follows, a rendered frame or more later (EXECUTED, *the memo* §3 A, and the check below).
- **The changelog's bullet** shows the lines by hand, since `add page-states` also overwrites the block's two pages, which apps edit.
- **Not here:** `Status`'s own comment ("rendered empty from the first render"), a comment-only change queued separately; the block page's don't, which stays true as advice (*the memo* §3 A, "The docs").

## The check

New test 18a in `tests/e2e/blocks.spec.ts`, beside test 18, in every engine. From `/view/page-states/`, it lays a rendered-frame counter (a task posted from each animation frame, which runs after that frame renders) and a `MutationObserver` that logs the status's and SvelteKit's announcer's text whenever either changes; then it clicks a hidden link of its own to `/view/page-states/loading/`, so the router navigates client-side. It asserts: the loading view's URL, and no page load; the status is first seen empty; at least one rendered frame passes between its insertion and "Loading projects"; and the announcer's "Projects" is seen before the status's text.

## Landing notes

Built 2026-12-05 by a lane-I builder, after `019h`, in the same worktree. Runs used `E2E_PREBUILT=1` on a port of its own, and a rebuild after each source change.

### Seen failing first (EXECUTED)

- **18a on the base item:** 3 of 3 failed (`chromium-light`, `webkit-light`, `firefox-light`), on "the status is first seen empty": received "Loading projects".

### Proven by mutation (EXECUTED, a rebuild each, then restored)

- **One frame** (`mounted` set from a single `requestAnimationFrame`): 18a failed in all three, on "rendered frames between the status's insertion and its text": received 0. The memo's finding, held.
- **No gate** (`text={loading ? label : ""}`): 18a failed in all three, on "the status is first seen empty".

### After the fix (EXECUTED)

- `blocks.spec.ts`'s page-states tests (18, 18a, 19 to 22), all six projects: 36 of 36. 18a repeated ten times in each engine: 30 of 30.
- **The look:** the block's page at 1440 and 390, light and dark, base against change: each pair differs only in the footer's commit hash (76 × 17 px). No pixel of the page moves; no visual review is needed.
- `static/r/` and `static/v0.13.0/r/`: `page-states.json` alone changed. `bun run cost --sizes-only`: `page-states`'s source hash changed; its measured sizes did not (the measured page does not use the loading wrapper). `bun scripts/site/thumbnails.ts --hash-only` rewrote the manifest; no picture changed.
- **The scorecard:** no row moves on `022au` alone; row 3 (h) moves with `022aj`'s speech evidence.

### What the next push run must show

`022aj`, rebuilt on this change, carries the speech evidence; its notes say what each pair must show.
