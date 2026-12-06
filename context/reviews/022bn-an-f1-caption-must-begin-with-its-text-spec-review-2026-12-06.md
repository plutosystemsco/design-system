# Review of 022bn — An F1 caption must begin with its text

- **Date:** 2026-12-06
- **Status:** ready with changes (1 High, 2 Medium, 5 Low); answered 2026-12-06 ("Answered", below)
- **Reviewer:** a reviewer; not the author
- **Reviewed:** the amendment as queued at `7f5122d`: roadmap row `022bn`; `022bf`'s Landing notes, "Landing 1 in CI" and the design lead's rulings of 2026-12-05; [the landing-1-in-CI memo](../research/2026-12-05-022bf-landing-1-in-ci.md) §2 (finding 1) and §4. No amended text of decision 8 is written yet; the row's one sentence is the amendment ("for F1, a caption resolves only when its words begin with the text").
- **Re-ran:** no build, no browser, no screen reader; a spec review. Read and counted:
  - [`022bf`](../specifications/022bf-voiceovers-captions-read-from-its-clips.md) decisions 5 to 8 and 11, its criteria and Landing notes; [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) decisions 6 to 8 and its Landing notes; [`022bj`](../specifications/022bj-a-reader-line-for-voiceover-with-chromes-message-double.md) with its fix round and [memo](../research/2026-12-06-voiceover-with-chromes-message-double.md) §6; [`022br`](../specifications/022br-a-mismatch-in-any-attempt-is-red.md); [the `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md) §3.8.
  - Code at `7f5122d`: `tests/sr/captions-match.ts` (`cleanCaption`, `holds`, `resolves`), `tests/sr/rules.ts` (`normalise`, `spokenAt`, L1, L3, F1, O1, B1), every `F1(`, `O1(`, `L1(` and `B1(` call in `tests/sr/*.sr.ts`, `composer.sr.ts`, `error-summary.sr.ts`, `toast.sr.ts` (S5), `sidebar.sr.ts`, `src/lib/registry/ui/toast/toast-words.ts`, `marketing-bar.svelte`, `sign-in-form.svelte`, `settings-form.svelte`.
  - EXECUTED, with the landing's own `holds()` and `wordsMatch()` imported by a scratch script (outside the repository): over `022bf`'s `captions.tsv` (810 captions), every caption that holds one of `judged.json`'s 66 texts but does not begin with it; and, for the judged texts of the tests in the corpus, which holding captions begin with their text. Results in the findings.

## The questions asked

**Is the rule right for F1?** Yes, as a direction. VoiceOver speaks a focused element's name first in its output. In the corpus, every caption that is the focus target's own announcement begins with its F1 text: "Page 12, current page, button…" (22), "Previous page, button" (10), "Message Enter to send…" (21). The only F1 holdings further in are the composer's "Send message, button" (6, the finding) and T3's "main, list Filters 1 item" (3, which condition 6 already blocks). EXECUTED.

**Is it sufficient?** Not as worded. Two gaps.

- *A caption that begins with the text can still be another element's speech.* P2's status, "Page 12 of 12", begins with "Page 12", P2's F1 text: 10 captions in P2's windows in the corpus. Only P2's `without` keeps it out. The amendment must say the begin rule is checked after `without` (finding 3).
- *VoiceOver puts context words before a name.* "main Error summary There is a problem group" (VO chr's log in the `022ak` probe run, §3.8, whose memo reads the panel as agreeing; READ); "main, list Filters 1 item" (T3); "link, Skip to content, banner" (the marketing bar's skip link, 6). A bare begin rule refuses each. That fails safe, but it refuses the error summary's focus phrase, the very shape `022bb` found the capture loses most (finding 2).
- *Case and punctuation* are already handled: `normalise()` lowercases and drops quotes and commas, and decision 7 strips each word's edge punctuation. "Previous page, button:" begins with "Previous page". EXECUTED.

**Does another rule have the same hole?** The class, yes: a caption from an element renamed or inserted in the window can hold an L1, O1 or B1 text, and condition 6 reads focus names only at the window's start. The instance, no: over the 810 captions, no judged text sits inside another element's output in its own test's window, but the composer's and T3's. The begin rule is the wrong fix for those three rules. An O1 title follows the focused control ("Cancel, button, Delete pluto-sandbox? …, web alert dialog"). An L1 message sits inside the summary's caption ("There is a problem Enter your name Enter your name"). Finding 4 writes the class into "What remains".

**Can landing 2 be built from it without guessing?** Not yet. Where the rule applies, and how it picks the caption, are open (finding 3). And the record says landing 2 will lower `022bj`'s red rate, which, as decision 11 is written, it cannot (finding 1).

**A caption that resolves a capture loss on attempt 1: is that attempt clean?**

- With no reader line: yes. Every pending fault resolves, the attempt passes, nothing retries.
- With a reader line, if the call held only line-held faults and holdable ones: yes. The resolved faults leave `standing()`, the matcher sees only held faults, the one error is `022af`'s held-at-end failure, and no `ledger-mismatch` is written. `022br` finds nothing.
- An unresolved pending fault is the recording fixture's "rule faults … not shown by VoiceOver's captions" error. `022af`'s matcher counts it a mismatch, and `022br` makes the test red.
- For `022bj`'s five tests the question does not arise. A lost message never becomes pending (finding 1).

## Findings, most severe first

1. **High: landing 2 cannot lower `022bj`'s red rate, and the record says it will** (`022bj` Landing notes, fix round item 2; its memo §6; `022bf` decision 11). The design lead's ruling accepts about one red push run in four "until `022bf`'s landing 2 reads captions", and says landing 2 "lowers the rate only where a loss was the capture's".
   Failure: `022bj`'s tests judge `[TITLE, ...ERRORS].flatMap((m) => [...L1(after, m), ...L3(after, m)])` in one call (`error-summary.sr.ts:72`; the same in settings, sign-in and sign-up). A lost message gives an L1 and L3's follow-on X0, "L3: L1 does not hold" (`rules.ts:335`). The line holds neither (`022af` decision 6). Decision 11 never holds an X0, and holds nothing when any unheld fault is not holdable. So the call throws at once and the attempt is `ledger-mismatch`, whether the capture lost the message or VoiceOver did. Red by `022br`. Decision 11 already says so for "P1 and the other status tests"; the `022bj` record missed it.
   Fix: write the following in, after the design lead confirms option (a) (roadmap §6 Q12).
   - **The question.** (a), recommended: the rate stays until a later change judges L3's follow-on X0s from the captions; landing 2 is built as written. (b): widen landing 2, so that in a call whose every other fault is held by a reader line, an L3 follow-on X0 whose L1 resolves is dropped with it. Not recommended. That message's L3, the line's own claim, would then go unjudged, and decision 11 rules counts out of the captions.
   - **`022bf` decision 11**, after "P1 and the other status tests are therefore not resolved by this change.":
     > *Added 2026-12-06 (`022bn`'s review, High 1):* this includes `022bj`'s five reader-lined tests. A message lost there faults its L1 and L3's follow-on X0 in one call. The X0 is never holdable, so the call throws, and the attempt is `ledger-mismatch`, red by `022br`, whether the capture or VoiceOver lost it. Landing 2 does not lower that rate.
   - **`022bj` Landing notes**, fix round item 2, a dated line:
     > *Corrected 2026-12-06 (`022bn`'s review, High 1):* landing 2 as specified does not lower this rate. The lost message's L3 follow-on X0 is never held (`022bf` decision 11), so the call throws as today. The rate stays about one push run in four until a change judges follow-on X0s from the captions. No row holds that change yet.
   - **The roadmap row `022bj`**: the same sentence. The memo stays as it is; a memo is not edited after the fact (`context/README.md`).

2. **Medium: the bare begin rule refuses VoiceOver's own context words, so it costs real resolutions the row says it keeps** (roadmap `022bn`: "the other 18 marks still resolve"). The 18 are only the marks one push run happened to make.
   Failure: VoiceOver can put a landmark or a role before a focused name. Seen: "main Error summary There is a problem group" (VO chr's log, `?cg&describe-root`, the markup `019h` built; *the `022ak` memo* §3.8 reads the panel as agreeing, one caption; READ. Whether the caption keeps "main" is INFERRED from the log); "main, list Filters 1 item" (T3); "link, Skip to content, banner" (6 captions). So F1 "Error summary" (`error-summary.sr.ts:152`) never resolves from its own focus phrase, and that phrase's loss is `022bb`'s commonest capture fault. INFERRED, the same for S5's list "Newest first" (`toast-words.ts:32`; T3's "list Filters" order) and the sidebar's first link under VO chr. Each fails safe; each is a lost resolution the amendment does not admit.
   Separately, `error-summary.sr.ts:152`'s second F1 judges the title, the root's description, not its name. No caption begins with it, so that call can never resolve.
   Fix: a closed list of lead words, and the description case named. Text for decision 8, after condition 2 as amended (finding 3):
   > **The lead words.** `LEADS` in `captions-match.ts` lists words VoiceOver may say before a focused name, as it enters a landmark or names a role first. Each entry cites a caption that shows it: `main` (the `022ak` probe run §3.8, "main Error summary There is a problem group"; T3's "main, list Filters 1 item"), `list` (T3), `link` ("link, Skip to content, banner"). A leading run of them, each matched whole and exactly, is set aside before the begin rule. An entry is added only with such a caption. A unit check fails if an entry's words begin any text in `judged.json`.
   >
   > *Why it is safe:* a lead word is a role, not a name. So setting it aside cannot let another element's name begin a caption.

   And for "What remains":
   > An F1 text that is the target's description, not its name, never begins a caption, so it never resolves. Today that is `error-summary.sr.ts`'s F1 on the title, judged beside F1 "Error summary". That fails safe.

3. **Medium: the amendment does not say where the rule applies, or how C is chosen.** A literal build can go wrong in two ways. Each is a guess today.
   Failure:
   - *Begin before `without`*: P2's status "Page 12 of 12" begins with "Page 12" (10 captions in P2's windows), and P2 resolves on its status.
   - *The first holding caption, then the begin check*: VO wk a2's first holding caption is "Send message, button" (0.33 s), so it fails. The memo expects it to resolve at 0.50 s, on "Message Enter to send…".
   - *The begin rule on conditions 3, 5 and 6 too*: an opening caption, earlier caption or focus name holding X further in, such as "Send message, button" left on the panel, would stop blocking.
   - *The rule on O1 or L1*: every real O1 and summary L1 resolution is lost (the corpus rows above).

   Fix: write condition 2 as follows, dated, in decision 8:
   > 2. **It holds X** (decision 7), after `without`. *Amended 2026-12-06 (`022bn`):* **for F1, X begins C.** C's words are taken as decision 7 makes them: normalised, a lone leading glyph dropped, each `without` text taken out. A leading run of lead words is set aside. Then the words of one of X's forms must match C's first words, in order, by decision 7's step 4. A caption that holds X only further in does not resolve an F1 fault. C is the first caption of W that meets every condition, this one included. A caption that holds X further in is passed over, not taken and failed. The begin rule is F1's and condition 2's alone. Conditions 3, 5 and 6 still ask whether a caption, a log phrase or a focus name holds X anywhere. O1, L1 and B1 keep condition 2 as it was: a dialog's title follows its focused control ("Cancel, button, Delete pluto-sandbox? …, web alert dialog"), and a summary's messages sit inside its caption.
   >
   > *Why:* VoiceOver speaks a focused element's name first in its output, after any lead words. A name further in belongs to something else: the control focus left, renamed in the window ("Send message, button", the composer, `022bf` landing 1 in CI), or a container around it.

   Criterion 2.3 gains, each failing first:
   > - **the composer's renamed button:** F1 "Message", the window's only holding caption "Send message, button", every other condition met (VO chr a1's shape): it does not resolve, and the reason names the begin rule;
   > - **the same, then the field:** "Send message, button" at 0.33 s, then "Message Enter to send. Shift Enter for a new line., text entry area" at 0.50 s (VO wk a2's shape): it resolves at 0.50 s;
   > - **a status that begins with the text:** P2's F1 "Page 12", `without` "Page 12 of 12", the window's only new caption "Page 12 of 12": it does not resolve;
   > - **a lead word:** F1 "Error summary", the caption "main Error summary There is a problem group": it resolves;
   > - **the block keeps reaching in:** F1 "Message", the opening caption "Send message, button": it does not resolve, on condition 3;
   > - **O1 is not touched:** O1 "Delete pluto-sandbox?", the caption "Cancel, button, Delete pluto-sandbox? Its 412 runs …, web alert dialog": it resolves.

   Criterion 2.2's four cases are unchanged; the composer VO wk r0's caption begins "Message Enter to send…".

4. **Low: the same class reaches L1, O1 and B1; write it into "What remains".** Text, after its present paragraph:
   > *Added 2026-12-06 (`022bn`):* speech from an element renamed or inserted in the window. Focus names are read at the window's start, so a control renamed in the window, or a control inside a newly opened overlay, is not among them. If its name holds an L1, O1 or B1 text, its caption can resolve that fault. F1 is closed by the begin rule. For the other three, the begin rule is wrong (decision 8, condition 2). No test today has the shape. Over the 810 captions of `captions.tsv`, a judged text sits inside another output in its own test's window only in the composer (F1, closed) and T3 (condition 6). Criterion 2.10's reader, who reads every resolution's frames, is the check on each run's resolutions.

5. **Low: landing 1's marks move with it, and the record must say so.** `captureMarks()` calls `resolves()`, so the run summary's marks change when decision 8 does. On push run 47582789563 the composer VO chr a1 mark goes, and VO wk a2's moves to 0.50 s. Fix: the amendment's Landing note says so. The mutation table under "The change review's fixes" gains a row: remove the begin rule, and the renamed-button case fails. Criteria 1.7 and 1.8 keep their counts; their fixtures hold no renamed-button case.

6. **Low: the log's own F1 is looser than the new caption rule.** `spokenAt()` asks only that the normalised phrase include the text (`rules.ts:168–176`). So a log holding "Send message, button" passes the composer's F1 "Message" today, under every reader. After `022bn`, captions are stricter than the log. That is safe for landing 2, but the test can pass on the wrong element's name. Fix: not in `022bn`. A roadmap row, lane E:
   > `022bt` F1 hears its target's name, not a word of another's: `spokenAt()` takes F1's text anywhere in a phrase, so the composer's F1 "Message" passes on "Send message, button". F1 asks that a phrase begin with the name, after `022bn`'s lead words, or NVDA's equivalent, probed first. Found by `022bn`'s review.

   The ID is a proposal; take the next free one.

7. **Low: say how a resolution meets `022af` and `022br`, and prove it with retries.** Decision 11 says what resolves, but not what the ledger sees. Text for decision 11, "Where it is decided", after "Never a recording fault.":
   > *Added 2026-12-06 (`022bn`'s review):* **with a reader line.** A resolved fault leaves `standing()`. So the ledger's matcher reads only the line's held faults, the test's one error is `022af`'s held-at-end failure, and the attempt is clean: no `ledger-mismatch`. An unresolved pending fault fails the test with the judge's message, which the matcher counts a mismatch. `022br` then makes the test red, whatever a retry does.

   Criterion 2.6 runs with `--retries=2`, as CI does, and feeds its report through `report.ts`, as `022br`'s check does. Attempt 1's pending fault stays unresolved, and attempt 2 resolves it: `unexpected`, exit 1. Every attempt resolves: `expected`, exit 0.

8. **Low: where the amendment is written, and a stale header.** `022bf`'s Status line still reads "landing 1 built 2026-12-05, awaiting its change review". Fix: the Status line names landing 1 landed, decision 1 answered not exposed, and "decision 8 amended 2026-12-06 (`022bn`), re-reviewed in [this review]". The amendment goes into `022bf`, not a file of its own, as the row says. Each changed place carries a dated "*Amended 2026-12-06 (`022bn`)*" mark: decision 8, condition 2, the lead words and "What remains"; decision 11, item 2 of "Why no Kuiper fault can pass" ("the caption shows VoiceOver output its name, as the first words of an output"); and criteria 2.3 and 2.6. A Landing-notes entry lists them, and the roadmap row points to it.

## Constitution checks

- §4.4, accessible and proven: the amendment only narrows when a caption may excuse a fault, so no fault Kuiper owns can newly pass. The lead words widen it again, but only past role words, never names (finding 2). Finding 1 keeps `022bj`'s rate honest, not lower.
- §4.6 and §4.5: no dependency, no input.
- §5, the pipeline: it is a change to a reviewed rule, and it is re-reviewed before landing 2 is built. The choices are screen-reader choices, so they are the design lead's (roadmap §6 Q12). Only finding 1's (a)/(b) needs a ruling.
- §6: nothing pushed; one file committed.

## Verdict

Ready with changes. The begin rule is right for F1, and must not reach O1, L1 or B1. Landing 2 is fit to build once finding 1 (the design lead's choice, then the corrections) and findings 2 and 3 (the lead words, and condition 2's exact text with its cases) are written into `022bf`. The Lows can be written in with them.

## Disposition

Answered by the design lead, 2026-12-06: every finding is written into `022bf`, with option (a) ruled for finding 1. Where each went is under "Answered".

## Answered

2026-12-06, by the design lead (roadmap §6 Q12). Each place carries a dated mark, and [`022bf`'s Landing notes](../specifications/022bf-voiceovers-captions-read-from-its-clips.md), "Amendment `022bn`", list them.

1. **High, `022bj`'s red rate.** Ruled option (a): landing 2 is built as written and does not lower the rate; it stays about one push run in four, and re-running the failed job is the remedy. Written into `022bf` decision 11 (after "P1 and the other status tests…"), `022bj`'s Landing notes (the fix round, item 2) and the roadmap row `022bj`. `022bj`'s memo is unchanged.
2. **Medium, the lead words.** `022bf` decision 8, condition 2: `LEADS` (`main`, `list`, `link`, each with its caption) and the unit check against `judged.json`. The title's F1, a description that never resolves, is named in "What remains" as a known cost.
3. **Medium, where the rule applies.** `022bf` decision 8, condition 2, in this review's words: F1 only, after `without`, every caption tried; conditions 3, 5 and 6 unchanged. Criterion 2.3 gains the six cases and the lead words' guard; the Design list names `captions-match.ts`'s change.
4. **Low, the same class in L1, O1 and B1.** `022bf` decision 8, "What remains".
5. **Low, landing 1's marks move.** `022bf` decision 10, after the summary's section; the mutation row is landing 2's to add once seen.
6. **Low, the log's own F1.** A new roadmap row, `022bt`, lane E.
7. **Low, a resolution and the ledger.** `022bf` decision 11, "Where it is decided", a bullet on the reader line; criterion 2.6 runs with `--retries=2` through `report.ts`.
8. **Low, the record.** `022bf`'s Status line; decision 11's "Why no Kuiper fault can pass", item 2; a Landing-notes entry; the roadmap row `022bn`, marked written, review answered, landing 2 ready to build.
