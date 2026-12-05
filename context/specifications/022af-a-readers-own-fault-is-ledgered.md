# 022af — A reader's own fault is ledgered

- **Status:** draft, for spec review.
- **Date:** 2026-12-04
- **Author:** the design lead
- **Kind:** specification, lane E. It changes the fault ledger's type, its fixture and matcher, the speech suite's judging, the `report` job's summary, the release check, and their unit tests. It amends `030` (not yet built) where `030` grades and shows a ledgered fault. No item, token, dependency, workflow or browser suite changes. A specification, not a small change: it changes rules `022` decided (decision 16, decision 19's first check, Q3), and the ledger's interface.
- **Depends on:** [`022`](./022-the-test-matrix.md) (the ledger, `gate`, the release check); [`022q`](./022q-the-speech-suites-own-faults.md) (the rules and `faults.json`); [`022z`](./022z-l3-learns-voiceovers-doubled-phrase.md) (L3 as it stands); [`022aa`](./022aa-no-screen-reader-wait-without-a-bound.md) and [`022ad`](./022ad-voiceover-not-running-fails-fast.md) (every wait bounded, so a stall is a named X0, never a silent hang). It lands before `030` is built, and `030` takes decision 11's amendment. The first reader lines come from run 9's triage, not from this specification.
- **Research it stands on:** the owner's ruling of 2026-12-04 ([`roadmap.md`](../roadmap.md) §6 Q7; [constitution](../constitution.md) §4.4 as amended). [The eighth matrix run](../research/2026-11-17-the-eighth-matrix-run.md), cited as *run 8's memo*, §2.2, §2.3, §8.2 and §10. [The seventh](../research/2026-11-17-the-seventh-matrix-run.md) and [fifth](../research/2026-11-17-the-fifth-matrix-run.md) runs, and [the first speech verdicts](../research/2026-11-16-the-first-speech-verdicts.md), for the faults no change has explained. The code is cited by file and line at `db36482` (READ). No new memo: the ruling sets the direction, the run memos show the faults it is for, and the rest is reading this repository.

## Intent

`022` made one rule for every failure the matrix finds. It takes a ledger line until its small change lands. The tag waits until the ledger is empty (`022` Q3).

Some speech failures may not be Kuiper's to fix. Run 8 shows the shape. NVDA, in both browsers, reads the error summary's messages twice and drops its title, and the memo traces this to how NVDA gathers an alert's text (*run 8's memo* §2.2, INFERRED, from memory of NVDA's source). VoiceOver with Chrome doubles each message with the list or without it (§2.3). Seven more rows are "unknown" (§8.2). Some of these will prove to be the reader's own.

The owner ruled on 2026-12-04. A failure shown, with evidence, to be a fault in the screen reader or its browser pairing, not in Kuiper, takes a ledger line with its reason, its evidence and a review date. It does not block the tag. Every other job must be green. Every other ledger line still blocks the tag.

This specification builds that ruling. It adds a second kind of ledger line, the _reader line_. It says what evidence a reader line needs, who agrees to it, and when it must be looked at again. It keeps a reader line honest in the run. It teaches the release check to tell the two kinds apart. And it says how `030`'s accessibility status shows a reader's fault to an app team.

**Terms.**

