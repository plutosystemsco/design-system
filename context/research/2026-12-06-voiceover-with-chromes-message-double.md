# VoiceOver with Chrome's message double

- **Status:** complete.
- **Date:** 2026-12-06
- **Author:** a lane-E builder
- **Question:** Under VoiceOver with Chromium, five speech tests fail: each message of the error summary is said twice in a row (L3). Is that fault Chromium's, shown as `022af` decision 3 (as amended on 2026-12-05) asks, so that it may take a reader line? What does each of the decision's three tests have, and what is the strong piece?
- **Stands on:** [`019f`'s run B](2026-12-05-019f-run-b.md), cited as *run B's memo* (§2, §4, §6, §10); [the `022ak` probe run](2026-12-05-the-022ak-probe-run.md), cited as *the 022ak memo* (§2, §3.3, §3.7, §4, §6); [Chromium's part in VoiceOver with Chrome](2026-12-04-chromiums-part-in-voiceover-with-chrome.md), cited as *the Chromium memo* (§1, §3); [the speech capture's stale and lost phrases](2026-12-05-the-speech-captures-stale-and-lost-phrases.md) (§5, the clip as a channel); [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) decisions 2 to 6; the design lead's rulings of 2026-12-05 on `019f`'s row (`roadmap.md` §2): a summary of buttons is not a conforming way around, and a line for this fault names `chromium`.
- **What it shapes:** the five reader lines of [`022bj`](../specifications/022bj-a-reader-line-for-voiceover-with-chromes-message-double.md) in `tests/fault-ledger.ts`; the upstream report the owner may file (§7).
- **Evidence beside it:** [`2026-12-06-voiceover-with-chromes-message-double/`](2026-12-06-voiceover-with-chromes-message-double/):
  - `vo-*.png`: the kept frames, VoiceOver's caption panel cut from the probe run's clips. Bare names; each name gives the pair, the page, the run and the time in its window.
  - `captions.txt`: each frame's caption, read by eye, with its window and the time it showed.
  - `windows.txt`: when the panel redrew inside each window (`windows.py`, `panel.py`). `cut.txt`: where each frame was cut (`cut.py`).

## How to read this memo

- **READ:** probe run [47527081539](https://github.com/plutosystemsco/design-system/actions/runs/47527081539) (`matrix (probe 022ak)`, `release/0.13.0` at `4c70a36`, 2026-12-05), its jobs' logs and its `video-voiceover-chromium-1`, `-2`, `-5` and `video-voiceover-webkit-1`, `-2` artifacts, fetched on 2026-12-06 with `gh run view --log` and `gh run download` into a scratch folder outside the repository; a memo named above; or a file of this repository at `09881a9`.
- **EXECUTED:** on macOS 26.5.2, 2026-12-06. The frames were cut with the `ffmpeg` that `ffmpeg-static` installs (`cut.py`). The panel's redraws were found by `panel.py`, which compares a crop of the panel from frame to frame at 30 fps. Every caption was read by eye from its frame (`captions.txt`).
- **INFERRED:** our reasoning.
- **No screen reader ran here.** Every caption is VoiceOver's own, from a clip of a CI run. The clips are silent (*the 022ak memo*, "How to read").

**Terms.** As in `022af`. A _pair_ is one reader with one browser: VO chr (VoiceOver with Chromium), VO wk (VoiceOver with WebKit), N-chr and N-ff (NVDA with Chromium and Firefox). A _window_ is one named capture of a test or probe. The _panel_ is VoiceOver's caption panel. _Page I_ is `022ak`'s `i-described-named-root.html`: the error summary's markup as `019f` built it, in bare HTML, with the item example's three messages.

## The answer

| Test of `022af` decision 3 | What there is | Strength |
|---|---|---|
| 1. The markup conforms | The summary is a named group holding a `role="alert"` with a heading and a list of same-page links: GOV.UK's pattern, as `019` and `019f` build it. axe finds 0 violations after the empty submit in all six browser projects, and after a refused sign-in (§4) | READ |
| 2. One strong piece | **A probe with a channel.** Page I, the summary's markup with no Kuiper code, under VO chr: the panel shows "There is a problem Enter a project name Enter a project name Enter the owner's email address Enter the owner's email address Choose who can see the project Choose…", on the insertion and on the second submit, in r0 and r2, each different from the caption the window opened on. Ten frames are kept. The `alert-names` probe isolates it to the link: a link named by its text doubles, a button named by its text does not (§2) | EXECUTED; READ |
| Why Chromium | Chromium 156 puts a link's name in both `AXTitle` and `AXDescription`; WebKit leaves a text-named link's description empty. The same page is read once under VO wk, by the panel, and under both NVDA pairs (§3) | READ; EXECUTED |
| 3. No conforming way around | None known. Every link doubles at 156, named by its text or by `aria-label`. Plain text is dropped under N-chr. A summary of buttons is ruled not a conforming way around (§5) | READ; the ruling |
| The line | One reader line per test, five in all, culprit `chromium`, each holding one L3 per message its test judges (§6) | INFERRED |

## 1. The fault

- **READ** (*run B's memo* §2, §4): in push run 47540849215, five tests failed under VO chr on all three attempts, and passed under VO wk, N-chr and N-ff:

  | Test | File | Messages it judges |
  |---|---|---|
  | the insertion | `error-summary.sr.ts` | "Enter a project name", "Enter the owner's email address", "Choose who can see the project" |
  | the second submit, unchanged | `error-summary.sr.ts` | the same three |
  | a save with an empty name | `settings.sr.ts` | "Enter your name" |
  | an empty submit | `sign-in.sr.ts` | "Enter your email address", "Enter your password" |
  | an empty submit | `sign-up.sr.ts` | "Enter your email address", "Enter a password" |

- **READ:** 14 of 15 attempts held exactly one L3 per message and nothing else. The 15th (sign-in, retry 2) also lost its last message: an L1 and its follow-on X0, VoiceOver's own cut, which the clip shows unsaid (*run B's memo* §4).
- **READ:** the title is said once in all 16 attempts. The panel shows the first message twice in 18 of 18 kept summary windows (*run B's memo* §6).
- **INFERRED:** these are Kuiper's own tests. The clips show what VoiceOver output, not which product caused it (`022af` decision 3, the clip's limits). The cause is shown by the probe (§2) and the two browsers' trees (§3).

## 2. The probe, and its channel

**The run, READ.** Probe run 47527081539 ran `022ak`'s set on `4c70a36`, three repeats a case, every VoiceOver attempt recorded. Every job passed; 336 records, none lost (*the 022ak memo* §1). The VO chr jobs ran macOS 26.7.2 (build 25G332, image `macos-26-arm64` 20261130.0538.1) and installed "Chrome for Testing 156.0.8078.4 (playwright chromium v1248)" (each job's log). That is the Chromium every push run uses (*the Chromium memo* §1).

**The probe pages, READ.** Page I is the error summary as `019f` builds it, in bare HTML: a root with `role="group"` and `aria-label="Error summary"`, focused after a submit, holding a `role="alert"` described by its title, a heading and a list of three links to the fields (`2026-12-05-a-probe-set-for-run-9s-rows/i-described-named-root.html`). `alert-names.html` puts a heading and one message form inside a `role="alert"`; `?only=1` is a link named by its text, `?only=3` a button named by its text (*the Chromium memo* §3.1).

**The log, READ** (*the 022ak memo* §3.3, §3.7): page I under VO chr says the title once and each message twice in 11 of 12 windows (the insertion and both second-submit windows, three runs each; and `?message`, two of three). The twelfth lost the whole alert. VO wk says each once, 12 of 12. Of the forms alone, under VO chr, the link named by its text is said twice in 3 of 3 runs, the button named by its text once in 3 of 3.

**The channel: VoiceOver's caption panel, EXECUTED** (`captions.txt`, `windows.txt`). Each frame was cut from its attempt's `voiceover.mp4` at the window's `startMs` in `recording.json` plus an offset, so every caption below is inside its window. Each phrase the claim rests on differs from the caption the window opened on.

| Kept frame | Window | Time | The caption |
|---|---|---|---|
| `vo-chr-i-insertion-r0-0.10s.png` | page I, insertion, r0 | as it opened | "You are currently on a button. To click this button, press Control-Option-Space." |
| `vo-chr-i-insertion-r0-3.00s.png` | the same | from 2.03 s to 13.00 s | "There is a problem Enter a project name Enter a project name Enter the owner's email address Enter the owner's email address Choose who can see the project Choose" (cut by the panel's third line) |
| `vo-chr-i-second-r0-0.10s.png` | page I, second submit, second window, r0 | as it opened | "You are currently on a group." |
| `vo-chr-i-second-r0-3.00s.png` | the same | from 2.07 s to 12.93 s | as the insertion's, word for word |
| `vo-chr-i-insertion-r2-0.10s.png`, `vo-chr-i-insertion-r2-3.00s.png` | page I, insertion, r2 | as it opened; from 2.03 s | the button's hint; the doubled caption |
| `vo-chr-i-second-r2-0.10s.png`, `vo-chr-i-second-r2-3.00s.png` | page I, second window, r2 | as it opened; from 2.13 s | "You are currently on a group."; the doubled caption |
| `vo-chr-only1-r0-0.10s.png` | `alert-names?only=1`, r0 | as it opened | the button's hint |
| `vo-chr-only1-r0-2.00s.png` | the same | from 0.60 s to the window's end | "There is a problem • Alpha message one Alpha message one" |

- Between the opening caption and the doubled one, each page I window shows "Error summary, group" (from 0.43 to 0.60 s; `vo-chr-*-1.20s.png`). The doubled caption follows it by about 1.5 s.
- `vo-chr-i-insertion-r0-3.00s-full.png` is the same moment uncropped: the page's address, the summary on screen, and the caption. `vo-chr-only1-r0-2.00s-full.png` and `vo-chr-only3-r0-2.00s-full.png` do the same for the two forms, so the link (`?only=1`) and the button (`?only=3`) are seen under their captions (added 2026-12-06, the change review's Low 2; the clips expire on 2026-12-19).
- **The double is in one caption.** The panel shows each message twice inside one caption, so a repeat of a caption already showing, which the panel cannot show (`022af` decision 3, the limit), is not what is claimed.
- **The controls, EXECUTED:** `vo-chr-only3-r0-2.00s.png` shows "There is a problem • Charlie message three", once. `vo-wk-i-insertion-r0-3.00s.png` shows page I under VO wk: "There is a problem Enter a project name Enter the owner's email address Choose who can see the project", each once. `vo-wk-only1-r0-2.00s.png`: "There is a problem • Alpha message one", once.
- **INFERRED, so:** the double is in VoiceOver's own output, on bare markup that is the summary's, in the pair the tests fail in; it follows the link, not the alert or the list; and the same VoiceOver, on the same macOS, does not double it in WebKit.

**Its limits,** as decision 3 states them: the clips are silent, so a caption is taken as VoiceOver's speech; the third message's second copy is cut by the panel's three lines (the log holds it whole); a caption shown for under about 100 ms could be missed, and none is claimed here.

## 3. Why Chromium, and not VoiceOver

`022af` decision 2 asks the line to name a culprit, and decision 3 says the clip does not choose between VoiceOver and its browser.

- **READ** (*the Chromium memo* §3.1, Chromium at the tag `156.0.8078.4`, commit `f842f52ef39f`, read 2026-12-04): `ui/accessibility/platform/ax_platform_node_cocoa.mm`, `isNameFromLabel` at lines 634–636 returns true for every link ("VoiceOver computes the wrong description for a link"), so a link's name goes to `AXDescription`; `accessibilityTitle` (2936–2965) returns the name too, since commit `c96f02a2` (issue 406819290). The comment at 670–671 still says the name goes to the title or the description, "but never both". A button named by its text has its name in `AXTitle` only.
- **EXECUTED there** (*the Chromium memo* §3.1, `native-alert-names.txt`): Chromium 156's macOS tree for `alert-names.html` holds the link's words in both attributes, and the text-named button's only in `AXTitle`.
- **READ** (*the Chromium memo* §3.3, WebKit `main`, `AXCoreObject.cpp` 1895–1947): WebKit gives a link named by its own text an empty `AXDescription`.
- **EXECUTED here** (§2): exactly where the two trees differ, the link named by its text, VoiceOver doubles in Chromium and not in WebKit.
- **READ** (*the 022ak memo* §3.3): VO wk does double the two `aria-label` forms, whose names WebKit also puts in both attributes. So VoiceOver on macOS 26 speaks a name given in both. The reading this memo takes, INFERRED: the tests' links are named by their text, and only Chromium fills both attributes for them, against its own comment ("never both"). `c96f02a2`'s message expected no double speech "as long as the accessible name exposed by AXTitle and AXDescription are identical"; on macOS 26 that expectation does not hold. The design lead ruled on 2026-12-05 that a line for this fault names `chromium` (`roadmap.md`, the `019f` row; §6 Q12). Chromium's source and tracker are public; Apple's are not.
- **The pairing, READ** (supporting only, decision 3): the same markup is read once under VO wk (12 of 12 page I windows) and both NVDA pairs (24 of 24; *the 022ak memo* §3.7), and the five tests pass there (*run B's memo* §2).

## 4. The markup conforms

- **READ:** the summary follows GOV.UK's error summary pattern, as `019` specifies it and `019f` amends it: a focused group named "Error summary", holding an alert with a heading (the title) and a list of links, each to its field on the same page.
- **READ, axe:** `tests/e2e/error-summary.spec.ts:439`, criterion 9 of `019`: axe (WCAG 2.0 to 2.2 A and AA, and best practice) reports 0 violations after the empty submit, in all six browser projects. `tests/e2e/blocks.spec.ts:150` does the same after a refused sign-in. Run B's `browsers` shards all passed (*run B's memo* §1).
- **Not checked by axe in its error state:** the settings and sign-up blocks' empty submit. They render the same item (INFERRED).

## 5. No conforming way around is known

- **READ** (*the Chromium memo* §3.7; *the 022ak memo* §3.3): at 156, every link sets `isNameFromLabel`, so no link markup escapes the double. The probe shows it for a link named by its text and one named by `aria-label`.
- **READ:** plain text is no way around: N-chr drops it ("list item, 1 of 1"; *the 022ak memo* §3.3).
- **The ruling:** a summary of buttons is not a conforming way around: the entries go to places in the page, which is a link's job (`019`; GOV.UK), and a button is heard as an action (the design lead, 2026-12-05; `roadmap.md`, the `019f` row; recommended by *the 022ak memo* §6).
- **READ:** `019f` found no summary markup that VO chr reads once, and says why (its decision 8, "Why no markup here avoids it"); its markup, page I, still doubles (§2).

## 6. The line

- **INFERRED:** one reader line per test, `where: { reader: "voiceover", browser: "chromium" }`, `culprit: "chromium"`, holding `{ rule: "L3", says }` for each message the test judges, each `says` the string literal its test file holds. Under `022af` decision 6, a held L3 must quote that text and be about it. So nothing else passes under the line: an L1 on the title or a message, an L2, a focus fault, or an X0 with no `after` is thrown and turns the run red.
- **What the lines do not hold:** the lost message. When VoiceOver drops a message (run B: 1 of 19 summary windows; the probe: 1 of 12 page I windows), that test's L1 and its follow-on X0 are not held, and the ledger fixture marks that attempt `ledger-mismatch`. That is decision 6 working: a lost message is not the double, and a lost message from a Kuiper fault would look the same.
- **Corrected 2026-12-06, after `022bj`'s change review (Medium 2).** The draft said the run is then red. It was not, as built. Under `test.fail()`, a first attempt that fails as the line says is expected, and nothing retries; so run B's loss on retry 2 could not happen under the line. A loss on attempt 1 made Playwright retry, and a held retry left the test `expected`, with the mismatch only in that attempt's annotations, which `report.ts` did not read (the review's High 1). Only a loss on all three attempts was red. [`022br`](../specifications/022br-a-mismatch-in-any-attempt-is-red.md) makes a mismatch in any attempt red. With it, a loss on attempt 1 turns the run red. INFERRED, the rate: at about one lost message in 20 summary windows and five tests a run, 1 − (19/20)⁵ ≈ 23%, about one push run in four. The design lead ruled this honest, not a fault in the line (option (a), 2026-12-06; `022bj`'s Landing notes). Each red run's attempt names the lost message. `022bf`'s landing 2, which reads captions, lowers the rate only where a loss was the capture's; a message VoiceOver itself did not say, as in run B, stays red.
- **Versions:** `{ reader: "VoiceOver (macOS 26.7.2)", browser: "156.0.8078.4", os: "26.7.2" }`, as the probe run's VO chr jobs ran (§2). For a Chromium culprit only `browser` is compared (`022af` decision 5), so a runner image's macOS can move without making the lines due.
- **Review by:** 2027-03-06, 90 days after `checked`. Also due when Playwright's Chromium moves from 156.0.8078.4.

## 7. A report for Chromium's tracker, drafted for the owner

The owner files it, or decides not to, from the owner's own account (`022af` decision 4; `roadmap.md` §6 Q10). It completes *the Chromium memo*'s draft B, as *the 022ak memo* §4 says. Attach `alert-names.html` (*the Chromium memo*'s folder).

> **Title:** Mac: VoiceOver (macOS 26) speaks a link's name twice inside an alert, since AXTitle is exposed alongside AXDescription
>
> **Steps:** open the attached page in Chrome 156 on macOS 26 with VoiceOver on. Press "Show". It inserts a `role="alert"` holding a heading and five messages, one of each form: a link named by its text, a link named by aria-label, a button named by its text, a button named by aria-label, and plain text. `?only=1` to `?only=5` show one form at a time.
>
> **Expected:** each message spoken once, as Safari's VoiceOver speaks a link named by its text.
>
> **Actual:** VoiceOver's caption panel shows "There is a problem • Alpha message one Alpha message one" for the link named by its text. The link named by aria-label and the button named by aria-label are also spoken twice. The button named by its text, and plain text, once. Under Safari, the two aria-label forms are also spoken twice, and the link named by its text once.
>
> **Cause, as far as we can read it:** at 156.0.8078.4, `isNameFromLabel` is true for every link (`ax_platform_node_cocoa.mm`, 634–636), so the name is in AXDescription. Since c96f02a2 (issue 406819290), `accessibilityTitle` returns the name too. That commit expected no double speech while the two strings are identical. On macOS 26, VoiceOver speaks both when it reads a live region. WebKit gives a link named by its text an empty AXDescription, and VoiceOver reads it once there. The comment at 670–671 says the name goes to one of the two, "but never both".

**INFERRED, a risk the owner should know before filing:** Chromium may answer that exposing both is intended (`c96f02a2`'s message says it is) and that VoiceOver should not speak identical strings twice. If Chromium closes it as intended, `022af` decision 3 says the tracker is no evidence.

**Corrected 2026-12-06, after `022bj`'s change review (Low 1).** The draft went on: "the culprit would then be VoiceOver, which only a confirmed public issue could show". That misstates `022af`. By decision 5, a close as intended means the evidence no longer holds: the lines fall due, and become Kuiper lines, with a small change, which block the tag. A renewal memo could still argue `voiceover` as the culprit on the same clip evidence, since decision 3 lets a VoiceOver-blamed line rest on the clip; a public issue is only an "also". So, when the owner files, the report should frame the double as the two products meeting (VoiceOver speaks both attributes; Chromium fills both for a name from contents, unlike WebKit) and ask Chromium to restore "never both" for such links.

## 8. What this memo did not see

- **Sound.** The clips are silent.
- **Run B's VO chr clips for the settings, sign-in and sign-up messages beyond the first.** *Run B's memo* read the first message's double in 18 of 18 windows; the panel cuts the rest.
- **VoiceOver's own logic,** and whether it reads `AXTitle`, `AXDescription` or text markers in a live region. Apple's source and tracker are private.
- **Chromium's tree in CI.** *The Chromium memo* read it locally, in new headless mode, on the same build.
- **WebKit's source at the run's build.** Read at `main` only.
- **The benchmark scorecard.** It is re-run when a specification lands, not for a memo.
