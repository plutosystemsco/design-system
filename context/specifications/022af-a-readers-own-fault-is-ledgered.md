# 022af — A reader's own fault is ledgered

- **Status:** **built** 2026-12-06 (Landing notes, "The build"), awaiting its change review and two rulings of the design lead ("Findings"). Was: ready to build after `022ag` lands; R1 and R2 checked at the change review. The specification review ([`../reviews/022af-a-readers-own-fault-is-ledgered-spec-2026-12-04.md`](../reviews/022af-a-readers-own-fault-is-ledgered-spec-2026-12-04.md), revise) raised 3 High, 7 Medium and 5 Low findings, each answered under "Review response". Its re-check closed all fifteen and raised R1 to R5 (1 High, 1 Medium, 3 Low), each answered under "Re-check response". The re-check found it fit to build once R1 and R2 are fixed, with no further re-review: the change review reads those two fixes. The owner answered this specification's questions on 2026-12-04 (`roadmap.md` §6 Q9 and Q10; see Landing notes). **Amended 2026-12-05** by the design lead's ruling on `022bb` (roadmap §6 Q12): VoiceOver's caption clip is a second channel (decision 3). The change review reads the amendment (Landing notes, "The amendment of 2026-12-05").
- **Date:** 2026-12-04
- **Author:** the design lead
- **Kind:** specification, lane E. It changes the fault ledger's type, its fixture and matcher, the speech suite's judging and its follow-on X0s, the mutation set's derivation, the `report` job's summary and its machine-read record, the release check, and their unit tests. It lists amendments for `030` (not yet built), which go into `030`'s own text. One workflow change: on a probe run, the `nvda` job uploads NVDA's own log (decision 3). No item, token, dependency or browser suite changes. A specification, not a small change: it changes rules `022` decided (decisions 15, 16 and 19's first check, Q3), and the ledger's interface.
- **Depends on:** [`022`](./022-the-test-matrix.md) (the ledger, `gate`, the release check, the mutation sets); [`022q`](./022q-the-speech-suites-own-faults.md) (the rules and `faults.json`); [`022z`](./022z-l3-learns-voiceovers-doubled-phrase.md) (L3 as it stands); [`022aa`](./022aa-no-screen-reader-wait-without-a-bound.md) and [`022ad`](./022ad-voiceover-not-running-fails-fast.md) (every wait bounded, so a stall is a named X0, never a silent hang); [`022ag`](./022ag-the-screen-reader-probe-job.md), the probe job, built at `716d4a7` and in its change review, not yet landed; this builds after it lands (one build per lane in lane E), and the link resolves once it does. It lands before `030` is built. The first reader lines come from run 9's triage, not from this specification.
- **Research it stands on:** the owner's ruling of 2026-12-04 ([`roadmap.md`](../roadmap.md) §6 Q7; [constitution](../constitution.md) §4.4 as amended), and the owner's answers to this specification (§6 Q9, Q10). [The eighth matrix run](../research/2026-11-17-the-eighth-matrix-run.md), cited as *run 8's memo*, §2.1 to §2.3, §8.2 and §10. [The seventh](../research/2026-11-17-the-seventh-matrix-run.md) and [fifth](../research/2026-11-17-the-fifth-matrix-run.md) runs, and [the first speech verdicts](../research/2026-11-16-the-first-speech-verdicts.md), for the faults no change has explained. The code is cited by file and line at `db36482` (READ), and Playwright 1.64.1's worker as the review read it. No new memo: the ruling sets the direction, the run memos show the faults it is for, and the rest is reading this repository. The amendment of 2026-12-05 stands on [the speech capture's stale and lost phrases](../research/2026-12-05-the-speech-captures-stale-and-lost-phrases.md) (§5) and [the `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md) (§2).

## Intent

`022` made one rule for every failure the matrix finds. It takes a ledger line until its small change lands. The tag waits until the ledger is empty (`022` Q3).

Some speech failures may not be Kuiper's to fix. Run 8 shows the shape. NVDA, in both browsers, reads the error summary's messages twice and drops its title, and the memo traces this to how NVDA gathers an alert's text (*run 8's memo* §2.2, INFERRED, from memory of NVDA's source). VoiceOver with Chrome doubles each message with the list or without it (§2.3). Seven more rows are "unknown" (§8.2). Some of these may prove to be the reader's own.

The owner ruled on 2026-12-04. A failure shown, with evidence, to be a fault in the screen reader or its browser pairing, not in Kuiper, takes a ledger line with its reason, its evidence and a review date. It does not block the tag. Every other job must be green. Every other ledger line still blocks the tag.

This specification builds that ruling. It adds a second kind of ledger line, the _reader line_. It says what evidence a reader line needs, who agrees to it, and when it falls due for review. It keeps a reader line honest in the run, so that no other failure can pass as the reader's. It teaches the mutation sets and the release check to tell the two kinds apart. And it states the interface `030`'s accessibility status reads, with the amendments `030` itself must take.

**Terms.**

- A **pair** is one reader with one browser, as the matrix runs them: NVDA with Chromium and Firefox; VoiceOver with WebKit and Chromium (`022` decision 10).
- A **Kuiper line** is a ledger line as `022` defined it: Kuiper's own fault, waiting for its small change.
- A **reader line** is a ledger line for a fault in the reader or its browser, not in Kuiper.
- The **culprit** is the product a reader line blames: the reader, or the browser it is paired with.
- A **cell** is one test in one pair.
- A **probe** is a page of bare HTML, with no Kuiper code, written to show one behaviour under one pair.
- To **conform** is to use HTML and ARIA as their specifications and the ARIA Authoring Practices pattern for the role prescribe.
- A **follow-on X0** is an X0 a rule returns because another rule did not hold, such as L3's "L1 does not hold".
- A line **falls due** when it must be reviewed before the tag (decision 5).

## Decisions

### 1. Two kinds of line, one ledger

A ledger line has a `kind`. It is `"reader"` for a reader line. It is absent, or `"kuiper"`, for a Kuiper line.

- Every line today is a Kuiper line, and so is every line a mutation run adds (`tests/sr/mutations/derive.ts`, `mutationLines`). None changes.
- Both kinds live in `tests/fault-ledger.ts`, under the same fixture.
- A reader line lives only in the speech suite. Its `where` is a pair, never a browser project. A browser test has no reader to blame.

*Why one ledger:* both kinds are a known failure the run must expect, and both turn the run red the same ways (decision 8). Two files would mean two fixtures, and a test could be named in both.

*Why the exception says its kind:* every line today is Kuiper's. The kind that relaxes the tag is the one that must be written.

### 2. What a reader line holds

A reader line keeps `file`, `title`, `where` and `finding` as `022` defined them. It has no `change`: no small change of Kuiper's fixes it. It adds:

| Field | What it holds | Checked by `fault-ledger.test.ts` |
|---|---|---|
| `kind` | `"reader"` | — |
| `expect` | `{ faults: [{ rule, says }, …] }`: each rule fault the reader's fault produces, and the text it is about (decision 6) | at least one entry; each `rule` a rule id other than X0; each `says` non-empty and a string literal in the line's test file |
| `culprit` | `"voiceover"`, `"nvda"`, `"chromium"`, `"firefox"` or `"webkit"` | the line's own reader or browser |
| `reason` | why the fault is the culprit's and not Kuiper's, in one or two sentences | non-empty |
| `versions` | `{ reader, browser, os }`: where the fault was seen, in the form the run records them (decision 9) | all three non-empty |
| `evidence` | a list of `{ kind, at, on, confirmed?, channel? }` (decision 3) | at least one strong entry (decision 3); dates valid |
| `memo` | the research memo that holds the evidence, labelled READ and EXECUTED | the file exists under `context/research/` and names the line's `file` |
| `agreedIn` | the review record in which a reviewer agreed to the line (decision 4) | the file exists under `context/reviews/`, names the line's file, title and pair (as `{reader}-{browser}`), and its Date is on or after `checked` |
| `upstream` | optional: the culprit's own issue for this fault | when present, an `https://` URL |
| `intermittent` | optional, `true`: the fault is shown to come and go (decision 8) | — |
| `since` | the date the line was first ledgered | a valid date |
| `checked` | the date the evidence was last checked | `since` ≤ `checked` |
| `reviewBy` | the review date (decision 5) | `checked` < `reviewBy` ≤ `checked` + 90 days |
| `shown` | one sentence for an app team: what a user of this pair meets | non-empty; exactly one terminal `.`, `!` or `?`, at the end |

*Why `culprit` must be one of the line's pair:* the ruling names the reader or its browser pairing. A fault blamed on a third product is a fault this pair does not show. The harness is never a culprit (decision 3).

*Why `versions`:* the matrix pins its readers and browsers. A line is evidence about one version of each. When a pin moves, the line falls due (decision 5).

*Why `shown` is separate from `finding`:* `finding` is written for the people who fix tests. `shown` is written for an app team reading a component page. It says what a user hears. It does not explain the harness.

### 3. What counts as evidence

A reader line needs three things.

**First, Kuiper's markup conforms.** The memo shows it. It names the role's pattern and the specification sections the markup follows, and shows axe passing on the example in every engine. A fault in markup that does not conform is Kuiper's, whatever any reader does with it.

**Second, at least one strong piece of evidence** that the culprit causes the failure. An entry's `kind` is one of four. Three can be strong:

- **`source`, strong:** the culprit's own source, read at the version the matrix runs, with the lines that produce the behaviour. READ, linked, dated. NVDA, Chromium, Firefox and WebKit publish theirs. VoiceOver does not, so for VoiceOver this kind is rarely open.
- **`tracker`, strong only when confirmed:** an issue in the culprit's own tracker that describes the same behaviour, which the culprit's maintainers have confirmed: a triage label, or a maintainer's comment that it reproduces. `confirmed` links that label or comment. An issue Pluto Systems filed counts as strong only once confirmed; until then it is supporting. An issue closed as "by design" or "won't fix" is not evidence at all. If the culprit says the behaviour is intended, it is not the culprit's fault, and Kuiper must meet it.
- **`probe`, strong only with a channel (NVDA's own log, or VoiceOver's caption clip):** a probe that shows the same failure under the same pair. EXECUTED through `022ag`'s probe run, which an agent may dispatch on the release branch (the owner, §6 Q9). No probe branch is pushed. The run id, the probe's HTML and its phrases go in the memo; `022ag` serves the HTML from the memo's folder. A probe goes through the same guidepup capture as the Kuiper test, and `022ag` records nothing else (`probe.json`, `phrases.json`, a log line per run). So alone a probe shows "not Kuiper's markup", not "the reader's". It is strong only with a `channel`: a record of the same moment that does not pass through guidepup's capture. **There are two channels: NVDA's own log, and VoiceOver's caption clip** (amended 2026-12-05; the next paragraph). On a probe run, NVDA starts at the log level that records its speech, and the `nvda` job uploads its log as an artifact beside `probe.json` (`nvda-log-<browser>-<shard>`, kept 14 days). This specification builds that, in lane E, after `022ag`. The memo quotes the log's lines for the probe's window, and `channel` points to them. Without the log, a probe is supporting.

**VoiceOver's second channel is its caption clip** (amended 2026-12-05, the design lead's ruling on `022bb`, roadmap §6 Q12; [the memo](../research/2026-12-05-the-speech-captures-stale-and-lost-phrases.md) §5). VoiceOver publishes no source, writes no speech log a job can collect, and Apple's Feedback tracker is private. But `022as` records every VoiceOver attempt of a probe run, with VoiceOver's caption panel on screen. The panel is VoiceOver's own record of what it outputs, and the clip does not pass through guidepup's capture. So a clip is a `channel` for a VoiceOver probe, **for a phrase that differs from the caption before it**. *Why the limit:* the panel does not redraw unchanged words, so a repeat of the caption showing leaves no trace in the clip, as in guidepup's log (*the `022ak` probe run* §2.3).

A clip counts only when it shows this:

- **The clip and its times.** The probe attempt's `voiceover.mp4` and its `recording.json`. A caption counts only between the window's `startMs` and `endMs`, timed from the clip's first frame.
- **For a phrase said:** the phrase visible in the panel inside the window, differing from the caption showing as the window opened.
- **For a phrase not said** (a reader line's usual claim): every caption the panel shows inside the window is read, and none holds the phrase. The phrase differs from the caption showing as the window opened.
- **Kept frames.** One frame for each caption the claim rests on, cut from the clip at its time, kept in the line's memo folder. The memo quotes each caption's words and its time in the window. `channel` names the frames.
- **Read again by the agreeing reviewer**, from the frames (decision 4).

Its limits, which the memo states where they bear: a caption shown for only a frame or two (under about 100 ms) may be missed; the panel shows three lines and cuts a longer phrase; the clips are silent, so a short caption may be speech cut short (it still shows VoiceOver output the phrase). The clip shows what VoiceOver output, not what the browser sent it, so it does not choose between VoiceOver and its browser. A line still names its culprit by decision 2, and its memo says why that one. A line blaming VoiceOver itself may also rest on a confirmed public tracker issue. Where the paired browser's accessibility tree is the cause, the line names the browser as culprit: Chromium's and WebKit's public source and public trackers can show it. That is the usual route for a VoiceOver pair, and it bears on run 8's VoiceOver-with-Chrome doubling (*run 8's memo* §2.3) when run 9 is triaged.

*Before the amendment* this paragraph read: "VoiceOver has no second channel. … So a probe under VoiceOver is always supporting, and a line blaming VoiceOver is strong only from a confirmed public tracker issue, which is rarely open." `022ak`'s probe run showed guidepup's capture losing phrases the panel showed, and logging phrases VoiceOver did not say in the window, so the clip is the better record of the moment.

**A probe needs its set first.** `022ag`'s `probe` input is a closed choice (`none`, `019f`), and each set is code: its pages and cases in `tests/sr/probe.ts`, and a choice in `matrix.yml` and its bootstrap. A new probe set lands as a reviewed lane-E small change before anyone dispatches it. The error summary's case is covered by `019f`'s set.
- **`pairing`, supporting only:** a second pair reading the same markup correctly. Readers differ in what they say, and both can be right. One pair reading the markup well shows that the markup can be read, not that the other pair is wrong. The design lead's ruling on Q2 (Landing notes).

**The harness is never the culprit.** A fault in guidepup, in the capture, or in the suite's own joining of phrases is a harness fault. It is Kuiper's to fix in lane E (`022` decision 16), with a Kuiper line meanwhile.

**Third, no conforming way around it is known.** The memo says what markup was tried, or found in the reference systems, and how each pair read it. If conforming markup is known that every pair reads correctly, the fault is Kuiper's to work around. It takes a Kuiper line and a small change, as `019f` looks for in the error summary's case. **This is stricter than the owner's ruling, which would allow the line. The owner chose it** (§6 Q10). *Why:* constitution §4.4 asks that a specification that cannot meet the bar "says so as a finding to fix, never as a limit to record". Where a fix is known, the fault is a finding to fix.

*Why so strict:* a reader line lets the tag pass over a failing test. It also tells app teams, by name, that a fault is another product's (§6 Q10). Both claims rest on the evidence alone. A reader line is the one exception to §4.4's bar, so it carries its proof.

### 4. A reader line is agreed by someone who did not write it

A reader line lands only in a change whose change review, by an agent who wrote neither the memo nor the line, reads the evidence and says that it holds. The line's `agreedIn` names that review record. The record names the line's file, title and pair, and is dated on or after `checked`, so a wrong path fails the unit tests. A renewal, or setting `intermittent` (decision 8), is agreed the same way.

**Upstream reports.** The design lead drafts a report for the culprit's tracker in the line's memo. The owner files it, or decides not to, from the owner's own account (§6 Q10). The line stands with or without `upstream`. A filed issue is strong evidence only once the culprit confirms it (decision 3).

*Why:* constitution §5 has nothing land unreviewed. Here the review is the evidence's only check. A unit test can see that the files bear on the line; it cannot read the evidence.

### 5. When a line falls due, and what review does

A reader line falls due at the first of these:

- **its `reviewBy` passes.** `reviewBy` is at most **90 days** after `checked`. *Why 90 days:* it is the design lead's choice, and it brings a line back at least once between minor releases. It tracks what users run: new reader and browser releases reach users whether or not the matrix has caught up (INFERRED; not researched).
- **a pin of its culprit moves.** The run records each test's reader, browser and OS versions (decision 9). When the run's version of the culprit differs from the line's `versions`, the line is due. For a browser culprit that is `browser`; for NVDA, `reader`; for VoiceOver, `reader` and `os`, since VoiceOver ships with macOS. A version the run could not read (`"unknown"`) counts as moved. *Why:* the matrix pins its readers and browsers (`022` decision 17). A new release reaches the run only when a pin moves, or a runner image's macOS moves. That moment is when the evidence may have changed.
- **its test passed on an attempt, and it is not `intermittent`** (decision 8).

**When a line is due**, the design lead checks three things:

1. The test still fails as the line says. Every push run shows this (decision 8).
2. The evidence still holds at the versions the matrix now runs. A tracker issue is still open, or its fix is not in the pinned version. The source has not changed at the new version. A probe whose set exists is re-run through `022ag`, with NVDA's log where the pair is NVDA's.
3. No conforming way around it has been found since (decision 3).

The outcome is written in a new memo, since a memo is never edited (`context/README.md`). Then one of three things follows:

- **Renew.** `checked`, `reviewBy`, `versions`, `memo` and `agreedIn` are updated, and the renewal is agreed as decision 4 says. `since` stays.
- **The culprit fixed it.** The fix is in a release the matrix does not yet run. The pin is bumped by a small change in lane E. The test then passes, the fixture turns the run red (decision 8), and the line goes in the same change.
- **The evidence no longer holds.** The issue was closed as intended, or a conforming way around it was found. The line becomes a Kuiper line, with a small change. It now blocks the tag.

**A due line refuses the tag** (decision 10). The `report` summary marks it in every run (decision 9). Unit tests and `gate` do not look at the calendar.

*Why not fail CI on the date:* every landing's push run is its evidence (the owner, §6 Q8). A run must not turn red because a day passed, on a tree that did not change. The tag, and what is published, are where a stale claim would do harm.

### 6. A reader line names its faults exactly

A Kuiper line's `{ fault: "L3" }` accepts any L3 fault in its test (`tests/ledger.ts:90`, `mismatch`), and any X0 beside it (`:122–125`). That is safe there: the tag waits for the line to go. A reader line stands through tags. So nothing else may pass under it.

**One predicate.** `tests/ledger.ts` exports `heldBy(line, fault, sameCall)`. `Sr` uses it to hold a fault (decision 7). `mismatch` uses it to check the run. So the two cannot drift. A fault is held by a reader line when:

- it is not an X0, its `rule` equals an entry's `rule`, and its message contains that entry's `says` **quoted**: `"${says}"`, as the rules quote each spoken form (`rules.ts:84–87`, `shown()`). So a `says` must be a whole text the test judges. "was read twice" can never match;
  *Amended 2026-12-06 at the change review (finding 1):* a fault about focus (O3's, O3s's and T2's, marked `focus`) is never held, since where focus goes is Kuiper's; and a fault that says its `text` is held only when that text is the entry's `says` (`sameText`), so a message quoting a second text (U1's heard phrase, B1's `then`) cannot match on it;
- or it is a follow-on X0 whose `after` rule has a fault in `sameCall` that this line holds, with the same text.

**Follow-on X0s say what they follow.** Today a follow-on X0 is a message and nothing more, so it cannot be told from a silence afterwards. The rules that return one gain `after`, the rule it follows. They are L2's and L3's "L1 does not hold" (`rules.ts:170`, `:242`), L4's "L1 did not hold on the first trigger" (`:264`), and C2's "C1 does not hold" (`:622`). Every other X0 has no `after`, and is never held.

**Every fault about one text says it.** Each rule fault about one spoken text, whether a fault or a follow-on X0, carries `text`, typed `Spoken`: a string, or the list of spoken forms the test passed (`rules.ts:80`; `toast.sr.ts:69` and `sign-up.sr.ts:76` pass lists). **The same text** has one definition, `sameText(a, b)`, exported from `tests/sr/rules.ts`: two `text`s are the same when they have a form in common, compared after `normalise()`, as the rules compare speech. `heldBy` uses it, and nothing else defines it.

**Every fault says its call.** `Sr` numbers its `judge()` calls from 1 and writes the number as `call` on each fault in `faults.json`. `Sr` passes a call's own faults to `heldBy` as `sameCall`. The matcher, reading afterwards, passes the faults of the last `faults.json` that share the fault's `call`. So both apply the same test to the same set.

**The matcher** (`mismatch`'s `faults` branch) reads the **last** `faults.json`, since each `judge()` call attaches the cumulative list anew (`sr.ts:668`). It then requires:

1. every fault in it is marked `held: true` by `Sr`, and `heldBy` holds for it, over its own call's faults;
2. at least one held fault is not an X0;
3. every error of the test is decision 7's held-at-end failure. A judge's "rule faults" error, a crash, a timeout or any other error is a mismatch.

`faultsOf` (`tests/ledger.ts:150`) and `report.ts`'s `attachment()` (`:161`) both read the last `faults.json`, for every line kind, as `sr-harness.test.ts:409` already does. Today the first and the last are the same, since a test ends at its first faulting call. Decision 7 makes them differ.

*Why a list:* one reader fault can fault two rules. Run 8's NVDA phrase faults L1 on the title and L3 on each message (*run 8's memo* §2.1). A line for it names L1 with "There is a problem", and L3 with each message. A new L3 fault on another text, or a later silence, is then a mismatch, and the run is red.

### 7. A reader line checks the rest of its test

`022` decision 16 states a gap: "a failing assertion ends a test, so assertions after the ledgered one are not checked while the line stands. That is why the tag waits for an empty ledger." A reader line can stand through tags, so the gap must close for it.

Under a reader line, `Sr.judge()` splits the faults it is given with `heldBy`. It marks the held ones `held: true`. It attaches every fault, held or not, in `faults.json`, as today. It throws only if a fault is not held, at once, as today. The test goes on. When the test ends, the `sr` fixture fails the test if any fault was held, with the message "a reader's own fault, held to the test's end (022af)". So:

- a later window still runs and is still judged;
- a new fault anywhere fails the test at once, and the matcher turns that red (decision 6);
- the test still ends failed, as its line expects.

An X0 is held only as decision 6 says: a follow-on of a held fault, in the same call. An O2 X0 in a call that holds an L1 fault is thrown.

**Its reach today is small.** Every speech test but one calls `judge()` once, at its end, after all its windows; `dropdown-menu.sr.ts`'s sub-menu test judges an X0 and returns (the review, READ). So what is held today is mostly faults in the same, final call, and decision 6's quoted `says` does more of the work. Holding keeps the general case safe, for any test that judges per window.

*Why at the test's end, not never:* the fixture marks the test `test.fail()`. It must fail, or the run goes red as if the reader were fixed.

*Why the teardown failure is seen:* Playwright 1.64.1 tears test fixtures down in reverse order of creation, and fails the test at once on a teardown error (the review, READ, `workerProcessEntry.js:203–212`, `:268–284`, `:1130–1150`). The automatic `ledger` fixture is made first, so `sr` is torn down before it, and the ledger fixture sees the error. This is undocumented, like `022`'s `expectedStatus` write. Criterion 11 proves it in a real run, and is re-run on every Playwright bump.

### 8. A reader line stays honest in the run

A reader line keeps all of `022` decision 16's guards, and gains these.

- **It passes on every attempt: red.** The fixture marks the test `test.fail()`. The test is unexpected and the job is red. The line must go, as for a Kuiper line.
- **It fails another way: red.** Decision 6's matcher, through `022`'s `ledger-mismatch`, which `report` also fails on.
- **It passes on some attempt: due.** With `retries: 2` (`playwright.sr.config.ts:41`) and no `failOnFlakyTests` for speech, a test that passes once and fails as its line says on a retry ends "flaky", and its job is green. A fault that comes and goes is weaker evidence than the line claims, and a half-working Kuiper fix looks the same. So the summary marks the test "**passed on an attempt; its line must be reviewed**", and the release check refuses while the qualifying run shows it (decision 10). Review either shows the fault comes and goes and is still the culprit's, and sets `intermittent: true` in an agreed renewal, or removes the line. An `intermittent` line accepts a flaky outcome.
- **No test has a reader line in every pair that runs it.** `fault-ledger.test.ts` refuses it. If no pair reads the markup correctly, nothing shows that it can be read. A fault every reader shares is one every user meets, and Kuiper must meet it. **This is stricter than the owner's ruling, which would allow a line in every pair if each were shown. The owner chose it** (§6 Q10).
- **The mutation sets are taught about reader lines** (`022` decision 15):
  - `derive()` takes the cells reader lines hold. Where a patch of the set reaches a held cell, it gives that cell no expected entry, and lists it in `expected.json`'s new `held`, so the file shows it. A held cell no patch reaches is not listed. A reader line's landing regenerates `expected.json`, since `mutations.test.ts` requires the file to equal its derivation.
  - **A held cell in `expected.held` does not run on a mutation run.** Under `MUTATE=true`, `fixtures.ts` marks each such cell `test.skip()`, with the reason "held by a reader line; unprovable here (022af)". The patch is meant to break that test, so its reader line would see an unnamed fault and turn the reader job, and the mutation `gate`, red. A skip says plainly that nothing is proven there. A held cell no patch reaches keeps its reader line and is judged as on any run.
  - `witnessFaults()` does not fault a witness whose cell is held. A new `heldWitnesses()` names each such witness and its line, "unprovable here while the reader line stands", as `019b` decision 9 recorded by hand. `report` prints them on a mutation run.
  - `verdict()` skips a result in `expected.held`. Its "did not run" check covers only expected cells, which a held cell is not, so the skip raises nothing.
  - So a held cell never takes a mutation line, and a mutation run's lines and a reader line never name one cell.
- **Its dates and files are checked on every run** (decision 2), but not against today's date (decision 5).

### 9. The gate does not tell the kinds apart; the report does

`gate` passes when every job succeeds (`scripts/ci/gate.ts:53–57`). A reader job succeeds when every failure in it is ledgered and fails as its line says, of either kind. So "every other job must be green" holds as built: `checks`, `browsers`, `perf` and both reader jobs must succeed, and a reader job succeeds only when each of its failures is ledgered and matched. `gate.ts` does not change.

*Why not teach `gate` the kinds:* a green run means one thing: every failure was expected, and for the reason given. Which expected failures block a tag is the tag's question. The release check answers it.

The run records what the tag needs:

- **Annotations.** The ledger fixture adds, for a reader line, `ledger-reader`, holding the culprit and `reviewBy`. `ledger` stays on both kinds, so today's counting holds. The `sr` fixture adds `versions` to every speech test: `{ reader, browser, os }`. Each value has one source:
  - `browser`: Playwright's `browser.version()`.
  - `os`: on the VoiceOver runner, `sw_vers -productVersion`; on the NVDA runner, Node's `os.release()` (the Windows build, such as `10.0.26100`).
  - `reader`, NVDA: the "Starting NVDA version" line of NVDA's own log, read after NVDA starts (INFERRED that NVDA's default log level writes it).
  - `reader`, VoiceOver: `VoiceOver (macOS {os})`. VoiceOver ships with macOS and has no version of its own.
  - A value that cannot be read is written `"unknown"`. A dry run, with no reader, writes `reader` as `"unknown"`. `due()` treats `"unknown"` as a moved pin (decision 10), so a missing version fails safe. The landing notes record where each value came from in the first CI run (criterion 12).
- **`matrix-report/ledgered.json`,** written by `report.ts`: one entry per ledgered test, with its kind, file, title, pair, outcome (expected, flaky or unexpected), how many attempts passed, and its `versions`. It is machine-read by the release check. It lives as long as the `matrix-report` artifact, 14 days (`022` decision 14).
- **The summary** splits the per-configuration "Ledgered" column into "Ledgered, Kuiper's" and "The reader's own". It splits the "Ledgered" list into "Kuiper's faults: these block the tag" and "The readers' own faults: these do not block the tag". Each reader line shows its culprit, `reviewBy`, its `versions` beside the run's, and any of three marks: "**past its review date**", "**a pin moved**", "**passed on an attempt; its line must be reviewed**".

### 10. The release check tells the kinds apart

`ledgerCheck(ledger, today, ledgered)` in `scripts/site/release-check.ts` replaces `ledgerCheck(ledger)` (`:56`). It is pure. The shell passes today's date in UTC, and `ledgered.json` from the qualifying run.

- **Any Kuiper line refuses**, as today. The message changes from "022 Q3: no tag until it is empty" to "Kuiper's own faults block the tag (022 Q3, as 022af amends it)".
- **A due reader line refuses** (decision 5), with its reason: past its review date; a pin of its culprit moved, naming both versions (a version of `"unknown"`, on either side, counts as moved); or it passed on an attempt and is not `intermittent`. A line is good through its `reviewBy` day.
- **A reader line with no entry in `ledgered.json` refuses:** "no record of the line's test in run {id}". A cancelled shard, or a title renamed in the same commit, leaves no entry, and the check never passes on missing evidence.
- **Every other reader line is allowed and printed:** "N screen-reader faults are the readers' own, ledgered, and do not block the tag (constitution §4.4; 022af):", then one line each: the pair, the file and title, the culprit, `reviewBy`, and `memo`. The owner reads them before the tag.
- **An empty ledger** prints "the fault ledger is empty", as today, and needs no `ledgered.json`.
- **A reader line with no `ledgered.json` refuses.** The shell fetches it with `gh run download <id> -n matrix-report` for the run the matrix check qualified. If it cannot, the check refuses and says so. It never passes on missing evidence, as `022` decision 19 says. The artifact lives 14 days (`matrix.yml:343`), so a green run older than that refuses too. The remedy is the owner's: a fresh green push run of `HEAD`, by re-running all of run {id}'s jobs or by pushing. Agents may re-run only failed jobs (§6 Q9), and a green run has none. The refusal says so: "re-run all jobs of run {id}, or push; the owner's". `030` decision 15's condition 7 has the same limit and the same remedy.

`--before-ci` still skips the ledger. Its skip line becomes "the fault ledger's Kuiper lines and due reader lines, which the tag checks (022 Q3, as 022af amends it)". It prints a warning for each reader line past its review date, and still exits 0. A landing gate must not refuse because a day passed.

The matrix check (`022` decision 19's second) does not change. A green run of `HEAD` with every job succeeded is still required.

### 11. The interface `030` reads

`030` is not built. It reads, from this specification:

- `kind`, and every reader-line field of decision 2;
- the `ledger-reader` and `versions` annotations, and `ledgered.json` (decision 9);
- the rule that a due reader line blocks the tag (decisions 5 and 10).

Everything else `030` does with a reader line, its grade, its aggregation, its page words and its publishing rule, is `030`'s to state. It is listed under "Amendments for `030`" below. The design lead writes it into `030`'s own text as a dated amendment, which is re-reviewed before `030` is built. `022af`'s landing does not edit `030`.

*Why:* `030` is a reviewed specification with its own criteria and owner answers. Its builder must read one text that is right, not one text corrected by another.

### 12. What does not change

- **Flakes with no line, and reader timing.** `022` decision 18 and `030` decision 15's `reader-timing.json` are unchanged. They cover a test that passed on a retry and has no line. A reader-lined test that passes on an attempt is decision 8's.
- **The browser suites.** They have no reader lines.
- **`gate`, `qualify.ts`, `matrix.yml`.** As decision 9 says.
- **The Kuiper lines**, their matcher, and their need for a small change.

### 13. The record: every place that says the tag waits for an empty ledger

Found by searching the repository at `db36482` (READ; criterion 9's search). Each is changed at landing as stated.

| Where | Says today | At landing |
|---|---|---|
| `tests/fault-ledger.ts:6` | "The tag waits until this list is empty (022 Q3)" | Kuiper lines block the tag; reader lines do not, until due (022af) |
| `scripts/site/release-check.ts:4–6`, `:62`, `:92` | the ledger "is empty: no tag while a fault waits" | decision 10's words |
| `tests/unit/release-check.test.ts:148` | "a non-empty ledger: refused" | criterion 6's cases |
| `tests/unit/headers.test.ts:104`, `:127` | "needs an empty ledger" | the new skip line |
| `tests/unit/fault-ledger.test.ts:1–5`, `changeFault` | every line names a small change | Kuiper lines do; reader lines are checked by decision 2 |
| `022` decision 15, decision 16 (last paragraph), decision 18, decision 19 item 1, Q3, criterion 20, Risks | the tag waits for an empty ledger; mutation witnesses in every pair | a pointer line under each: "Amended by `022af` (the owner, 2026-12-04, §6 Q7)". A landed specification is a record; its text stays |
| `030` lines 42, 61, 277, 337, 484, 551, 570, 763 | no tag while the ledger holds an open fault; `ledger` above 0 refuses | not edited by this landing; "Amendments for `030`" goes into its text, re-reviewed, before it is built (decision 11) |
| `handoff.md`, "The release check, from `022`" | "also needs an empty fault ledger" | "no Kuiper line, and no due reader line" |
| `roadmap.md` §2, row `022af` | the row | marked landed, with its review |

Read and left: `028`'s criterion 3 note ("a ledgered line blocks the tag") is about a Kuiper line, and stays true. `032b`'s "an empty fault ledger" (0.14.0) reads as Kuiper lines; its build reads this specification. The memo [`2026-11-15-accessibility-status.md`](../research/2026-11-15-accessibility-status.md) and the reviews are records and are not edited.

**Constitution §2.5** says "every check the accessibility status reports passes for every item". It gains no words. §4.4's exception, as amended on 2026-12-04, governs how §2.5 is read: a check passes with a reader's own fault in a cell. The design lead's reading (Landing notes); only the owner amends the constitution, and may ask for words.

## Design

### The ledger's type (`tests/ledger.ts`)

```ts
export type Culprit = "voiceover" | "nvda" | "chromium" | "firefox" | "webkit";

export type Evidence = {
  kind: "source" | "tracker" | "probe" | "pairing";
  /** A URL, or a section of the line's memo, such as "§3". */
  at: string;
  /** When it was read or run: YYYY-MM-DD. */
  on: string;
  /** tracker: the maintainers' label or comment that confirms it. */
  confirmed?: string;
  /** probe: the channel for the probe's window: NVDA's own log lines, or, under VoiceOver, the kept caption frames (decision 3, amended 2026-12-05). */
  channel?: string;
};

export type Expect =
  | { error: string }
  | { axeRule: string }
  | { fault: string }
  /** A reader line's only form (022af decision 6). */
  | { faults: { rule: string; says: string }[] };

export type KuiperLine = {
  kind?: "kuiper";
  file: string;
  title: string;
  where: Where;
  expect: Exclude<Expect, { faults: unknown }>;
  finding: string;
  change: string;
};

export type ReaderLine = {
  kind: "reader";
  file: string;
  title: string;
  where: { reader: "voiceover" | "nvda"; browser: string };
  expect: { faults: { rule: string; says: string }[] };
  finding: string;
  culprit: Culprit;
  reason: string;
  versions: { reader: string; browser: string; os: string };
  evidence: Evidence[];
  memo: string;
  agreedIn: string;
  upstream?: string;
  intermittent?: true;
  since: string;
  checked: string;
  reviewBy: string;
  shown: string;
};

export type LedgerLine = KuiperLine | ReaderLine;
```

**Strong evidence**, as a function `fault-ledger.test.ts` and the review both read: `source`; `tracker` with `confirmed`; `probe` with `channel`. Under an NVDA pair the `channel` names NVDA's log lines. Under a VoiceOver pair it names one or more kept frames (`.png`) that exist in the line's memo folder; a VoiceOver probe whose `channel` names no such frame is not strong (decision 3, amended 2026-12-05). Whether the frames show what decision 3 asks is the agreeing review's to read, not the function's.

`030`'s `scope: "site"` joins `KuiperLine` when `030` is built. A reader line has no scope.

`tests/fault-ledger.ts` still imports nothing but a type (`030` decision 6).

### The fault, the rules and the matcher

- `tests/sr/rules.ts`: `Fault` gains `after?: RuleId`, `text?: Spoken`, `call?: number` and `held?: true`. Every rule fault about one text sets `text`; the four follow-on X0s of decision 6 also set `after`. `sameText(a, b)` is exported here, decision 6's one definition.
- `tests/ledger.ts`:
  - `heldBy(line, fault, sameCall)`, decision 6's predicate, using `sameText`.
  - `faultsOf` returns the last `faults.json`, whole.
  - `mismatch`'s `faults` branch: decision 6's three conditions, in that order, each with its own reason text. It passes each fault's own call (the faults sharing its `call`) as `sameCall`.
  - `ledgerFixture` adds `ledger-reader` ("{culprit}; review by {reviewBy}") beside `ledger` for a reader line. `ledger`'s description for a reader line is "{culprit}'s own (022af): {finding}".

### Holding back the reader's fault (`tests/sr/sr.ts`, `tests/sr/fixtures.ts`)

- `Sr`'s options gain `line?: ReaderLine`.
- `judge()` numbers its calls from 1, writes `call` on each fault, splits the call's faults with `heldBy`, marks the held ones, adds all to `faults`, attaches them, and asserts only that the unheld ones are empty.
- The `sr` fixture finds the test's line with `lineFor`, over the same lines the ledger fixture reads. For a reader line it passes the line to `Sr`. After `use()`, if any fault is held, it fails the test with decision 7's message. It also adds the `versions` annotation, from decision 9's sources.
- Under `MUTATE=true`, `fixtures.ts` skips each cell in `expected.held`, with decision 8's reason, before the test body runs.
- On a probe run (`SR_PROBE` set and not `none`), NVDA's start settings add the log level that records speech, through the same `screenReaderStartOptions.settings` that `022q` decision 2 merges into the session's `nvda.ini`. The build confirms the level's name in NVDA's configuration at the pinned version, and records it. If `022ag`'s probe file does not use `fixtures.ts`'s `test`, the build sets the level there too.

### NVDA's log on a probe run (`.github/workflows/matrix.yml`)

- The `nvda` job gains one step, on a probe run only, `if: always()`: it uploads NVDA's log (`%TEMP%\nvda.log`, and `nvda-old.log` if present) as `nvda-log-<browser>-<shard>`, kept 14 days. A normal run uploads nothing new.
- `workflow.test.ts` and the bootstrap follow, as `022ag`'s inputs did (`022` test 3).

### The mutation sets (`tests/sr/mutations/derive.ts`)

- `derive(set, patches, tests, notProvable, held)`, where `held` is the reader lines' cells. `Expected` gains `held: { file, title, reader, browser }[]`: the held cells a patch of the set reaches.
- `witnessFaults(…, held)` skips a held witness. `heldWitnesses(…, held)` names each.
- `verdict()` skips a result in `expected.held`.
- `mutations.test.ts` and `fixtures.ts` pass the reader cells from `LEDGER`; `fixtures.ts` reads `expected.held` to skip.

### The summary and the record (`scripts/ci/report.ts`)

- `attachment()` reads the last attachment of a name.
- `summary(rs, startedAt)` reads `ledger-reader` and `versions` to split the counts and lists and set the marks (decision 9). The date is passed in, so the function stays pure.
- `ledgered(rs)` returns `ledgered.json`'s entries; the shell writes the file.

### The release check (`scripts/site/release-check.ts`)

- `ledgerCheck(ledger, today, ledgered)` and `readerWarnings(ledger, today)`, both pure.
- `due(line, today, entries)` returns each reason a reader line is due, or none: past its date; a moved pin, `"unknown"` included; a passed attempt without `intermittent`; no entry in the run.
- The shell passes `new Date().toISOString().slice(0, 10)`, and fetches `ledgered.json` from the run `matrixCheck` qualified, only when the ledger holds a reader line. A failed fetch refuses with decision 10's words, naming the owner's remedy.

## Scope

**In:**

- `tests/ledger.ts`: the types, `heldBy`, the last-attachment read, the `faults` matcher, the annotation.
- `tests/fault-ledger.ts`: its header comment only. No line is added.
- `tests/sr/rules.ts`: `Fault`'s fields; `text` on every fault about one text; the follow-on X0s' `after`; `sameText`.
- `tests/sr/sr.ts` and `tests/sr/fixtures.ts`: holding and the call index; the `versions` annotation; the mutation skip of held cells; NVDA's log level on a probe run.
- `.github/workflows/matrix.yml` and its bootstrap: the `nvda` job's log upload on a probe run.
- `tests/sr/mutations/derive.ts`, and each set's `expected.json` regenerated (with an empty `held` today).
- `scripts/ci/report.ts`: the last attachment, the split summary, `ledgered.json`.
- `scripts/site/release-check.ts`: `ledgerCheck`, `due`, `readerWarnings`, the fetch, the skip line.
- Unit tests: `fault-ledger.test.ts`, `release-check.test.ts`, `headers.test.ts`, `sr-harness.test.ts`, `sr-rules.test.ts`, `mutations.test.ts`, `workflow.test.ts`, and a new `report.test.ts`.
- The record: decision 13's table, but `030`.

**Out:**

- **Any reader line.** Each comes with its memo and its agreeing review, from run 9's triage on. This specification ledgers nothing.
- **`030`'s text and build.** "Amendments for `030`" goes into `030` as its own dated amendment, re-reviewed (decision 11).
- **The probe run itself, and any new probe set.** `022ag` builds the run. A new set is its own reviewed lane-E small change (decision 3). This specification adds only NVDA's log, and says how a probe counts.
- **Filing upstream reports.** The owner's (decision 4).
- **Reading the clips.** The line's author cuts and keeps the frames a VoiceOver `channel` names (decision 3, amended 2026-12-05). A change that reads captions mechanically is its own (`022bf`, recommended by [the speech capture's memo](../research/2026-12-05-the-speech-captures-stale-and-lost-phrases.md) §6).
- **A list of reader faults in the changelog** or a site-wide page. A release-wide list is for `032`'s page standard to weigh.
- **JAWS and Orca.** Still `022` Q6's answer.
- **Flakes with no line, and reader timing.** Decision 12.

## Amendments for `030`

For the design lead to write into `030`'s text, dated, with `030`'s own re-review, before `030` is built. Each names the `030` decision it changes.

1. **The grade** (decision 5). A new cell row: "one failed as a reader line says" grades **reader fault**, with the line's `culprit`, `shown`, `reviewBy`, and a link: `upstream` if present, else `memo`. A browser cell can never grade so. **Precedence:** a cell holding several tests grades fault over reader fault over pass.
2. **The aggregation** (decision 5). An applicable check passes when every required cell passes, is a declared gap, or is a reader fault, **and at least one cell passes**. This keeps a check from passing on reader faults alone, whatever the tests.
3. **The report** (decision 6). `run.ledger` counts Kuiper lines only. `run.readerLines` counts reader lines. Each item gains `readerFaults`: `{ check, config, test, culprit, shown, link, reviewBy }`.
4. **The page** (decisions 8, 9 and 12).
   - The status line stays in the *pass* state, and gains a clause that names no reader: "passes every check in the full run of {date}; one fault of a screen reader, not of {title}, is listed under Accessibility" (or "{n} faults … are listed"). The design lead's choice on Q3 (Landing notes).
   - The checks table's Result: "Passes, {n} tests." then, for each reader fault: "In {configuration}: {shown} This is a fault in {Culprit}, not in {title} ([the evidence]({link})). To be reviewed by {reviewBy}." Public pages name the culprit reader and its browser pairing, with the evidence and the review date (the owner, §6 Q10). The names come from the report, which decision 12 allows.
   - "Your part" is not generated from a reader line.
5. **Publishing and the tag** (decision 15). Condition 5 reads: `run.ledger` is 0, and no reader fault in the report is due (`022af` decision 5). Criterion 8's "`ledger` above 0" (line 763) counts Kuiper lines. A publishing build refuses on a due reader fault. *Why:* no new page is published with a reader claim no one has checked since it fell due. A page already published shows its review date.
6. **Its checks.** Written and seen failing in `030`'s build: a reader-fault cell grades with the line's fields; fault wins over reader fault in one cell; a check of reader faults and gaps with no pass fails; an item with a reader fault and every check passing is *pass*, with the clause; `release.ts` and a publishing build refuse a due reader fault.

## Acceptance criteria

Each check is written first and seen failing. The landing notes say how each failed.

1. **The line's shape.** `fault-ledger.test.ts` holds fixture lines. One valid reader line passes; its `memo` and `agreedIn` are fixture files under `tests/fixtures/ledger/`, which the test reads in place of `context/` for fixtures. One line for each fault of decision 2's table is refused with its own reason. Among them: a culprit outside the pair; a `reviewBy` 91 days after `checked`; a `reviewBy` before `checked`; evidence of kind `pairing` only; a `tracker` with no `confirmed` as the only evidence; a `probe` with no `channel` as the only evidence; a VoiceOver `probe` whose `channel` names no kept frame in the memo's folder, as the only evidence (amended 2026-12-05; a VoiceOver `probe` whose `channel` names a kept frame that exists passes); a `memo` that does not exist, and one that does not name the line's file; an `agreedIn` that does not exist, one that does not name the pair, and one dated before `checked`; an X0 in `expect.faults`; an empty `says`, and one that is not a literal in the test file; a reader line with a browser project as `where`; an `upstream` that is not `https://`; a reader line with a `change`; a `shown` of two sentences. *Fails today:* the valid line is refused as "not a small change's number". (unit)
2. **Kuiper lines are untouched.** The 022f lines pass `lineFaults` before and after. A mutation set's lines (`mutationLines`, whose `change` is `mutation-<set>` and which `lineFaults` never reads) still type-check as Kuiper lines. (unit)
3. **The matcher.** `mismatch` with a `faults` expect, each case seen failing first where it can: the named faults, held, match; an L3 fault on an unnamed text is a mismatch; a `says` of "was read twice" matches no L3 fault; a fault of an unnamed rule is a mismatch; an X0 with no `after`, beside held faults, is a mismatch (the review's L1 "after window is empty" case); a follow-on X0 with `after: "L1"` beside a held L1 for its text, in the same `call`, matches; the same X0 with its held L1 in another `call` is a mismatch; a follow-on X0 whose `text` is a list of forms matches a held L1 whose `text` shares one form, and not one that shares none; a crash error beside held faults is a mismatch; **two `faults.json` attachments**, the first holding only held faults and the last adding an unheld L1, is a mismatch. And `faultsOf` and `attachment()` return the last attachment. *Fails today:* no `faults` branch, and both read the first. (unit)
4. **Holding.** `sr-harness.test.ts`, with a fake reader: under a reader line, a test whose first window faults as the line says runs its second window and judges it; a second-window fault of another rule throws at once; an O2 X0 in a call that holds an L1 fault throws; an L3 follow-on X0 beside a held L1 for its text is held; with no other fault the test ends failed with decision 7's message, and the last `faults.json` marks the held faults `held: true`. With no line, the first fault throws as today. Each fault in `faults.json` carries its `call`. `sr-rules.test.ts`: the four follow-on X0s carry `after`; every fault about one text carries `text`, a list where the test passed forms; `sameText` holds for two lists with a form in common, after `normalise()`. *Fails today:* `judge()` throws at the first fault, and no X0 carries `after`. (unit)
5. **Every pair, and the mutation sets.** `fault-ledger.test.ts` refuses a fixture ledger with reader lines for one test in all four pairs. `mutations.test.ts`, with a fixture reader line on a patch's witness cell: `derive()` leaves that cell out and lists it in `held`; `witnessFaults()` reports no fault for it and `heldWitnesses()` names it; `verdict()` raises nothing for that cell, and still raises "failed, and no patch expects it" for an unheld cell; under `MUTATE=true`, the cells `fixtures.ts` hands to the skip are exactly `expected.held`, and a held cell no patch reaches is not among them. Every set's committed `expected.json` equals its derivation with an empty `held`. *Fails today:* no `held` parameter or field. (unit)
6. **The release check.** `release-check.test.ts`: only Kuiper lines, refused; only reader lines, not due, passes and prints each with its culprit, `reviewBy` and memo; a reader line whose `reviewBy` is the day before `today`, refused, naming it; one whose `reviewBy` is `today`, allowed; a reader line whose culprit's version in `ledgered.json` differs from its `versions`, refused, naming both; a reader-lined test with an attempt passed, refused, and allowed when the line is `intermittent`; a reader line and no `ledgered.json`, refused, naming the owner's remedy; a reader line with no entry in `ledgered.json`, refused, "no record of the line's test in run {id}"; a version of `"unknown"` in the run or the line, refused as a moved pin; Kuiper and reader lines together, refused, naming only the Kuiper line. `readerWarnings` names a line past its date. `headers.test.ts`: `--before-ci` prints the new skip line and exits 0. *Fails today:* `ledgerCheck` refuses every non-empty ledger. (unit)
7. **The summary and `ledgered.json`.** A new `report.test.ts` runs `summary()` and `ledgered()` on records holding a Kuiper-ledgered test, a reader-ledgered test not due, one past its date, one whose `versions` differ from its line's, and one flaky: two counts, two lists under decision 9's headings, each of the three marks where it belongs, and one `ledgered.json` entry per ledgered test with its outcome, passed attempts and versions. *Fails today:* one "Ledgered" list, and no `ledgered()`. (unit)
8. **The annotations.** A unit test drives `ledgerFixture` with a stub `TestInfo` and a reader line: it pushes `ledger` and `ledger-reader` with decision 9's descriptions, and calls `fail()`. A dry speech run's report shows a `versions` annotation on every test, with `browser` and `os` read and `reader` `"unknown"`. `workflow.test.ts`: the `nvda` job uploads NVDA's log on a probe run, and not on a normal run. *Fails today:* neither annotation exists, and no log is uploaded. (unit; dry)
9. **The words.** `rg -n -i -e "until (it|this list|the ledger) is empty" -e "empty (fault )?ledger" -e "ledger is empty" -e "non-empty ledger" tests scripts context/handoff.md`: every hit names the readers' exception or `022af`, or is the "the fault ledger is empty" message of an empty ledger. *Fails today:* six hits, `tests/fault-ledger.ts:6` and `release-check.ts:62` among them (the review, EXECUTED at `28ae0ee`). The skip line at `release-check.ts:92` has no "empty", and criterion 6's `headers.test.ts` check covers it. Decision 13's pointer lines are in `022`; the change review reads them. (search; review)
10. **The gates.** `bun run test:unit`, `bun run check`, `bun run lint` pass. `bun scripts/site/release-check.ts --before-ci` exits 0. A dry speech run (`SR_DRY=1`) passes in `chromium` and `webkit`. (local)
11. **The holding path, in a real Playwright run.** Local, like `022`'s criterion 19, with a scratch `.sr.ts` whose `screenReader` fixture is a scripted fake (not a dry run, so rules judge), and a scratch reader line, both removed after. Three outcomes, in the landing notes: faults only as the line says, the run is green and the test "expected"; the same plus an unheld fault in a later window, red, with `ledger-mismatch`; no fault, red; and, with `MUTATE=true` and a fixture set whose patch reaches the scratch cell, the test is skipped with decision 8's reason and the run is green. It joins the checks re-run on every Playwright bump (`tests/ledger.ts:15–18`'s comment names it). (e2e, local)
12. **The first run.** The first `matrix` push run that carries this change fails no test that passed in the run before it, other than a flake its summary lists. Its summary shows decision 9's two lists, and `matrix-report/ledgered.json` holds the 022f lines' entries. Every speech test, in all four pairs, carries a `versions` annotation with no `"unknown"`; the landing notes record where each value came from. Its run id is in the landing notes. (CI)
13. **The measure.** The benchmark scorecard is re-run and its movement recorded. Expected: no row moves. Row 3's (h) waits for a run whose reader jobs are green, which this makes reachable. (landing notes)

## Open questions

None open. Each question the draft asked is answered by the owner or ruled by the design lead, and so is each question the review found missing. See Landing notes.

## Review response

The specification review, [`../reviews/022af-a-readers-own-fault-is-ledgered-spec-2026-12-04.md`](../reviews/022af-a-readers-own-fault-is-ledgered-spec-2026-12-04.md) (revise; 3 High, 7 Medium, 5 Low). Each finding, and what was done:

1. **High, the matcher reads the first `faults.json`: accepted.** Decision 6 now says the matcher reads the last attachment, since each `judge()` call attaches the cumulative list anew. `faultsOf` and `report.ts`'s `attachment()` both read the last, for every line kind, and join the Scope. Criterion 3 adds the two-attachment case, and checks both readers.
2. **High, a follow-on X0 cannot be told apart: accepted, as the review proposed.** "Follow-on" is now structural. The four rules that return one (L2, L3, L4, C2) give it `after` and, where they judge one text, `text` (decision 6). `Sr` marks each fault it holds `held: true`. `heldBy`, one exported predicate, holds an X0 only when its `after` rule has a held fault for the same text in the same call. The matcher requires every fault in the last `faults.json` to be held and to pass `heldBy`. An X0 with no `after` is never held. Criteria 3 and 4 add the later lone X0 (a mismatch) and the O2 X0 beside a held L1 (thrown).
3. **High, mutation runs break on the first reader line: accepted.** Decision 8 now teaches the sets. `derive()` takes the reader lines' cells, skips them, and lists them in `expected.json`'s new `held`. `witnessFaults()` does not fault a held witness, and `heldWitnesses()` names it, as `019b` decision 9 did by hand. `verdict()` skips a held cell; the reader job's ledger fixture has already judged it. The draft's rule refusing such an entry is gone. `derive.ts` joins the Scope, and criterion 5 is rewritten to these cases.
4. **Medium, a generic `says`: accepted.** The predicate matches `says` quoted, as the rules quote spoken forms, so it must be a whole text the test judges. `fault-ledger.test.ts` also refuses a `says` that is not a string literal in the test file. One predicate serves `Sr` and `mismatch` (decision 6).
5. **Medium, the guards check existence, and a self-filed issue counts: accepted.** `agreedIn` must name the line's file, title and pair, and be dated on or after `checked`; `memo` must name the file (decision 2). A tracker issue is strong only when the culprit's maintainers confirm it, with the link in `confirmed`; one Pluto Systems filed is supporting until then (decisions 3 and 4).
6. **Medium, a probe's route and its inference: accepted.** The route is the owner's answer (§6 Q9): an agent dispatches `022ag`'s probe run on the release branch; no probe branch is pushed. A probe is strong only with a `channel` outside guidepup's capture, such as the reader's own log, or the culprit's source. The harness is never the culprit; a capture fault is a harness fault, Kuiper's in lane E (decision 3).
7. **Medium, a reader-lined test that passes on some attempt: accepted.** Decision 8 makes it due. The summary marks it, `ledgered.json` records its passed attempts, and the release check refuses while the qualifying run shows it (decision 10). Review sets `intermittent: true` in an agreed renewal, or removes the line. A field, not a run id in a memo, so the fix does not need a run of its own commit (the trap `030` decision 15 describes for *C′*).
8. **Medium, nothing proves the holding path in a real run: accepted.** Criterion 11 is `022` criterion 19's form: a local scratch test with a scripted fake reader, three outcomes, re-run on every Playwright bump. Decision 7 cites the review's reading of Playwright's teardown order as its READ basis.
9. **Medium, two narrowings unnamed: accepted, and asked.** Decisions 3 and 8 now say plainly that each is stricter than the ruling, and that the owner chose it (§6 Q10).
10. **Medium, `030`'s amendments belong in `030`: accepted, as the review proposed.** Decision 11 keeps only the interface `030` reads: `kind`, the reader fields, the annotations, `ledgered.json`, and the rule that a due line blocks. The grade, the aggregation, the page words and the publishing rule are now "Amendments for `030`", to be written into `030`'s text with its own re-review before it is built. `022af`'s landing does not edit `030`. Q3 moved with them. Line 763 (criterion 8) is in the list.
11. **Low, the 90-day reason is not the run's: accepted.** 90 days stays, with its reason restated: it tracks what users run. A line also falls due when a pin of its culprit moves, read from each test's `versions` annotation against the line's (decisions 5, 9 and 10).
12. **Low, a refusal does not take down a page: accepted.** The amendment's *Why* now reads "no new page is published with a reader claim no one has checked since it fell due; a page already published shows its review date" (Amendments for `030`, 5).
13. **Low, holding has little to hold today: accepted, no change of design.** Decision 7 now states its reach: one `judge()` call per test, last, in all but one test. The design lead keeps holding, rather than limiting reader lines to single-judge tests by a static check: such a check of TypeScript source is fragile, and it would bar reader lines from any future test that judges per window.
14. **Low, two criteria not mechanical: accepted.** Criterion 9 names the review's search and what each hit must say. Criterion 1 defines one sentence (one terminal mark, at the end) and adds the refused `memo` that does not name the file.
15. **Low, a cell needs a precedence: accepted.** Fault over reader fault over pass, in "Amendments for `030`", 1.

**The review's owner questions.** Q1 was the owner's and is answered. Q2 and Q4 are the design lead's and are ruled, as the review advised. Q3 moved to `030`'s amendments and is the design lead's choice of words. The three questions the review found missing, the narrowings, the probe's route and public naming, were put to the owner and are answered. All are recorded in the Landing notes.

## Re-check response

The re-check, in the same review record, "Re-check" (revise; R1 to R5). It closed all fifteen first findings. Each new finding, and what was done:

- **R1, High, a mutation run goes red on a held cell a patch reaches: accepted, as the re-check proposed.** Under `MUTATE=true`, `fixtures.ts` skips each cell in `expected.held`, "held by a reader line; unprovable here (022af)", so its reader line never meets the patch's fault (decision 8). `derive()` lists in `held` only the held cells a patch reaches; a held cell no patch reaches keeps its line and is judged as on any run. `verdict()` skips `held`, and its "did not run" check covers only expected cells. The draft's sentence that called the red job a guard is gone. Criterion 5 adds: the skipped cells are exactly `expected.held`. Criterion 11 adds a fourth outcome: `MUTATE=true`, a fixture set reaching the scratch cell, the test skipped, the run green.
- **R2, Medium, the probe rules do not fit `022ag`: accepted.** Read at `716d4a7`: `022ag` keeps only guidepup's capture, and its `probe` input is a closed choice (`none`, `019f`). Decision 3 now names the one real channel: NVDA's own log, at the level that records speech, uploaded by the `nvda` job on a probe run. That upload is in this specification's own scope, in lane E, after `022ag` lands. Decision 3 says plainly that VoiceOver has no second channel. So a VoiceOver probe is never strong, and a VoiceOver-pair line is strong only from a confirmed public tracker issue, or by naming the paired browser as culprit where Chromium's or WebKit's public source and tracker show it. *Amended 2026-12-05 (`022bb`, the design lead's ruling, roadmap §6 Q12):* VoiceOver's caption clip is now its second channel, for a phrase that differs from the caption before it, with kept frames (decision 3). So a VoiceOver probe with such a `channel` is strong. The words "VoiceOver has no second channel" no longer hold; the rest of this answer stands. It also says that a new probe set lands as a reviewed lane-E small change before anyone dispatches it. Criteria 1 and 8 count the VoiceOver probe and the upload.
- **R3, Low, "the same call" and "the same text": accepted.** `Sr` writes a `call` index on each fault, and the matcher passes a fault's own call as `sameCall`, so `Sr` and the matcher test the same set. Every rule fault about one text carries `text`, typed `Spoken`. `sameText`, exported from `rules.ts`, is the one definition: a form in common, after `normalise()` (decision 6). Criteria 3 and 4 count both.
- **R4, Low, two gaps in the use of `ledgered.json`: accepted.** A reader line with no entry in the qualifying run's `ledgered.json` is due and refuses: "no record of the line's test in run {id}". A green run older than the artifact's 14 days refuses for missing evidence, and the refusal names the remedy as the owner's: re-run all of the run's jobs, or push. Agents may re-run only failed jobs (§6 Q9) (decision 10). Criterion 6 counts both.
- **R5, Low, the source of each version: accepted.** Decision 9 names one source per value: Playwright's `browser.version()`; `sw_vers` or `os.release()`; NVDA's own log's start line; VoiceOver as its macOS. A value that cannot be read is `"unknown"`, which `due()` treats as a moved pin, so it fails safe. Criterion 8's dry run expects `reader` `"unknown"`, and criterion 12 requires every value read in all four pairs in the first CI run, with the sources in the landing notes.

Per the re-check, the change review reads R1's and R2's fixes; no further spec re-review.

## Landing notes

### The owner's answers (2026-12-04; `roadmap.md` §6 Q9 and Q10)

- **Q1, who files upstream: answered.** The design lead drafts each upstream report in the reader line's memo. The owner files it, or not, from the owner's own account. A line stands without `upstream` (decision 4).
- **Public naming of the culprit: answered.** Public pages name the culprit reader and its browser pairing, with the evidence and the review date (Amendments for `030`, 4).
- **The two narrowings: answered; both stand.** No test is reader-lined in every pair that runs it (decision 8). Markup known to read correctly in every pair makes the fault Kuiper's (decision 3). Both are stricter than the ruling of §6 Q7, by the owner's choice.
- **The probe's route, and dispatch: answered.** Agents may dispatch probe runs (`022ag`) and re-run failed jobs on `release/0.13.0`. The mutation dispatch, and anything that makes or moves a release, stay the owner's. Probes run through `022ag`'s job on the release branch, not on a pushed probe branch (decision 3).

### The design lead's rulings (2026-12-04, under roadmap §2, "Rulings among a specification's options"; the owner may reverse any)

- **Q2: option 1.** A second pair reading the markup correctly supports a line, and is never enough alone (decision 3).
- **Q3: option 1's words, moved to `030`.** The status line of a passing page gains a clause that names no reader (Amendments for `030`, 4).
- **Q4: option 1.** Constitution §2.5 gains no words. §4.4's exception, as amended, governs how it is read (decision 13).
- **The review date:** 90 days from `checked`, and due also when a pin of the culprit moves (decision 5).

### The amendment of 2026-12-05 (`022bb`; the design lead's ruling, roadmap §6 Q12)

- **The ruling** (roadmap row `022bb`): the caption clip counts as VoiceOver's second channel in decision 3, for phrases that differ from the previous caption. `022af` is amended before its build.
- **Its source:** [the `022ak` probe run](../research/2026-12-05-the-022ak-probe-run.md) §2 and §6 (item 4), and [the speech capture's stale and lost phrases](../research/2026-12-05-the-speech-captures-stale-and-lost-phrases.md) §5. That memo shows guidepup's capture losing phrases VoiceOver's panel showed (39 failing attempts in two push runs) and logging phrases VoiceOver did not say in the window.
- **What changed:** decision 3's `probe` bullet (two channels, not one); its VoiceOver paragraph (the clip, what it must show, its limits, the culprit still named by decision 2; the old words kept, marked); the `channel` comment in `tests/ledger.ts`'s type; the strong-evidence function; criterion 1's VoiceOver case; the Scope's Out list; and a note on the Re-check response's R2. Nothing else moved: the culprit rule, the review date, holding, the release check and every other criterion are as reviewed.
- **The change review must read this amendment:** decision 3's two new paragraphs, the strong-evidence function and criterion 1's VoiceOver case, against the ruling. The specification is not re-reviewed for it: the ruling is the design lead's, and the amendment only writes it in (roadmap §2, "Rulings among a specification's options").

### The build (2026-12-06, lane E, the builder)

Built on `release/0.13.0` at `6585883`, in the worktree branch `worktree-agent-af16bcb94f1ec4c5c`. An earlier builder was stopped after writing criterion 1's and 3's checks and the fixtures under `tests/fixtures/ledger/`; they were kept, with one fixture review added for NVDA's pair. No reader line is added (`022bj` is next). No item, token, dependency or site chrome changes.

**What was built, by decision.**

- **Decisions 1 and 2.** `tests/ledger.ts` has `KuiperLine`, `ReaderLine`, `Culprit`, `Evidence`, `Versions`, `isReader`, `readerCells`, and `strong()`, the strong-evidence function as amended on 2026-12-05: a VoiceOver `probe` is strong only when its `channel` names one or more `.png` frames and every one exists in the memo's folder. `fault-ledger.test.ts` checks every field of decision 2's table, reading `memo` and `agreedIn` from `tests/fixtures/ledger/` for fixture lines.
- **Decision 6.** `heldBy()` in `tests/ledger.ts`; `sameText()` in `tests/sr/rules.ts`. Every rule fault about one text carries `text` (L2, L3, L4, O3, O3s, T1, C1, C2 and U1 join the four presence rules); L2's, L3's and L4's follow-on X0s carry `after: "L1"`, and C2's `after: "C1"`. `faultsOf` and `report.ts`'s `attachment()` read the last `faults.json`. The reader matcher checks decision 6's three conditions in order.
- **Decision 7.** `Sr` numbers its `judge()` calls, holds what the line names, and asserts only the unheld faults. `failHeld()` throws "a reader's own fault, held to the test's end (022af)", called last in the `sr` fixture's teardown, after `phrases.json` is attached.
- **Decision 8.** `derive()` takes the held cells and fills `expected.held`; `witnessFaults()` skips a held witness and `heldWitnesses()` names it; `verdict()` skips a held result; `mutationSkips()` gives each reader's cells, and a new automatic `heldSkip` fixture, first in `fixtures.ts`, skips them under `MUTATE=true` with "held by a reader line; unprovable here (022af)". Both `expected.json`s are regenerated with `"held": []`. `fault-ledger.test.ts` refuses a test reader-lined in all four pairs.
- **Decision 9.** The `ledger-reader` annotation, and `ledger`'s "{culprit}'s own (022af): {finding}". The `versions` annotation, from `tests/sr/versions.ts`. `report.ts`: the split columns and lists, the three marks, and `matrix-report/ledgered.json` (an array of `{ kind, file, title, pair, outcome, passed, versions }`), and the held witnesses on a mutation run.
- **Decision 10.** `ledgerCheck(ledger, today, ledgered)`, `due()` and `readerWarnings()`, pure, in `scripts/site/release-check.ts`. The shell runs the matrix check first, then fetches `ledgered.json` with `gh run download <id> -n matrix-report` from the run it qualified, only when the ledger holds a reader line. `matrixCheck()` now also returns the qualifying run's id, an additive field; `qualify()` is unchanged. When it refuses, the ledger check names only what refuses: a not-due reader line is printed only when the check passes.
- **Decision 3's upload.** The `nvda` job gains two steps on a probe run only, both `if: always()`: a `pwsh` step copies `%TEMP%\nvda.log` and `nvda-old.log` into `nvda-log/`, since `upload-artifact`'s `path` cannot name `%TEMP%`, then an upload as `nvda-log-<browser>-<shard>`, kept 14 days. The spec says one step; two were needed. The bootstrap is unchanged: no input changed.
- **NVDA's log level.** On a probe run under NVDA, `screenReaderStartOptions.settings` adds `general.loggingLevel: "IO"`. Confirmed at NVDA 2026.3 (nvaccess/nvda, tag `release-2026.3`, READ 2026-12-06): `config/configSpec.py:28–29` (`loggingLevel`, "DEBUG_UNREDACTED, DEBUG, IO, DEBUGWARNING, INFO and OFF"), `speech/speech.py:1199` (`log.io("Speaking %r" …)`), `logHandler.py:228` (`IO = 12`), `:533–539` (a built copy logs to `tempfile.gettempdir()\nvda.log`). `022ag`'s probe files use `fixtures.ts`'s `test`, so the level reaches them.
- **The record (decision 13).** `tests/fault-ledger.ts`'s header; `release-check.ts`'s header, messages and skip line; `release-check.test.ts`; `headers.test.ts`'s comment and check; `fault-ledger.test.ts`'s header; seven pointer lines in `022` (decision 15's end, decision 16's end, decision 18's end, decision 19 item 1, Q3, criterion 20, Risks); `handoff.md`. `030` is not edited.
- **Fitting what landed since.** `022bf` landing 1 already set `text` on the presence rules and read the last `faults.json` in `captureMarks()`; its 1.5 test of a fault's keys now expects `call`, and of L2's keys `text`, as decision 6 asks. `scripts/ci/judged-texts.ts` (`022bf` 1.4) now reads only presence faults and X0s without `after`, so `judged.json` keeps its meaning (checked below). `022bj`'s line, as `019f`'s run B memo §10 sketches it (`culprit: "chromium"`, one L3 per message, the messages literals in `error-summary.sr.ts`), passes every check built here. `022as`, `022av`/`022ba`, `022aw` and the probe sets need no change.

**Criteria, each seen failing first.**

1. Seen failing: on the base, `fault-ledger.test.ts` failed at import (`isReader` is not exported by `tests/ledger.ts`): no reader kind existed. Then 41 of 41, the 24 refusal cases each with its own reason.
2. Passes: the six `022f` lines pass `lineFaults`; `mutationLines` type-checks as `KuiperLine[]`.
3. Seen failing: at import (`ANNOTATION_READER`, `heldBy`, `faultsOf` not exported); then, with `tests/ledger.ts` built and `report.ts` not, the two-attachment case failed on `srLogs()` reading the first `faults.json`. Then 12 of 12.
4. Seen failing: `sr-rules.test.ts` at import (`sameText`), `sr-harness.test.ts` at import (`failHeld`, `versions.ts`). Then 89 and 53 pass.
5. Seen failing: `mutations.test.ts` at import (`heldWitnesses`); then the skip case, until `fixtures.ts` skipped. Then 33 of 33.
6. Seen failing: `release-check.test.ts` at import (`due`); `headers.test.ts` on the old skip line. Then 24 and 8 pass.
7. Seen failing: `report.test.ts` at import (`ledgered`). Then 10 of 10.
8. Seen failing: `workflow.test.ts`'s two new cases (no copy step, no upload); `ledger-reader.test.ts`'s annotation case at import. Then all pass. The dry run's `versions` (below).
9. The search, `rg -n -i -e "until (it|this list|the ledger) is empty" -e "empty (fault )?ledger" -e "ledger is empty" -e "non-empty ledger" tests scripts context/handoff.md`: three hits, each the "the fault ledger is empty" message of an empty ledger (`release-check.ts:128`, and its test, twice). The skip line is checked by `headers.test.ts`.
10. The gates, below.
11. Below.
12. The first push run: not yet (below, "What the next push run must show").
13. `bun scripts/bench/kuiper.ts --rev f22138c` against `--rev 6585883`: no count moves (the spec and its reviews were already in the tree). No row moves: 4 3 1 3 4 4 2 4 3 3 3 0 1 3, 38; row 15 at 2. Row 3's (h) still waits for a run whose reader jobs are green.

**Criterion 11, the holding path in a real Playwright run** (Playwright 1.64.1, 2026-12-06). A scratch `zz-scratch-022af.sr.ts` overrode `screenReader` with a scripted fake (`SR_READER=nvda`, not dry, so rules judged), `--project=chromium`, with a scratch reader line holding `L3` on "Enter a project name". Both were removed after.

- Faults only as the line says (window 1 "Enter a project name. Enter a project name", window 2 "Saved"): the test failed with "a reader's own fault, held to the test's end (022af)" in the `sr` teardown; the ledger fixture, torn down after, saw it; outcome **expected**, exit 0. The last `faults.json`: one L3, `call: 1`, `held: true`.
- The same plus an unheld fault in the later window (window 2 "Other"): window 2 ran and was judged; its L1 threw at once (`call: 2`, not held); `ledger-mismatch`, "the reader line does not hold a fault: L1 ("Saved" was not spoken whole)"; **unexpected**, exit 1.
- No fault: "Expected to fail, but passed"; **unexpected**, exit 1.
- `MUTATE=true` with a scratch set whose `held` names the cell: **skipped**, "held by a reader line; unprovable here (022af)", exit 0.

Each run carried `ledger`, `ledger-reader` ("nvda; review by 2027-03-01") and `versions` (`reader` "unknown", since no NVDA ran on macOS; browser and OS read). This joins the checks re-run on every Playwright bump (`tests/ledger.ts`'s header).

**The gates** (2026-12-06, macOS, Bun 1.4.4):

The machine was shared with other agents' builds throughout: load averages of 113 to 155 on 10 cores.

- `bun run check`: 2,501 files, 0 errors, 0 warnings. `bun run lint`: clean.
- `bun run test:unit`: **2,636 pass, 14 fail** of 2,650, 84 files. All 14 were bound by time: eight at bun's 5 s default (the three probe-config listings, the two `.only` listings, the two query compiles, the registry-comment scan), the four photographed-page hashes past their bound, and two timing budgets (the streaming budget, the highlight timings). Their seven files re-run with `--timeout 30000`: **158 pass, 0 fail**. An earlier full run, before the last edits, had 6 such failures, and `sr-static`'s guard (Finding 1).
- `bun scripts/site/release-check.ts --before-ci`: exit 0, printing the new skip line. With a scratch reader line whose `reviewBy` had passed, it printed decision 10's warning and still exited 0.
- The full release check with a scratch reader line in the ledger: exit 1, refusing the six `022f` Kuiper lines ("Kuiper's own faults block the tag (022 Q3, as 022af amends it)") and the reader line: "the qualifying run's ledgered.json could not be read, since no run qualified … It never passes on missing evidence (022af decision 10). The remedy: a green push run of HEAD: push, or re-run all jobs of the last run; the owner's." The matrix, LCP and cost steps refused as before. The line was removed.
- `SR_DRY=1 bun run test:sr --project=chromium --project=webkit`: **180 of 180** (3.0 min). Every test carries `versions` (criterion 8): `{"reader":"unknown","browser":"156.0.8078.4","os":"26.5.2"}` in Chromium and `{"reader":"unknown","browser":"27.2","os":"26.5.2"}` in WebKit. `bun scripts/ci/judged-texts.ts` on that run's report rewrote `tests/fixtures/sr/captions/judged.json` byte for byte: 66 texts, no diff.
- Under Node, `bunx playwright test --config playwright.sr.config.ts --list`, with and without `MUTATE=true`: 270 tests in 32 files each.
- The pattern recording, `SR_RECORD=all SR_RECORD_SOURCE=pattern SR_DRY=1`, WebKit: **90 of 90** (2.0 min); 90 clips and 90 `recording.json`s, 14 MB; no "recording degraded" or "stops for this shard" line, no pid file left, no ffmpeg left running.
- `bun run build`: exit 0, the tree unchanged after it. `bun run test:smoke` after it: **169 pass, 1 fail** of 170, 11 files, 1,826 s. The failure is `dev-loop.test.ts`'s "touching registry.json rewrites index.json within 10 s", a watch bounded at 10 s; not ENOENT. Re-run alone twice: 0 of 2, then 1 of 2, under load 155. This change touches nothing the dev loop runs (no `src/`, Vite config, registry or token script); the `checks` job of the next push run shows it on a quiet runner.

### Findings for the design lead (before landing)

1. **`022` decision 13a against decision 9's `versions` annotation.** 13a says annotations on speech tests are static, and "run-time facts go in attachments, never annotations"; `sr-static.test.ts` fails on any write to `annotations` in `tests/sr/`. Decision 9 has the `sr` fixture, in `tests/sr/fixtures.ts`, add `versions` to every test, and `030` reads it from the run (decision 11). The two cannot both hold. The build did not hide the write elsewhere. It narrowed the guard to exactly that one push, in `fixtures.ts`, whose next line is `type: ANNOTATION_VERSIONS`, with a fixture test that any other write still fails. *Proposed amendment* (recommended): a dated pointer under `022` decision 13a: "`item`, `rules` and `hears` stay static for `--list`; one run-time annotation is allowed, `versions` (`022af` decision 9), which is read from the run's report, never from `--list`." The other option: move `versions` to an attachment, and amend `022af` decisions 9 and 11 and criterion 8, with `030` reading the attachment.
2. **NVDA rewrites its log at each start, so a shard's upload holds only its last two tests.** guidepup's `nvdaTest` starts a fresh NVDA for each test (`@guidepup/playwright` `lib/nvdaTest.js`), and NVDA 2026.3 renames `nvda.log` to `nvda-old.log` and opens a new `nvda.log` at each start (`logHandler.py:640–652`). So the end-of-job upload decision 3 specifies holds only the shard's last two NVDA sessions, and most probe cases' windows are lost. The upload is built as specified, and is harmless. *Proposed amendment* (recommended): on a probe run under NVDA, the `sr` fixture copies `%TEMP%\nvda.log` into the attempt's output folder (or attaches it) in its teardown, before guidepup stops NVDA, so each attempt keeps its own log beside its `probe.json` inside the `sr-nvda-*` artifact; the two new workflow steps then go. A lane-E small change, before any NVDA line rests on a log `channel`. The `reader` version is unaffected: it is read in each test's own session.

### The change review's findings, answered (2026-12-06)

The change review, [`../reviews/022af-a-readers-own-fault-is-ledgered-pr-2026-12-06.md`](../reviews/022af-a-readers-own-fault-is-ledgered-pr-2026-12-06.md) (land with fixes; 1 High, 2 Medium, 5 Low). All eight are fixed. Each new check was seen failing first.

1. **High, an O3 or O3s line held Kuiper's focus fault: fixed** (`2bb012a`). O3's, O3s's and T2's focus faults carry `focus: true`, and `heldBy` never holds one. `heldBy` also requires `sameText(fault.text, says)` where a fault says its text. Decision 6 gains a dated line. Criterion 3 gains the O3, O3s, U1 and B1 cases (three failed first). Criterion 11, in real Playwright 1.64.1, with a scratch test and a scratch line naming `{ rule: "O3", says: "Name is required" }`, under `SR_READER=nvda`, `--project=chromium`, both removed after: the name spoken and focus not returned now runs **unexpected**, exit 1, `ledger-mismatch` "the reader line does not hold a fault: O3 (focus is not on the trigger "Name is required")", the fault written `focus: true` and not held. The name not spoken and focus returned stays **expected**, exit 0, the speech fault held.
2. **Medium, `due()` read neither `outcome` nor `kind`: fixed** (`7217251`). A reader line is due unless its entry's `kind` is `reader` and its `outcome` is `expected`, or `flaky` for an `intermittent` line: "its test did not fail as its line says in run {id} ({outcome})", and "its test's record is not a reader line's in run {id} ({kind})". Two cases (`skipped`, `unexpected`, and `flaky` without `intermittent`; `kind: "kuiper"`), seen failing first.
3. **Medium, the mutation skip trusted `held`: fixed** (`adf2ff1`). `mutationSkips(expected, reader, readerCells(LEDGER))` skips only cells in both. `strayHeld()` names each held cell no reader line holds, and `report.ts` fails a mutation run on any. Two cases, seen failing first (at import).
4. **Low, the matcher's `held` mark had no test: fixed** (`2bb012a`). The named faults without `held` are a mismatch. Seen failing with `!f.held ||` removed (15 pass, 1 fail), then restored.
5. **Low, a `../` frame was strong: fixed** (`adf2ff1`). A kept frame is a bare file name: no `/`, `\` or `..`. A refused case with a fixture memo that has no frames (`2026-12-01-no-frames.md`) and a `../` channel, and four bare-name cases on `strong()`, failed first.
6. **Low, `mutations.test.ts` asserted `held` is `[]`: fixed** (`adf2ff1`). It now asserts each held cell is a reader line's; the equality with the derivation stays the guard.
7. **Low, NVDA's IO level shown by no run: carried** to `022bq`'s roadmap row: before any reader line cites NVDA's log, a probe run's log must quote a "Speaking" line, and `022bq`'s landing notes quote it (`adf2ff1`).
8. **Low, a missing `ledgered.json` hid a past review date: fixed** (`7217251`). The refusal also lists each reader line past its `reviewBy`. One case, seen failing first.

**The fix round's gates** (2026-12-06, the same shared machine):

- `bun run check`: 2,501 files, 0 errors, 0 warnings. `bun run lint`: clean.
- `bun run test:unit`: **2,656 pass, 5 fail** of 2,661, 84 files. The five are time-bound: `thumbnails.test.ts`'s four photographed-page hashes and `highlight-session.test.ts`'s streaming budget. Both files re-run with `--timeout 30000`: 25 pass, 0 fail.
- `bun scripts/site/release-check.ts --before-ci`: exit 0.
- `SR_DRY=1 bun run test:sr --project=chromium --project=webkit`: **180 of 180** (2.9 min), each with `versions`.
- Under Node, `bunx playwright test --config playwright.sr.config.ts --list`, with and without `MUTATE=true`: 270 tests in 32 files each.
- Criterion 11's O3 case, in real Playwright: finding 1 above.

### What the next push run must show (criterion 12)

The first `matrix` push run that carries this change fails no test that passed in the run before it, but a flake its summary lists. Its summary shows "Ledgered, Kuiper's" and "The reader's own" columns, and the lists "Kuiper's faults: these block the tag" (the six `022f` lines) and "The readers' own faults: these do not block the tag (0)". `matrix-report/ledgered.json` holds the six `022f` entries, `kind: "kuiper"`. Every speech test in all four pairs carries `versions` with no "unknown": `browser` from Playwright, `os` from `sw_vers` (VoiceOver) or `os.release()` (NVDA), `reader` "VoiceOver (macOS …)" or NVDA's version from its log's start line. Its run id, and where each value came from, are then written here.

**The design lead's rulings on the build's two findings (2026-12-06).** Finding 1: the recommended option. `versions` is the one run-time annotation; a dated pointer under `022` decision 13a says so, and `sr-static.test.ts`'s narrowing stands. Finding 2: built as specified; the per-attempt NVDA log is small change `022bq` (lane E), which lands before any reader line names NVDA's log as its evidence.

**Criterion 11 gains a retry case (2026-12-06, `022br`, from `022bj`'s change review, High 1 and Medium 3).** The four cases above ran with no retries; CI runs two. With `--retries=2`, a mismatch on attempt 1 followed by an attempt that fails as the line says ended `expected`: Playwright 1.64.1 keeps only the last attempt's expected status and test-level annotations, and `report.ts` read only those, so `ledgered.json` said `expected` and the release check allowed the line. [`022br`](./022br-a-mismatch-in-any-attempt-is-red.md) makes `report.ts` read the mismatch from any attempt's annotations and write the test `unexpected`, and the run red. Its real-Playwright case (a scripted fake under `SR_READER=voiceover`, `--project=chromium`, attempt 1 losing a message, attempt 2 doubling cleanly, the report run through `report.ts`) is a fifth criterion 11 case, re-run on every Playwright bump (`tests/ledger.ts`'s header). Before `022br`: `expected`, the report exit 0. After: `unexpected`, the report exit 1.

**Landed 2026-12-06.** The review asked only that finding 1's fix be read. The design lead read `2bb012a`: O3's, O3s's and T2's focus faults carry `focus: true`, `heldBy` returns false for any, and a held fault's `text` must be its line's `says`; the other messages that mention focus are X0 harness faults, which no reader line names. Criterion 12 is read from the next push run.