- A **pair** is one reader with one browser, as the matrix runs them: NVDA with Chromium and Firefox; VoiceOver with WebKit and Chromium (`022` decision 10).
- A **Kuiper line** is a ledger line as `022` defined it: Kuiper's own fault, waiting for its small change.
- A **reader line** is a ledger line for a fault in the reader or its browser, not in Kuiper.
- The **culprit** is the product a reader line blames: the reader, or the browser it is paired with.
- A **probe** is a page of bare HTML, with no Kuiper code, written to show one behaviour under one pair.
- To **conform** is to use HTML and ARIA as their specifications and the ARIA Authoring Practices pattern for the role prescribe.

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
| `expect` | `{ faults: [{ rule, says }, …] }`: each rule fault the reader's fault produces, with a text its message holds (decision 6) | at least one entry; each `rule` a rule id other than X0; each `says` non-empty |
| `culprit` | `"voiceover"`, `"nvda"`, `"chromium"`, `"firefox"` or `"webkit"` | the line's own reader or browser |
| `reason` | why the fault is the culprit's and not Kuiper's, in one or two sentences | non-empty |
| `versions` | `{ reader, browser, runner }`: where the fault was seen, such as NVDA 2025.3, Firefox 146.0, `windows-2025` | all three non-empty |
| `evidence` | a list of `{ kind, at, on }`: the evidence's kind (decision 3), where it is (a URL, or a section of `memo`), and the date it was read or run | at least one entry of kind `source`, `tracker` or `probe`; dates valid |
| `memo` | the research memo that holds the evidence, labelled READ and EXECUTED | the file exists under `context/research/` and names the line's `file` |
| `agreedIn` | the review record in which a reviewer agreed to the line (decision 4) | the file exists under `context/reviews/` |
| `upstream` | optional: the culprit's own issue for this fault | when present, an `https://` URL |
| `since` | the date the line was first ledgered | a valid date |
| `checked` | the date the evidence was last checked | `since` ≤ `checked` |
| `reviewBy` | the review date (decision 5) | `checked` < `reviewBy` ≤ `checked` + 90 days |
| `shown` | one sentence for an app team: what a user of this pair meets | non-empty; one sentence |

*Why `culprit` must be one of the line's pair:* the ruling names the reader or its browser pairing. A fault blamed on a third product is a fault this pair does not show.

*Why `versions`:* readers and browsers change. A line is evidence about one version of each. At review, the versions the matrix then runs are compared with these.

*Why `shown` is separate from `finding`:* `finding` is written for the people who fix tests. `shown` is written for an app team reading a component page (decision 11). It says what a user hears. It does not explain the harness.

### 3. What counts as evidence

A reader line needs two things.

**First, Kuiper's markup conforms.** The memo shows it. It names the role's pattern and the specification sections the markup follows, and shows axe passing on the example in every engine. A fault in markup that does not conform is Kuiper's, whatever any reader does with it.

**Second, at least one strong piece of evidence** that the culprit causes the failure:

- **`source`:** the culprit's own source, read at the version the matrix runs, with the lines that produce the behaviour. READ, linked, dated. NVDA, Chromium, Firefox and WebKit publish theirs. VoiceOver does not, so for VoiceOver this kind is rarely open.
- **`tracker`:** an issue in the culprit's own tracker that describes the same behaviour, open or confirmed. An issue closed as "by design" or "won't fix" is **not** evidence. If the culprit says the behaviour is intended, it is not the culprit's fault, and Kuiper must meet it.
- **`probe`:** a probe that shows the same failure under the same pair, with no Kuiper code: the same role and structure, written by hand. EXECUTED, in a `matrix` run or a dispatch, with its run id and phrases in the memo. The probe's HTML is kept in the memo's folder, as other memos keep their exhibits.

**A second pair reading the same markup correctly (`pairing`)** may be listed. It supports a line. It is never enough alone. Readers differ in what they say, and both can be right. One pair reading the markup well shows that the markup can be read, not that the other pair is wrong. Q2 asks the owner to confirm this reading of the ruling.

**And no conforming way around it is known.** The memo says what markup was tried, or found in the reference systems, and how each pair read it. If conforming markup is known that every pair reads correctly, the fault is Kuiper's to work around. It takes a Kuiper line and a small change, as `019f` is looking for in the error summary's case.

*Why so strict:* a reader line lets the tag pass over a failing test. It also tells app teams that a fault is not Kuiper's. Both claims rest on the evidence alone. Constitution §4.4 still says that a specification that cannot meet the bar "says so as a finding to fix, never as a limit to record". A reader line is the one exception, so it carries its proof.

### 4. A reader line is agreed by someone who did not write it

A reader line lands only in a change whose change review, by an agent who wrote neither the memo nor the line, reads the evidence and says that it holds. The line's `agreedIn` names that review record. A renewal (decision 5) is agreed the same way.

*Why:* constitution §5 has nothing land unreviewed. Here the review is the evidence's only check. A unit test can see that the memo exists; it cannot read it.

### 5. The review date, and what happens when it comes

`reviewBy` is at most **90 days** after `checked`.

