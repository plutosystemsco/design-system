# The ninth matrix run: the run-8 batch, sampled three times

- **Status:** complete. Revised 2026-12-04 after `022ag` landed and `022af`'s evidence bar was fixed (§4).
- **Date:** 2026-12-04
- **Author:** a researcher
- **Question:** Run 9 is the first triaged run with the run-8 batch (`019e`, `017a`, `022ad`, `024i`). Which failing test is a fault in Kuiper, in the suite or workflow, a flake, a perf budget read on CI's machine, or the screen reader's own? For each one called the reader's own, is the evidence there that the owner's rule of 2026-12-04 asks for? What is new against run 8, what is gone, what persists? Which failures do the queued items already cover?
- **Stands on:** [the eighth matrix run](2026-11-17-the-eighth-matrix-run.md), cited as *run 8's memo*; [the fifth](2026-11-17-the-fifth-matrix-run.md) and [fourth](2026-11-16-the-fourth-matrix-run.md) runs' memos; [`roadmap.md`](../roadmap.md) §6 Q7, Q9 and Q10 and constitution §4.4 (the owner's rule); [the `019f` memo](2026-12-04-an-error-summary-every-reader-reads-once.md), cited as *the 019f memo*; the specifications [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) (its decision 3, the evidence bar) and [`022ag`](../specifications/022ag-the-screen-reader-probe-job.md) (the probe job); [`019e`](../specifications/019e-the-error-summarys-list-returns.md), [`022ad`](../specifications/022ad-voiceover-not-running-fails-fast.md), [`024i`](../specifications/024i-an-all-digit-commit-hash-is-still-a-commit.md) and [`022z`](../specifications/022z-l3-learns-voiceovers-doubled-phrase.md).
- **What it blocks:** which rows may ever take a `022af` reader line, and what each still needs (§4); the scope of `019f`, `019c`, `022ac` and `022ae` (§6); the proposals in §8.
- **Evidence beside it:** [`2026-12-04-the-ninth-matrix-run/`](2026-12-04-the-ninth-matrix-run/): the fault extracts of each sample (`faults-*.txt`, made by `faults.py` from the failed-job logs), run 10's phrases of every test (`phrases-run-10.txt`, made by `phrases.py` from its blob reports), and the accessible-name probe (`name-probe.mjs`, its output `name-probe.txt`).

## How to read this memo

- **READ:** a job list or failed-job log, fetched on 2026-12-04 with `gh run view --json jobs` and `gh run view --log-failed`; or a file of this repository at `db36482`; or a named outside source, read on 2026-12-04.
- **EXECUTED:** run here, on 2026-12-04, on macOS with the pinned Playwright 1.64.1 and its Chromium 156.0.8078.4.
- **INFERRED:** our reasoning.

Terms, as in *run 8's memo*. A _pair_ is one reader with one browser: N-chr, N-ff, VO chr, VO wk. A _window_ is one named capture of phrases. _Item text_ is VoiceOver's own text for the element its cursor is on, logged beside each window (`022q` decision 8); it says where the cursor was, not what was spoken. A _sample_ is one `matrix` run of a given tree.

### Which run is "run 9"

- **READ, the run list:** after run 8 (`44078599146`, on `db8fb65`) come three push runs of `release/0.13.0`:
  - `44105146480`, on `bae40a8`, 2026-11-17 14:37–15:32 UTC. No memo read it. This memo calls it **the landing run**: it is the push of the run-8 batch's landing.
  - `44165431945`, on `d6af0d4`, 2026-11-17 20:04–21:04 UTC. The design lead names it **run 9**.
  - `47464279351`, on `db36482`, 2026-12-05 01:54–02:49 UTC (2026-12-04 in the owner's zone). **Run 10.**
- **READ, `git diff --stat bae40a8 db36482`, outside `context/`:** one file, `AGENTS.md`. So the three runs test one tree. Each is a sample of the same code.
- **INFERRED:** by count, the landing run is the ninth `matrix` run and run 9 the tenth.
- **The design lead's ruling (2026-12-04):** the names stand. Run 9 is `44165431945`, run 10 is `47464279351`, and `44105146480` is the landing run. Past memos keep their names. `022af`'s "run 9's triage" points here.
- **READ, the next sample:** run 11, `47469706983`, a push of `164dc72`, queued at 02:48 UTC. It is the first run that carries `022ag`, the probe job. Its code differs from these three by `022ag` only, so it should repeat them; it is not read here.
- **READ, `git log db8fb65..bae40a8`:** the tree differs from run 8's by `017a` (`2f6b7b3`), `022ad` (`9f31084`), `019e` (`258e5c7`, `019b` reverted: the summary's links are back in a list) and `024i` (`a8f56e8`).

### What was read, and what was not

- **READ, the artifacts API:** the landing run and run 9 have no artifacts left. The reader jobs keep theirs 14 days (`matrix.yml:256`, `:303`). So their `phrases.json`, merged reports and recordings are gone. Their phrases here are the ones the failed-job logs print, which is every failing attempt's windows.
- **READ, run 10's artifacts,** downloaded with `gh run download` into a scratch folder: each reader shard's blob report holds a `phrases.json` for every test, passing tests included. So run 10 gives the first phrases of passing tests in any memo: N-chr's summary, VO wk's summary, VO wk's S4 and spinner (§4). They are kept in `phrases-run-10.txt` beside this memo.
- **READ, run 10's `recordings/`:** one file per VoiceOver shard, named `macos-guidepup-setup-darwin-25.6.0-….mov` (1.3 MB in VO wk 5). It is the setup's recording, not the tests' (§4.6).

### The finding to act on first

**READ: no VoiceOver test has ever been recorded.** `matrix.yml:205` runs `guidepup setup --ci --macos-record`. In `@guidepup/setup` 0.29.2 that flag is "Screen record the setup on macOS" (`lib/commands/setup/index.js:40`). It saves `recordings/macos-guidepup-setup-….mov` (`macOS/setup.js:81`), and stops when the setup ends. Run 10's artifacts hold exactly one such file per VoiceOver shard.

- **What it overturns:** the memos for runs 5, 7 and 8 sent the owner to "download one VoiceOver `recordings/` artifact and listen" to settle the missing focus names and the lost live announcements. That recording holds only the setup. Those rows have had no way to be settled.
- **What it costs now:** eleven rows of §3 are open between "guidepup's capture lost a phrase" and "VoiceOver did not speak it" (§4.6, §4.10). `022af` decision 3 says the harness is never the culprit, so if the capture is at fault those rows are Kuiper's to fix in lane E. Nothing on hand can tell which.
- **What would settle it:** record the tests, not the setup, with VoiceOver's caption panel on screen (§8, `022ah`).

## 1. Jobs

| | Landing run | Run 9 | Run 10 |
|---|---|---|---|
| Jobs | 45 | 45 | 45 |
| Failed | 15 | 15 | 14 |
| Which failed | perf; nvda (chromium, 2); nvda (firefox, 1–3); voiceover (chromium, 1–5); voiceover (webkit, 1, 2, 3, 5); gate | the same 15 | the same, less voiceover (webkit, 3) |
| Wall time | 55.3 min | 60.1 min | 54.7 min |

- **READ:** in all three samples, `build`, `checks`, `report` and all 24 browser shards succeeded. So did nvda (chromium, 1), nvda (chromium, 3) and voiceover (webkit, 4). In run 10, voiceover (webkit, 3) succeeded too: its flaky P3 and S3 passed on retry (§3.2, rows 12 and 14).
- **READ, `gate`:** "gate (full): fail", then "perf is failure", "voiceover is failure", "nvda is failure".
- **READ, against run 8's 17:** nvda (chromium, 1) and (chromium, 3) pass again. No other job changed in the landing run or run 9.
- **READ, run 10, a job that ran no test:** voiceover (chromium, 5) failed in its `bun run sr:setup --macos-record` step after 3.4 minutes. guidepup's setup said "Failed to enable "Do not disturb" mode", caused by "System Events got an error: osascript is not allowed to send keystrokes. (-2700)". Every later step was skipped, so its 16 tests (toasts S4, S8 and S10 among them) did not run. The step has no retry.
- **READ, `checks`, all three samples:** `bun test ./tests/unit` 2000 pass, 0 fail; smoke 151 pass, 0 fail; `commit-name.test.ts` (`024i`) runs and passes. The streaming budget prints `stream: best p95` 2.91 ms (landing run), 3.67 ms (run 9) and 2.95 ms (run 10), under 5 ms.
- **INFERRED, `024i`:** app-shell A3 passed in all 24 browser shards of every sample. `bae40a8`, `d6af0d4` and `db36482` all hold letters, so this proves nothing new about an all-digit hash; `commit-name.test.ts` does.

## 2. What the run-8 batch did

- **`019e`, READ: NVDA speaks the title again.** N-ff's phrase, every attempt of all three samples: "section. alert. There is a problem, heading, level 2. list. Enter a project name, 1 of 3. Enter a project name, link, same page. …". That is run 7's phrase, word for word. N-chr passes all five summary tests again, in every sample. The run-8 triple read ("Enter a project name Enter a project name …, link") is gone.
- **`019e`, READ: what it did not change.** N-ff still reads each message twice, as list item and as link. VO chr still reads each message twice. VO wk passes. This is run 7's state, as `019e` predicted.
- **`022ad`, READ: three restarts, all recovered.** "open: navigateToWebContent() did not end within 60 s; VoiceOver was restarted, and the helper ended":
  - landing run, VO wk 2, marketing-bar (stall 60.0 s, restart 5.6 s, helper again 12.9 s);
  - run 9, VO wk 1, app-shell A1 (60.0, 6.6, 17.1);
  - run 9, VO wk 5, tag T3 (60.0, 6.1, 12.9);
  - run 10, VO wk 5, tooltip T2 (60.0, 4.7, 13.4).
  - Each test then passed in the same attempt. Run 8 lost 5.0 and 5.1 minutes to two such stalls; each now costs about 80 s.
  - **READ, new:** in all four, VoiceOver's last phrase in the stall was "Keep holding Shift for VoiceOver Recovery mode". **INFERRED:** a Shift key is down, or VoiceOver thinks it is, when guidepup's helper stalls. That is a lead for the stall's cause, not yet a cause.
- **`017a`, READ:** no speech test covers the tokens page's copy buttons. Its unit and browser checks pass in every sample.

## 3. Every failing test, classified

### 3.1 The classes

- **Kuiper:** a fault in Kuiper's items or site, fixable in Kuiper's source.
- **Suite:** a fault in the test suite, its harness or the workflow.
- **Flake:** fails, then passes on retry or in another sample, with no change.
- **CI perf:** a perf budget read on CI's machine, not reproduced elsewhere.
- **Reader:** the screen reader's own fault, or its browser pairing's (constitution §4.4), judged by `022af` decision 3 (§4). Marked **reader: strong now** when a line could be written today; **reader: supported, not yet strong** when the evidence points at the pair but the strong piece is missing (§4 names it). A row whose fault a known conforming markup avoids in every pair is **Kuiper**, by `022af` decision 3's third test.
- **Open:** two classes fit the evidence; §4 names the probe that splits them.

Columns L, 9 and 10 are the landing run, run 9 and run 10. "3/3" is three failed attempts; "fl" is flaky (failed, then passed on retry); "ok" is passed first time.

### 3.2 The table

| # | Test | Pair | L | 9 | 10 | Rule, as printed | Class | Covered by |
|---|---|---|---|---|---|---|---|---|
| 1 | the five error-summary tests (insertion, second submit, settings, sign-in, sign-up) | N-ff | 3/3 each | 3/3 each | 3/3 each | L3 every message: list item, then link | **Kuiper** (a markup fix is known: `019f`'s candidate C; §4.1) | `019f` |
| 2 | the same five | VO chr | 3/3 each | 3/3 each | 3/3 each | L3 every message | **reader: supported, not yet strong** (§4.2) | `019f` |
| 3 | inside row 2: the title twice ("There is a problem and 1 more item group. There is a problem …") | VO chr | 1 of 15 attempts | 3 of 15 | 5 of 15 | L3 the title | **open:** Kuiper (alert and focus move on one submit) or reader (§4.3) | `019c` |
| 4 | inside row 2: a message lost (the window stops after the title or a message) | VO chr | 1 of 15 | 4 of 15 | 2 of 15 | L1, follow-on X0 | **open,** as row 3 | `019c`, if widened (§6) |
| 5 | pagination P3: "Previouspage, button" | N-chr | 3/3 | 3/3 | 3/3 | F1 "Previous page" | **reader: supported, not yet strong;** Kuiper's if variant J reads whole in every pair (§4.4) | — |
| 6 | tooltip T1: "Deploy, button" | N-ff | 3/3 | 3/3 | 3/3 | T1 | **open:** Kuiper (the description arrives after focus) or reader (§4.5) | — |
| 7 | app-shell: the skip link | VO chr, VO wk | 3/3, 3/3 | 3/3, 3/3 | 3/3, 3/3 | F1 "Projects" | **open,** leaning suite (the capture, so Kuiper's in lane E) over reader (§4.6) | — |
| 8 | marketing-bar: the skip link | VO chr, VO wk | 3/3, 3/3 | 3/3, 3/3 | 3/3, 3/3 | F1 "Marketing bar" | open, as row 7 | — |
| 9 | pagination P2 | VO chr | 3/3 | 3/3 | 3/3 | F1 "Page 12" | open, as row 7 | — |
| 10 | composer: Stop moves focus | VO wk | 3/3 | 3/3 | 3/3 | F1 "Message" | open, as row 7 | — |
| 11 | pagination P2 | VO wk | 3/3 | 3/3 | ok | F1 "Page 12" | **flake** (row 7's kind) | — |
| 12 | pagination P3 | VO wk | 3/3 | 3/3 | fl | F1 "Previous page" | **flake** (row 7's kind) | — |
| 13 | pagination P3 | VO chr | 3/3 | ok | 3/3 | F1 "Previous page" | **flake** (row 7's kind) | — |
| 14 | search-field S3, Clear | VO wk | fl | 3/3 | fl | F1 "Search projects" | **flake** (row 7's kind) | — |
| 15 | composer: Stop moves focus | VO chr | ok | 3/3 | 3/3 | F1 "Message" | **flake** (row 7's kind) | — |
| 16 | settings: the link moves focus to Name | VO chr | ok | fl | ok | F1 "Name" | **flake** (row 7's kind) | — |
| 17 | toast S6, Escape | VO wk | ok | fl | fl | F1 "Raise two" | **flake** (row 7's kind) | — |
| 18 | search-field S2, the count again | VO chr | 3/3 | 3/3 | 3/3 | L1 "3 results" (second window "i. desi") | **reader: supported, not yet strong** (§4.7) | `022ac` |
| 19 | search-field S2 | VO wk | ok | fl | ok | L1 "3 results" | **flake** | `022ac` |
| 20 | toast S4, repeat | VO chr | 3/3 | 3/3 | not run | L4: the same toast not spoken again | **reader: supported, not yet strong** (§4.7) | — |
| 21 | spinner: the label changes | VO chr | 3/3 | 3/3 | 3/3 | L1 "Loading runs"; only "You are currently on a main" in 6 s | **reader: supported, not yet strong** (§4.8) | — |
| 22 | page-states: the loading status | VO chr, VO wk | 3/3, 3/3 | 3/3, 3/3 | 3/3, 3/3 | L1 "Loading projects"; the window holds "Projects web content" | **suite** (§4.9) | — |
| 23 | toast S8, after the title | VO chr, VO wk | 3/3, 3/3 | 3/3, 3/3 | not run, 3/3 | B1: "Route" and the toast not both, in order | **open:** reader or suite (§4.10) | — |
| 24 | toast S10, both channels | VO chr, VO wk | 3/3, 3/3 | 3/3, 3/3 | not run, 3/3 | L1: one of the two toasts, which one varies | **open:** reader or suite (§4.10) | — |
| 25 | chart: from before the figure | VO wk | 1/1 | 1/1 | 1/1 | C1 "Show as table" not reached; nine "image" steps | **Kuiper, likely** (§4.11) | `022ae` |
| 26 | chat: Response complete | VO chr | ok | fl | ok | L1 | **flake** | — |
| 27 | dropdown: Escape in the sub-menu | VO chr | ok | ok | 3/3 | X0: the sub-menu did not open within 10 s; focus stayed on "Sign out" | **flake;** its cause is the test (§4.13) | — |
| 28 | dropdown: Escape in the sub-menu | VO wk | ok | fl | ok | X0, as row 27; focus fell to `body` | **flake** | — |
| 29 | pagination P1; product-home's sheet at 360 | VO chr; VO wk | ok; fl | fl; ok | fl; ok | "VoiceOver cannot be started" | **flake** (harness) | — |
| 30 | pagination P2; toast S3; error-summary second submit (one attempt) | N-ff | ok; ok; 1 attempt | fl; fl; ok | ok; ok; ok | "Unable to focus the application window with name "Nightly" … after 10 attempts" | **flake** (harness, new) | — |
| 31 | every test of voiceover (chromium, 5) | VO chr | ran | ran | not run | guidepup setup: "osascript is not allowed to send keystrokes" | **suite** (the workflow: setup has no retry; §1) | — |
| 32 | perf: `/start/` CLS 0.048 (≤ 0.02) | `perf` | 2/2 | 2/2 | 2/2 | CLS | **CI perf** (§4.12) | `024h` |
| 33 | perf: `/components/native-select/` CLS 0.088 (≤ 0.022); `/changelog/` 0.082 (≤ 0.02) | `perf` | 2/2 | 2/2 | 2/2 | CLS | **Kuiper** (site; §4.12) | `024g` |

### 3.3 The counts

Per sample, the speech tests' outcomes (READ, each shard's closing lines). "Not run" counts tests that never started.

| Pair | Landing run: failed, flaky | Run 9 | Run 10 | Run 8 |
|---|---|---|---|---|
| N-chr | 1, 0 | 1, 0 | 1, 0 | 6, 0 |
| N-ff | 6, 0 | 6, 2 | 6, 0 | 6, 1 |
| VO chr | 15, 0 | 15, 3 | 14, 1; 16 not run | 16, 2 |
| VO wk | 9, 2 | 10, 3 | 7, 3 | 9, 4 |
| All | 31, 2 | 32, 8 | 28, 4; 16 not run | 37, 7 |

By class, counting each test under each pair once if it failed or was flaky in any of the three samples (rows 3 and 4 are faults inside row 2's tests, not tests of their own):

| Class | Tests × pairs | Rows |
|---|---|---|
| Reader: strong now | 0 | — |
| Reader: supported, not yet strong | 9 | 2, 5, 18, 20, 21 |
| Kuiper, by a known markup fix | 5 | 1 |
| Open: Kuiper or reader | 1 | 6 (and rows 3, 4 inside row 2) |
| Open: suite or reader | 10 | 7–10, 23, 24 |
| Suite | 2, and one job | 22; 31 |
| Kuiper | 1, and two perf pages | 25; 33 |
| CI perf | one perf page | 32 |
| Flake | 16 | 11–17, 19, 26–30 |

## 4. The evidence, row by row

The owner's rule (constitution §4.4; `roadmap.md` §6 Q7 and Q10): a failure shown, with evidence, to be the screen reader's or its pairing's fault takes a ledger line and does not block the tag. `022af` decision 3 (READ) sets the bar. A line needs all three:

1. **Kuiper's markup conforms,** shown in the line's memo.
2. **One strong piece of evidence** that the culprit causes it. `source` is strong: the culprit's own code, at the version the matrix runs. `tracker` is strong only once the culprit's maintainers confirm the issue. `probe` is strong only with NVDA's own log as a second channel. `pairing`, a second pair reading the same markup correctly, only ever supports.
3. **No conforming way around it is known.** If markup is known that every pair reads correctly, the fault is Kuiper's (the owner chose this, §6 Q10).

VoiceOver has no second channel: no source, no speech log, a private tracker. So a VoiceOver line rests on a confirmed public tracker issue, or names Chromium or WebKit as the culprit from their public source or tracker. And the harness is never the culprit.

Each row below says which of the three it has, what is missing, and its mark.

### 4.1 N-ff reads each summary message twice (row 1): Kuiper

- **READ, NVDA's source** (`nvaccess/nvda`, tag `release-2026.3`, `source/NVDAObjects/IAccessible/__init__.py`, `event_alert`, lines 2025–2066; CI runs guidepup's NVDA build `0.2.1-2026.3`, per the job log). On an alert, NVDA speaks the alert itself, then walks every descendant. It speaks a descendant that is focusable, **or** a heading, a list or a list item. Only when the alert has a description does it skip the non-focusable ones.
- **INFERRED, what follows:** each message is a list item holding a link. If the browser gives the list item a name, NVDA speaks the message once as the list item ("Enter a project name, 1 of 3") and once as the link ("Enter a project name, link, same page"). That is N-ff's phrase exactly.
- **READ, a second pairing passing:** N-chr passes the same five tests on the same markup, in every sample, and in run 7. VO wk passes too.
- **READ, run 10's `phrases.json` for a passing N-chr test** (sign-in, `sr-nvda-chromium-3`): "section. alert. There is a problem, heading, level 2. list. level 1, list item, 1 of 2. Enter your email address, link, same page. list item, 2 of 2, level 1. Enter your password, link, same page". NVDA walks the same objects in Chrome. Chrome's list item carries no text ("list item, 1 of 2"); Firefox's carries the message ("Enter your email address, 1 of 2"). The double is the list item's name in Firefox's tree, spoken by NVDA's walk.
- **READ, run 8 explained:** on `019b`'s bare links the alert had a description (NVDA's `Dialog.getDialogText`, `source/NVDAObjects/behaviors.py:93`, gathers link text and skips headings), so NVDA skipped the heading and spoke each link. That is run 8's lost title.
- **READ, a near relative** ([Mozilla bug 1676509](https://bugzilla.mozilla.org/show_bug.cgi?id=1676509), "VoiceOver read-all reads links in list twice", verified fixed in Firefox 84): "This is because the list item groups have titles when they should not." That was Firefox's macOS tree. It shows Firefox has given list items names before; it does not cover the Windows tree NVDA reads.
- **READ, the 019f memo** §2.6 and §6: from the same NVDA source, a description the page gives (`aria-describedby` on the alert's content node, naming the title and the messages; its candidate C) is spoken once with the alert, and NVDA then speaks only the links, each once. That holds whatever Firefox does to list items. Its §4 reads Firefox's `RoleMap.h`: a list item takes its name from its subtree, beyond ARIA 1.2.
- **Against `022af` decision 3:** the evidence for the pair is strong (NVDA's source, and Firefox's), but the third test fails. A conforming markup is known, from NVDA's own code, that should read once in both NVDA pairs.
- **Mark: Kuiper.** The fix is `019f`'s, not a ledger line, unless `019f`'s probes show candidate C failing in some pair. The double is still Firefox's and NVDA's doing; it is Kuiper's to avoid.

### 4.2 VO chr reads each summary message twice (row 2): reader, supported, not yet strong

- **READ:** "There is a problem Enter a project name Enter a project name …", every attempt of all three samples.
- **READ, two markups:** the same double on the list (runs 7, 9, the landing run) and on `019b`'s bare links (run 8). **INFERRED:** the double does not come from the list. It follows the links.
- **READ, a second pairing passing:** VO wk passes all five tests on the same markup, in every run since run 5.
- **READ, run 10's `phrases.json`, the first VO wk summary phrases any memo has seen** (`sr-voiceover-webkit-4`): sign-in, "There is a problem Enter your email address Enter your password", then "You are currently on a heading level 2."; sign-up the same shape. Each message once, through the same harness, the same capture code and the same markup. So the capture does not make the double, and the focus move to the title does not either.
- **Not found:** a Chromium or Apple bug for a link inside an alert read twice by VoiceOver.
- **Against `022af` decision 3:**
  - Conforms: yes, the GOV.UK shape (the 019f memo §5); the line's memo must show axe passing in every engine.
  - Strong evidence: none. VO wk's phrase is `pairing`, which only supports. A VoiceOver probe is always supporting. No public tracker issue matches (the 019f memo §3.4, and this memo's search).
  - No way around it: not yet known. The 019f memo's probes D and E (`022ag`'s `019f` set) test whether links whose name has no text child, or plain list text, read once under VO chr.
- **Missing:** a strong piece naming **Chromium** as culprit, since VoiceOver gives none: Chromium's macOS exposure of a link inside a live region, read in its source at the pinned version (the 019f memo §3.1 began with `ax_platform_node_cocoa.mm`), or a Chromium tracker issue its maintainers confirm. And `019f`'s probes must first show that no conforming markup reads once.
- **Mark: supported, not yet strong.** If probe D or E reads once under VO chr and in the other pairs, the row becomes Kuiper's.

### 4.3 VO chr's title twice, and lost messages (rows 3, 4): open

- **READ:** the title faults L3 in 1 of 15 attempts (landing run), 3 of 15 (run 9) and 5 of 15 (run 10), with "There is a problem and 1 more item group" first. The group's count is back to 1, from run 8's 3: the root again holds a heading and a list.
- **READ:** a message is lost (L1, then a follow-on X0) in 1, 4 and 2 of 15 attempts. In each, the window ends at the title or after a message, then "You are currently on a heading level 2."
- **INFERRED:** both rows meet at one submit that both inserts the alert and moves focus to its title (`019` decision 1). VoiceOver speaks the focus move ("… group") and the alert; one cuts or repeats the other. Both signals are Kuiper's.
- **READ, against it:** VO wk takes the same two signals and reads the title once, then "You are currently on a heading level 2." (run 10, §4.2). So the pairing matters, and the lean is toward VO chr. Rows 3 and 4 come and go (1 to 5 attempts in 15); row 2 fails every attempt anyway.
- **Probe:** already built. `022ag`'s `019f` set holds the 019f memo's K4 (the alert alone, `?nofocus`) and page G (a named root). A double or a cut only with the focus move, or one that G removes, makes rows 3 and 4 **Kuiper** (a design choice for `019c`). Otherwise they are at most supported reader rows, needing Chromium named as in §4.2.

### 4.4 N-chr's "Previouspage" (row 5): reader, supported, not yet strong

- **READ:** "Page 12 of 12. Previouspage, button", every attempt of every sample since run 7.
- **READ, the item** (`pagination.svelte:193`): the control is `Previous` followed by `<span class="sr-only"> page</span>`; the space sits inside the hidden span. The button is `inline-flex` (`button.svelte:10`).
- **EXECUTED, a bare-HTML probe of Chromium's own tree** ([`name-probe.mjs`](2026-12-04-the-ninth-matrix-run/name-probe.mjs), [`name-probe.txt`](2026-12-04-the-ninth-matrix-run/name-probe.txt)): Chromium 156's computed name is "Previous page" for the item's markup, in a plain button and in an `inline-flex` one, and for every variant tried. So Chrome's accessible name is right.
- **READ, second pairings:** N-ff passes P3 in every sample. VoiceOver's item text is "Previous page button" in both VoiceOver pairs.
- **READ, run 10's `phrases.json`:** N-ff says "Page 12 of 12. Previous, page, button" (`sr-nvda-firefox-2`). N-chr says "Previouspage, button" (`sr-nvda-chromium-2`). For P2, N-chr says "Page 12, button" and N-ff "Page, 12, button".
- **INFERRED:** NVDA speaks the button's content pieces, not its accessible name, in both browsers. Firefox hands it "Previous" and "page" as two pieces. Chrome hands it one run of text in which the hidden span's leading space is gone; a trailing space inside the hidden span ("Page ", then "12") survives. In layout, a space at the start of an out-of-flow box is collapsed; that fits.
- **Against `022af` decision 3:**
  - Conforms: yes, a button named by its content (WAI-ARIA 1.2, name from content); axe passes in the browser shards.
  - Strong evidence: none yet. N-ff's reading is `pairing`. The Chromium probe shows Chrome's accessible name is right; it is not a reader channel.
  - No way around it: unknown, and likely there is one. Variant J (`<span aria-hidden="true">Previous</span><span class="sr-only">Previous page</span>`) keeps the space inside one text run.
- **Missing:** NVDA's own source for how it builds a focused button's phrase from Chrome's text, or Chromium's source for the IA2 text that drops the space; or a probe of variants A, B and J under N-chr with NVDA's log (`022af` decision 3's channel). A probe set is needed first (§8, `022ak`).
- **Mark: supported, not yet strong.** If J reads whole in every pair, the row is Kuiper's: a small change in lane I (§8, `022am`).

### 4.5 N-ff's tooltip (row 6): open

- **READ:** "Deploy, button", every attempt of every sample since run 5. N-chr, VO chr and VO wk pass T1.
- **READ, run 10's `phrases.json`** (`sr-nvda-chromium-3`): N-chr says "Deploy, button, Deploys main to production" in one phrase, the description spoken as part of the focus.
- **READ, bits-ui 2.20.2** (`dist/bits/tooltip/tooltip.svelte.js:597`): the trigger's `aria-describedby` is set only while the tooltip is open. Kuiper's provider opens it at once on focus (`tooltip-provider.svelte:5`, `delayDuration = 0`).
- **INFERRED:** the description reaches the trigger after its focus event. NVDA with Firefox speaks the focus at once and does not speak the later description. NVDA with Chrome hears it, perhaps because Chrome sends its focus event later.
- **Probe:** a bare page under N-ff with a button whose `aria-describedby` is set (a) before focus and (b) in the same task as the focus, with NVDA's log. If (a) reads in every pair, the fix is Kuiper's: a description present before focus (`022af` decision 3, third test). Only if neither reads does a reader line open, and then on NVDA's or Firefox's source.

### 4.6 VoiceOver's missing focus names (rows 7–17): open, leaning suite

- **READ:** in every one, the window holds a live or landmark phrase and VoiceOver's hint ("main. You are currently on a heading level 1."; "Page 12 of 12", then "You are currently on a button."; "Stopped", then the text area's hint). The focused element's name is absent. The item text names it every time ("Projects heading level 1", "Page 12 current page button", "Message text entry area").
- **READ, NVDA:** both NVDA pairs speak these names in every sample.
- **READ, guidepup 0.40.0** (`lib/macOS/VoiceOver/VoiceOverClient.js`, `#pollForSpokenPhrases`; `constants.js`): guidepup reads VoiceOver through one AppleScript value, `content of last phrase`. It polls it after the action. After each new phrase it sleeps that phrase's estimated speaking time, at 7.5 words a second, plus 50 ms. **INFERRED:** a phrase VoiceOver replaces before the next poll is never logged. A short name followed at once by a landmark, a live phrase or the hint is the case it loses.
- **READ, new: the recordings cannot settle it.** They record guidepup's setup, never a test ("The finding to act on first", above).
- **READ, run 10, the same test passing and failing on one tree** (`sr-voiceover-webkit-3`): P3's first attempt logs "Page 12 of 12. You are currently on a button. …"; its retry logs "Previous page button. Page 12 of 12. You are currently on a button. …" and passes. S3 logs only the hint in two attempts, then "Search projects search text field. You are currently on a text field. …" in the third. P2 passes first time: "Page 12 current page button. You are currently on a button. …".
- **INFERRED:** when the name is logged, it comes first, before the live phrase and the hint. When it is missing, the window starts with the phrase that would have followed it. That is the shape of a race: the name is spoken and replaced before guidepup's first poll, or VoiceOver cuts it when the live phrase arrives. Either way it is timing, not markup: the same markup passes and fails minutes apart.
- **Verdict:** not ledger-ready. The two explanations are a phrase guidepup lost (suite) or a name VoiceOver cut short (reader). Run 10 leans to the first. By `022af` decision 3 the harness is never the culprit, so the first makes these rows Kuiper's, in lane E. A user would hear a cut name in the second, so it matters which. **Probe:** record one VoiceOver shard's tests with the caption panel showing (`@guidepup/record`'s `macOSRecord`, around each test), and read the frames for the named element; or poll `content of last phrase` with no sleep on a bare page with one focus move. Either one splits the rows. §8, `022ah`.

### 4.7 VoiceOver with Chrome does not repeat an identical announcement (rows 18, 20): reader, supported, not yet strong

- **READ, S4 under VO chr:** the first Save's window holds "Success: Project saved"; the second's, 3 s later, holds only the hint. Every attempt of the landing run and run 9; run 10's shard did not run (row 31).
- **READ, S2 under VO chr:** the second window, after one more letter with the same count, is "i. desi" in every attempt of all three samples. The count is the same text as the first window's. Run 10's VO wk S2 passes with "i. 3 results. desi" (`sr-voiceover-webkit-3`).
- **READ, second pairings:** NVDA speaks both repeats in both browsers. VO wk passes S4 in every sample, and S2 in the landing run. Run 10's VO wk S4 (`sr-voiceover-webkit-5`): first window "Success: Project saved.", second window "Success: Project saved." again. So VoiceOver repeats identical text in WebKit and not in Chrome.
- **READ, the bug trackers:**
  - [WebKit bug 222189](https://bugs.webkit.org/show_bug.cgi?id=222189), "AX: Repeated message to live region is not read out when alternating live regions are used", filed 2021-02-19, resolved MOVED. Apple's engineer: "this ended up being a VoiceOver bug." The reporter saw it in Chrome and Firefox on Mac with VoiceOver too, and not with NVDA or JAWS.
  - [A W3C public-aria thread](https://lists.w3.org/Archives/Public/public-aria/2017Nov/0022.html), 2017-11, Chrome's accessibility lead: Firefox repeats identical live-region text; Safari and Chrome do not.
- **Against `022af` decision 3:**
  - Strong evidence: none. WebKit bug 222189 is not a confirmed issue for this pair. It described Safari 14 in 2021, and today VO wk repeats the text while VO chr does not. It was resolved MOVED, to Apple's private tracker. The W3C thread is a mailing list, not Chromium's tracker. NVDA's and VO wk's readings are `pairing`.
  - INFERRED: since VoiceOver repeats the text in WebKit and NVDA hears the repeat from Chrome on Windows, the likeliest culprit is Chromium's macOS live-region notification for unchanged text. That is a claim about Chromium, so it can be made strong from Chromium's public source or tracker.
  - No way around it: not tried. Clearing the region before the repeat, or a different node per announcement, are conforming candidates. If one reads in every pair, the rows are Kuiper's.
- **Missing:** Chromium's macOS live-region code at the pinned version, showing no notification for a text change to the same string, or a Chromium issue its maintainers confirm; and a probe of the workarounds (§8, `022ak`).
- **Mark: supported, not yet strong.**
- **For `022ac`:** its question (why S2 fails under VO chr after `022w`) is narrowed: the repeated count is identical text, and VoiceOver with Chrome does not re-speak identical text. Whether Kuiper can avoid it is the open part.

### 4.8 spinner under VO chr (row 21): reader, supported, not yet strong

- **READ:** in 6 s after the label changes, VO chr says only "You are currently on a main, inside of web content." Every attempt, all three samples. VO wk and both NVDA pairs pass.
- **READ, run 10's `phrases.json`** (`sr-voiceover-webkit-4`): VO wk's after window is "Loading runs", on the same page.
- **Verdict:** a second pairing only, which supports and never suffices. guidepup's poll (§4.6) could in principle lose a lone phrase, though a 6 s window holding only a hint makes that unlikely. No bug found. **Missing:** Chromium named from its source or a confirmed issue, as in §4.7; first, a bare `role="status"` region whose text changes, probed under VO chr (§8, `022ak`), to see whether any form of the status is read.

### 4.9 page-states (row 22): suite

- **READ, the test** (`tests/sr/page-states.sr.ts`): the window's action is a full `page.goto` to the loading view. The status gets its text as the component mounts.
- **READ, both VoiceOver pairs, every attempt:** "Projects web content. You are currently on web content. To enter the web area, press Control-Option-Shift-Down Arrow." That is VoiceOver reading a newly loaded page.
- **INFERRED:** the status is filled during a page load, while VoiceOver is reading the new page. No app shows its loading state that way: a loading state follows a client-side navigation. `022q` deferred the client-side navigation; this row is that deferral. The test is at fault. Rewrite it to reach the loading view by a client-side link, then judge the item.

### 4.10 Toasts S8 and S10 (rows 23, 24): open

- **READ, S10:** each window holds one of the two toasts, then the hint. Which one varies between attempts (run 9 under VO chr: the success, then the error, then the success; run 10 under VO wk: the success, then the error twice). NVDA passes in both browsers.
- **READ, S8:** VO wk says "Route" and never the toast; VO chr says one or the other.
- **INFERRED:** in both, two announcements land within a moment of each other, and one is lost. VoiceOver may drop it, or guidepup's poll (§4.6) may miss it.
- **Probe:** the caption-panel recording of §4.6 settles both. If VoiceOver says both and the log misses one, the rows are **suite**, so Kuiper's. If it says one, they can at most be supported reader rows, made strong only by naming Chromium or WebKit from their source or tracker.

### 4.11 The WebKit chart walk (row 25): Kuiper, likely

- **READ, run 9's walk** (run 10's and the landing run's alike): the figure's name, its caption, the y ticks 0 to 600, Mon to Sun, then nine steps of "image. To begin interacting with the contents of this image, press Control-Option-Shift-Down Arrow." The item text is "image" nine times. "Show as table" is never reached in 25 steps.
- **READ, the item** (`chart-container.svelte:49–51`): "layerchart … exposes only its tick labels, so the name and the table are what every reader gets". The chart box (`:79`) is not hidden from the tree.
- **READ, a second pairing:** VO chr passes the walk in every sample. Run 10's VO chr walk (`sr-voiceover-chromium-1`): after "Sun", step 17 is "Show as table expanded disclosure triangle, group", then "table 2 columns, 8 rows" and its headers. The nine "image" steps sit exactly where WebKit differs.
- **INFERRED:** WebKit exposes the plot's SVG groups as images with contents; Chromium does not. The item's own claim does not hold in WebKit, and the fix is in the item: hide the plot's drawing from the tree, so the walk reaches the table. Not a reader fault: an unnamed graphic with children is a fair thing for WebKit to expose.

### 4.12 perf's CLS (rows 32, 33)

- **READ:** the same three tests fail both attempts in all three samples, on CLS only; 23 pass. `/start/` 0.048, `/components/native-select/` 0.088, `/changelog/` 0.082 (run 9's first attempt 0.107, its retry 0.082).
- **READ, run 4's memo (EXECUTED there):** `native-select` 0.088 and `/changelog/` 0.086 off CI, under the perf project's throttling, from text reflowing as the web fonts swap in. `/start/` read 0.005 there and 0.048 on CI.
- **Classes:** `native-select` and `/changelog/` are **Kuiper** (the site's font swap, seen off CI), for `024g`. `/start/` is **CI perf** (seen only on CI's machine), and is a landing, so `024h` (the landings' face preload first) is its fix.

### 4.13 The dropdown's sub-menu under VO chr (rows 27, 28): flake, from the test

- **READ, run 10, all three attempts:** "the sub-menu did not open within 10 s of ArrowRight; focus before it was on div[data-slot="dropdown-menu-item"] "Sign out", and after the wait on … "Sign out"". The landing run and run 9 passed it under VO chr; run 8 had it flaky.
- **READ, the test** (`tests/sr/dropdown-menu.sr.ts`, "Escape in the sub-menu"): it reaches the parent item by pressing End, then ArrowUp, in one action, with no wait between. Its own fact records whether focus is on the parent before ArrowRight.
- **INFERRED:** focus stayed on the last item, "Sign out", so the ArrowUp was lost: pressed before the menu moved focus on End, or taken by VoiceOver. The item never got the key it needs. This is the test's timing, not the item. **READ:** `tests/e2e/keyboard.spec.ts`'s `022a` test presses the same End, ArrowUp and ArrowRight, and passed in all 24 browser shards of every sample; it waits for nothing between End and ArrowUp either, but no reader is running there. A small change: wait for focus on the last item after End, then on the parent after ArrowUp, as the speech test's own fact already checks afterwards.

## 5. Against run 8

- **Gone (READ):**
  - N-chr's five summary failures, and NVDA's lost title and triple read (`019e`). Two NVDA jobs pass again, in every sample.
  - The 5-minute "VoiceOver not running" stalls (`022ad`): four stalls in three samples, each recovered in about 80 s.
  - "Unable to send keys … Connection is invalid (-609)" (VO wk).
  - N-ff's toast S8 flake.
- **New (READ):**
  - "Unable to focus the application window with name "Nightly" … after 10 attempts", from `@guidepup/playwright`'s `navigateNVDAtoWebContent.js:42`. Three attempts, in the landing run and run 9, all N-ff; none in run 10's failed jobs. Retries passed; in the landing run it took one attempt of a test that failed anyway.
  - "VoiceOver cannot be started", once per sample, each retried to a pass. Run 8 had none.
  - VoiceOver's "Keep holding Shift for VoiceOver Recovery mode" in every `022ad` stall (§2).
  - guidepup's setup failing a whole VoiceOver shard (run 10, §1).
  - The dropdown's sub-menu failing all three attempts under VO chr (run 10, §4.13); it was flaky in run 8.
  - Flakes: VO wk S6 (twice), VO chr's settings link, VO chr P1 (the "cannot be started" attempts).
  - VO wk 3 green in run 10, its first green run: P2 passed first time, P3 and S3 on retry.
- **Persists (READ):** every other row of run 8's §8.2. The same rules fail with the same phrases: the VoiceOver focus names, the VoiceOver live rows, N-chr P3, N-ff T1, the chart walk, perf's CLS.
- **Corrected (READ):** the advice to "download one VoiceOver `recordings/` artifact and listen" in the memos for runs 5, 7 and 8 cannot work (§4.6). The recording is of the setup.

## 6. The queued items

| Item | Rows it covers | What this memo adds |
|---|---|---|
| `019f` an error summary every reader reads once | 1, 2 | Run 10's N-chr phrase confirms its account of N-ff's double: Chrome's list item carries no text, Firefox's does (§4.1). Row 1 is Kuiper's through its candidate C, not a ledger line. Row 2 waits on its probes D and E; VO wk reads the same markup once (§4.2) |
| `019c` the title read once under VO chr | 3 | Widen it to row 4, the lost messages: one cause is likely (§4.3). VO wk takes the same alert and focus move and reads once. Its first probe: the bare alert with and without the focus move |
| `022ac` the search count under VO chr | 18 | Narrowed: identical text, which VO chr does not repeat and VO wk does (§4.7). Next: Chromium's source, and a probe of conforming workarounds |
| `022ae` the WebKit chart walk reaches the table | 25 | The cause is likely the item, not the walk's budget (§4.11): WebKit's walk meets nine "image" steps exactly where Chrome's meets "Show as table". A lane I fix, with the walk as its check |
| `019d` a long error message wraps at 320 px | none | No run evidence either way. Its rebuild on the list markup is unblocked by `019e` |
| `022ag` the screen-reader probe job (landed) | the means for 2–6, 18, 20, 21, 23, 24 | Its only set is `019f`'s. Run 9's rows need a set of their own, landed as a reviewed lane-E small change (§8, `022ak`) |
| `022af` a reader's own fault is ledgered | none strong now; 2, 5, 18, 20, 21 are candidates | No row meets its bar today (§4). Its NVDA log channel is what can make row 5's probe strong |
| `024g`, `024h` | 33, 32 | Unchanged |

No queued item covers rows 6–17, 21–24 and 26–31.

## 7. Shard times

Job minutes from the job list. The deadline is 40.

| Shard | Landing run | Run 9 | Run 10 |
|---|---|---|---|
| N-chr 1, 2, 3 | 15.2, 12.3, 11.5 | 15.8, 12.6, 12.9 | 15.2, 12.0, 11.9 |
| N-ff 1, 2, 3 | 17.5, 13.7, 15.5 | 16.1, 14.3, 14.8 | 17.4, 13.6, 15.8 |
| VO chr 1–5 | 26.8, 22.1, 27.2, 22.8, 15.4 | 28.9, 25.9, 29.0, 25.1, 19.8 | 27.0, 29.6, 29.3, 22.8, 3.8 (setup failed) |
| VO wk 1–5 | 28.1, 20.9, 27.6, 16.8, 16.0 | 29.6, 20.7, 27.7, 18.7, 17.6 | 25.2, 18.8, 24.0, 18.4, 17.0 |

- **READ:** every reader shard that ran its tests ended inside its deadline. The longest was VO wk 1 in run 9, 29.6 minutes. Run 8's longest was 36.0.
- **READ:** five macOS jobs start at once; the others wait 16 to 30 minutes for a slot, as in runs 6 to 8.

## 8. Proposed next changes

Proposed IDs follow the last used: `022af` is the reader-line spec and `022ag` the probe job, landed. Checked on 2026-12-04 at `164dc72`: no specification, roadmap row, branch or open worktree uses `022ah` or later. None is written. Each waits for the design lead's ranking. Lane E holds one build at a time; the order below is the recommended one.

**Not proposed: a probe job.** This memo's first draft proposed one, to run bare HTML pages under each pair. `022ag` is that job, landed. What run 9's rows need is a probe set of their own (item 4). A new set lands as a reviewed lane-E small change that adds its pages and cases to `tests/sr/probe.ts` and its name to `matrix.yml`'s `probe` choice (`022af` decision 3); then an agent may dispatch it (§6 Q9).

**No ledger line is proposed.** No row meets `022af` decision 3 today (§4).

1. **`022ah` the VoiceOver tests, recorded.** Research, lane E. Record one VoiceOver shard's tests, not the setup, with VoiceOver's caption panel on screen (`@guidepup/record`'s `macOSRecord` around each test, on a dispatch); and poll `content of last phrase` with no sleep on one bare page with one focus move. It decides rows 7–10, 23 and 24 (and the flakes 11–17): a lost phrase makes them Kuiper's harness fault, a silent reader keeps them open. It gives the owner the first recording that holds a test's speech.
2. **`022ai` the reader setup step, retried once.** Small change, lane E (the workflow). `guidepup setup` gets one retry with its output kept, so a refused keystroke does not cost a shard's 16 tests. It fixes row 31.
3. **`022aj` page-states reached by a client-side link.** Small change, lane E (one test). The window's action becomes a client-side navigation to the loading view, not `page.goto`, as `022q` deferred. It fixes row 22's test; whether the item then passes is the next run's evidence.
4. **`022ak` a probe set for run 9's rows.** Small change, lane E: the set `022ak` for `022ag`'s job. Pages: the pagination end-word variants A, B and J (N-chr, row 5); `aria-describedby` set before focus and at focus (N-ff, row 6); one status set to the same text twice, 3 s apart, and with each conforming workaround (VO chr, rows 18 and 20); a status whose text changes (VO chr, row 21); two live regions set in one task (both VoiceOver pairs, rows 23 and 24). Under NVDA it is strong only with `022af`'s NVDA log; under VoiceOver it supports, and finds the workarounds that would make a row Kuiper's.
5. **`022al` the dropdown walk waits for each key.** Small change, lane E (one test). The speech test waits for focus on the last item after End and on the parent after ArrowUp, before ArrowRight. It fixes rows 27 and 28.
6. **`022am` pagination's end words read whole under NVDA with Chrome.** Small change, lane I, if `022ak` shows variant J read whole in every pair: the visible word hidden from the tree, and the whole name ("Previous page", "Next page") in the visually hidden span. It fixes row 5 as Kuiper's.
7. **`022an` the tooltip's description before focus.** Small change, lane I, if `022ak` shows a description present before focus read in every pair: the trigger is described before it is focused. It fixes row 6 as Kuiper's.
8. **`022ao` NVDA's window-focus error, retried once.** Small change, lane E. "Unable to focus the application window with name "Nightly"" in `@guidepup/playwright`'s `navigateNVDAtoWebContent` gets one bounded retry with its evidence kept, as `022ad` did for VoiceOver. It fixes row 30's lost attempts.
9. **`022ap` Chromium's part in VoiceOver with Chrome.** Research, no lane. Read Chromium's macOS exposure of a link inside a live region, and its live-region notification for unchanged text, at the version the matrix pins; search Chromium's tracker for confirmed issues. It is the only route to a strong line for rows 2, 18, 20 and 21, which can name Chromium but never VoiceOver (`022af` decision 3). Where it finds Chromium at fault, the design lead drafts the upstream report in that memo for the owner to file or not (§6 Q10).
10. **`022aq` the held Shift in VoiceOver's stalls.** Research, lane E. Every `022ad` stall heard "Keep holding Shift for VoiceOver Recovery mode". Log the modifier keys' state when the helper stalls, and try a Shift key-up before it. If that is the cause, the restarts and perhaps row 29's "VoiceOver cannot be started" go.

Not new IDs, but changes to queued items:

- **`019f`** carries row 1 as Kuiper's, through its candidate C (§4.1), and row 2 until its probes D and E are heard (§4.2).
- **`019c`** widens to row 4, and starts from the 019f memo's probe G and `?nofocus` mode (§4.3).
- **`022ae`** becomes a lane I small change, not a test fix: hide the plot's drawing from the tree, with the WebKit walk as its check (§4.11). Row 25.
- **`022ac`** narrows to row 18's Chromium question and workaround, through items 4 and 9 (§4.7).

## 9. What this memo did not see

- The landing run's and run 9's artifacts: expired. Their passing tests' phrases are unseen; run 10's are in `phrases-run-10.txt`.
- Run 10's VO chr 5: its 16 tests did not run, so toasts S4, S8 and S10 under VO chr have two samples, not three.
- Any speech. No reader runs here.
- Firefox's and WebKit's accessibility trees: Playwright 1.64 offers no tree for them, so §4.1's named list item and §4.11's images are inferred from the phrases and from Chromium's contrast.
- NVDA's source beyond `event_alert` and `getDialogText`. §4.4's account of "Previouspage" is inferred from the phrases.
- The passing NVDA jobs' logs, so whether run 10's "Unable to focus" count is zero in them too.
