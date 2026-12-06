# Review of 022bv — The message-log test read a stream at one instant (the built change)

Reviews the small change [`specifications/022bv-the-message-log-test-read-a-stream-at-one-instant.md`](../specifications/022bv-the-message-log-test-read-a-stream-at-one-instant.md) and its diff. Also read: `005` decision 11 (the follow's rules), `follow-bottom.svelte.ts` and `message-log.svelte`, the preview's stream (`examples/message-log/variants.svelte`: one word every 40 ms, 70 words), the old `tests/e2e/chat.spec.ts` at `abec4d2`, and the two CI runs' job logs and blob reports. This reviewer wrote neither the specification nor the change (constitution §5).

- **Date:** 2026-12-06
- **Status:** in review; does not land yet: one Medium (the polls no longer bound how late the follow may be)
- **Reviewer:** a reviewer; not the author
- **Reviewed:** branch `worktree-agent-a7420b2870e7a1047`, `dce02d1` on `abec4d2`: `tests/e2e/chat.spec.ts` (+16 −4) and the specification.
- **Re-ran:** Bun 1.4.4, Playwright 1.64.1, in the worktree with the builder's site build (`E2E_PREBUILT=1`, port 4391; the build postdates `abec4d2` and `dce02d1` changes no source). macOS load average 13 to 132 from other agents throughout. Linux runs in Playwright's image (`mcr.microsoft.com/playwright:v1.64.1-noble`, arm64), in a replica of this worktree with its own Linux `node_modules` (`bun install --frozen-lockfile --ignore-scripts`): rehearsal, as `022` Q9 rules. Throwaway specs lived in the session scratchpad and were copied into `tests/e2e/` only for their runs, then removed; each mutation was made in the served chunk (`.svelte-kit/output/client/_app/immutable/chunks/D9LpMbAz.js`), run, and restored, and the chunk compared equal to `build/`'s copy after every run. `git status` clean before this file.
  - `bun run check` → 2506 files, **0 errors, 0 warnings**, exit 0.
  - `bun run lint` → clean, exit 0.
  - `bun scripts/site/release-check.ts --before-ci` → **exit 0**, its four CI-only checks skipped by name.
  - `chat.spec.ts`, all six projects → **42 passed**, 0 failed, exit 0 (39 s).
  - L1 under load, macOS (six `yes` processes, six workers, `firefox-dark`, `--repeat-each 20`): new **20 of 20**; old (`abec4d2`'s) **20 of 20**. macOS does not reproduce the fault.
  - L1 under load, Linux (six busy processes in the container, six workers, `firefox-dark` and `firefox-light`; the host's load average in brackets):
    - **Old and new in one run, interleaved, `--repeat-each 15`** (55 to 67), the fair comparison: old **3 failed of 30**, each at a single read (`148` twice, `132` once); new **30 of 30**. Durations equal: median 15.2 s (old) and 15.5 s (new) in `firefox-dark`, 19.4 s and 19.8 s in `firefox-light`.
    - Old alone, `--repeat-each 25`, twice: **1 failed of 50** (50 to 78), at line 148, CI's line; **4 failed of 50** (67 to 100), at 132 and 148, two each.
    - New alone, `--repeat-each 50` (50 to 132): **88 of 100**; 11 hit the test's 30 s limit (spread over lines 181 to 205 and the `size` helper, the test's whole second half), and **one failed a poll: `chat.spec.ts:144`, "Timeout 2000ms exceeded while waiting on the predicate"**, in `firefox-dark`. New alone, `--repeat-each 25` (72 to 112): **38 of 50**; all 12 failures hit the 30 s limit, none a poll. The 30 s timeouts are the host's load, not the change: L1 runs 15 to 23 s here in both versions, and old alone met no timeout only because it ran at lower load.
  - A per-frame sampler (throwaway spec, the same two streams; finding 1), Linux under the same load, `--repeat-each 25`, both Firefox projects: **50 of 50**. Over 100 streams the real item's longest run away from its end was **2 frames (75 streams) or 4 (25)**, never more, while the same runs in milliseconds reached **467 ms**; the scroll button was shown in **0** sampled frames. macOS, all six projects, 3 each: longest 2 or 4 frames, 18 of 18.

## Acceptance criteria against evidence

The specification's check has three items; the brief adds the CI account and a third mutation.

1. **The account of CI is right** — met (READ). Run 47602820289 (head `6585883`) and run 47675993018 (head `7f5122d`), job `browsers (firefox, 6)` (two workers, shard 6 of 8): each log shows one failure, `[firefox-dark] › chat.spec.ts:118:3`, "Expected: true, Received: false" at `chat.spec.ts:148:47`, then "1 flaky", and `playwright` exits 1. So the first attempt failed, the retry passed, and `failOnFlakyTests` made the job red; the roadmap row's "on every retry" is wrong, as the specification says. The blob reports (`blob-firefox-6`, both still downloadable) give the read at line 148 as **157 ms** in the failing attempt and **15 ms** in the retry (run 47675993018), and **150 ms** and **12 ms** (run 47602820289). The specification quotes the first pair; the second agrees. Run 47675993018 as a whole reads "cancelled" (a newer push superseded it); the job itself is "failure".
2. **The fault is the test's, not the item's** — met (READ, and EXECUTED by mutation). `#onResize` schedules the scroll in the next animation frame, as `005` decision 11 says ("coalesced into one animation frame"), so a single read can land in the frame between a line's growth and its follow. A per-frame sampler of mine (below) shows the real item away from its end for **2 to 4 frames** at the longest in each stream, in all six projects on macOS, and 2 or 4 frames in 100 streams on Linux under load, with the scroll button shown in none of their sampled frames. So the box was behind, never released.
3. **L1 under load: old fails, new passes** — met, with one exception that supports finding 1 (EXECUTED, Linux). Interleaved at the same load, old failed 3 of 30 at its single reads and new passed 30 of 30. Across all my Linux runs the old test failed 8 of 130 at a single read; the new one failed a poll once in 180 runs (line 144, at host load up to 132), and otherwise failed only on the 30 s test limit, which the old test meets too at that load. That one poll failure was not a released follow: in 100 sampled streams at that load the button never showed and the box was never more than 4 frames from its end, but 4 frames took up to 467 ms. A time bound is the wrong unit on a starved runner; a frame count is not (finding 1). The builder's figures (old 3 of 50, at line 132; new 100 of 100) are of the same kind.
4. **Mutation (a), every wheel stops the follow** (`onWheel` sets `following` false on any wheel) — met (EXECUTED): new L1 **failed 3 of 3** in `firefox-dark`, at `chat.spec.ts:160`, the poll after the second stream starts (the old line 148).
5. **Mutation (b), the log stops following during a stream** (the scroll skipped while anything in the box is `aria-busy`) — met (EXECUTED): **failed 3 of 3**, at `chat.spec.ts:144`, the poll after the first stream starts (the old line 132).
6. **My mutation (c), the follow happens but late** — **not met** (EXECUTED; finding 1). The frame callback in `#onResize` was replaced by a `setTimeout`, and L1 run in `firefox-dark`:

   | Mutant | New L1 (`dce02d1`) | Old L1 (`abec4d2`) |
   | --- | --- | --- |
   | each growth followed 1 s later | **passed 5 of 5** | failed 1 of 3 (line 132) |
   | each growth followed 1.5 s later | **passed 5 of 5** | failed 3 of 3 (line 132) |
   | each growth followed 2.5 s later | failed 5 of 5 (line 144) | — |
   | one timer of 1 s, reset by each growth (debounced) | failed 3 of 3 (line 144) | — |

   A late follow that keeps up with the stream on average, scrolling to the then-current end each time, now passes. Only one that falls behind for the whole poll window, or never catches up during the stream, fails.
7. **Follows, then drifts** (my mutation: the follow stops after its fourth growth) — met (EXECUTED): **failed 3 of 3**, at `chat.spec.ts:148`, the poll after the first stream ends. As the specification argues, a box that stops following never comes back while content grows.
8. **A small change** — met (READ). One test file and its one-page specification; no item, token, dependency or interface changes. The check was seen failing first (CI, and the builder's and my Linux runs).

## Findings, most severe first

1. **Medium: L1 no longer bounds how late the follow may be, and `005` bounds it at one frame** (`tests/e2e/chat.spec.ts:57-67`, used at 144, 148, 160 and 165; the specification's "What it cannot hide"). `followed` passes if any of its polls, in 2 s, finds the box at its end. `expect.poll`'s default intervals sample at about 0, 100, 350, 850 and 1850 ms, and the stream's lines come about every 650 ms. A follow that lands a second or more after each growth is at its end at one of those instants. `005` decision 11 promises the scroll in the next animation frame; the real item is away for at most 4 frames. The specification argues only the other half: that a box which has stopped following never returns. Neither it nor the code justifies 2 s against `005`: it is about 13 times the worst gap measured under load (150 ms). The old single read bounded lateness loosely and by accident (a follow 1.5 s late failed it 3 of 3, one 1 s late 1 of 3), and that read is what flaked.
   Failure: each growth followed 1 s or 1.5 s later (setTimeout in `#onResize`) → new L1 passes 10 of 10 in `firefox-dark`; the reader watches each new line arrive below the fold and appear a second later. The old L1 failed the 1.5 s case 3 of 3.
   Fix: bound lateness in frames, which load does not stretch, and keep `followed` for the end state. A sampler started before each stream click and read after the stream ends:

   ```ts
   /**
    * 022bv: the longest run of animation frames the box spends away from its
    * end while a stream grows it. 005 decision 11 follows one frame after a
    * resize, so the real item is away for 2 to 4 sampled frames; a follow a
    * timer late is away for a dozen or more. Counting frames, not
    * milliseconds, holds on a busy runner: a slow frame is still one frame.
    */
   const awayFrames = async (region: Locator, during: () => Promise<void>) => {
     await region.evaluate((el) => {
       const rec = { longest: 0, run: 0, stop: false };
       (window as unknown as { __away: typeof rec }).__away = rec;
       const tick = () => {
         const away = el.scrollHeight - el.clientHeight - el.scrollTop > 8;
         rec.run = away ? rec.run + 1 : 0;
         rec.longest = Math.max(rec.longest, rec.run);
         if (!rec.stop) requestAnimationFrame(tick);
       };
       requestAnimationFrame(tick);
     });
     await during();
     return region.evaluate(() => {
       const rec = (window as unknown as { __away: { longest: number; stop: boolean } }).__away;
       rec.stop = true;
       return rec.longest;
     });
   };
   ```

   with each stream written as `expect(await awayFrames(region, async () => { await click(); await expect(stream).toHaveText("Stream a reply", { timeout: 10_000 }); })).toBeLessThanOrEqual(8)`, in place of the mid-stream wait and poll (lines 143-144 and 159-160), and `followed` kept after each stream (148 and 165) for the end state. The second stream's mid-stream button check (161) moves inside `during`, after a 600 ms wait and before the wait for the stream's end. A follow that is released or lost never returns, so its run grows to the stream's length and fails the bound as the polls did. EXECUTED as a throwaway spec of the same two streams: the real item's longest run was **2 to 4 frames** in all six projects on macOS (18 runs) and in 100 streams in `firefox-dark` and `firefox-light` on Linux under load (where the same runs took up to 467 ms); the 300 ms, 1 s and 1.5 s late follows gave **12 to 26 frames** and failed 9 of 9 (macOS, `firefox-dark`). A bound of 8 leaves twice the worst seen. It also removes the one poll failure seen under load (criterion 3): a starved frame stretches milliseconds, not the frame count. The specification's "What it cannot hide" then gains: "A late follow is caught by the frame count, not by the poll." If the author keeps the poll alone instead, the specification must say that L1 no longer tests the follow's promptness and that `005`'s one frame has no browser evidence, and the roadmap gets a row for it.

2. **Low: the helper's comment claims more than it checks** (`tests/e2e/chat.spec.ts:57-63`). "The box is at its end, or is back there within a moment" reads as a bound; the moment is 2 s.
   Fix text: "022bv: the box reaches its end within 2 s. This proves the follow was not released or lost: a box that has stopped following never comes back while content grows. It does not prove the follow is prompt; `awayFrames` does."

3. **Low: the specification gives one run's timings for "both runs"** (`022bv` "The defect"). Fix text: "In the failing attempt that read took 157 ms (run 47675993018; 150 ms in run 47602820289); in the passing retry, 15 ms (12 ms)."

## Constitution checks

- §4.1 source, not a package: untouched; a test only.
- §4.3 tokens are the one source: no colour or size added.
- §4.4 accessible by default, and proven: L1 still runs in Chromium, Firefox and WebKit, both schemes, and still proves the follow is kept through a stream and released by a wheel up. Its proof of `005`'s one-frame follow is weaker than before (finding 1); that is the evidence §4.4 asks to stay whole.
- §4.5 and §4.6: no dependency; `bun.lock` untouched.
- §5 small change: one test file and its one-page specification; defect, fix and check stated; seen failing first; reviewed here by a non-author.
- §6: nothing pushed or tagged by this review. The scorecard: no row moves (a test change), as the specification says.

## Verdict

Does not land yet: finding 1 (Medium) stands, since the 2 s polls cure the flake but let a follow a second or more late pass, where `005` promises one frame; with a frame-count bound beside the polls (shown to hold under load and to fail every late mutant) it lands, with two Low write-ins.