*Why 90 days:* NVDA ships several releases a year, Chromium and Firefox one every four weeks, and macOS several point releases (INFERRED; the design lead's choice, not researched). 90 days means a line meets at least one new release of its culprit before anyone must look again.

**At or before `reviewBy`**, the design lead checks three things:

1. The test still fails as the line says. Every push run shows this (decision 8).
2. The evidence still holds at the versions the matrix now runs. A tracker issue is still open, or its fix is not yet in the pinned version. The source has not changed at the new version. A probe is re-run if a pinned version moved.
3. No conforming way around it has been found since (decision 3).

The outcome is written in a new memo, since a memo is never edited (`context/README.md`). Then one of three things follows:

- **Renew.** `checked`, `reviewBy`, `memo` and `agreedIn` are updated, and the renewal is agreed as decision 4 says. `since` stays.
- **The culprit fixed it.** The fix is in a release the matrix does not yet run. The pin is bumped by a small change in lane E. The test then passes, the fixture turns the run red (decision 8), and the line goes in the same change.
- **The evidence no longer holds.** The issue was closed as intended, or a conforming way around it was found. The line becomes a Kuiper line, with a small change. It now blocks the tag.

**When `reviewBy` passes without a review**, the release check refuses the tag (decision 10). The `report` summary marks the line "past its review date" in every run (decision 9). A publishing build refuses as the tag does (decision 11). Unit tests and `gate` do not look at the calendar.

*Why not fail CI on the date:* every landing's push run is its evidence (the owner, 2026-12-04, §6 Q8). A run must not turn red because a day passed, on a tree that did not change. The tag, and the published status, are where a stale claim would do harm, so they refuse.

### 6. A reader line names its faults exactly

A Kuiper line's `{ fault: "L3" }` accepts any L3 fault in its test (`tests/ledger.ts:90`, `mismatch`). That is safe there: the tag waits for the line to go. A reader line stands through tags. So it must not hide a new fault of Kuiper's under the same rule.

A reader line's `expect` is `{ faults: [{ rule, says }, …] }`. The run's faults match it when all of these hold:

- every fault in `faults.json`, other than a follow-on X0, has an entry whose `rule` equals the fault's rule and whose `says` its message contains;
- at least one fault matched;
- every error of the test is the judge's own failure ("rule faults …", `tests/sr/sr.ts:676`) or decision 7's. A crash, a timeout or any other error after the reader's fault is a mismatch.

A follow-on X0 is one the rules return because a matched rule did not hold, as today ("L3: L1 does not hold"). An X0 alone is a set-up failure. It is never a reader's fault: the harness, not the reader, owns it.

*Why `says`:* run 8's NVDA phrase faults L1 on the title and L3 on each message (*run 8's memo* §2.1). A line for it names L1 with "There is a problem", and L3 with each message. A new L3 fault on another text is then a mismatch, and the run is red.

*Why a list:* one reader fault can fault two rules, as that phrase does. `022`'s one-fault form cannot name it.

### 7. A reader line checks the rest of its test

`022` decision 16 states a gap: "a failing assertion ends a test, so assertions after the ledgered one are not checked while the line stands. That is why the tag waits for an empty ledger." A reader line can stand through tags, so the gap must close for it.

Under a reader line, `Sr.judge()` holds back the faults the line names. It records them in `faults.json` as today. It throws only for the others, at once, as today. The test goes on to its next window. When the test ends, the `sr` fixture fails the test if any fault was held back, with the message "a reader's own fault, held to the test's end (022af)". So:

- every window after the reader's fault still runs and is still judged;
- a new fault anywhere in the test fails it at once, and the ledger turns that red (decision 6);
- the test still ends failed, as its line expects.

A follow-on X0 in the same `judge()` call as a held fault is held with it. An X0 alone is thrown.

*Why at the test's end, not never:* the fixture marks the test `test.fail()`. It must fail, or the run goes red as if the reader were fixed.

### 8. A reader line stays honest in the run

A reader line keeps all of `022` decision 16's guards, and gains three.

- **It passes: red.** The fixture marks the test `test.fail()`. If every attempt passes, the test is unexpected and the job is red. The line must go, as for a Kuiper line. If one attempt passes and a retry fails, the test is flaky, and the summary lists it as such.
- **It fails another way: red.** Decision 6's matcher, through `022`'s `ledger-mismatch`, which `report` also fails on.
- **No test has a reader line in every pair that runs it.** `fault-ledger.test.ts` refuses it. If no pair reads the markup correctly, nothing shows that it can be read. A fault every reader shares is one every user meets, and Kuiper must meet it.
- **A reader-lined test is no mutation witness in that pair.** `mutations.test.ts` refuses an `expected.json` entry for a test and pair that a reader line holds. The test already fails there, so a mutation cannot be proven in it. This is `019b` decision 9's situation, made a rule. It also keeps a mutation run's lines and a reader line from naming one test in one pair.
- **Its dates and files are checked on every run** (decision 2), but not against today's date (decision 5).

