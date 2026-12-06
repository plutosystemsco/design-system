/**
 * 022af criteria 3 and 8: the reader line's matcher (`mismatch`'s `faults`
 * branch, through `heldBy`), the last `faults.json` its readers take, and
 * the ledger fixture's annotations for a reader line, with a stub
 * `TestInfo`.
 */
import { describe, expect, test } from "bun:test";
import type { TestInfo } from "@playwright/test";
import {
  ANNOTATION_LEDGER,
  ANNOTATION_READER,
  faultsOf,
  HELD_AT_END,
  heldBy,
  ledgerFixture,
  mismatch,
  type LedgerFault,
  type ReaderLine,
} from "../ledger.ts";
import { records, srLogs } from "../../scripts/ci/report.ts";
import { B1, O3, O3s, U1 } from "../sr/rules.ts";

const TITLE = "There is a problem";
const MSG = "Enter a project name";

const LINE: ReaderLine = {
  kind: "reader",
  file: "error-summary.sr.ts",
  title: "the insertion",
  where: { reader: "nvda", browser: "firefox" },
  expect: {
    faults: [
      { rule: "L1", says: TITLE },
      { rule: "L3", says: MSG },
    ],
  },
  finding: "NVDA drops the title and reads each message twice",
  culprit: "nvda",
  reason: "NVDA's alert speech gathers the text twice.",
  versions: { reader: "2026.3", browser: "150.0", os: "10.0.26100" },
  evidence: [{ kind: "source", at: "https://example.org", on: "2026-12-01" }],
  memo: "context/research/x.md",
  agreedIn: "context/reviews/x.md",
  since: "2026-12-01",
  checked: "2026-12-01",
  reviewBy: "2027-02-01",
  shown: "The title is not said.",
};

type F = {
  rule: string;
  message: string;
  text?: string | string[];
  after?: string;
  call?: number;
  held?: true;
};
const L1: F = {
  rule: "L1",
  message: `"${TITLE}" was not spoken whole`,
  text: TITLE,
  call: 1,
  held: true,
};
const L3: F = {
  rule: "L3",
  message: `"${MSG}" was read twice within phrase 1`,
  text: MSG,
  call: 1,
  held: true,
};
const HELD = [{ message: HELD_AT_END }];

