/**
 * 022 test 9, decision 19, criterion 20: the release check's two new checks,
 * as pure functions, over `gh` JSON in the shape `gh run list --json` and
 * `gh run view --json jobs` print (fixtures in `tests/fixtures/ci/`). The
 * expected job names come from `scripts/ci/workflow.ts`'s parse of
 * `matrix.yml`, and in one case of a fixture workflow with another shard
 * count, to show the list follows the file.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { matrixCheck, qualify, type GhRun } from "../../scripts/ci/qualify.ts";
import {
  due,
  ledgerCheck,
  readerWarnings,
  type LedgeredEntry,
} from "../../scripts/site/release-check.ts";
import {
  jobNames,
  parseWorkflow,
  readWorkflow,
} from "../../scripts/ci/workflow.ts";
import { LEDGER } from "../fault-ledger.ts";
import { isReader, type LedgerLine, type ReaderLine } from "../ledger.ts";

const HEAD = "0123456789abcdef0123456789abcdef01234567";
const OTHER = "fedcba9876543210fedcba9876543210fedcba98";
const NAMES = jobNames(readWorkflow(".github/workflows/matrix.yml"));
const view = (f: string) =>
  JSON.parse(readFileSync(`tests/fixtures/ci/${f}`, "utf8")).jobs;

const run = (o: Partial<GhRun> = {}): GhRun => ({
  databaseId: 101,
  event: "push",
  headSha: HEAD,
  headBranch: "release/0.13.0",
  status: "completed",
  conclusion: "success",
  displayTitle: "matrix",
  attempt: 1,
  ...o,
});

describe("022 test 9: a run qualifies for HEAD", () => {
  test("no run: refused", () => {
    const q = qualify([], {}, HEAD, NAMES);
    expect(q.run).toBeUndefined();
    expect(q.reasons.join("\n")).toContain("no matrix push run");
  });
  test("a failed run: refused", () => {
    const q = qualify(
      [run({ conclusion: "failure" })],
      { 101: view("gh-run-view-red.json") },
      HEAD,
      NAMES,
    );
    expect(q.run).toBeUndefined();
    expect(q.reasons.join("\n")).toContain("conclusion is failure");
  });
  test("a pull-request run on the same commit: refused", () => {
    const q = qualify(
      [run({ event: "pull_request" })],
      { 101: view("gh-run-view-green.json") },
      HEAD,
      NAMES,
    );
    expect(q.run).toBeUndefined();
    expect(q.reasons.join("\n")).toContain("event is pull_request");
  });
  test("a mutation run whose gate succeeded: refused", () => {
    const q = qualify(
      [
        run({
          displayTitle: "matrix (mutation main)",
          event: "workflow_dispatch",
        }),
      ],
      { 101: view("gh-run-view-mutation.json") },
      HEAD,
      NAMES,
    );
    expect(q.run).toBeUndefined();
    expect(q.reasons.join("\n")).toContain("matrix (mutation main)");
  });
  test("022ag: a probe run whose gate succeeded: refused", () => {
    // Its reader jobs pass and checks, browsers and perf are skipped, the
    // mutation run's shape; its event and title refuse it as well.
    const q = qualify(
      [
        run({
          displayTitle: "matrix (probe 019f)",
          event: "workflow_dispatch",
        }),
      ],
      { 101: view("gh-run-view-mutation.json") },
      HEAD,
      NAMES,
    );
    expect(q.run).toBeUndefined();
    const why = q.reasons.join("\n");
    expect(why).toContain("event is workflow_dispatch, not push");
    expect(why).toContain('displayTitle is "matrix (probe 019f)"');
  });
  test("a run for another commit: refused", () => {
    const q = qualify(
      [run({ headSha: OTHER })],
      { 101: view("gh-run-view-green.json") },
      HEAD,
      NAMES,
    );
    expect(q.run).toBeUndefined();
    expect(q.reasons.join("\n")).toContain("headSha");
  });
  test("a run with a skipped job: refused", () => {
    const q = qualify(
      [run()],
      { 101: view("gh-run-view-skipped.json") },
      HEAD,
      NAMES,
    );
    expect(q.run).toBeUndefined();
    expect(q.reasons.join("\n")).toContain("browsers (chromium, 1) is skipped");
  });
  test("a green run on attempt 2 qualifies, and its attempt is printed", () => {
    const q = qualify(
      [run({ attempt: 2 })],
      { 101: view("gh-run-view-green.json") },
      HEAD,
      NAMES,
    );
    expect(q.run?.databaseId).toBe(101);
    expect(q.reasons.join("\n")).toContain("attempt 2");
  });
  test("a green run qualifies", () => {
    const q = qualify(
      [run()],
      { 101: view("gh-run-view-green.json") },
      HEAD,
      NAMES,
    );
    expect(q.run?.databaseId).toBe(101);
  });
  test("the expected job names follow the workflow file: six shards make another list", () => {
    const text = readFileSync(".github/workflows/matrix.yml", "utf8")
      .replace("shard: [1, 2, 3, 4, 5, 6, 7, 8]", "shard: [1, 2, 3, 4, 5, 6]")
      .replace(
        "--shard=${{ matrix.shard }}/8",
        "--shard=${{ matrix.shard }}/6",
      );
    const six = jobNames(parseWorkflow(text));
    expect(six).toHaveLength(NAMES.length - 6);
    // The eight-shard run's jobs no longer match the file's list.
    const q = qualify(
      [run()],
      { 101: view("gh-run-view-green.json") },
      HEAD,
      six,
    );
    expect(q.run).toBeUndefined();
    expect(q.reasons.join("\n")).toContain("browsers (chromium, 7)");
  });
});

describe("022 test 9: the ledger and gh", () => {
  const line: LedgerLine = {
    file: "axe.spec.ts",
    title: "x",
    where: { project: "webkit-light" },
    expect: { axeRule: "color-contrast" },
    finding: "f",
    change: "022a",
  };
  test("022af: Kuiper lines refuse; an empty ledger passes and needs no ledgered.json", () => {
    const k = ledgerCheck([line], "2026-12-06", null);
    expect(k.ok).toBe(false);
    expect(k.lines.join("\n")).toContain("022a");
    expect(k.lines.join("\n")).toContain(
      "Kuiper's own faults block the tag (022 Q3, as 022af amends it)",
    );
    const empty = ledgerCheck([], "2026-12-06", null);
    expect(empty.ok).toBe(true);
    expect(empty.lines).toEqual(["release-check: the fault ledger is empty."]);
  });
  test("gh missing: refused, and says so", async () => {
    const r = await matrixCheck(HEAD, NAMES, async () => {
      throw Object.assign(new Error("spawn gh ENOENT"), { code: "ENOENT" });
    });
    expect(r.ok).toBe(false);
    expect(r.lines.join("\n")).toContain(
      "gh is not installed or not signed in",
    );
  });
  test("gh signed out: refused, and says so", async () => {
    const r = await matrixCheck(HEAD, NAMES, async () => ({
      code: 1,
      stdout: "",
      stderr: "To get started with GitHub CLI, please run:  gh auth login",
    }));
    expect(r.ok).toBe(false);
    expect(r.lines.join("\n")).toContain(
      "gh is not installed or not signed in",
    );
  });
  test("a green run through gh: passes, printing its id and attempt", async () => {
    const r = await matrixCheck(HEAD, NAMES, async (args) =>
      args[1] === "list"
        ? { code: 0, stdout: JSON.stringify([run({ attempt: 2 })]), stderr: "" }
        : {
            code: 0,
            stdout: JSON.stringify({ jobs: view("gh-run-view-green.json") }),
            stderr: "",
          },
    );
    expect(r.ok).toBe(true);
    expect(r.lines.join("\n")).toContain("101");
    expect(r.lines.join("\n")).toContain("attempt 2");
  });
});

// 022af criterion 6: the release check tells the two kinds apart.
describe("022af criterion 6: reader lines at the tag", () => {
  const TODAY = "2026-12-06";
  const reader = (o: Partial<ReaderLine> = {}): ReaderLine => ({
    kind: "reader",
    file: "error-summary.sr.ts",
    title: "the insertion",
    where: { reader: "voiceover", browser: "chromium" },
    expect: { faults: [{ rule: "L3", says: "Enter a project name" }] },
    finding: "f",
    culprit: "chromium",
    reason: "r",
    versions: {
      reader: "VoiceOver (macOS 26.5)",
      browser: "156.0.1",
      os: "26.5",
    },
    evidence: [{ kind: "source", at: "https://x", on: "2026-12-01" }],
    memo: "context/research/2026-12-06-x.md",
    agreedIn: "context/reviews/x.md",
    since: "2026-12-01",
    checked: "2026-12-01",
    reviewBy: "2027-02-01",
    shown: "Each message is said twice.",
    ...o,
  });
  const entry = (o: Partial<LedgeredEntry> = {}): LedgeredEntry => ({
    kind: "reader",
    file: "error-summary.sr.ts",
    title: "the insertion",
    pair: "voiceover-chromium",
    outcome: "expected",
    passed: 0,
    versions: {
      reader: "VoiceOver (macOS 26.5)",
      browser: "156.0.1",
      os: "26.5",
    },
    ...o,
  });
  const run = (entries: LedgeredEntry[] = [entry()]) => ({
    run: "4242",
    entries,
  });
  const text = (c: { lines: string[] }) => c.lines.join("\n");

  test("only reader lines, not due: passes, printing each with its pair, culprit, review date and memo", () => {
    const c = ledgerCheck([reader()], TODAY, run());
    expect(c.ok).toBe(true);
    expect(text(c)).toContain(
      "1 screen-reader fault is the readers' own, ledgered, and does not block the tag (constitution §4.4; 022af):",
    );
    expect(text(c)).toContain("voiceover-chromium");
    expect(text(c)).toContain("error-summary.sr.ts › the insertion");
    expect(text(c)).toContain("chromium");
    expect(text(c)).toContain("2027-02-01");
    expect(text(c)).toContain("context/research/2026-12-06-x.md");
  });

  test("a reviewBy the day before today: refused, naming it; on today: allowed", () => {
    const past = ledgerCheck(
      [reader({ reviewBy: "2026-12-05" })],
      TODAY,
      run(),
    );
    expect(past.ok).toBe(false);
    expect(text(past)).toContain("past its review date, 2026-12-05");
    expect(text(past)).toContain("error-summary.sr.ts › the insertion");
    expect(ledgerCheck([reader({ reviewBy: TODAY })], TODAY, run()).ok).toBe(
      true,
    );
  });

  test("the culprit's version moved in the run: refused, naming both", () => {
    const c = ledgerCheck(
      [reader()],
      TODAY,
      run([
        entry({
          versions: {
            reader: "VoiceOver (macOS 26.5)",
            browser: "157.0.2",
            os: "26.5",
          },
        }),
      ]),
    );
    expect(c.ok).toBe(false);
    expect(text(c)).toContain("a pin of its culprit moved");
    expect(text(c)).toContain("156.0.1");
    expect(text(c)).toContain("157.0.2");
    // VoiceOver's own pin is its macOS: a browser move does not touch a VoiceOver line.
    const vo = reader({ culprit: "voiceover" });
    expect(
      ledgerCheck(
        [vo],
        TODAY,
        run([entry({ versions: { ...vo.versions, browser: "157" } })]),
      ).ok,
    ).toBe(true);
    expect(
      ledgerCheck(
        [vo],
        TODAY,
        run([entry({ versions: { ...vo.versions, os: "26.6" } })]),
      ).ok,
    ).toBe(false);
  });

  test('"unknown", in the run or the line, is a moved pin', () => {
    const inRun = ledgerCheck(
      [reader()],
      TODAY,
      run([
        entry({
          versions: { reader: "unknown", browser: "unknown", os: "unknown" },
        }),
      ]),
    );
    expect(inRun.ok).toBe(false);
    expect(text(inRun)).toContain("a pin of its culprit moved");
    const inLine = ledgerCheck(
      [
        reader({
          versions: {
            reader: "VoiceOver (macOS 26.5)",
            browser: "unknown",
            os: "26.5",
          },
        }),
      ],
      TODAY,
      run([
        entry({
          versions: {
            reader: "VoiceOver (macOS 26.5)",
            browser: "unknown",
            os: "26.5",
          },
        }),
      ]),
    );
    expect(inLine.ok).toBe(false);
    const none = ledgerCheck(
      [reader()],
      TODAY,
      run([entry({ versions: null })]),
    );
    expect(none.ok).toBe(false);
  });

  test("a reader-lined test with an attempt passed: refused; allowed when the line is intermittent", () => {
    const flaky = run([entry({ outcome: "flaky", passed: 1 })]);
    const c = ledgerCheck([reader()], TODAY, flaky);
    expect(c.ok).toBe(false);
    expect(text(c)).toContain("passed on an attempt");
    expect(ledgerCheck([reader({ intermittent: true })], TODAY, flaky).ok).toBe(
      true,
    );
  });

  test("a reader line and no ledgered.json: refused, naming the owner's remedy", () => {
    const c = ledgerCheck([reader()], TODAY, {
      run: "4242",
      entries: null,
      why: "the artifact has expired",
    });
    expect(c.ok).toBe(false);
    expect(text(c)).toContain("ledgered.json");
    expect(text(c)).toContain(
      "re-run all jobs of run 4242, or push; the owner's",
    );
    expect(text(c)).toContain("the artifact has expired");
    const noRun = ledgerCheck([reader()], TODAY, null);
    expect(noRun.ok).toBe(false);
    expect(text(noRun)).toContain("the owner's");
  });

  test("a reader line with no entry in ledgered.json: refused, no record of its test in the run", () => {
    const c = ledgerCheck(
      [reader()],
      TODAY,
      run([entry({ title: "another" })]),
    );
    expect(c.ok).toBe(false);
    expect(text(c)).toContain("no record of the line's test in run 4242");
  });

  test("Kuiper and reader lines together: refused, naming only the Kuiper line", () => {
    const kuiper: LedgerLine = {
      file: "code.spec.ts",
      title: "E7",
      where: { project: "webkit-light" },
      expect: { error: "x" },
      finding: "f",
      change: "022f",
    };
    const c = ledgerCheck([kuiper, reader()], TODAY, run());
    expect(c.ok).toBe(false);
    expect(text(c)).toContain("022f: code.spec.ts › E7");
    expect(text(c)).not.toContain("error-summary.sr.ts");
  });

  // The change review (2026-12-06), finding 2: the entry must show the
  // test failed as its line says, as a reader line's test.
  test("an entry whose outcome is not expected (or flaky, for an intermittent line): refused", () => {
    for (const outcome of ["skipped", "unexpected"] as const) {
      const c = ledgerCheck([reader()], TODAY, run([entry({ outcome })]));
      expect(c.ok).toBe(false);
      expect(text(c)).toContain(
        `its test did not fail as its line says in run 4242 (${outcome})`,
      );
    }
    // flaky is allowed only for an intermittent line; one passed attempt.
    const flaky = run([entry({ outcome: "flaky", passed: 1 })]);
    expect(ledgerCheck([reader({ intermittent: true })], TODAY, flaky).ok).toBe(
      true,
    );
    expect(text(ledgerCheck([reader()], TODAY, flaky))).toContain(
      "did not fail as its line says in run 4242 (flaky)",
    );
  });

  test("an entry of kind kuiper for a reader line: refused", () => {
    const c = ledgerCheck([reader()], TODAY, run([entry({ kind: "kuiper" })]));
    expect(c.ok).toBe(false);
    expect(text(c)).toContain("is not a reader line's in run 4242");
  });

  // The change review, finding 8: with no ledgered.json, a line past its
  // review date is still named, since that reason needs no run.
  test("no ledgered.json and a line past its review date: the refusal names the date too", () => {
    const c = ledgerCheck([reader({ reviewBy: "2026-12-05" })], TODAY, null);
    expect(c.ok).toBe(false);
    expect(text(c)).toContain("past its review date, 2026-12-05");
    expect(text(c)).toContain("error-summary.sr.ts › the insertion");
    // A line not past its date is not listed beside the missing file.
    expect(text(ledgerCheck([reader()], TODAY, null))).not.toContain(
      "past its review date",
    );
  });

  test("due() returns each reason, or none", () => {
    expect(due(reader(), TODAY, run())).toEqual([]);
    expect(
      due(
        reader({ reviewBy: "2026-12-01" }),
        TODAY,
        run([entry({ outcome: "flaky", passed: 2 })]),
      ),
    ).toHaveLength(3); // past its date, a passed attempt, and flaky without intermittent
  });

  test("readerWarnings() names a line past its review date, and nothing else", () => {
    const w = readerWarnings(
      [reader({ reviewBy: "2026-12-05" }), reader({ title: "fresh" })],
      TODAY,
    );
    expect(w).toHaveLength(1);
    expect(w[0]).toContain("the insertion");
    expect(w[0]).toContain("2026-12-05");
  });
});

/**
 * 022bj: the five reader lines for VoiceOver with Chrome's message double,
 * as they stand in the ledger, against a run's `ledgered.json` in the
 * shape `report.ts` writes (`tests/fixtures/ledger/ledgered-022bj.json`): each
 * test failed as its line says, on every attempt, under the line's own
 * Chromium. A held test that passed on an attempt is refused, and so is
 * a run under another Chromium.
 */
