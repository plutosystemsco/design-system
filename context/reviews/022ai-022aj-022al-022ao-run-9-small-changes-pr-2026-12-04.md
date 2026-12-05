# Review of 022ai, 022aj, 022al and 022ao — run 9's lane-E small changes

- **Date:** 2026-12-04
- **Status:** in review. Does not land yet: finding 1 stands, against `022aj` alone. `022ai`, `022al` and `022ao` land.
- **Reviewer:** a reviewer; not the author
- **Reviewed:** four commits on `52b6f41` (`release/0.13.0`), branch `worktree-agent-a983f8ccad6e1d6bc`: `41760a8` (`022ai`), `2ebb49a` (`022aj`), `f9b7a68` (`022al`) and `94482c1` (`022ao`). Each was read with its one-page specification. I also read the specifications they stand on (`022` decision 11, `022l`, `022q`, `022aa`, `022ad`, `022ag`) and [the ninth matrix run](../research/2026-12-04-the-ninth-matrix-run.md) (§1, rows 22, 27, 28, 30 and 31, §4.9, §4.13, §5, §8). For the sources, I read `@guidepup/setup` 0.29.2 (`setup.js`, `enableDoNotDisturb.js`, `retryOnError.js`, `runAppleScript.js`, `logging.js`), `@guidepup/record`'s `record.js`, `@guidepup/playwright` 0.21.0's `navigateNVDAtoWebContent.js`, `page-states-loading.svelte`, `status.svelte` and the loading view.
- **Re-ran:** in the worktree, macOS, Bun 1.4.4, Playwright 1.64.1.
  - `bun run check` → 2442 files, 0 errors, 0 warnings, exit 0.
  - `bun run lint` → clean, exit 0.
  - `bun test ./tests/unit` → 2050 pass, 0 fail, 72 files, 43.9 s, exit 0. No file hit the 5 s test timeout, so none was re-run at 30 s.
  - `bun scripts/site/release-check.ts --before-ci` → exit 0, with its four named skips.
  - `E2E_PORT=4297 SR_DRY=1 bun run test:sr --project=chromium` (a fresh build) → 87 passed, 1.2 min, exit 0.
  - `E2E_PREBUILT=1 … --project=webkit` → 87 passed, 1.5 min, exit 0.
  - `firefox`, the page-states and dropdown files alone → 4 passed.
  - **Failing first, reproduced** (a `git archive` copy of HEAD in the scratchpad, each file put back as `52b6f41` had it):
    - `022ai`: `workflow.test.ts` against the old `matrix.yml` → 3 fail (`022i`'s order, `022l`'s TCC step, `022ai`), 29 pass. That is the landing notes' three.
    - `022aj`: the old `page.goto` with the new facts, dry, `chromium` → fails on "the loading view was reached without a page load".
    - `022al`: `sr-static.test.ts` against the old dropdown file → 1 fail, `["dropdown-menu.sr.ts:81"]`.
    - `022ao`: the old `sr.ts` with only `UNFOCUSED` exported → 4 fail (the four that retry), 38 pass.
  - **Mutations** (each EXECUTED, each restored):
    - `022ai`: retrying any failure → 2 tests fail. A third attempt after a second refusal → 1 fails.
    - `022ao`: dropping the NVDA-only guard → the VoiceOver test fails. Dropping the `^` anchor → the pattern test fails.
    - `022al`: the first ArrowUp swallowed in the page, dry, `chromium` → fails on "the parent item "Invite users", focused after ArrowUp, is visible within 10 s", the builder's probe result.
  - **`022ai`'s wrapper, driven end to end.** `package.json`'s `sr:setup` pointed at a scripted shell stand-in, with `GITHUB_OUTPUT` set:

    | Attempts | Exit | Runs | `GITHUB_OUTPUT` | `[sr:setup]` lines |
    |---|---|---|---|---|
    | pass | 0 | 1 | empty | none |
    | refusal, pass | 0 | 2 | `retried=true` | attempt 1 named; "attempt 2 of 2 exited 0." |
    | refusal, refusal | 1 | 2 | `retried=true` | both; "… again." |
    | other error (exit 2) | 2 | 1 | empty | none |
    | refusal, other (exit 2) | 2 | 2 | `retried=true` | "… exited 2: another error, above." |
    | refusal, then SIGKILL | 137 | 2 | `retried=true` | "… exited 137: another error, above." |

    `--macos-record` reached each attempt as `--ci --macos-record`. Bun's `exited` gives 137 for a killed child, not `null`, so a killed set-up cannot exit 0.
  - **`022aj`'s status, observed** (finding 1). A `MutationObserver` and a `requestAnimationFrame` counter were laid before the window, dry, in all three browsers. The status's insertion and its text arrive in the same observer callback, in the same frame. Next comes SvelteKit's announcer, set to "Projects". With the item regressed (`text={loading ? label : ""}`, no mount gate), the dry test still passes, and the status is inserted holding "Loading projects" in that same frame. Under `vite preview`, the regressed build's server-rendered status holds "Loading projects"; the built one's is empty.
  - **Landing apart.** `f9b7a68` and `94482c1` cherry-pick cleanly onto `41760a8` without `2ebb49a` (a scratch clone).