### 9. The gate does not tell the kinds apart; the report does

`gate` passes when every job succeeds (`scripts/ci/gate.ts`). A reader job succeeds when every failure in it is ledgered and fails as its line says, of either kind. So "every other job must be green" holds as built: `checks`, `browsers`, `perf` and both reader jobs must succeed, and a reader job succeeds only when each of its failures is ledgered. `gate.ts` does not change.

*Why not teach `gate` the kinds:* a green run means one thing: every failure was expected, and for the reason given. Which expected failures block a tag is the tag's question. The release check answers it, from the ledger at `HEAD`.

The run shows the split anyway. The ledger fixture adds, for a reader line, a second annotation, `ledger-reader`, holding the culprit and `reviewBy`. `ledger` stays on both kinds, so today's counting holds. `scripts/ci/report.ts`'s summary then:

- splits the per-configuration "Ledgered" column into "Ledgered, Kuiper's" and "The reader's own";
- splits the "Ledgered" list into "Kuiper's faults: these block the tag" and "The readers' own faults: these do not block the tag";
- prints each reader line with its culprit and `reviewBy`, and marks a line whose `reviewBy` is before the run's date "**past its review date**".

### 10. The release check tells the kinds apart

`ledgerCheck(ledger, today)` in `scripts/site/release-check.ts` replaces `ledgerCheck(ledger)` (`:56`). It is pure. The shell passes today's date in UTC.

- **Any Kuiper line refuses**, as today. The message changes from "022 Q3: no tag until it is empty" to "Kuiper's own faults block the tag (022 Q3, as 022af amends it)".
- **A reader line whose `reviewBy` is before `today` refuses.** The message names the line and says "past its review date (022af decision 5)". A line is good through its `reviewBy` day.
- **Every other reader line is allowed and printed:** "N screen-reader faults are the readers' own, ledgered, and do not block the tag (constitution §4.4; 022af):", then one line each: the pair, the file and title, the culprit, `reviewBy`, and `memo`. The owner reads them before the tag.
- **An empty ledger** prints "the fault ledger is empty", as today.

`--before-ci` still skips the ledger. Its skip line becomes "the fault ledger's Kuiper lines and reader review dates, which the tag checks (022 Q3, as 022af amends it)". It also prints a warning for each reader line past its review date, and still exits 0. A landing gate must not refuse because a day passed (decision 5).