describe("022bj: the VoiceOver-with-Chrome lines at the tag", () => {
  const MEMO =
    "context/research/2026-12-06-voiceover-with-chromes-message-double.md";
  const lines = LEDGER.filter(isReader).filter((l) => l.memo === MEMO);
  const entries = (): LedgeredEntry[] =>
    JSON.parse(
      readFileSync("tests/fixtures/ledger/ledgered-022bj.json", "utf8"),
    );
  const run = (e: LedgeredEntry[]) => ({ run: "4243", entries: e });
  const text = (c: { lines: string[] }) => c.lines.join("\n");
  const today = () => lines[0]?.checked ?? "2026-12-06";

  test("five lines, one per test the run records, each culprit chromium, in VoiceOver with Chromium", () => {
    expect(lines.map((l) => `${l.file} › ${l.title}`).sort()).toEqual(
      entries()
        .filter((e) => e.kind === "reader")
        .map((e) => `${e.file} › ${e.title}`)
        .sort(),
    );
    for (const l of lines) {
      expect(l.culprit).toBe("chromium");
      expect(l.where).toEqual({ reader: "voiceover", browser: "chromium" });
    }
  });

  test("the run shows each test expected, under the line's Chromium: allowed, and each printed", () => {
    const c = ledgerCheck(lines, today(), run(entries()));
    expect(c.ok).toBe(true);
    expect(text(c)).toContain(
      "5 screen-reader faults are the readers' own, ledgered, and do not block the tag",
    );
    for (const l of lines) {
      expect(text(c)).toContain(`voiceover-chromium: ${l.file} › ${l.title}`);
      expect(due(l, today(), run(entries()))).toEqual([]);
    }
    expect(text(c)).toContain(
      `culprit chromium; review by ${lines[0]?.reviewBy}; ${MEMO}`,
    );
  });

  test("a held test that passed on an attempt: refused, naming it, for each line", () => {
    expect(lines).toHaveLength(5);
    for (const l of lines)
      for (const changed of [
        { outcome: "unexpected" as const, passed: 3 },
        { outcome: "flaky" as const, passed: 1 },
      ]) {
        const e = entries().map((x) =>
          x.file === l.file && x.title === l.title ? { ...x, ...changed } : x,
        );
        const c = ledgerCheck(lines, today(), run(e));
        expect(c.ok).toBe(false);
        expect(text(c)).toContain(
          "1 reader line is due for review; a due line blocks the tag",
        );
        expect(text(c)).toContain(`voiceover-chromium: ${l.file} › ${l.title}`);
        expect(text(c)).toContain(
          `passed on an attempt in run 4243 (${changed.passed} of its attempts), and it is not intermittent`,
        );
      }
  });

  test("a run under another Chromium: refused, a pin moved", () => {
    expect(lines).toHaveLength(5);
    const e = entries().map((x) =>
      x.versions
        ? { ...x, versions: { ...x.versions, browser: "157.0.1" } }
        : x,
    );
    const c = ledgerCheck(lines, today(), run(e));
    expect(c.ok).toBe(false);
    expect(text(c)).toContain(
      'a pin of its culprit moved: browser "156.0.8078.4" in the line, "157.0.1" in the run',
    );
  });
});