## Acceptance criteria against evidence

### `022ai` — the reader set-up step retries once

1. One retry, and only for the refusal, matched by its whole sentence on a failed attempt. Met, EXECUTED: the table above and `sr-setup.test.ts` (11 of 11). Also READ: in guidepup 0.29.2 the sentence reaches the output only through `handleSetupError`'s `Cause:` line. That is the fatal path, so it cannot appear beside a different fatal error.
2. A second attempt's code is the step's, and there is no third. Met, EXECUTED (the table and a mutation).
3. The first attempt's output stays in the log, above the retry's. Met, EXECUTED: the output is streamed through, and each attempt's `$ … sr:setup` banner and its `[sr:setup]` lines keep them apart. One caveat on the last line: finding 6.
4. `retried=true` drives the TCC step, so it prints after a recovered refusal. Met, READ: `if: ${{ failure() || steps.setup.outputs.retried == 'true' }}`. Naming `failure()` drops the implicit `success()`, so the step runs on a recovered retry. Every command in the step ends `|| true`, so on that path it cannot fail a passing job. What it prints is the state after the retry: finding 5.
5. Bounded: two attempts, `timeout-minutes: 10`. Met, READ and INFERRED. A refusal is at most five 35 s `execFile` runs plus delays (READ, `runAppleScript.js`), which fits run 10's 205 s. Two of them fit in 600 s. If the step times out, `failure()` still prints TCC.
6. No other set-up failure is retried. NVDA's step is still `bun run sr:setup`. `sr:setup` is still `guidepup setup --ci`. Met, EXECUTED (`workflow.test.ts`, 46 of 46 with `release-check`).
7. No injection risk. Met, READ. The new `run:` interpolates nothing. The step's output is a constant written by the script, and it is read only in an `if:` expression. Guidepup's output never reaches `$GITHUB_OUTPUT`.

### `022aj` — page-states reached by a client-side link

1. The test reaches the loading view client-side, and a dry run fails on a page load. Met, EXECUTED (failing first, reproduced; 3 browsers pass).
2. The judgement is unchanged: L1, "Loading projects", whole, in the after window. Met as code, READ. Not met in effect, EXECUTED: on this path the window can no longer tell the item from its regression (finding 1).
3. SvelteKit's announcer cannot be taken for the status. Met, READ and EXECUTED. The announcer says "Projects" (the probe). L1 matches the whole message inside one phrase (`holdsWhole`, `rules.ts:214`), so "Projects" alone never holds "Loading projects". The announcer can still interrupt the status: finding 7.
4. Neither focus nor the pointer moves. Met, READ (`click()` in the page on a `hidden` anchor) and EXECUTED by the builder's probe (focus on `<body>`).

### `022al` — the dropdown speech test waits after each key

1. After End, a bounded wait for focus on "Sign out". After ArrowUp, a bounded wait for focus on the parent. If End's wait fails, ArrowUp is not pressed. Met, READ (`dropdown-menu.sr.ts:83–97`) and EXECUTED (the swallowed-key mutation names ArrowUp).
2. A timed-out wait is an X0, judged once the window is recorded. Met, READ: `appears()` defers into `late`, and `listen()` judges `late` after the window (`sr.ts:497`). A dry run fails on the fact.
3. O3s judges what it judged. Met, READ. The waits sit in the unjudged `parent` window. The fact before ArrowRight, the sub-menu's bounded wait, the `escape` window and `O3s(after, PARENT, focused)` are byte-for-byte as before.
4. `pressesInARow` holds for the dropdown file, and its fixtures pass. Met, EXECUTED (7 of 7). It is an adjacency lint, not a proof of a wait (finding 3). Toast S6 and pagination P3 are left to `022at`, as the design lead queued.