The matrix check (`022` decision 19's second) does not change. A green run of `HEAD` with every job succeeded is still required.

### 11. What the accessibility status shows: `030`, amended

`030` is not built. This decision amends it. Its builder builds the status side. `022af` builds only lane E.

**The grade** (`030` decision 5). The cell table gains a row: "one failed as a reader line says" grades **reader fault**, with the line's `culprit`, `shown`, `reviewBy`, and a link: `upstream` if present, else `memo`. A browser cell can never grade so (decision 1).

**The aggregation.** An applicable check passes when every required cell passes, is a declared gap, or is a reader fault, **and at least one cell passes**. Decision 8 already keeps a test from holding reader lines in every pair. This rule keeps a check from passing on reader faults alone, whatever the tests.

**The report** (`030` decision 6). `run.ledger` counts Kuiper lines only. `run.readerLines` counts reader lines. Each item gains `readerFaults`: `{ check, config, test, culprit, shown, link, reviewBy }`. Both are read from the ledger at the run's commit, as `030` already reads it.

**The page** (`030` decisions 8 and 9):

- **The status line** stays in the *pass* state; the item passes. It gains a clause, subject to Q3: "passes every check in the full run of {date}; {one fault | n faults} of a screen reader, not of {title}, {is | are} listed under Accessibility." It names no reader, as `030` decision 8 requires.
- **The checks table's Result** for the screen-reader check: "Passes, {n} tests." then, for each reader fault: "In {configuration}: {shown} This is a fault in {Culprit}, not in {title} ([the evidence]({link})). To be reviewed by {reviewBy}." The reader's and browser's names here come from the report, which `030` decision 12 allows.
- **"Your part"** is not generated from a reader line. If an app can do something about it, that is a written bullet, with its own review.

**Publishing and the tag** (`030` decision 15). Condition 5 reads: `run.ledger` is 0, and no reader fault in the report is past its `reviewBy`. A publishing build refuses on a reader fault past its `reviewBy`, as it refuses on any fault. *Why:* a page must not tell app teams that a fault is the reader's when no one has checked that claim in 90 days.

At landing, `030` gains a line under each amended decision: "Amended by `022af` decision 11." Its criteria gain the four checks listed in the Design, which its build writes and sees failing.

### 12. What does not change

- **Flakes and reader timing.** `022` decision 18 and `030` decision 15's `reader-timing.json` are unchanged. A flake is a test that passed on a retry. A reader line is for a test that fails. A release-run flake still takes a Kuiper line or a timing record, as those decisions say.
- **The browser suites.** They have no reader lines.
- **`gate`, `qualify.ts`, `matrix.yml`.** As decision 9 says.
- **The Kuiper lines**, their fixture behaviour, and their need for a small change.

### 13. The record: every place that says the tag waits for an empty ledger

Found by searching the repository at `db36482` for the empty-ledger rule (READ). Each is changed at landing as stated.

| Where | Says today | At landing |
|---|---|---|
| `tests/fault-ledger.ts:6` | "The tag waits until this list is empty (022 Q3)" | Kuiper lines block the tag; reader lines do not, until their review date (022af) |
| `scripts/site/release-check.ts:4–6`, `:62`, `:92` | the ledger "is empty: no tag while a fault waits" | decision 10's words |
| `tests/unit/release-check.test.ts:148` | "a non-empty ledger: refused" | criterion 6's cases |
| `tests/unit/headers.test.ts:104`, `:127` | "needs an empty ledger" | the new skip line |
| `tests/unit/fault-ledger.test.ts:1–5`, `changeFault` | every line names a small change | Kuiper lines do; reader lines are checked by decision 2 |
| `022` decision 16 (last paragraph), decision 18, decision 19 item 1, Q3, criterion 20, Risks | the tag waits for an empty ledger | a pointer line under each: "Amended by `022af` (the owner, 2026-12-04, §6 Q7)". A landed specification is a record; its text stays |
| `030` lines 42, 61, 277, 337, 484, 551, 570 | no tag while the ledger holds an open fault | decision 11's pointer lines |
| `handoff.md`, "The release check, from `022`" | "also needs an empty fault ledger" | "no Kuiper line, and no reader line past its review date" |
| `roadmap.md` §2, row `022af` | the row | marked landed, with its review |

Read and left: `028`'s criterion 3 note ("a ledgered line blocks the tag") is about a Kuiper line, and stays true. `032b`'s "an empty fault ledger" (0.14.0) reads as Kuiper lines; its build reads this specification. The memo [`2026-11-15-accessibility-status.md`](../research/2026-11-15-accessibility-status.md) and the reviews are records and are not edited.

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
  versions: { reader: string; browser: string; runner: string };
  evidence: Evidence[];
  memo: string;
  agreedIn: string;
  upstream?: string;
  since: string;
  checked: string;
  reviewBy: string;
  shown: string;
};

