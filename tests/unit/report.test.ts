/**
 * 022bf criteria 1.7 and 1.8: the `report` job's marks of VoiceOver's
 * capture faults (`scripts/ci/report.ts`), from fixture results built from
 * the memo's `captions.txt` and `verdicts.txt`. No verdict changes: the
 * per-configuration table is the same with and without captions.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  captureMarks,
  ledgered,
  mismatches,
  records,
  srLogs,
  summary,
  type Record_,
} from "../../scripts/ci/report.ts";
import type { LedgerLine, ReaderLine } from "../ledger.ts";

type Case = {
  name: string;
  marked: boolean;
  file: string;
  title: string;
  browser: string;
  captions: { windows: unknown[]; notRead: string | null };
  phrases: Record<string, string[]>;
  faults: Record<string, unknown>[];
  mark: { rule: string; atMs: number } | null;
};

const REPLAY = JSON.parse(
  readFileSync("tests/fixtures/sr/captions/replay.json", "utf8"),
) as { cases: Case[] };

const b64 = (o: unknown) =>
  Buffer.from(JSON.stringify(o), "utf8").toString("base64");
const attach = (name: string, o: unknown) => ({
  name,
  contentType: "application/json",
  body: b64(o),
});

type Attempt = {
  status: string;
  faults?: unknown[][];
  phrases?: Record<string, string[]>;
  captions?: unknown;
};

/** A merged report: one spec per test, its attempts as results. */
function report(
  tests: {
    file: string;
    title: string;
    browser: string;
    status: "expected" | "unexpected" | "flaky" | "skipped";
    reader?: string;
    attempts: Attempt[];
  }[],
  withCaptions = true,
): Parameters<typeof records>[0] {
  return {
    suites: tests.map((t) => ({
      title: t.file,
      file: t.file,
      specs: [
        {
          title: t.title,
          file: t.file,
          tags: [`@reader-${t.reader ?? "voiceover"}`],
          tests: [
            {
              projectName: t.browser,
              status: t.status,
              annotations: [{ type: "item", description: "x" }],
              results: t.attempts.map((a, retry) => ({
                status: a.status,
                duration: 60_000,
                retry,
                attachments: [
                  ...(a.phrases
                    ? [
                        attach("phrases.json", {
                          reader: t.reader ?? "voiceover",
                          browser: t.browser,
                          windows: a.phrases,
                        }),
                      ]
                    : []),
                  ...(a.faults ?? []).map((f) => attach("faults.json", f)),
                  ...(withCaptions && a.captions
                    ? [attach("captions.json", a.captions)]
                    : []),
                ],
              })),
            },
          ],
        },
      ],
    })),
  };
}

/** One test of a fixture report. */
type Test = Parameters<typeof report>[0][number];

const replayTests = (): Test[] =>
  REPLAY.cases.map((c) => ({
    file: c.file,
    title: c.title,
    browser: c.browser,
    status: "unexpected",
    attempts: [
      {
        status: "failed",
        faults: [c.faults],
        phrases: c.phrases,
        captions: c.captions,
      },
    ],
  }));

describe("022bf 1.8: the replay, as marks", () => {
  test("exactly the four are marked capture, each with its caption and frame; the four are not", () => {
    const { marks } = captureMarks(records(report(replayTests())));
    const by = new Map(marks.map((m) => [`${m.file} ${m.browser}`, m]));
    expect(REPLAY.cases).toHaveLength(8);
    expect(REPLAY.cases.filter((c) => c.marked)).toHaveLength(4);
    for (const c of REPLAY.cases) {
      const m = by.get(`${c.file} ${c.browser}`);
      if (!c.marked) {
        expect({
          name: c.name,
          marked: m === undefined ? false : m.title === c.title,
        }).toEqual({
          name: c.name,
          marked: false,
        });
        continue;
      }
      expect({ name: c.name, rule: m?.rule, atMs: m?.caption.atMs }).toEqual({
        name: c.name,
        rule: c.mark!.rule,
        atMs: c.mark!.atMs,
      });
      expect(m!.caption.frame).toMatch(/^captions\/after-\d{5}\.png$/);
    }
    expect(marks).toHaveLength(4);
  });
});