### `022ao` — NVDA's "Unable to focus … Nightly" retries once

1. `UNFOCUSED` is anchored and matches guidepup's template whole. Met, READ (`navigateNVDAtoWebContent.js:42`: `Unable to focus the application window with name "${applicationName}" or title "${pageTitle}" after ${10} attempts.`) and EXECUTED (the pattern test; the unanchored mutation fails it).
2. NVDA only. Met, READ (`nvda &&` at both the match and the branch) and EXECUTED (the mutation without the guard fails the VoiceOver test).
3. The first failure's evidence is kept before the retry. Met, EXECUTED: `open: unfocused`, its item text, and the last phrase in the outcome. Under NVDA nothing is stopped, so the log is still there to read.
4. One retry, bounded by `HELPER_MS`. A second `UNFOCUSED` or a stall is X0 through `judge()`. Any other error is thrown on. Met, EXECUTED (8 tests, 42 of 42).
5. No window's speech is skipped or shifted. Met, READ. The retry runs inside `open()`, before any window. Every window clears guidepup's log at its start (`listen()`, `sr.ts:466`). So the first helper's switch phrases, which guidepup's second helper copies and restores, cannot reach a window. The cover is still laid. The first helper threw inside `focusBrowser`, before its `click()`, so `liftCover`'s `hit` reads the retry's click alone. `sr.windows` is only recorded (in `phrases.json` and the fault message). No rule reads it.
6. `022ad`'s stall X0 is unchanged. Met, EXECUTED: an NVDA stall is still "did not end within …", with one helper call. The VoiceOver restart path is reached only when `nvda && unfocused` is false.

### Each fits a small change, and each check was seen failing first

All four, met. None changes an item's interface, a token or a dependency. Nothing under `src/`, `static/` or `tokens/` changes (READ, `git diff 52b6f41 HEAD --stat`). Each touches one test, the harness or one workflow step. Each landing note's failing-first count was reproduced above. The scorecard: no row moves, which is right for test and CI changes.

## Findings, most severe first

1. **High — `022aj`: on a client-side navigation the status is inserted and filled in one task, so L1 cannot tell the item from its regression** (`tests/sr/page-states.sr.ts:38–48`; `page-states-loading.svelte:28–35, 61`). The spec's premise is "the region is in the page before its text changes. A client-side navigation is the case it is built for." The component's own comment says otherwise: "Mount this component before loading starts and drive `loading`, rather than mounting it at the moment loading begins." The loading view mounts it at the moment of navigation.
   Failure: EXECUTED. In Chromium, WebKit and Firefox, the status's insertion and its "Loading projects" arrive in one `MutationObserver` callback, in one animation frame, before any render. To the accessibility tree that looks like a region inserted with its text. The regressed item (no mount gate) gives the same DOM in the same frame, and passes the dry test. The old `page.goto` path told them apart. Its server-rendered status was empty for the item and full for the regression, and hydration filled it in a later task. So under a reader that announces a region inserted with text, the new test passes a regressed item. Under one that does not, it fails a sound one. Either way its verdict no longer turns on the item's guarantee. This is what the brief asked to rule out: "the client-side link cannot pass if the item regresses".
   Fix: do not land `2ebb49a` as it stands. Recommended, in order:
   (a) Add a dry-run DOM fact to the test: the status is in the page, empty, at least one frame before its text arrives (a `requestAnimationFrame`-stamped observer laid before the window). It fails today, so the failure is seen first.
   (b) Send the view to the design lead as an item question. On a client-side navigation, the loading view must have the region in place before loading begins, as the component's comment asks: for example, the region in a part that persists across the navigation, or the component mounted with `loading` false and set true a task later. That is a lane-I small change. Once it lands, this test reaches that state and (a) passes.
   Until then, keep `page.goto`, and keep row 22 open. Do not class it _suite_.

2. **Low — `022ao`: the spec's bound arithmetic understates the worst case** (`022ao` "The fix" 6). It puts the first throw at "about 10 to 20 s". But the first helper can run up to `HELPER_MS` (60 s) before it throws `UNFOCUSED`. A slower throw is a stall, and is not retried. So the worst case before the first window is 60 + 2 × 5 + 60 = 130 s. That is inside the 5-minute timeout, but it is taken from the test's own time.
   Fix text: "The worst case is the first helper's bound (60 s), two 5 s log reads and a 60 s retry: 130 s before the first window, inside the suite's 5-minute test timeout."