export type LedgerLine = KuiperLine | ReaderLine;
```

`030`'s `scope: "site"` joins `KuiperLine` when `030` is built. A reader line has no scope: it is about one item's speech.

`tests/fault-ledger.ts` still imports nothing but a type (`030` decision 6).

### The fixture and the matcher (`tests/ledger.ts`)

- `lineFor` is unchanged.
- `ledgerFixture` adds `ledger-reader` ("{culprit}; review by {reviewBy}") beside `ledger` for a reader line. `ledger`'s description for a reader line is "{culprit}'s own (022af): {finding}".
- `faultsOf` returns `{ rule, message }`, not `{ rule }`.
- `mismatch` gains the `faults` branch: decision 6's three conditions, in that order, each with its own reason text.

### Holding back the reader's fault (`tests/sr/sr.ts`, `tests/sr/fixtures.ts`)

- `Sr`'s options gain `hold?: { rule: string; says: string }[]`.
- `judge()` splits the faults it is given: those `hold` matches, with any X0 in the same call, go to `held`; the rest join `faults` as today. `faults.json` holds both. It throws as today on `faults`.
- The `sr` fixture finds the test's line with `lineFor`, over the same lines the ledger fixture reads, and passes a reader line's `expect.faults` as `hold`. After `use()`, if `sr.held` is not empty, it fails the test with decision 7's message.
- If the build finds that a failure thrown in the `sr` fixture's teardown is not in `testInfo.errors` when the ledger fixture reads them, nothing is lost: the test still failed, and every fault that was not held was thrown in the body. The landing notes record which it was.

### The summary (`scripts/ci/report.ts`)

`summary()` reads `ledger-reader` to split the counts and lists (decision 9). Its date for "past its review date" is the report's own start time, passed in, so the function stays pure.

### The release check (`scripts/site/release-check.ts`)

`ledgerCheck(ledger, today)` and `readerWarnings(ledger, today)`, both pure. The shell passes `new Date().toISOString().slice(0, 10)`.

### `030`'s added checks, for its build

1. A cell whose test failed as a reader line says grades *reader fault*, with the line's fields.
2. A check whose cells are reader faults and declared gaps, with no pass, fails.
3. An item with a reader fault and every check passing is in the *pass* state, and its line carries the clause.
4. `release.ts` refuses a report with a reader fault past its `reviewBy`, and a publishing build refuses on it.

## Scope

**In:**

- `tests/ledger.ts`: the types, the annotation, `faultsOf`, the `faults` matcher.
- `tests/fault-ledger.ts`: its header comment only. No line is added.
- `tests/sr/sr.ts` and `tests/sr/fixtures.ts`: holding back a reader line's faults.
- `scripts/ci/report.ts`: the split summary.
- `scripts/site/release-check.ts`: `ledgerCheck` with `today`, `readerWarnings`, the skip line.
- Unit tests: `fault-ledger.test.ts`, `release-check.test.ts`, `headers.test.ts`, `sr-harness.test.ts`, `mutations.test.ts`, and a new `report.test.ts`.
- The record: decision 13's table; `030`'s pointer lines and added checks.

**Out:**

- **Any reader line.** Each comes with its memo and its agreeing review, from run 9's triage on. This specification ledgers nothing.
- **Building `030`'s side.** `030`'s build does it, with decision 11.
- **Probes in every run.** A probe is run once for its memo, and again at review if a pin moved. A probe job in `matrix.yml` would add macOS minutes to every push for a check the Kuiper test already makes: when the culprit fixes the fault, the Kuiper test passes and the run is red.
- **Filing upstream reports.** Q1.
- **A list of reader faults in the changelog** or a site-wide page. The item's page carries them (decision 11). A release-wide list is for `032`'s page standard to weigh.
- **JAWS and Orca.** Still `022` Q6's answer.
- **Flakes and reader timing.** Decision 12.

## Acceptance criteria

Each check is written first and seen failing. The landing notes say how each failed.

1. **The line's shape.** `fault-ledger.test.ts` holds fixture lines: one valid reader line, which passes; and one for each fault of decision 2's table, each refused with its own reason. Among them: a culprit outside the pair; a `reviewBy` 91 days after `checked`; a `reviewBy` before `checked`; evidence of kind `pairing` only; a `memo` or `agreedIn` that does not exist; an X0 in `expect.faults`; an empty `says`; a reader line with a browser project as `where`; an `upstream` that is not `https://`; a reader line with a `change`. *Fails today:* the valid line is refused as "not a small change's number". (unit)
2. **Kuiper lines are untouched.** The 022f lines pass `lineFaults` before and after. A mutation set's lines (`mutationLines`, whose `change` is `mutation-<set>` and which `lineFaults` never reads) still type-check as Kuiper lines, and `mutations.test.ts` passes unchanged but for criterion 5's case. (unit)
3. **The matcher.** `mismatch` with a `faults` expect: the named faults match; an L3 fault whose message lacks every `says` is a mismatch; a fault of an unnamed rule is a mismatch; an X0 alone is a mismatch; a follow-on X0 beside a named fault matches; a crash error beside named faults is a mismatch. *Fails today:* no `faults` branch. (unit)
4. **Holding back.** `sr-harness.test.ts`, with a fake reader: under a reader line, a test whose first window faults as the line says runs its second window, and judges it; a second-window fault of another rule throws at once; with no other fault, the test ends failed with decision 7's message, and `faults.json` holds the held faults. With no line, the first fault throws as today. *Fails today:* `judge()` throws at the first fault, so the second window never runs. (unit)
5. **Every pair, and the witnesses.** `fault-ledger.test.ts` refuses a fixture ledger with reader lines for one test in all four pairs. `mutations.test.ts` refuses a fixture `expected.json` entry for a test and pair that a fixture reader line holds. *Fails today:* neither rule exists. (unit)
6. **The release check.** `release-check.test.ts`: only Kuiper lines, refused; only reader lines inside their dates, passes and prints each with its culprit, `reviewBy` and memo; a reader line whose `reviewBy` is the day before `today`, refused, naming it; one whose `reviewBy` is `today`, allowed; Kuiper and reader lines together, refused, naming only the Kuiper line. `readerWarnings` names a line past its date. `headers.test.ts`: `--before-ci` prints the new skip line and exits 0. *Fails today:* `ledgerCheck` refuses every non-empty ledger. (unit)
7. **The summary.** A new `report.test.ts` runs `summary()` on records holding a Kuiper-ledgered test, a reader-ledgered test inside its date, and one past it: two counts, two lists under decision 9's headings, the date, and the "past its review date" mark. *Fails today:* one "Ledgered" list. (unit)
8. **The annotations.** A unit test drives `ledgerFixture` with a stub `TestInfo` and a reader line: it pushes `ledger` and `ledger-reader` with decision 9's descriptions, and calls `fail()`. *Fails today:* no `ledger-reader`. (unit)
9. **The words.** A search of `tests/`, `scripts/` and `context/handoff.md` finds no sentence that says the tag waits for an empty ledger without naming the readers' exception. *Fails today:* it finds `tests/fault-ledger.ts:6` and `scripts/site/release-check.ts:62` and `:92`. Decision 13's pointer lines are in `022` and `030`; the change review reads them. (search; review)
10. **The gates.** `bun run test:unit`, `bun run check`, `bun run lint` pass. `bun scripts/site/release-check.ts --before-ci` exits 0. A dry speech run (`SR_DRY=1`) passes in `chromium` and `webkit`. (local)
11. **The first run.** The first `matrix` push run that carries this change fails no test that passed in the run before it, other than a flake its summary lists, and its summary shows decision 9's two lists. Its run id is in the landing notes. (CI)
12. **The measure.** The benchmark scorecard is re-run and its movement recorded. Expected: no row moves. Row 3's (h) waits for a run whose reader jobs are green, which this makes reachable. (landing notes)