describe("022bf 1.7: the summary's marks", () => {
  const p2 = REPLAY.cases.find((c) => c.name === "P2 VO chr r0")!;
  const skip = REPLAY.cases.find((c) => c.name === "the skip link VO chr r0")!;
  const tests = (): Test[] => [
    ...replayTests().filter(
      (t) => t.title === p2.title || t.title === skip.title,
    ),
    // An error-summary attempt whose L3 fault the captions show both ways:
    // a count rule, never marked.
    {
      file: "error-summary.sr.ts",
      title: "the insertion: the title and its messages, each once",
      browser: "chromium",
      status: "unexpected",
      attempts: [
        {
          status: "failed",
          faults: [
            [
              {
                rule: "L3",
                message: '"There is a problem" was read twice in a row',
              },
            ],
          ],
          phrases: { after: ["There is a problem and 1 more item group"] },
          captions: {
            windows: [
              {
                name: "after",
                startMs: 28345,
                endMs: 34900,
                focusNames: ["Create project"],
                leadIn: [],
                opening: {
                  atMs: -200,
                  holdMs: 800,
                  text: "X You are currently on a button.",
                  ink: true,
                  sameAs: null,
                  frame: "captions/after-opening.png",
                },
                captions: [
                  {
                    atMs: 600,
                    holdMs: 270,
                    text: "X There is a problern, and 1 more item, group",
                    ink: true,
                    sameAs: null,
                    frame: "captions/after-00600.png",
                  },
                ],
              },
            ],
            notRead: null,
          },
        },
      ],
    },
    // A composer attempt not read: the shard's deadline. Its first
    // faults.json is "[]", its last holds the fault.
    {
      file: "composer.sr.ts",
      title:
        "Stop from the button moves focus to the textarea, and its name is spoken",
      browser: "chromium",
      status: "unexpected",
      attempts: [
        {
          status: "failed",
          faults: [
            [],
            [
              {
                rule: "F1",
                message: 'the focus target "Message" was not spoken whole',
                text: "Message",
                window: "after",
                dom: [{ fact: "focus", holds: true }],
              },
            ],
          ],
          phrases: { after: ["Stopped"] },
          captions: {
            windows: [],
            notRead: "the shard's deadline (34 minutes)",
          },
        },
      ],
    },
  ];

  test("P2 VO chr r0 is marked capture with its caption and frame; the skip link and the L3 attempt are not; a notRead attempt is listed", () => {
    const md = summary(records(report(tests())), "2026-12-06");
    const at = md.indexOf("### VoiceOver's capture faults (1)");
    expect(at).toBeGreaterThan(md.indexOf("### Ledgered"));
    const section = md.slice(at);
    expect(section).toContain(
      "A presence fault whose text a caption shows as new speech in its window (022bf decision 8), and the log lacks. The verdict stands.",
    );
    expect(section).toContain(
      '- capture: [voiceover-chromium] pagination.sr.ts › P2 the end: Next onto the last page moves focus to Page 12, which is spoken, attempt 1: F1 "Page 12", captioned at 0.67 s ("x Page 12, current page, button, list 6 items"), frame captions/after-00670.png',
    );
    expect(section).toContain(
      "- captions not read: [voiceover-chromium] composer.sr.ts › Stop from the button moves focus to the textarea, and its name is spoken, attempt 1: the shard's deadline (34 minutes)",
    );
    expect(section).not.toContain("app-shell.sr.ts");
    expect(section).not.toContain("error-summary.sr.ts");
  });

  test("captureMarks reads an attempt's last faults.json when the first is []", () => {
    const t = tests();
    const composer = t.at(-1)!;
    composer.attempts[0]!.captions = REPLAY.cases.find(
      (c) => c.name === "composer VO wk r0",
    )!.captions;
    const { marks } = captureMarks(records(report([composer])));
    expect(marks.map((m) => m.rule)).toEqual(["F1"]);
  });

  test("a failed attempt with no captions.json is listed as not read; a passing one is not", () => {
    const { notRead } = captureMarks(
      records(
        report([
          {
            file: "status.sr.ts",
            title: "a test",
            browser: "webkit",
            status: "flaky",
            attempts: [
              { status: "failed", faults: [[]] },
              { status: "passed", faults: [[]] },
            ],
          },
        ]),
      ),
    );
    expect(notRead.map((n) => [n.attempt, n.why])).toEqual([
      [1, "no captions.json: not recorded"],
    ]);
  });

  test("NVDA's attempts are never marked or listed", () => {
    const nvda = tests().map((t) => ({ ...t, reader: "nvda" }));
    const r = captureMarks(records(report(nvda)));
    expect(r).toEqual({ marks: [], notRead: [], resolved: [] });
  });

  test("the per-configuration table is the same with and without captions", () => {
    const table = (md: string) => md.slice(0, md.indexOf("### Flaky"));
    expect(table(summary(records(report(tests(), false)), "2026-12-06"))).toBe(
      table(summary(records(report(tests(), true)), "2026-12-06")),
    );
  });

  test("sr-logs carry the last attempt's captions.json, or null", () => {
    const logs = srLogs(records(report(tests())));
    expect(logs.map((l) => l.captions === null)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    const none = srLogs(records(report(tests(), false)));
    expect(none.map((l) => l.captions)).toEqual([null, null, null, null]);
  });
});

// 022af criterion 7: the summary tells the kinds apart, and ledgered.json.
describe("022af criterion 7: the summary's two lists and ledgered.json", () => {
  const TODAY = "2026-12-06";
  const RUN = {
    reader: "VoiceOver (macOS 26.5)",
    browser: "156.0.1",
    os: "26.5",
  };
  const line = (title: string, o: Partial<ReaderLine> = {}): ReaderLine => ({
    kind: "reader",
    file: "error-summary.sr.ts",
    title,
    where: { reader: "voiceover", browser: "chromium" },
    expect: { faults: [{ rule: "L3", says: "Enter a project name" }] },
    finding: "f",
    culprit: "chromium",
    reason: "r",
    versions: RUN,
    evidence: [{ kind: "source", at: "https://x", on: "2026-12-01" }],
    memo: "context/research/x.md",
    agreedIn: "context/reviews/x.md",
    since: "2026-12-01",
    checked: "2026-12-01",
    reviewBy: "2027-02-01",
    shown: "Each message is said twice.",
    ...o,
  });
  const kuiper: LedgerLine = {
    file: "code.spec.ts",
    title: "E7",
    where: { project: "chromium-light" },
    expect: { error: "toBeLessThanOrEqual" },
    finding: "f",
    change: "022f",
  };
  const LINES: LedgerLine[] = [
    kuiper,
    line("not due"),
    line("past", { reviewBy: "2026-12-05" }),
    line("moved", { versions: { ...RUN, browser: "155.0.0" } }),
    line("flaky"),
  ];
  const rec = (
    title: string,
    o: Partial<Record_> & { passed?: number } = {},
  ): Record_ => {
    const l = LINES.find((x) => x.title === title)! as ReaderLine;
    const results = [
      ...Array.from({ length: o.passed ?? 0 }, (_, retry) => ({
        status: "passed",
        duration: 1,
        retry,
      })),
      { status: "failed", duration: 1, retry: o.passed ?? 0 },
    ];
    return {
      file: "error-summary.sr.ts",
      title,
      project: "chromium",
      reader: "voiceover",
      status: o.passed ? "flaky" : "expected",
      duration: 1,
      results,
      last: results.at(-1),
      annotations: [
        { type: "ledger", description: "chromium's own (022af): f" },
        {
          type: "ledger-reader",
          description: `chromium; review by ${l.reviewBy}`,
        },
        { type: "versions", description: JSON.stringify(RUN) },
      ],
      ...o,
    };
  };
  const RS: Record_[] = [
    {
      file: "code.spec.ts",
      title: "E7",
      project: "chromium-light",
      status: "expected",
      duration: 1,
      results: [{ status: "failed", duration: 1, retry: 0 }],
      annotations: [{ type: "ledger", description: "022f: f" }],
    },
    rec("not due"),
    rec("past"),
    rec("moved"),
    rec("flaky", { passed: 1 }),
  ];

  test("two counts and two lists under decision 9's headings, each mark where it belongs", () => {
    const md = summary(RS, TODAY, LINES);
    expect(md).toContain(
      "| Configuration | Passed | Failed | Flaky | Skipped | Ledgered, Kuiper's | The reader's own | Test time |",
    );
    expect(md).toMatch(/\| chromium-light \| 0 \| 0 \| 0 \| 0 \| 1 \| 0 \|/);
    expect(md).toMatch(
      /\| voiceover-chromium \| 0 \| 0 \| 1 \| 0 \| 0 \| 3 \|/,
    );
    expect(md).toContain("### Kuiper's faults: these block the tag (1)");
    expect(md).toContain(
      "### The readers' own faults: these do not block the tag (4)",
    );
    const item = (t: string) =>
      md
        .split("\n")
        .find((x) => x.includes(`error-summary.sr.ts › ${t}: culprit`))!;
    expect(item("not due")).toContain("culprit chromium");
    expect(item("not due")).toContain("review by 2027-02-01");
    expect(item("not due")).not.toContain("**");
    expect(item("past")).toContain("**past its review date**");
    expect(item("past")).not.toContain("a pin moved");
    expect(item("moved")).toContain("**a pin moved**");
    expect(item("moved")).toContain("155.0.0");
    expect(item("moved")).toContain("156.0.1");
    expect(item("flaky")).toContain(
      "**passed on an attempt; its line must be reviewed**",
    );
    expect(item("flaky")).not.toContain("past its review date");
  });

  test("an intermittent line's flaky outcome is not marked", () => {
    const lines = LINES.map((l) =>
      l.title === "flaky"
        ? { ...(l as ReaderLine), intermittent: true as const }
        : l,
    );
    const md = summary(RS, TODAY, lines);
    const item = md.split("\n").find((x) => x.includes("› flaky: culprit"))!;
    expect(item).not.toContain("passed on an attempt");
  });

  test("ledgered(): one entry per ledgered test, with its kind, outcome, passed attempts and versions", () => {
    const got = ledgered(RS);
    expect(got).toHaveLength(5);
    expect(got[0]).toEqual({
      kind: "kuiper",
      file: "code.spec.ts",
      title: "E7",
      pair: "chromium-light",
      outcome: "expected",
      passed: 0,
      versions: null,
    });
    expect(got.find((e) => e.title === "flaky")).toEqual({
      kind: "reader",
      file: "error-summary.sr.ts",
      title: "flaky",
      pair: "voiceover-chromium",
      outcome: "flaky",
      passed: 1,
      versions: RUN,
    });
  });
});

/**
 * 022br: a `ledger-mismatch` in any attempt is red. Playwright keeps only
 * the last attempt's expected status and test-level annotations, so a
 * mismatch on attempt 1 followed by a retry that fails as the line says
 * reads "expected" at the test. Here the report has the shape Playwright
 * 1.64.1's JSON reporter writes, each result with its own annotations, as
 * the real run of `022br`'s check wrote it (attempt 1 lost a message,
 * attempt 2 doubled cleanly, `--retries=2`).
 */
describe("022br: a mismatch in any attempt is red", () => {
  const TITLE = "the insertion";
  const MISMATCH = {
    type: "ledger-mismatch",
    description:
      'a ledgered test failed for a reason the ledger does not name (chromium\'s own, 022af): the reader line does not hold a fault: L1 ("Choose who can see the project" was not spoken whole)',
  };
  const LEDGERED = [
    { type: "ledger", description: "chromium's own (022af): f" },
    { type: "ledger-reader", description: "chromium; review by 2027-03-06" },
    {
      type: "versions",
      description: JSON.stringify({
        reader: "VoiceOver (macOS 26.7.2)",
        browser: "156.0.8078.4",
        os: "26.7.2",
      }),
    },
  ];
  const report = (first: { type: string; description?: string }[]) => ({
    suites: [
      {
        title: "error-summary.sr.ts",
        file: "error-summary.sr.ts",
        specs: [
          {
            title: TITLE,
            file: "error-summary.sr.ts",
            tags: ["@reader-voiceover"],
            tests: [
              {
                projectName: "chromium",
                status: "expected" as const,
                annotations: LEDGERED,
                results: [
                  {
                    status: "failed",
                    duration: 1,
                    retry: 0,
                    annotations: [...LEDGERED, ...first],
                  },
                  {
                    status: "failed",
                    duration: 1,
                    retry: 1,
                    annotations: LEDGERED,
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  });

  test("a mismatch on attempt 1, then a held retry: unexpected, named, and not 'failed as its line says'", () => {
    const rs = records(report([MISMATCH]));
    expect(ledgered(rs)[0]!.outcome).toBe("unexpected");
    expect(mismatches(rs)).toEqual([
      `[voiceover-chromium] error-summary.sr.ts › ${TITLE}: ${MISMATCH.description}`,
    ]);
    const md = summary(rs, "2026-12-06");
    expect(md).toMatch(
      /\| voiceover-chromium \| 0 \| 1 \| 0 \| 0 \| 0 \| 0 \|/,
    );
    expect(md).toContain(
      `- **did not fail as its line says**: [voiceover-chromium] error-summary.sr.ts › ${TITLE}`,
    );
  });

  test("no mismatch in any attempt: expected, as before", () => {
    const rs = records(report([]));
    expect(ledgered(rs)[0]!.outcome).toBe("expected");
    expect(mismatches(rs)).toEqual([]);
    expect(summary(rs, "2026-12-06")).toMatch(
      /\| voiceover-chromium \| 0 \| 0 \| 0 \| 0 \| 0 \| 1 \|/,
    );
  });
});

/**
 * 022bf criterion 2.7: the report reads faults through `standing()`. A
 * resolved fault is a record: `srLogs`'s rule list leaves it out and keeps
 * it apart, and the summary lists it as "resolved: capture", with its
 * frames, and does not mark it again.
 */
describe("022bf 2.7: resolved faults in the report", () => {
  const p2 = REPLAY.cases.find((c) => c.name === "P2 VO chr r0")!;
  const RESOLVED = {
    by: "captions",
    caption: {
      atMs: 670,
      text: "x Page 12, current page, button, list 6 items",
      frame: "captions/after-00670.png",
    },
    opening: {
      text: "* You are currently on a main, inside of web content.",
      frame: "captions/after-opening.png",
    },
  };
  const f1 = {
    ...p2.faults[0]!,
    call: 1,
    pending: "captions",
    resolved: RESOLVED,
  };
  const L3 = { rule: "L3", message: '"Page 12" was read twice', call: 1 };
  const tests = (faults: unknown[], status = "passed"): Test[] => [
    {
      file: p2.file,
      title: p2.title,
      browser: p2.browser,
      status: status === "passed" ? "expected" : "unexpected",
      attempts: [
        {
          status,
          faults: [faults],
          phrases: p2.phrases,
          captions: p2.captions,
        },
      ],
    },
  ];

  test("srLogs: a resolved F1 beside a standing L3 counts as L3 alone; the resolved one is kept apart", () => {
    const [log] = srLogs(records(report(tests([f1, L3], "failed"))));
    expect(log!.faults.map((f) => f.rule)).toEqual(["L3"]);
    expect(log!.resolved.map((f) => f.rule)).toEqual(["F1"]);
    const [clean] = srLogs(records(report(tests([f1]))));
    expect(clean!.faults).toEqual([]);
  });

  test('the summary lists a resolved fault as "resolved: capture", with its caption, frame and opening, and marks it no more', () => {
    const rs = records(report(tests([f1])));
    const md = summary(rs, "2026-12-06");
    expect(md).toContain(
      `- resolved: capture: [voiceover-chromium] ${p2.file} › ${p2.title}, attempt 1: F1 "Page 12", captioned at 0.67 s ("x Page 12, current page, button, list 6 items"), frame captions/after-00670.png; opening "* You are currently on a main, inside of web content.", frame captions/after-opening.png`,
    );
    expect(md).toContain("### VoiceOver's capture faults (1)");
    const { marks, resolved } = captureMarks(rs);
    expect(marks).toEqual([]);
    expect(resolved).toHaveLength(1);
    // On a failed attempt too, a resolved fault is listed, not marked.
    const failed = captureMarks(records(report(tests([f1, L3], "failed"))));
    expect(failed.marks).toEqual([]);
    expect(failed.resolved).toHaveLength(1);
  });
});
