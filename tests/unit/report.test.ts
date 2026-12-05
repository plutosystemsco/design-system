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
  records,
  srLogs,
  summary,
} from "../../scripts/ci/report.ts";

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
    const md = summary(records(report(tests())));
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
    expect(r).toEqual({ marks: [], notRead: [] });
  });

  test("the per-configuration table is the same with and without captions", () => {
    const table = (md: string) => md.slice(0, md.indexOf("### Flaky"));
    expect(table(summary(records(report(tests(), false))))).toBe(
      table(summary(records(report(tests(), true)))),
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