## Open questions for the owner

Recommended option first.

**Q1. Who files a reader fault upstream?** Filing an issue in NVDA's, Chromium's, Mozilla's, WebKit's or Apple's tracker is a public act in Pluto Systems' name.

1. **The design lead writes a ready-to-file report in the line's memo. You file it, or decide not to. The line stands with or without `upstream`.**
2. A line needs a filed issue before it may stand at a tag. Stronger evidence, but each tag waits on your filing.
3. Agents file reports. This needs an account and a standing permission you have not given.

**Q2. Is a second pair reading the markup correctly enough evidence alone?** The roadmap's row lists it beside source and probes, joined by "or".

1. **No. It supports a line, and a line also needs source, a tracker issue or a probe (decision 3).** Two readers may differ and both be right.
2. Yes, as the row reads. More faults could be ledgered, on weaker proof.

**Q3. Does the status line of a passing page mention a reader's fault?** You chose the line's words in `030` Q4. This adds to them.

1. **Yes: "…; one fault of a screen reader, not of {title}, is listed under Accessibility."** An app team sees it without opening the table. It names no reader.
2. No. The line says "passes every check", and the fault is only in the checks table.
3. A fifth state, "passes, with a reader's fault". Clearer, but a new state on every page that has one.

**Q4. Does constitution §2.5 need words of its own?** It says "every check the accessibility status reports passes for every item". Under decision 11, a check passes with a reader-fault cell, by §4.4's exception.

1. **No. §4.4's exception, as amended on 2026-12-04, governs how §2.5 is read. This specification records the reading.**
2. Yes: amend §2.5 to name the exception too.

## Landing notes

_Empty until it lands._
