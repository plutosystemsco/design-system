# 022ao — NVDA's "Unable to focus … Nightly" retries once

- **Status:** landed 2026-12-04, after its change review (land). Lane E (the speech harness).
- **Date:** 2026-12-04
- **Author:** a lane-E builder
- **Kind:** small change (`context/README.md`: a fix with no interface change, no new token or dependency). It changes how `Sr.open()` handles one error from guidepup's NVDA web-content helper, and no item. No research memo of its own and no spec review. Its check is seen failing first, and the built change is reviewed by someone who did not write it (constitution §5).
- **Depends on:** `022ad` (the bounded helper, its evidence and its `[sr]` line), `022q` decision 3 (`open()`'s cover).
- **Found by:** [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md), cited as *the memo*: row 30, §5 ("New"), §8 item 8. The roadmap's `022ao` row.

Terms. The _helper_ is `navigateToWebContent()`, which `@guidepup/playwright` 0.21.0 adds to the reader (`022ad`). _N-ff_ is NVDA with Firefox. An _attempt_ is one run of a test, its retries counted apart.

## The defect

**What happened (READ, the memo, row 30 and §5).** "Unable to focus the application window with name "Nightly" … after 10 attempts" took three attempts, all N-ff, in the landing run and run 9: pagination P2, toast S3, and one attempt of the error summary's second submit. Each test's next attempt got past it. Run 10's failed jobs had none. READ, run 9's log: `Error: Unable to focus the application window with name "Nightly" or title "Action" after 10 attempts.` (nvda (firefox, 3)) and `… title "Buttons" …` (nvda (firefox, 2)).

**What guidepup does (READ, `node_modules/@guidepup/playwright/lib/navigateNVDAtoWebContent.js`).** Before it clicks the page, `focusBrowser` asks NVDA for the window's title. If it is not the browser's, it presses Alt+Escape and asks again, up to 10 times, 500 ms apart, then throws that message (line 42). "Nightly" is Playwright's Firefox.

**What the harness does (READ, `tests/sr/sr.ts`, `toWebContent`).** `022ad` bounds the helper. It treats a stall and "VoiceOver not running" as not ending, and throws any other error on. So this error fails the attempt at once, before any window, with guidepup's bare message. Playwright's retry then starts a new browser and NVDA: in every case seen, that got past it. The attempt is lost, and the job reports a flaky test.

## The fix

All in `tests/sr/sr.ts`. guidepup is not changed. Nothing in `src/` or `static/` changes.

1. **Matched whole, under NVDA only.** `UNFOCUSED` is guidepup's message as a pattern: `^Unable to focus the application window with name ".*" or title ".*" after 10 attempts\.$`. Its two quoted parts are the browser's name and the page's title. Any other wording, another count, or the same message under VoiceOver is thrown on, as before.
2. **The evidence is kept first.** What NVDA said while it switched windows (the last 10 distinct phrases of its log, each read bounded by `LOG_MS`, as `022ad`'s stall evidence) is the window `open: unfocused`, with its item text beside it. Its last phrase goes into the outcome.
3. **One retry.** The page is brought to the front, then the helper runs once more, bounded by `HELPER_MS` (60 s). NVDA is not restarted. `open()`'s cover is still laid, so the retry's click is checked as before. The first helper threw before its click (`focusBrowser` comes first), so no click reached the page.
4. **The outcome is recorded.** The window `open: retry` and a `[sr]` line say `open: navigateToWebContent() threw "Unable to focus …" after N s; retried once, and the helper ended; NVDA last said "…" before the retry (first N s, retry N s)`.
5. **A second failure is X0, by name.** If the retry throws `UNFOCUSED` again, or stalls, the test fails as X0: `…, and again on its one retry: …`, through `judge()`, so `faults.json` carries it. Any other error from the retry is thrown on.
6. **Bounded.** One retry. The worst case is the first throw (about 10 to 20 s of window switches, INFERRED from guidepup's loop), two 5 s log reads, and a 60 s retry: inside the suite's 5-minute test timeout.

**What it cannot hide.** The error comes from guidepup's window switch, before the test opens any window or reads any speech. The test's windows and rules are unchanged. A retry that cannot find the browser either still fails the test.

## The check

`tests/unit/sr-harness.test.ts`, "022ao", with the fake reader and page `022ad` uses:

- the pattern holds guidepup's message for any name and title, and not a short form, a count of 9, a missing full stop, or an `Error:` prefix;
- it throws once, then ends: two helper calls, no `stop()`, the page brought to the front, no fault, the cover lifted, `open: unfocused` and `open: retry` recorded, a `[sr]` line;
- it throws twice: X0 naming both, two helper calls only;
- the retry stalls: X0 within the bound;
- the retry throws another error: thrown on;
- another NVDA error (the short form, a count of 9, "NVDA is not running"): thrown on, one call, no windows;
- the same message under VoiceOver: thrown on, no retry, no restart;
- an NVDA stall: still X0 at its bound, no retry (`022ad`).

## Landing notes

Run in this worktree on `52b6f41` with `022ai`, `022aj` and `022al`, macOS, Bun 1.4.4.

**Failing first (EXECUTED).** With the tests written and `sr.ts` unchanged, the file could not load (`Export named 'UNFOCUSED' not found`). With only the pattern exported: 4 of the 8 new tests failed, the four that retry; the four that throw on, or keep `022ad`'s stall, passed. They pin behaviour that must not change.

**After (EXECUTED).** `sr-harness.test.ts`: 42 of 42.

**What the next push run must show.** In the `nvda (firefox, …)` logs:

- if guidepup cannot focus "Nightly", a `[sr] … retried once, and the helper ended …` line, and the test going on in the same attempt. Its `phrases.json` holds `open: unfocused`: the window titles NVDA spoke in place of Firefox's;
- or an X0 starting `open: navigateToWebContent() threw "Unable to focus the application window with name "Nightly"`, then `, and again on its one retry:`. Then the retry did not help, and the next memo should read the titles in `open: unfocused`;
- no attempt failing on guidepup's bare "Unable to focus …" message;
- NVDA with Chromium: unchanged. Its helper error, if it ever comes, takes the same path.

**The scorecard:** no row moves (a harness change).

**The change review** ([`../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md`](../reviews/022ai-022aj-022al-022ao-run-9-small-changes-pr-2026-12-04.md)): land. Its Low stands as a note: the worst case before the first window is about 130 s, not the 10 to 20 s written above (finding 2). Landed by cherry-pick without `022aj`, which its review held (finding 1, High).
