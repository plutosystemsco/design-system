# The first `019f` probe run, and push run 12

- **Status:** complete.
- **Date:** 2026-12-05
- **Author:** a researcher
- **Question:** The `019f` memo's seven bare-HTML error summaries have now run under all four reader and browser pairs. What did each pair say? Applied to the memo's rules R1 to R6: which markup does every pair read once, does candidate C hold, what is VoiceOver with Chrome's double, does page G settle the title fault (`019c`), and does a summary with a `message` lose its title under NVDA today? What is strong enough for `019f`'s specification, and what is left for a `022af` reader line? And, beside it: push run 12, the first run carrying `022ai`, `022al` and `022ao`.
- **Stands on:** [an error summary every reader reads once](2026-12-04-an-error-summary-every-reader-reads-once.md), cited as *the 019f memo* (its §6 candidates, §8.3 cases, §8.4 predictions, §8.5 rules); [Chromium's part in VoiceOver with Chrome](2026-12-04-chromiums-part-in-voiceover-with-chrome.md), cited as *the Chromium memo* (its §3, row 2); [the ninth matrix run](2026-12-04-the-ninth-matrix-run.md), cited as *run 9's memo*; the specifications [`022ag`](../specifications/022ag-the-screen-reader-probe-job.md) (the probe job and its review's notes), [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) (decision 3, the evidence bar), [`022al`](../specifications/022al-the-dropdown-speech-test-waits-after-each-key.md), [`022ai`](../specifications/022ai-the-reader-setup-step-retries-once.md) and [`022ao`](../specifications/022ao-nvdas-unable-to-focus-retries-once.md).
- **What it blocks:** `019f`'s specification (§7); the owner's question on G's words (§7.2); `019c`'s close; the order of `022ak`; the dropdown test's next change (§6.3).
- **Evidence beside it:** [`2026-12-05-the-019f-probe-run/`](2026-12-05-the-019f-probe-run/):
  - `phrases.txt`: every window of the probe run, grouped by check, page, mode and pair, with the repeats that said it.
  - `counts.txt`: how many times the title and each message were spoken in every insertion window; the advisory verdicts; the title-fault tally.
  - `runs.txt`: each reader shard's outcome in runs 11 and 12 and the probe run; the dropdown test's windows in runs 11 and 12.
  - The scripts that made them: `extract.py` (the log's `[probe 019f]` lines to records), `phrases.py`, `counts.py`, `verdicts.py`, `title.py`, `tables.py`, `summary.py`, `blob.py`, `runs.py`.

## How to read this memo

- **READ:** a run's job list, log or artifact, fetched on 2026-12-05 with `gh run view --json jobs`, `gh run view --log` and `gh run download`, into a scratch folder outside the repository; or a file of this repository at `bd96698`.
- **EXECUTED:** a count or table made here by the scripts beside this memo, from those files.
- **INFERRED:** our reasoning.
- **No screen reader ran here.** Every phrase is READ from the runs. The runs are the readers' own output, through guidepup's capture.

**Terms.** As in *the 019f memo*. A _pair_ is one reader with one browser: N-chr, N-ff, VO chr, VO wk. A _window_ is one named capture of phrases. A _run_ of a case is one of its three repeats. The _title_ is "There is a problem". The three _messages_ are "Enter a project name", "Enter the owner's email address" and "Choose who can see the project". The _paragraph_ is `?message`'s "We could not create your project. Try again." The _group phrase_ is VoiceOver's "There is a problem and N more item(s) group", its summary of the focused, nameless root.

**The pages, in one line each** (READ, *the 019f memo* §6 and §8.1): A today's list; B `019b`'s box; C the list with `aria-describedby` on the alert, naming the title and the paragraph; D C with each link named by `aria-label`, its text `aria-hidden`; E the list with plain text, no links; G the list with the root a group named "Error summary"; H C, D and G together.

## The answer

| Question | Answer | Strength |
|---|---|---|
| Which markup does every pair read once? | **None.** C reads once in three pairs (N-chr, N-ff, VO wk), in every mode and on the second submit. VO chr reads each message twice on every page that has links | EXECUTED, 323 of 324 runs |
| Does C hold in every pair? | **In three of four.** Under VO chr it is no worse than today: the title once, each message twice | EXECUTED |
| VO chr on D, E and `?nofocus` | D twice, E once, `?nofocus` twice. The double is not the text child (H1) and not the focus move (H2). It follows a link's name wherever the browser also puts it in `AXDescription` (the Chromium memo's H4): D's labelled links double under VO wk too | EXECUTED; H4 INFERRED |
| Does G settle the title fault? | **Its mechanism, yes.** The group phrase came in 10 of 72 VO chr windows on a nameless root and 0 of 27 on a named one. Five named-root windows said "Error summary group" where the title would have been | EXECUTED; `022ag`'s review still asks a second run (§4.4, §8) |
| Does a summary with a `message` lose its title under NVDA today? | **Yes, every time.** Page A with `?message`: "section. alert, We could not create your project. Try again.." and the links, with no title, in 12 of 12 NVDA windows. C restores it | EXECUTED |
| `voiceover (webkit, 1)` | A harness fault, not a speech result: VoiceOver did not start for one run (`spawnSync /usr/bin/osascript ETIMEDOUT`). It lost one run, K1 B plain, repeat 0 | READ |
| Push run 12's dropdown test | Both of `022al`'s waits passed. Focus reached "Invite users" and was then moved back to "Sign out". That is `022al`'s third outcome. Neither retry (`022ai`, `022ao`) fired in run 12 | READ, INFERRED |

## 1. The probe run

### 1.1 The run

- **READ:** run `47479479248`, titled `matrix (probe 019f)`, event `workflow_dispatch`, 2026-12-05 04:35:37 to 05:34:21 UTC (58.7 minutes).
- **READ: its head is `f52ac09`, not `164dc72`.** `f52ac09` is `release/0.13.0` after `022ai`, `022al` and `022ao` landed, the same commit as push run 12.
- **READ, `git diff 164dc72 f52ac09`:** the probe pages, `tests/sr/probe.ts` and `probe-019f.probe.ts` did not change. `sr.ts` changed by `022ao` (the open helper's retry) and `dropdown-menu.sr.ts` by `022al`. INFERRED: the set ran as `022ag` built it.
- **READ, jobs:** `build`, `report` and fifteen of sixteen reader shards succeeded. `checks`, `browsers` and `perf` were skipped. `voiceover (webkit, 1)` failed, and so `gate`: "gate (probe): fail – voiceover is failure; a probe run needs it to succeed".
- **READ, shard times:** NVDA 13.4 to 15.2 minutes; VO chr 21.9 to 31.5; VO wk 20.3 to 28.5. All inside the 40-minute deadline.
- **EXECUTED, records:** the log holds 323 `[probe 019f]` lines: 81 each for N-chr, N-ff and VO chr, 80 for VO wk. Every one has `status: "passed"`. A probe passes unless the harness fails (`022ag` fix 5).

### 1.2 Why `voiceover (webkit, 1)` failed

- **READ:** the shard ran 17 runs. Run 3, "K1 b-box: the insertion, then the walk", failed in 12.1 s with "Error: VoiceOver cannot be started", caused by "SystemError: spawnSync /usr/bin/osascript ETIMEDOUT", in guidepup's `start` (`VoiceOver/start.js:24`), called from `@guidepup/playwright`'s fixture (`screenReaderTest.js:55`). The other 16 passed.
- **READ:** no `[probe 019f]` line was printed for it. The fixture failed before the test body made its record. EXECUTED: the VO wk records of K1 B plain are repeats 1 and 2; repeat 0 is the one lost.
- **INFERRED, its class:** a harness fault of X0's kind. The reader never started, so it never reached the page. It is not a speech result and says nothing about page B. It is run 9's row 29 ("VoiceOver cannot be started", a flake retried to a pass in every push run). A probe run has no retries (`022ag` fix 2), so one such fault fails the job.
- **READ, the same cause in run 12:** `voiceover (chromium, 4)`'s sidebar test failed its first attempt with the same `ETIMEDOUT`, and passed on retry (§6.2).
- **What it cost:** one of 324 runs. B's calibration under VO wk rests on 2 plain runs and 3 `?message` runs, all once (§3, R1).
- **A gap in `022ag`, INFERRED:** "every window is printed, pass or fail" does not hold for a failure inside guidepup's fixture. The run lost its record silently; only the job log's failure names it. Proposed in §8 (`022aw`).

### 1.3 Other harness events in the probe run

- **READ, `022ao` fired once:** N-chr shard 2, K1 E plain, repeat 1. "navigateToWebContent() threw "Unable to focus the application window with name "Google Chrome For Testing" … after 10 attempts." after 29.6 s; retried once, and the helper ended; NVDA last said "Search" before the retry (first 29.6 s, retry 8.7 s)". The run passed. It is the retry's first sighting in a run, and under Chrome, not Firefox's "Nightly".
- **READ, `022ad` fired once:** VO wk shard 3, K1 H `?message`, repeat 1. A 60 s stall, VoiceOver restarted, the run passed. VoiceOver's last words in the stall: "Keep holding Shift for VoiceOver Recovery mode", as in every stall run 9's memo read (`022aq`).
- **READ:** no `[sr:setup]` retry line: `022ai` did not fire.
- **READ:** each VoiceOver shard's `recordings/` holds only guidepup's setup recording (`macos-guidepup-setup-….mov`). `022as` is not on `f52ac09`. No test was recorded.
- **READ:** no NVDA log artifact. `022af`'s second channel is not built (`022af`'s status: ready to build). So every NVDA probe here is supporting evidence, not strong (`022af` decision 3).

## 2. What each pair said

Full phrases are in `phrases.txt`; every count below is in `counts.txt`. Counts are written title/m1/m2/m3, with /paragraph in `?message` mode, one cell per run.

### 2.1 NVDA, both browsers: one phrase per case, every run

**EXECUTED:** under NVDA every case said the same words in all three runs. The phrases, K1's after window:

| Page | N-chr | N-ff |
|---|---|---|
| A | "section. alert. There is a problem, heading, level 2. list. level 1, list item, 1 of 3. Enter a project name, link, same page. …" (1/1/1/1) | "… list. Enter a project name, 1 of 3. Enter a project name, link, same page. …" (1/2/2/2) |
| A `?message` | "section. alert, We could not create your project. Try again.. Enter a project name, link, same page. …" (0/1/1/1/1) | the same |
| B | "section. alert, Enter a project name Enter a project name Enter the owner's email address Enter the owner's email address …. Enter a project name, link, same page. …" (0/3/3/3) | the same |
| C | "section. alert, There is a problem. Enter a project name, link, same page. Enter the owner's email address, link, same page. Choose who can see the project, link, same page" (1/1/1/1) | the same |
| C `?message` | "section. alert, There is a problem We could not create your project. Try again.. Enter a project name, link, same page. …" (1/1/1/1/1) | the same |
| D, D `?message` | as C | as C |
| E | "… list. level 1, list item, 1 of 3. list item, 2 of 3, level 1. list item, 3 of 3, level 1" (1/0/0/0) | "… list. Enter a project name, 1 of 3. …" (1/1/1/1) |
| E `?message` | "section. alert, We could not create your project. Try again." (0/0/0/0/1) | the same |
| G | "Error summary, grouping. alert. There is a problem, heading, level 2. …" as A (1/1/1/1) | "Error summary, grouping. …" as A (1/2/2/2) |
| G `?message` | "Error summary, grouping. alert, We could not create your project. Try again.. …" (0/1/1/1/1) | the same |
| H, H `?message` | "Error summary, grouping. alert, There is a problem. …" as C | the same |

- **EXECUTED:** K2's second submit said exactly K1's words on A, C, D and H, both modes, in both pairs (`counts.txt`, K2 second).
- **EXECUTED:** K4, `?nofocus`: A and C said K1's words without "section." (the root is not focused).
- **EXECUTED:** K3: each link moved focus to its field, and its name was spoken: "Project name, edit, blank"; "Owner email, edit, …"; "Who can see the project, grouping. Only me, radio button, not checked, 1 of 2". F1 held in every run.
- **EXECUTED, K5:** the browse-mode walk begins at the first link ("same page, link, Enter a project name"). C's description was not heard again in the walk. The walk did not pass the alert's start, so a quick-navigation entry into the alert was not heard (§9).
- **INFERRED: every NVDA cell of *the 019f memo* §8.4 came true,** including the two marked as faults (A `?message` L1 title; E's NVDA cells). NVDA's speech here is what its source, READ in that memo's §2, says it does. Its alert walk speaks the description when there is one, and then only the links.

### 2.2 VoiceOver with WebKit

**EXECUTED, K1's after window, by page** (each run, title/m1/m2/m3):

- A, B, C, E, G, both modes: **each once**, in every run but one. The phrase: "There is a problem Enter a project name Enter the owner's email address Choose who can see the project", then "You are currently on a heading level 2." (on G, "You are currently on a group.").
- **D and H, both modes: each message twice**, in all 12 runs: "There is a problem Enter a project name Enter a project name Enter the owner's email address Enter the owner's email address …".
- The one exception: C `?message` repeat 1 stopped after "Enter a project name" (1/1/0/0/1). A lost message, not a double: run 9's row 4 kind (§4.5).
- **EXECUTED:** K2's second submit, K4 and K3 repeat K1's pattern (`counts.txt`). C reads once in all 21 of its VO wk insertion windows but that one.
- **EXECUTED, the title:** once in every VO wk window. No group phrase in any of 104 windows.

### 2.3 VoiceOver with Chrome

**EXECUTED, K1's after window** (one cell per run):

| Page | Plain | `?message` |
|---|---|---|
| A | 1/2/2/2, 1/2/2/0, 1/2/2/2 | 2/2/2/2/1\*, 1/2/2/2/1, 2/2/2/2/1\* |
| B | 1/2/2/2, 1/2/2/2, 2/2/2/2\* | 2/2/2/2/1\*, 2/2/2/2/1\*, 1/2/2/2/1 |
| C | 1/2/2/2, 1/2/2/0, 1/0/0/0 | 1/2/2/2/1 three times |
| D | 1/2/0/0, 1/2/2/2, 1/2/2/2 | 1/2/2/2/1, 2/2/2/2/1\*, 1/2/2/2/1 |
| **E** | **1/1/1/1 three times** | 1/1/1/1/1, 1/1/1/1/1, 2/1/1/1/1\* |
| G | 1/2/2/2 three times | 1/2/2/2/1+, 1/2/2/2/1+, 1/2/2/2/1 |
| H | 1/2/2/2 three times | 1/2/2/2/1 three times |

\* the window opens with the group phrase ("There is a problem and 2 more items group." on A `?message`; "and 3 more items" on B; "and 4 more items" on B `?message`). + it opens with "Error summary group." instead.

- **EXECUTED:** every page with links doubled every message present, in every run. E, with plain text, said each message once in all six runs.
- **EXECUTED:** the paragraph was said once in every `?message` run. The title was said once, except inside the group phrase.
- **EXECUTED, K4 `?nofocus`:** A and C, 1/2/2/2 in all six runs. The double stays without the focus move. No group phrase.
- **EXECUTED, K2:** the second submit doubled as K1 did, on A, C, D and H (`counts.txt`).
- **EXECUTED, K5:** walking the summary with VoiceOver's cursor reads each link once: "link Enter a project name 1 of 3. You are currently on a link. …". The double is in how VoiceOver reads the alert as it appears, not in the links as it visits them.
- **EXECUTED, K3:** F1 held. In 6 of 27 link windows VoiceOver first said "There is a problem and 1 more item alert link Enter … list 3 items" before the field. That is its summary of the nameless alert as the cursor leaves; G and H name the root, not the alert, so they keep it.

## 3. The rules, applied

- **R1, calibration: holds in all four pairs.** EXECUTED: B reproduces run 8. N-chr and N-ff: no title, each message three times (12 of 12 runs). VO chr: each message twice (6 of 6). VO wk: each once (5 of 5 recorded). A also reproduces runs 7, 9 and 10 in every pair. INFERRED: the pages are faithful to the item.
- **R2, NVDA: C is the NVDA fix.** EXECUTED: C passes K1 and K2 in both NVDA pairs, both modes: 24 of 24 runs with no advisory fault, and K4 3 of 3 in each. A `?message` drops the title (§2.1), so *the 019f memo* §2.5 is not refuted: it is shown.
- **R3, VO chr's double: H1 and H2 are refuted. The rule's second branch is reached.** EXECUTED: D twice (every message it held, in 6 of 6 K1 runs), E once (6 of 6, messages), A `?nofocus` twice (3 of 3). The rule reads "D twice and E once: links double under VO chr whatever their name's source. No markup that keeps links reads once." It then says "ledger it". *The Chromium memo* §6 asks that this wait for `022ak`'s `alert-names.html`. §5 says why that still holds.
- **R4, VO chr's title: naming the root removes the group phrase.** EXECUTED: 0 of 27 named-root windows against 10 of 72 nameless-root ones (§4.4). The words go to the owner (§7.2).
- **R5, VO wk: D and H are out.** EXECUTED: D and H double every message under VO wk (42 of 42 insertion windows). A, B, C, E and G keep VO wk reading once.
- **R6, the second submit: holds.** EXECUTED: wherever K1 read once (C under N-chr, N-ff and VO wk), K2 read once, both modes, 18 of 18 runs. `022t`'s `{#key attempt}` meets C's description with no change.

## 4. The questions, one by one

### 4.1 Which candidate does every pair read once?

- **EXECUTED: none.** No page with links reads each message once under VO chr.
- **EXECUTED:** C reads the title once, each message once, the paragraph once, with the focus move and the alert kept, under N-chr, N-ff and VO wk, on the insertion and the second submit, in both modes.
- **INFERRED:** C plus G (the root named, D's labels left out) is the fullest markup the probe supports. It was not a page. NVDA reads C and D alike (§2.1), and H is C, D and G, so H's NVDA phrase is C+G's: "Error summary, grouping. alert, There is a problem. …". VO wk reads C once and G once, and doubles only where D's labels are. VO chr would read C+G as H: the title once, no group phrase, each message twice. To hear it, see §8 (`022ak`).

### 4.2 Does candidate C hold in every pair?

- **EXECUTED: in three of four.** Under VO chr, C reads the title once and each message twice, as A does. It adds no word under VoiceOver: the description is not spoken in any VoiceOver window (the title once in all 42 of C's VoiceOver insertion windows, and no group phrase in its 21 VO chr ones).
- **EXECUTED: the memo's VoiceOver risk did not happen.** *The 019f memo* §6 feared VoiceOver would speak C's description and then the content. It did not, in either browser.
- **INFERRED:** C fixes N-ff's double, NVDA's lost title with a `message`, and the box's triple read, and costs nothing in VoiceOver. It does not touch VO chr's double.

### 4.3 VoiceOver with Chrome on D, E and `?nofocus`

- **EXECUTED:** D doubles; E does not; `?nofocus` doubles.
- **INFERRED: H1 (the text child) is refuted.** D's links have no text child in Chromium (EXECUTED in *the 019f memo* §3.1), and still double.
- **INFERRED: H2 (the focus move) is refuted.** A and C double with no focus move.
- **INFERRED, the pattern fits the Chromium memo's H4.** In Chromium 156, every link's name is in both `AXTitle` and `AXDescription` (READ, *the Chromium memo* §3.1). A heading's name is in `AXTitle` only. Plain text has neither. VO chr doubles links and reads headings and text once.
- **New, EXECUTED: VO wk doubles D.** In WebKit a link named by its text has an empty `AXDescription`, and a link named by `aria-label` has the label there (READ, *the Chromium memo* §3.3, WebKit `main`). VO wk reads A's links once and D's links twice. INFERRED: the double follows `AXDescription` in both browsers, so it is VoiceOver's reading of a name given in two attributes, as it reads a live region. That is H4. It is not H5, "links themselves": VO wk reads A's links once.
- **Not shown:** that the attributes, not something else about labelled links, make the double. The button forms of `alert-names.html` (*the Chromium memo* §3.5) would show it: a button named by its text has no `AXDescription` in Chromium, and H4 predicts it reads once.
- **So, is the double the duplicated link name (Chromium)?** INFERRED: yes, as far as one probe run can say. Chromium exposes the name twice; VoiceOver on macOS 26 speaks both when it reads the alert. Chromium's own commit `c96f02a2` expected it would not (READ, *the Chromium memo* §3.2).

### 4.4 Page G and the title fault (`019c`)

**EXECUTED** (`title.py`, every insertion window: K1's after, K2's first and second, K3's insertion, K4's after):

| VO chr windows | Windows | Group phrase (title twice) | "Error summary group" |
|---|---|---|---|
| Nameless root (A to E) | 72 | 10 | 0 |
| Named root (G, H) | 27 | 0 | 5 |
| `?nofocus` (A, C) | 6 | 0 | 0 |

- **EXECUTED:** where the root is named, VoiceOver's focus phrase says the name ("Error summary group.") in place of the title. That is the mechanism *the 019f memo* §3.3 inferred, now heard five times.
- **EXECUTED:** with no focus move there is no group phrase. INFERRED: the fault is the focus phrase of the nameless root.
- **EXECUTED:** VO wk and both NVDA pairs never said the group phrase.
- **INFERRED, the odds:** at this run's own rate (10 in 72), 27 clean windows by chance is about 2% (0.861^27). At runs 7 to 10's rate (13 in 60 item attempts), it is 0.1%. The windows are not independent: they share shards and minutes. `022ag`'s review feared 16% from G's 6 windows alone; H's K2 and K3 windows add 21 more.
- **Verdict, INFERRED:** G settles the mechanism and, very likely, the fault. `022ag`'s landing notes say `019f`'s spec "asks for a second run before it rules on G". That ruling stands, and §8 gives the command. The spec can be written meanwhile, since C does not depend on G.
- **G's cost, EXECUTED:** NVDA says "Error summary, grouping." before every announcement, in both browsers. VoiceOver's hint becomes "You are currently on a group." and the walk ends with "end of Error summary group". These are new English words every pair speaks.

### 4.5 Fault 4: a `message` drops the title under NVDA

- **EXECUTED, today's markup (A `?message`):** both NVDA pairs said "section. alert, We could not create your project. Try again.." and the three links. No title. 6 of 6 K1 runs and 6 of 6 K2 runs.
- **EXECUTED:** the same on B, E and G with `?message`. On E, NVDA said the paragraph alone: the plain-text messages were never spoken.
- **INFERRED, for the item:** Kuiper's summary with a `message` renders `<p>{message}</p>` in the alert (READ, `error-summary.svelte` line 166). So under NVDA it loses its title today, in both browsers. A summary with only a `message`, as a block's server failure renders it, says the message alone. No speech test covers it (*the 019f memo* §2.5, READ).
- **EXECUTED:** C restores the title, in both NVDA pairs: "alert, There is a problem We could not create your project. Try again..".

### 4.6 Lost messages

- **EXECUTED:** a window that stops early, losing one or more messages, came in 6 of 99 VO chr insertion windows and 1 of 98 VO wk windows. On C, D, A and H; never on E.
- **INFERRED:** it is run 9's row 4 ("a message lost") on bare HTML, so not Kuiper's item. Whether guidepup's capture lost the phrase or VoiceOver cut it short is open until `022as` records the tests.

## 5. What is strong enough, and what is left

**Strong enough for `019f`'s specification** (EXECUTED, every run alike):

1. C fixes NVDA in both browsers: the title once, each message once, the paragraph once, the second submit alike.
2. Today's markup drops the title under NVDA whenever a `message` is shown. C fixes it. The spec needs a speech test with a `message`.
3. C keeps VO wk reading once, and adds nothing under VO chr.
4. D is out: it doubles under VO wk (R5), and does not help VO chr (R3).
5. VO chr's message double is not caused by the list, the text child or the focus move.
6. Naming the root removes VO chr's group phrase. Its words are a question for the owner.

**Left for a `022af` reader line, VO chr's message double:**

- **First test, conforms:** C is GOV.UK's shape with a description; axe passed on every page in three engines (EXECUTED, *the 019f memo* §8.1). The line's memo must show axe on the item as built.
- **Second test, one strong piece: missing.** The culprit would be Chromium (VoiceOver has no source and no public tracker). Chromium's source shows the name in both attributes (*the Chromium memo* §3.1). This run shows the double follows `AXDescription` in both browsers (§4.3). Neither shows that VoiceOver speaks it twice *because of* Chromium's exposure in the way decision 3 asks. A VoiceOver probe is supporting only. What would make it strong: Chromium's maintainers confirming draft B of *the Chromium memo* §7, filed by the owner; or the change review reading the source lines, isolated by `alert-names.html`, as "the lines that produce the behaviour" (*the Chromium memo* §3.6).
- **Third test, no way around it: open.** No link markup read once under VO chr. A button summary might (form 3, untested). Whether that counts as "a conforming way around it" is the owner's, through the design lead, once `022ak`'s phrases exist (*the Chromium memo* §3.7).
- **And `022af` itself is not built.** No reader line can land before it.

**Not a ledger line, the title fault:** a conforming way around it is now known (G). By `022af` decision 3's third test, which the owner chose, the fault is Kuiper's while that markup exists, whether or not the owner accepts its words. If the owner declines G, the title fault becomes a Kuiper line and blocks the tag. The question in §7.2 says so.

## 6. Push run 12

### 6.1 The run

- **READ:** run `47474209246`, a push of `f52ac09`, 2026-12-05 03:36:41 to 04:35:06 UTC (58.4 minutes). It carries `022ai`, `022al` and `022ao`, landed together after run 11.
- **READ, jobs:** as runs 10 and 11. `perf` failed (run 9's rows 32 and 33). 14 of 16 reader shards failed; `nvda (chromium, 1)`, `nvda (chromium, 3)` and `voiceover (webkit, 4)` passed; `gate` failed.
- **READ, run 11** (`47469706983`, on `164dc72`, 02:48:43 to 03:40:45 UTC): the same job outcomes. *Run 9's memo* named it and did not read it. Its counts are read here.

### 6.2 Failed and flaky, per pair

**READ**, each shard's closing lines (`runs.txt`). Run 10's column is *run 9's memo* §3.3.

| Pair | Run 10: failed, flaky | Run 11 | Run 12 |
|---|---|---|---|
| N-chr | 1, 0 | 1, 1 | 1, 0 |
| N-ff | 6, 0 | 6, 0 | 6, 0 |
| VO chr | 14, 1; 16 not run | 14, 1 | 15, 2 |
| VO wk | 7, 3 | 8, 2 | 10, 0 |
| All | 28, 4; 16 not run | 29, 4 | 32, 2 |

What moved from run 11 to run 12, READ:

- **New, 3/3 under both VoiceOver pairs: the dropdown's "Escape in the sub-menu"** (§6.3). It passed under both in run 11.
- **VO wk S3, Clear:** flaky in run 11, 3/3 in run 12 (run 9's row 14, a flake of the lost-name kind).
- **VO chr P3:** passed in run 11, flaky in run 12 (row 13). **VO chr P2:** flaky in run 11, passed in run 12 (row 9).
- **VO chr sidebar, the sheet at 360:** flaky in run 12, its first attempt "VoiceOver cannot be started" (`spawnSync /usr/bin/osascript ETIMEDOUT`), as the probe's lost run (§1.2).
- **VO wk dialog, opening:** flaky in run 11, passed in run 12.
- **N-chr spinner:** flaky in run 11, from "Unable to focus the application window with name "Google Chrome For Testing" or title "Variants" after 10 attempts" (before `022ao`). Passed in run 12.
- **Unchanged:** every other failure of runs 10 and 11. N-ff's five summaries and T1; N-chr P3; VO chr's summaries, skip links, composer, page-states, S2, spinner, S4, S8 and S10; VO wk's skip links, chart, composer, page-states, P2, S8 and S10. VO chr shard 5 ran in runs 11 and 12.
- **INFERRED:** run 12 is run 11 plus the dropdown's two failures and one flake turned failure. No row closed.

### 6.3 The dropdown's sub-menu after `022al`

**READ, the failure,** all six attempts (three under each pair), `dropdown-menu.sr.ts:72`:

> the sub-menu did not open within 10 s of ArrowRight; focus before it was on div[data-slot="dropdown-menu-item"] "Sign out", and after the wait on div[data-slot="dropdown-menu-item"] "Sign out"

Under VO wk, "after the wait" is on `body`.

**Which wait failed: neither of `022al`'s.**

- **READ, `sr.ts` lines 186–215 and 461–497:** a wait inside a window that times out is held, then judged as an X0 ("… was not visible within 10 s; focus was on …") as soon as the window is recorded. That would fail the test at the "parent" window, before ArrowRight.
- **READ:** every attempt's `faults.json` holds one fault, the sub-menu's X0. So End's wait for "Sign out" and ArrowUp's wait for the sub-trigger both passed.
- **INFERRED: focus moved back after ArrowUp.** Focus was on the sub-trigger (its `:focus` locator matched), and by ArrowRight `document.activeElement` was "Sign out". That is `022al`'s third outcome: "focus was moved back after ArrowUp. That would point at VoiceOver moving focus to its own cursor."

**READ, what VoiceOver said and where its cursor was** (`runs.txt`, from the blob reports):

| | "parent" window | VoiceOver's item text after it |
|---|---|---|
| Run 11, VO chr (passed) | "Invite users expanded submenu (7 of 9)" | "Invite users expanded submenu" |
| Run 11, VO wk (passed) | "Invite users expanded submenu (7 of 9). …" | "Invite users expanded submenu" |
| Run 12, VO chr (3 attempts) | "Sign out menu item (9 of 9) menu. …" | "Sign out menu item" |
| Run 12, VO wk (3 attempts) | "Invite users collapsed submenu (7 of 9)" | "Sign out menu item" |

- **INFERRED:** in run 12, VoiceOver's cursor ends on "Sign out" though focus reached "Invite users". Under VO wk it even spoke "Invite users", then its cursor was on "Sign out". The waits gave VoiceOver time to settle on "Sign out" after End. Then focus followed VoiceOver's cursor back.
- **INFERRED, two mechanisms fit; neither is READ.** (a) VoiceOver moves keyboard focus to its cursor. (b) The mouse pointer follows VoiceOver's cursor, and the menu moves focus to the item under the pointer. Run 11's phrase supports (b) a little: "Invite users *expanded* submenu" before ArrowRight was pressed, as a sub-menu opened by hover would be.
- **READ:** NVDA passed the same test in both browsers in run 12 ("ok 22"). The waits work where no cursor of the reader's own moves focus.
- **INFERRED, the class:** suite, not the item. A person pressing End, then ArrowUp, does not race VoiceOver's cursor as a script does. The test's subject is Escape in the sub-menu (O3s), not reaching the parent by End and ArrowUp. Proposed in §8 (`022ax`).
- **INFERRED:** without the waits the test passes when both keys land before VoiceOver moves (runs 9, 11) and fails when they do not (run 10). With them it fails every time. Reverting `022al` would bring back a coin toss, not a fix.

### 6.4 Did `022ai`'s or `022ao`'s retry fire?

- **READ, `022ai`:** no. No reader job printed `[sr:setup] attempt 1 of 2 …` in run 12 or the probe run. Every setup step passed first time. The refusal it guards against was last seen in run 10.
- **READ, `022ao`:** not in run 12. "Unable to focus" appears in run 12 only in `checks`' unit tests. It fired once in the probe run, an hour later (§1.3), and the run went on.
- **READ, `022ad`:** one restart in run 12 (VO wk 1, the destructive alert test, "guidepup's spoken-phrase log did not end within 5 s"), two in run 11 (VO wk 5, toast S2 and S7, both "Keep holding Shift for VoiceOver Recovery mode"). Each test then passed.

## 7. For `019f`'s specification

### 7.1 The recommended markup

**C: keep the list; put `aria-describedby` on the content node, naming the title, and the message when there is one.** The evidence:

- NVDA, both browsers: C reads the title, the message and each link once, on the insertion and the unchanged second submit, in all 24 of its runs (§2.1, R2, R6).
- Today's markup loses the title whenever a `message` is shown (§4.5). C restores it.
- VO wk: C reads once (§2.2). VO chr: C reads as today, adding nothing (§4.2).
- D is not taken: it breaks VO wk (R5) and does not fix VO chr (R3).
- The spec's speech criteria: the five summary tests, and a new one with a `message`, pass L1 and L3 under N-chr, N-ff and VO wk. Under VO chr each message's L3 fails until a `022af` line or a way around it exists (§5).

### 7.2 A question for the owner: name the root?

G removes VO chr's title fault in every window heard (§4.4). It adds "Error summary, grouping" under NVDA, every time, and a group under VoiceOver. By `022af` decision 3, a known way around makes the fault Kuiper's (§5).

- **(a) Recommended: name the root by a `label` prop, default "Error summary".** An app translates it as it does breadcrumb's "Breadcrumb" or sidebar's "Main" (READ, their `label = "…"` defaults). The fault is fixed in every pair. The cost is two words before every announcement.
- (b) Name the root only when an app passes a `label`, empty by default. Kuiper's default keeps the fault, which then blocks the tag as a Kuiper line.
- (c) No name. The same: a Kuiper line that blocks the tag, unless the owner rules that new words do not count as "a way around it" under `022af` decision 3.

Ask it after the second dispatch, so the answer rests on two runs.

## 8. Proposed next steps

**A second dispatch of `019f`** (the owner's rule, `roadmap.md` §6 Q9: an agent may dispatch a probe run). It answers `022ag`'s review on G, and recovers VO wk's lost run of B. Dispatch it when no push run is waiting, since it takes the five macOS runners (`022ag`'s review):

```
gh workflow run matrix.yml --ref release/0.13.0 -f probe=019f
```

- INFERRED: the probe set has not changed since `f52ac09` (READ, `git diff f52ac09 bd96698` over `tests/sr/`, the memo's folder, `matrix.yml` and the speech config: empty). A run on today's head repeats this one.
- Read it with `extract.py` and `tables.py`; R4 is met if the named-root windows still hold no group phrase.

**Proposed IDs.** Checked at `bd96698`: no specification, roadmap row or branch uses `022ax` or later. `019g` appears only as `sr-probe.test.ts`'s name for an unknown set, so it is avoided. None is written. Each waits for the design lead's ranking.

1. **`019f` the specification** (lane I, existing row). C, with `$props.id()` ids inside `{#key attempt}`, and the attribute only with `announce`, as *the 019f memo* §6 sets out. G as §7.2's answer decides. A speech test with a `message`. `019c` closes into it (*the 019f memo* §10). `019d` builds first, as that memo says.
2. **`022ax` the dropdown speech test reaches the parent item without racing VoiceOver.** Small change, lane E (one test). Move focus to "Invite users" directly, as the test already does for the trigger, or wait for VoiceOver's item text after each key before the next. Its check: the six attempts of §6.3 pass. Evidence: run 12, 6 of 6 attempts; NVDA passing.
3. **`022aw` "VoiceOver cannot be started" retried once.** Small change, lane E. When guidepup's start fails with `osascript ETIMEDOUT`, stop VoiceOver and start it once more, with the first error kept, as `022ad` restarts a stall. And a probe test whose reader never started still prints its `[probe 019f]` line, with `status: "failed"` and the cause, so a record is never lost in silence (§1.2). Evidence: the probe's VO wk 1; run 12's VO chr 4; run 9's row 29.
4. **`022ak`, widened** (existing row). Add page I, C+G, to its set beside `alert-names.html`, so the markup §7 recommends is heard whole before `019f`'s build. And run `alert-names.html` with the error summary's shape (an alert inserted, focus moved to a root), so its forms answer H4 on the page that matters.
5. **No `022af` line is proposed.** VO chr's message double has no strong piece and an open third test (§5). The title fault has a way around it.

Lane E holds one build at a time. `022as` holds it now (READ: another worktree's branch, at `e94e71e`, "022as: the review response and the gate after the merge"). The recommended order after it: `022ax` (a test, small), `022aw`, then `022ak`.

## 9. What this memo did not see

- VoiceOver's own logic. H4 is INFERRED from both browsers' exposures and the phrases; no button form was heard.
- WebKit's macOS tree for D. That WebKit puts D's label in `AXDescription` is READ at WebKit `main`, not at the run's `webkit-2370`.
- A quick-navigation entry into C's alert under NVDA, where *the 019f memo* §6 expects "alert, There is a problem" before the heading. K5's walk starts past it.
- NVDA's own log. `022af`'s channel is not built, so no NVDA probe here is strong evidence. None needs to be: C fixes every NVDA fault.
- Any recording of a test. `022as` is not on `f52ac09`.
- The cause of `osascript ETIMEDOUT`. Two sightings in two runs.
- What moves focus back in the dropdown test (§6.3). Neither mechanism is READ.
- JAWS and Narrator.
- The benchmark scorecard. It is re-run when a specification lands, not for a memo (`AGENTS.md`).
