# 022bv — The message-log test read a stream at one instant

- **Status:** built 2026-12-06; waits for its change review. Lane I (message-log's own test).
- **Date:** 2026-12-06
- **Author:** a lane-I builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes one test, `chat.spec.ts`'s L1 ("it follows an appended turn and a streamed reply; …"). No item, example or page changes. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `005` (decision 11, the log's follow rules: "a `ResizeObserver` on the log, coalesced into one animation frame"), `022o` (L1's wait for a wheel to rest).
- **Found by:** the push runs 47602820289 and 47675993018 on `release/0.13.0` (2026-12-06). The roadmap's `022bv` row.

Terms. The **follow** is the log's rule that keeps its end in view as content arrives. The **gap** is how far the box sits from its end: `scrollHeight − clientHeight − scrollTop`. L1 counts the box at its end when the gap is 8 px or less.

## The defect

**What CI showed (READ, the job logs and the blob reports).** In both runs, `browsers (firefox, 6)` failed L1 in `firefox-dark` at `chat.spec.ts:148`: "expected true, received false" for `atEnd`, read once, 600 ms after the second "Stream a reply". The retry passed both times, so the job failed as flaky (`failOnFlakyTests`). The roadmap row's "on every retry" is not what the logs say. In the failing attempt that read took 157 ms; in the passing retry it took 15 ms. The runner was busy.

**Whose fault: the test's.** The item does what `005` decision 11 says. A streamed word that starts a new line grows the log by about 22 px. The resize observer fires in that frame's rendering step, and the follow scrolls in the next frame. Between the word and that scroll, the gap is more than 8 px. A single read that lands there sees `atEnd` false, though the box is following.

**Measured (EXECUTED).** A sampler in the page, every 2 ms, through two streams, in Playwright's Linux image (`mcr.microsoft.com/playwright:v1.64.1-noble`, Firefox, `E2E_PREBUILT=1`) and in macOS Firefox:

- Each stream leaves the end about 7 times: the new turn (gap 42), its second line (21), then a line about every 650 ms (21 or 22). The third line comes about 740 ms after the click.
- At rest, each gap closes in 17 to 35 ms. Under load (six busy processes in the container, two to six workers), gaps lasted 80 to 150 ms.
- The scroll button stayed hidden through every gap. So `following` never fell: the box was behind, not released.

L1 reads at 600 ms. On a busy runner the click, the wait and the read drift by 50 to 200 ms, onto the third line's gap. Lines 132 and 148 read the same moment of two streams, so both can fail. Under load in Linux Firefox the old test failed 3 of 50, all at line 132 (EXECUTED); CI's two failures were at 148.

Lines 136 and 153 read once after the stream ends. They pass today only because the last word does not start a line. A font that wraps it would open the same gap there.

## The fix

All in `tests/e2e/chat.spec.ts`.

1. A helper, `followed(region)`: polls `atEnd` until it is true, for up to 2 s.
2. L1's four reads during or just after a stream (the old lines 132, 136, 148, 153) use it in place of one read.

**What it cannot hide.** A box that is not following never comes back to its end while content grows: the gap only widens, and nothing else scrolls it. So each poll still fails a box that has stopped following, at the same steps the single reads did. The checks beside them stay: the button hidden mid-stream and after it (it shows only when the box is neither following nor at its end), the read after a wheel down at the end (one read: nothing grows there), and the rest of L1 unchanged. The append's check already polled; the stream's now match it.

## The check

- **L1 under load in Linux Firefox** (Playwright's image, `firefox-dark` and `firefox-light`, six busy processes, six workers). Old test: fails at least once. New test: passes every run.
- **Two mutations** of the built item, each with the new test, which must fail: (a) the follow never scrolls on a resize; (b) a wheel down releases the follow, the case the old line 148 guarded.
- L1 and the rest of `chat.spec.ts`, message-log's keyboard and primitive tests, in all six projects.

## Landing notes

Built in a lane-I worktree on `abec4d2` (`release/0.13.0`), Bun 1.4.4, Playwright 1.64.1, `E2E_PREBUILT=1`. Linux runs are in Playwright's image (`v1.64.1-noble`, arm64), on the site built on this Mac. That is rehearsal, as `022`'s Q9 ruled; CI is the evidence. The host was loaded by other builds throughout (load average 30 to 107 on 10 cores).

**Reproduced first (EXECUTED).** Without load, the old L1 passed 40 of 40 in macOS Firefox and 20 of 20 in Linux Firefox. Under load in Linux Firefox (six busy processes, six workers, both schemes, 50 runs) it **failed 3 of 50**, each at line 132, "expected true, received false". The sampler showed why (§ The defect): the button stayed hidden through every gap, and each stream ended at its end.

**After (EXECUTED).** The new L1 under the same load: **100 of 100** passed.

**Mutations (EXECUTED).** Each was made in the built chunk in the container, run three times in `firefox-dark`, then undone (the file compared equal after):

- (a) a wheel down releases the follow (`onWheel` sets `following` false on any wheel): failed 3 of 3, at the poll after the second stream starts (the old line 148).
- (b) the follow does not scroll while anything is `aria-busy` (a log that follows turns but not a streamed reply): failed 3 of 3, at the poll after the first stream starts (the old line 132).

**The gate (EXECUTED, macOS).** `check` 0 errors, 0 warnings; `lint` clean; `lint-literals` 0 literals; `release-check --before-ci` exit 0, four checks skipped by name. `chat.spec.ts` in all six projects: **42 of 42**. Message-log's keyboard and primitive tests (the fixture's stops, End and ArrowUp, Enter on the button, the stops' sizes, the looping-animation sweep) in all six: **30 of 30**, macOS WebKit included. `test:unit`: 2,679 of 2,680; the one failure was `thumbnails.test.ts`'s "the component page template stales every example item" at 5.8 s against bun's 5 s limit, under the host's load. It passed alone with a 30 s limit (16 of 16). This change touches no file it reads.

**Not changed, noted.** The follow lags a growth by one painted frame: the resize observer runs after layout, and the scroll waits for the next frame. Scrolling inside the observer's callback would close the gap before paint, and could not loop the observer, since a scroll does not resize the log. That would change the item, not fix a fault. It is left for a later change to weigh.

**What the next push run must show.** L1 passes in `firefox-dark` and `firefox-light` without a retry. If it fails again at a `followed` poll, the box really stopped following, and the item is at fault.

**The scorecard:** no row moves (a test change).

**The change review:** waits.