3. **Low — `022al`: `pressesInARow` is an adjacency lint, not a proof of a wait** (`tests/unit/sr-static.test.ts:109–127`). Any non-press code line between two presses passes, a `const` as well as an `appears()`. It does not see:
   - presses in a loop (`pagination.sr.ts:78`'s six Enters count as one line);
   - two presses on one line;
   - `locator.press()`, `keyboard.down()` and `keyboard.up()`;
   - a press after a block's closing `}`, or after a `/*` line.

   It holds for the dropdown file today, which is all it claims to check.
   Fix text for its comment: "finds a `keyboard.press` on the code line straight after another; it does not prove a wait between them". Better, in `022at`: require the line between to be a bounded wait (`appears(`, `waitFor`, `sr.after(`), and flag a press inside a loop.

4. **Low — `022al`: the new waits use the `:focus` pseudo-class, where the rest of the suite reads `document.activeElement`** (`dropdown-menu.sr.ts:86, 94`; compare `focusIs` and `Sr.focused`). INFERRED: Playwright 1.64.1 turns on focus emulation by one call, in its Chromium path (`playwright-core`'s bundle). In headed WebKit or Firefox under a reader, a window without OS focus could fail `:focus` while `activeElement` is right. The X0 would then name a lost key that was not lost. It is not a hidden fault, and the dry run passes in all three browsers.
   Fix: read the next run's VO wk windows. If an End or ArrowUp X0 shows `focus was on` the very item waited for, test `document.activeElement` instead.

5. **Low — `022ai`: the TCC step after a recovered retry prints the rows as the second attempt left them, not the first refusal's** (`matrix.yml`'s TCC step; `022ai` "The fix" 3, and the step's comment "the first refusal's TCC state is kept"). guidepup's `updateTccDb` writes the rows again on attempt 2. So `last_modified` and `auth_value` are attempt 2's. TCC's log (15 minutes) does cover both attempts.
   Fix: in `sr-setup.ts`, before the retry, print the two databases' rows for the two services (`sudo -n sqlite3 …` through `Bun.spawn`, its failure ignored). Or reword the spec and comment: "TCC's log for both attempts, and the rows after the retry".

6. **Low — `022ai`: `process.exit(code)` can cut the tail of a large output when the log reader lags** (`scripts/ci/sr-setup.ts:106`). EXECUTED: 1 MiB written to a slow pipe, then `process.exit`, delivered 131,093 bytes, and the last line was lost. guidepup's output is a few KB, which fits a pipe's buffer, so run 10's case is safe.
   Fix: `process.exitCode = code;` in place of `process.exit(code)`, so Bun drains stdout before it exits.

7. **Low — `022aj`: SvelteKit's assertive announcer is set in the very next callback, in the same frame as the status** (the probe: callback 2, frame 1). It cannot be taken for the status (criterion 3). But a reader may let an assertive "Projects" cut off a polite "Loading projects". The spec's note for the next run reads "Projects" alone as the announcer. It does not say that the announcer may have cut the status off.
   Fix text, for that note: "'Projects' alone in the window is SvelteKit's announcer; it is assertive and comes in the same frame, so it may also have cut the status off."

## Constitution checks

- §4.1 source, not a package: nothing an app installs changes.
- §4.3 tokens are the one source: no colour or size is touched.
- §4.4 accessible and proven: `022ai` and `022ao` retry only a named error from the runner's set-up or guidepup's window switch. Each happens before any test or window, keeps its evidence and is bounded, and a second failure fails. Neither can hide a Kuiper fault. `022al`'s waits judge nothing new. `022aj` weakens the proof for page-states' L1 (finding 1).
- §4.5 and §4.6 pinned, named dependencies: no dependency, and `bun.lock` is untouched.
- §5 small changes: all four fit. Each check was seen failing first, reproduced here. The reviewer wrote none of them.
- §6: nothing is pushed or tagged, and no prior art is copied. The guidepup sources are read and cited, not copied.

## Verdict

Does not land yet: finding 1 stands against `022aj`, which should not land until its status is shown to be in place before its text. `022ai`, `022al` and `022ao` land, each with optional Low fixes. They cherry-pick cleanly without `022aj`.

| Change | Verdict | Findings |
|---|---|---|
| `022ai` | land | 5, 6 (Low) |
| `022aj` | do not land | 1 (High), 7 (Low) |
| `022al` | land | 3, 4 (Low) |
| `022ao` | land | 2 (Low) |

Counts: 1 High, 0 Medium, 6 Low.

## Disposition

<after the builder and the design lead answer.>