describe("022af criterion 3: the reader line's matcher", () => {
  test("the named faults, held, match", () => {
    expect(mismatch(LINE, HELD, [L1, L3])).toBeNull();
  });

  test("an L3 fault on an unnamed text is a mismatch", () => {
    const other: F = {
      ...L3,
      message: `"Choose who can see the project" was read twice within phrase 1`,
      text: "Choose who can see the project",
    };
    expect(mismatch(LINE, HELD, [L1, L3, other])).toContain("does not hold");
    expect(
      mismatch(LINE, HELD, [L1, L3, { ...other, held: undefined }]),
    ).not.toBeNull();
  });

  test('a says of "was read twice" matches no L3 fault', () => {
    const generic: ReaderLine = {
      ...LINE,
      expect: { faults: [{ rule: "L3", says: "was read twice" }] },
    };
    expect(heldBy(generic, L3, [L3])).toBe(false);
    expect(mismatch(generic, HELD, [L3])).not.toBeNull();
  });

  test("a fault of an unnamed rule is a mismatch", () => {
    const l2: F = {
      rule: "L2",
      message: `"${MSG}" was spoken before the action`,
      text: MSG,
      call: 1,
      held: true,
    };
    expect(mismatch(LINE, HELD, [L1, L3, l2])).toContain("L2");
  });

  test("an X0 with no after, beside held faults, is a mismatch", () => {
    const x0: F = {
      rule: "X0",
      message: "L1: the after window is empty",
      text: TITLE,
      call: 1,
      held: true,
    };
    expect(mismatch(LINE, HELD, [L1, L3, x0])).toContain("X0");
  });

  const follow: F = {
    rule: "X0",
    message: "L3: L1 does not hold",
    after: "L1",
    text: TITLE,
    call: 1,
    held: true,
  };
  test("a follow-on X0 after a held L1 for its text, in the same call, matches", () => {
    expect(mismatch(LINE, HELD, [L1, L3, follow])).toBeNull();
  });

  test("the same X0 with its held L1 in another call is a mismatch", () => {
    expect(
      mismatch(LINE, HELD, [L1, L3, { ...follow, call: 2 }]),
    ).not.toBeNull();
  });

  test("a follow-on X0 whose text is a list matches an L1 sharing one form, and not one sharing none", () => {
    const listed = { ...follow, text: ["there is a problem.", "Problem"] };
    expect(mismatch(LINE, HELD, [L1, L3, listed])).toBeNull();
    const none = { ...follow, text: ["Problem", "Errors"] };
    expect(mismatch(LINE, HELD, [L1, L3, none])).not.toBeNull();
  });

  test("a crash error beside held faults is a mismatch", () => {
    expect(
      mismatch(LINE, [...HELD, { message: "TimeoutError: page.goto" }], [L1]),
    ).toContain("TimeoutError");
    expect(
      mismatch(LINE, [{ message: "rule faults (phrases: {})" }], [L1, L3]),
    ).not.toBeNull();
  });

  test("held faults that are all X0s, or none at all: a mismatch", () => {
    expect(mismatch(LINE, HELD, [])).not.toBeNull();
  });

  test("two faults.json attachments: the first all held, the last adding an unheld L1: a mismatch; faultsOf and report's attachment() read the last", () => {
    const unheld: F = {
      rule: "L1",
      message: `"${MSG}" was not spoken whole`,
      text: MSG,
      call: 2,
    };
    const first = [L1, L3];
    const last = [L1, L3, unheld];
    const attach = (o: unknown) => ({
      name: "faults.json",
      contentType: "application/json",
      body: Buffer.from(JSON.stringify(o)),
    });
    const info = {
      attachments: [attach(first), attach(last)],
    } as unknown as TestInfo;
    expect(faultsOf(info)).toEqual(last);
    expect(mismatch(LINE, HELD, faultsOf(info))).not.toBeNull();
    expect(mismatch(LINE, HELD, first)).toBeNull();

    const b64 = (o: unknown) =>
      Buffer.from(JSON.stringify(o)).toString("base64");
    const rs = records({
      suites: [
        {
          title: "error-summary.sr.ts",
          file: "error-summary.sr.ts",
          specs: [
            {
              title: "the insertion",
              file: "error-summary.sr.ts",
              tags: ["@reader-nvda"],
              tests: [
                {
                  projectName: "firefox",
                  status: "unexpected",
                  results: [
                    {
                      status: "failed",
                      duration: 1,
                      retry: 0,
                      attachments: [
                        { name: "faults.json", body: b64(first) },
                        { name: "faults.json", body: b64(last) },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });
    expect(srLogs(rs)[0]!.faults).toEqual(last);
  });
});

describe("022af criterion 8: the ledger fixture's annotations for a reader line", () => {
  test("it pushes ledger and ledger-reader with decision 9's words, and marks the test to fail", async () => {
    let failed = 0;
    const info = {
      project: { testDir: "/r/tests/sr", name: "firefox" },
      file: "/r/tests/sr/error-summary.sr.ts",
      titlePath: ["error-summary.sr.ts", "the insertion"],
      annotations: [] as { type: string; description?: string }[],
      errors: [] as { message?: string }[],
      attachments: [],
      fail: () => {
        failed++;
      },
    };
    const [run] = ledgerFixture(
      () => ({ reader: "nvda", browser: "firefox" }),
      [LINE],
    );
    await run({}, async () => undefined, info as unknown as TestInfo);
    expect(failed).toBe(1);
    expect(info.annotations).toEqual([
      {
        type: ANNOTATION_LEDGER,
        description:
          "nvda's own (022af): NVDA drops the title and reads each message twice",
      },
      { type: ANNOTATION_READER, description: "nvda; review by 2027-02-01" },
    ]);
  });
});

// The change review (2026-12-06), finding 1: a fault about focus is never
// held, and a held fault's own text must be the entry's `says`.
describe("022af criterion 3, the review's finding 1: focus faults and a fault's own text", () => {
  const NAME = "Actions";
  const line = (rule: string, says: string): ReaderLine => ({
    ...LINE,
    expect: { faults: [{ rule, says }] },
  });
  const call = (fs: LedgerFault[]) =>
    fs.map((f) => ({ ...f, call: 1, held: true as const }));

  test("O3: under an O3 line, the speech fault is held and the focus fault is not", () => {
    const [speech, focus] = O3(["Something else"], NAME, false);
    expect(speech!.message).toContain("was not spoken after Escape");
    expect(focus!.message).toContain("focus is not on the trigger");
    const l = line("O3", NAME);
    expect(heldBy(l, speech!, [speech!, focus!])).toBe(true);
    expect(heldBy(l, focus!, [speech!, focus!])).toBe(false);
    expect(mismatch(l, HELD, call([speech!]))).toBeNull();
    expect(mismatch(l, HELD, call([speech!, focus!]))).toContain(
      "focus is not on the trigger",
    );
  });

  test("O3s: the same for the parent item", () => {
    const [speech, focus] = O3s(["Something else"], NAME, false);
    const l = line("O3s", NAME);
    expect(heldBy(l, speech!, [speech!, focus!])).toBe(true);
    expect(heldBy(l, focus!, [speech!, focus!])).toBe(false);
  });

  test("a message that quotes a second text does not match on it: U1's heard phrase, B1's then", () => {
    // U1 says the phrase and quotes the whole heard phrase: "x" was spoken: "…"
    const [u] = U1(["Saved"], "Saved");
    expect(heldBy(line("U1", "Saved"), u!, [u!])).toBe(true);
    const [u2] = U1(["Draft Saved now"], "Saved");
    expect(u2!.message).toContain('"Draft Saved now"');
    expect(heldBy(line("U1", "Draft Saved now"), u2!, [u2!])).toBe(false);
    // B1's text is `first`; its message also quotes `then`.
    const [b] = B1(["Next Route"], "Route", "Next");
    expect(b!.message).toContain('"Next"');
    expect(heldBy(line("B1", "Next"), b!, [b!])).toBe(false);
    expect(heldBy(line("B1", "Route"), b!, [b!])).toBe(true);
  });
});

// The change review, finding 4: decision 6's first condition, the `held`
// mark, has its own case.
describe("022af criterion 3, the review's finding 4: Sr's held mark is required", () => {
  test("the named faults, which heldBy would hold, without held: a mismatch", () => {
    const bare = [L1, L3].map(({ held: _, ...f }) => f);
    expect(heldBy(LINE, bare[0]!, bare)).toBe(true);
    expect(mismatch(LINE, HELD, bare)).toContain("does not hold");
  });
});

/**
 * 022bf criterion 2.7: the ledger reads faults through `standing()`. A
 * fault the captions resolved is a record, not a fault: beside the line's
 * held faults it is no mismatch, and `faultsOf` leaves it out. A pending
 * fault the captions did not resolve still stands, and is a mismatch.
 */
describe("022bf 2.7: the ledger's matcher reads through standing()", () => {
  const F1 = {
    rule: "F1",
    message: `the focus target "Error summary" was not spoken whole`,
    text: "Error summary",
    call: 1,
    pending: "captions",
  };
  const RESOLVED = {
    by: "captions",
    caption: { atMs: 400, text: "main Error summary", frame: "f.png" },
    opening: { text: "You are on a button", frame: "o.png" },
  };

  test("a resolved F1 beside the line's held L3 counts as L3 alone: no mismatch", () => {
    const resolved = { ...F1, resolved: RESOLVED };
    expect(mismatch(LINE, HELD, [L1, L3, resolved])).toBeNull();
  });

  test("an unresolved pending F1, and its failure, are a mismatch", () => {
    const unresolved = { ...F1, unresolved: "no opening caption" };
    expect(mismatch(LINE, HELD, [L1, L3, unresolved])).toContain(
      "does not hold a fault: F1",
    );
  });

  test("a Kuiper fault line counts a resolved F1 beside its L1 as nothing", () => {
    const kuiper = {
      file: "x.sr.ts",
      title: "t",
      where: { reader: "voiceover" as const, browser: "webkit" },
      expect: { fault: "L1" },
      finding: "f",
      change: "022x",
    };
    const l1 = { rule: "L1", message: "m" };
    expect(
      mismatch(kuiper, [{ message: "e" }], [l1, { ...F1, resolved: RESOLVED }]),
    ).toBeNull();
    expect(mismatch(kuiper, [{ message: "e" }], [l1, F1])).toContain("F1");
  });

  test("faultsOf() leaves a resolved fault out of the last faults.json", () => {
    const body = JSON.stringify([L3, { ...F1, resolved: RESOLVED }]);
    const info = {
      attachments: [{ name: "faults.json", body: Buffer.from(body) }],
    } as unknown as TestInfo;
    expect(faultsOf(info).map((f) => f.rule)).toEqual(["L3"]);
  });
});
