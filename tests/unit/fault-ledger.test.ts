/**
 * 022 test 7, decision 16: each Kuiper line of the fault ledger names a
 * small-change specification under `context/specifications/`, a test that
 * exists, exactly one `where`, and a non-empty `expect`. 022af decision 2:
 * a reader line has no `change`; its own fields are checked instead, with
 * its `memo` and `agreedIn` read from `context/` (or, for the fixture lines
 * here, from `tests/fixtures/ledger/` in its place). Decision 8: no test
 * has a reader line in every pair.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { LEDGER } from "../fault-ledger.ts";
import {
  isReader,
  mismatch,
  receivedEntries,
  strong,
  type KuiperLine,
  type LedgerLine,
  type ReaderLine,
} from "../ledger.ts";
import { mutationLines, PAIRS as PAIR_LIST } from "../sr/mutations/derive.ts";
import type { Expected } from "../sr/mutations/derive.ts";

describe("the ledger's matcher (the review's finding 3)", () => {
  const line = (expect: KuiperLine["expect"]): LedgerLine => ({
    file: "x.spec.ts",
    title: "t",
    where: { project: "firefox-light" },
    expect,
    finding: "f",
    change: "022b",
  });
  // The diff Playwright prints for a failed toEqual of a string list.
  const diff = (...received: string[]) =>
    [
      "expect(received).toEqual(expected) // deep equality",
      "",
      "- Expected  - 1",
      `+ Received  + ${received.length + 2}`,
      "",
      "- Array []",
      "+ Array [",
      ...received.map((r) => `+   ${JSON.stringify(r)},`),
      "+ ]",
    ].join("\n");

  test("a list holding only the named failure matches", () => {
    const l = line({ error: "/components/button/: color-contrast" });
    expect(
      receivedEntries(diff("/components/button/: color-contrast")),
    ).toEqual(["/components/button/: color-contrast"]);
    expect(
      mismatch(l, [{ message: diff("/components/button/: color-contrast") }]),
    ).toBeNull();
  });

  test("a list holding the named failure and a new one does not", () => {
    const l = line({ error: "/components/button/: color-contrast" });
    const why = mismatch(l, [
      {
        message: diff(
          "/components/button/: color-contrast",
          "/components/button/: link-name",
        ),
      },
    ]);
    expect(why).toContain("link-name");
  });

  test("a fault line accepts X0 beside its fault, and not alone", () => {
    const l = line({ fault: "L1" });
    const f = (rule: string) => ({ rule, message: "m" });
    expect(mismatch(l, [{ message: "e" }], [f("L1"), f("X0")])).toBeNull();
    expect(mismatch(l, [{ message: "e" }], [f("X0")])).toContain("no L1");
    expect(mismatch(l, [{ message: "e" }], [f("L1"), f("O2")])).toContain("O2");
  });
});

const SPECS = "context/specifications";
const BROWSER_PROJECTS = [
  "chromium-light",
  "chromium-dark",
  "firefox-light",
  "firefox-dark",
  "webkit-light",
  "webkit-dark",
  "perf",
];
/** 022 decision 10: the four reader and browser pairs. */
const PAIRS: Record<string, string[]> = {
  voiceover: ["webkit", "chromium"],
  nvda: ["chromium", "firefox"],
};
/** The rule ids a reader line may name: every one but X0 (`tests/sr/rules.ts`). */
const RULES = [
  "L1",
  "L2",
  "L3",
  "L4",
  "F1",
  "O1",
  "O2",
  "O3",
  "O3s",
  "T1",
  "T2",
  "C1",
  "C2",
  "U1",
  "B1",
];
const CULPRITS = ["voiceover", "nvda", "chromium", "firefox", "webkit"];
const DAY = 86_400_000;

/** The small-change specification a ledger line names, or why it does not. */
function changeFault(change: string): string | null {
  if (!/^\d{3}[a-z]+$/.test(change))
    return `change ${JSON.stringify(change)} is not a small change's number, such as 022a`;
  const file = readdirSync(SPECS).find((f) => f.startsWith(`${change}-`));
  if (!file) return `no specification ${change}-*.md under ${SPECS}`;
  const text = readFileSync(path.join(SPECS, file), "utf8");
  if (!/^- \*\*Kind:\*\* small change\b/im.test(text))
    return `${file} is not of kind "small change"`;
  return null;
}

/** A date written YYYY-MM-DD that is a real day, as a time; else null. */
function day(s: unknown): number | null {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s
    ? null
    : t;
}

/**
 * Where a line's `memo` and `agreedIn` are read: `context/` itself, or, for
 * the fixture lines, `tests/fixtures/ledger/` in its place (criterion 1).
 */
export type Files = { context: string };
const REAL: Files = { context: "context" };
const under = (files: Files, p: string): string | null =>
  p.startsWith("context/")
    ? path.join(files.context, p.slice("context/".length))
    : null;

/** A test file's text, or "" if there is none. */
const sourceOf = (file: string): string => {
  try {
    return readFileSync(path.join("tests/sr", file), "utf8");
  } catch {
    return "";
  }
};

/** 022af decision 2: a reader line's own fields. */
function readerFaults(line: ReaderLine, files: Files): string[] {
  const faults: string[] = [];
  const at = `${line.file} › ${line.title}`;
  const where = line.where as Record<string, unknown>;
  if ("project" in where)
    faults.push(
      `${at}: a reader line's where is a pair, never a browser project`,
    );
  if ("change" in line)
    faults.push(
      `${at}: a reader line has no change; no small change of Kuiper's fixes it`,
    );
  // expect: { faults: [{ rule, says }, …] }, each says a literal in the test.
  const ex = (line.expect ?? {}) as Record<string, unknown>;
  const list = ex.faults as { rule?: unknown; says?: unknown }[] | undefined;
  const source = sourceOf(line.file);
  if (
    Object.keys(ex).join() !== "faults" ||
    !Array.isArray(list) ||
    !list.length
  )
    faults.push(
      `${at}: a reader line's expect is { faults: [{ rule, says }, …] }, at least one`,
    );
  else
    for (const f of list) {
      if (f.rule === "X0")
        faults.push(
          `${at}: an X0 in expect.faults; a reader line names rule faults, never an X0`,
        );
      else if (!RULES.includes(f.rule as string))
        faults.push(`${at}: ${JSON.stringify(f.rule)} is not a rule id`);
      if (typeof f.says !== "string" || !f.says.trim())
        faults.push(`${at}: an empty says`);
      else if (!['"', "'", "`"].some((q) => source.includes(q + f.says + q)))
        faults.push(
          `${at}: says ${JSON.stringify(f.says)} is not a string literal in tests/sr/${line.file}`,
        );
    }
  // culprit: the line's own reader or browser.
  if (!CULPRITS.includes(line.culprit))
    faults.push(
      `${at}: culprit ${JSON.stringify(line.culprit)} is not a reader or a browser`,
    );
  else if (
    !("reader" in where) ||
    ![where.reader, where.browser].includes(line.culprit)
  )
    faults.push(
      `${at}: culprit ${line.culprit} is not the line's own reader or browser`,
    );
  if (!line.reason?.trim()) faults.push(`${at}: no reason`);
  const v = (line.versions ?? {}) as Partial<ReaderLine["versions"]>;
  for (const k of ["reader", "browser", "os"] as const)
    if (typeof v[k] !== "string" || !v[k]!.trim())
      faults.push(`${at}: versions.${k} is empty`);
  // evidence: dates valid, and at least one strong entry (decision 3).
  const memo = under(files, line.memo ?? "");
  const frameExists = (frame: string) =>
    !!memo && existsSync(path.join(memo.replace(/\.md$/, ""), frame));
  for (const e of line.evidence ?? [])
    if (day(e.on) === null)
      faults.push(`${at}: evidence's on ${JSON.stringify(e.on)} is not a date`);
  if (!(line.evidence ?? []).some((e) => strong(e, line, frameExists)))
    faults.push(
      `${at}: no strong evidence (source; tracker with confirmed; probe with a channel)`,
    );
  // memo: under context/research/, and it names the line's file.
  if (!line.memo?.startsWith("context/research/") || !memo || !existsSync(memo))
    faults.push(
      `${at}: memo ${line.memo} does not exist under context/research/`,
    );
  else if (!readFileSync(memo, "utf8").includes(line.file))
    faults.push(`${at}: memo ${line.memo} does not name ${line.file}`);
  // agreedIn: under context/reviews/; names the file, the title and the
  // pair; dated on or after checked.
  const agreed = under(files, line.agreedIn ?? "");
  const pair =
    "reader" in where ? `${String(where.reader)}-${String(where.browser)}` : "";
  if (
    !line.agreedIn?.startsWith("context/reviews/") ||
    !agreed ||
    !existsSync(agreed)
  )
    faults.push(
      `${at}: agreedIn ${line.agreedIn} does not exist under context/reviews/`,
    );
  else {
    const text = readFileSync(agreed, "utf8");
    for (const [what, s] of [
      ["file", line.file],
      ["title", line.title],
      ["pair", pair],
    ] as const)
      if (!s || !text.includes(s))
        faults.push(
          `${at}: agreedIn ${line.agreedIn} does not name the line's ${what}`,
        );
    const date = day(/\*\*Date:\*\*\s*(\d{4}-\d{2}-\d{2})/.exec(text)?.[1]);
    const checked = day(line.checked);
    if (date === null || (checked !== null && date < checked))
      faults.push(
        `${at}: agreedIn ${line.agreedIn} is not dated on or after checked`,
      );
  }
  if (line.upstream !== undefined && !/^https:\/\/\S+$/.test(line.upstream))
    faults.push(`${at}: upstream is not an https:// URL`);
  const since = day(line.since);
  const checked = day(line.checked);
  const reviewBy = day(line.reviewBy);
  if (since === null) faults.push(`${at}: since is not a date`);
  if (checked === null) faults.push(`${at}: checked is not a date`);
  if (reviewBy === null) faults.push(`${at}: reviewBy is not a date`);
  if (since !== null && checked !== null && since > checked)
    faults.push(`${at}: since is after checked`);
  if (checked !== null && reviewBy !== null) {
    if (reviewBy <= checked)
      faults.push(`${at}: reviewBy is not after checked`);
    else if (reviewBy > checked + 90 * DAY)
      faults.push(`${at}: reviewBy is more than 90 days after checked`);
  }
  const shown = line.shown?.trim() ?? "";
  if (!shown) faults.push(`${at}: no shown`);
  else if ((shown.match(/[.!?]/g) ?? []).length !== 1 || !/[.!?]$/.test(shown))
    faults.push(
      `${at}: shown is not one sentence (one terminal mark, at the end)`,
    );
  return faults;
}

/** The shape faults of one line, all but whether its test exists. */
export function lineFaults(line: LedgerLine, files: Files = REAL): string[] {
  const faults: string[] = [];
  const at = `${line.file} › ${line.title}`;
  const where = line.where as Record<string, unknown>;
  const keys = Object.keys(where).sort().join(",");
  if (keys === "project") {
    if (!BROWSER_PROJECTS.includes(where.project as string))
      faults.push(`${at}: ${where.project} is not a browser project`);
  } else if (keys === "browser,reader") {
    const ok = PAIRS[where.reader as string]?.includes(where.browser as string);
    if (!ok)
      faults.push(
        `${at}: ${where.reader} with ${where.browser} is not a pair the matrix runs`,
      );
  } else
    faults.push(
      `${at}: where must name exactly one project, or one reader and browser pair`,
    );
  if (!line.finding?.trim()) faults.push(`${at}: no finding`);
  const dir = line.file.endsWith(".sr.ts") ? "tests/sr" : "tests/e2e";
  if (!existsSync(path.join(dir, line.file)))
    faults.push(`${at}: no file ${dir}/${line.file}`);
  if (isReader(line)) return [...faults, ...readerFaults(line, files)];
  const kind = (line as { kind?: unknown }).kind;
  if (kind !== undefined && kind !== "kuiper")
    faults.push(
      `${at}: kind is "reader" or "kuiper", not ${JSON.stringify(kind)}`,
    );
  const ex = Object.entries(line.expect as Record<string, unknown>);
  if (ex.length !== 1 || !["error", "axeRule", "fault"].includes(ex[0]![0]))
    faults.push(`${at}: expect must be exactly one of error, axeRule or fault`);
  else if (typeof ex[0]![1] !== "string" || !(ex[0]![1] as string).trim())
    faults.push(`${at}: expect is empty`);
  const c = changeFault(line.change);
  if (c) faults.push(`${at}: ${c}`);
  return faults;
}

/**
 * 022af decision 8: no test has a reader line in every pair that runs it.
 * Every speech test runs in all four pairs.
 */
export function everyPairFaults(lines: LedgerLine[]): string[] {
  const all = Object.entries(PAIRS).flatMap(([r, bs]) =>
    bs.map((b) => `${r}-${b}`),
  );
  const by = new Map<string, Set<string>>();
  for (const l of lines.filter(isReader)) {
    const k = `${l.file} › ${l.title}`;
    by.set(
      k,
      (by.get(k) ?? new Set()).add(`${l.where.reader}-${l.where.browser}`),
    );
  }
  return [...by]
    .filter(([, pairs]) => all.every((p) => pairs.has(p)))
    .map(
      ([k]) =>
        `${k}: a reader line in every pair that runs it; at least one pair must read it (022af decision 8)`,
    );
}

/** Every test title path the listing holds, as `file › describe › title`. */
function listed(config: string, project: string): Set<string> {
  const r = Bun.spawnSync(
    [
      "bun",
      "--bun",
      "playwright",
      "test",
      "-c",
      config,
      "--list",
      "--reporter=json",
      `--project=${project}`,
    ],
    { env: { ...process.env, CI: "" } },
  );
  const out = new Set<string>();
  const json = JSON.parse(r.stdout.toString());
  const walk = (
    s: {
      title: string;
      specs?: { title: string; tests: unknown[] }[];
      suites?: unknown[];
    },
    trail: string[],
  ) => {
    for (const sp of s.specs ?? []) out.add([...trail, sp.title].join(" › "));
    for (const x of (s.suites ?? []) as (typeof s)[])
      walk(x, [...trail, x.title]);
  };
  for (const s of json.suites ?? []) walk(s, [s.title]);
  return out;
}

describe("022 test 7: the fault ledger", () => {
  test("every line has its fields: a Kuiper line its small change, a reader line decision 2's; one where, an expect, a finding and a file", () => {
    expect(LEDGER.flatMap((l) => lineFaults(l))).toEqual([]);
  });

  test("022af decision 8: no test has a reader line in every pair", () => {
    expect(everyPairFaults(LEDGER)).toEqual([]);
  });

  test("no two lines name one test in one place (the review's write-in 7)", () => {
    const keys = LEDGER.map(
      (l) => `${l.file} › ${l.title} @ ${JSON.stringify(l.where)}`,
    );
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  test("every line's test exists in the listing of its project or browser", () => {
    if (!LEDGER.length) return;
    const lists = new Map<string, Set<string>>();
    const missing: string[] = [];
    for (const line of LEDGER) {
      const sr = "reader" in line.where;
      const config = sr ? "playwright.sr.config.ts" : "playwright.config.ts";
      // build-output.spec.ts reads build/ to list its tests; the other
      // browser projects list the same titles without it.
      const named = sr
        ? (line.where as { browser: string }).browser
        : (line.where as { project: string }).project;
      const project =
        named === "chromium-light" && line.file !== "build-output.spec.ts"
          ? "chromium-dark"
          : named;
      const key = `${config} ${project}`;
      if (!lists.has(key)) lists.set(key, listed(config, project));
      if (!lists.get(key)!.has(`${line.file} › ${line.title}`))
        missing.push(`${line.file} › ${line.title} (${project})`);
    }
    expect(missing).toEqual([]);
  }, 120_000);
});

describe("022 test 7: the line check fails where it should (fixtures)", () => {
  const good: KuiperLine = {
    file: "axe.spec.ts",
    title: "at 1280 › axe finds 0 violations on /",
    where: { project: "webkit-light" },
    expect: { axeRule: "color-contrast" },
    finding: "fixture",
    change: "022a",
  };
  test("two wheres fail", () => {
    const f = lineFaults({
      ...good,
      where: {
        project: "webkit-light",
        reader: "nvda",
        browser: "firefox",
      } as never,
    });
    expect(f.join("\n")).toContain("exactly one project");
  });
  test("an empty expect fails", () => {
    expect(
      lineFaults({ ...good, expect: { error: " " } }).join("\n"),
    ).toContain("expect is empty");
    expect(lineFaults({ ...good, expect: {} as never }).join("\n")).toContain(
      "exactly one of",
    );
  });
  test("a change that is not a small change's number fails", () => {
    expect(lineFaults({ ...good, change: "022" }).join("\n")).toContain(
      "not a small change",
    );
    expect(lineFaults({ ...good, change: "999z" }).join("\n")).toContain(
      "no specification",
    );
  });
  test("a pair the matrix does not run fails", () => {
    const f = lineFaults({
      ...good,
      where: { reader: "voiceover", browser: "firefox" },
    });
    expect(f.join("\n")).toContain("not a pair");
  });
});

// 022af criterion 1: a reader line's shape. The memo and the review are
// fixture files under tests/fixtures/ledger/, read in place of context/.
const FIXTURES: Files = { context: "tests/fixtures/ledger" };
const MEMO = "context/research/2026-12-01-a-fixture-reader-fault.md";
const AGREED = "context/reviews/a-fixture-reader-fault-pr-2026-12-03.md";
const READER: ReaderLine = {
  kind: "reader",
  file: "error-summary.sr.ts",
  title:
    "the insertion: the title and every message spoken whole, none twice in a row, none before",
  where: { reader: "voiceover", browser: "chromium" },
  expect: { faults: [{ rule: "L3", says: "Enter a project name" }] },
  finding: "fixture: each message is read twice",
  culprit: "chromium",
  reason: "Chromium names each link twice, as its title and its description.",
  versions: {
    reader: "VoiceOver (macOS 26.5)",
    browser: "156.0.7470.3",
    os: "26.5",
  },
  evidence: [
    { kind: "probe", at: "§3", on: "2026-12-01", channel: "frame-0.png" },
  ],
  memo: MEMO,
  agreedIn: AGREED,
  since: "2026-12-01",
  checked: "2026-12-02",
  reviewBy: "2027-03-01",
  shown: "Each message in the summary is said twice.",
};

describe("022af criterion 1: a reader line's shape", () => {
  test("the valid reader line passes", () => {
    expect(lineFaults(READER, FIXTURES)).toEqual([]);
  });

  test("an NVDA probe with its log's lines as channel is strong; a VoiceOver probe whose channel names a kept frame that exists is strong", () => {
    const nvda: ReaderLine = {
      ...READER,
      where: { reader: "nvda", browser: "chromium" },
      culprit: "nvda",
      agreedIn: "context/reviews/a-fixture-nvda-pr-2026-12-03.md",
      evidence: [
        { kind: "probe", at: "§3", on: "2026-12-01", channel: "§3, lines 4–9" },
      ],
    };
    expect(lineFaults(nvda, FIXTURES)).toEqual([]);
    expect(lineFaults(READER, FIXTURES)).toEqual([]);
  });

  const probe = (o: Partial<ReaderLine["evidence"][number]>) => ({
    kind: "probe" as const,
    at: "§3",
    on: "2026-12-01",
    ...o,
  });
  const cases: [
    string,
    Partial<ReaderLine> & Record<string, unknown>,
    string,
  ][] = [
    [
      "a culprit outside the pair",
      { culprit: "firefox" },
      "not the line's own reader or browser",
    ],
    [
      "a reviewBy 91 days after checked",
      { reviewBy: "2027-03-03" },
      "more than 90 days",
    ],
    [
      "a reviewBy before checked",
      { reviewBy: "2026-12-01" },
      "reviewBy is not after checked",
    ],
    [
      "evidence of kind pairing only",
      { evidence: [{ kind: "pairing", at: "§2", on: "2026-12-01" }] },
      "no strong evidence",
    ],
    [
      "a tracker with no confirmed, alone",
      {
        evidence: [
          {
            kind: "tracker",
            at: "https://issues.chromium.org/1",
            on: "2026-12-01",
          },
        ],
      },
      "no strong evidence",
    ],
    [
      "a probe with no channel, alone",
      { evidence: [probe({})] },
      "no strong evidence",
    ],
    [
      "a VoiceOver probe whose channel names no kept frame",
      { evidence: [probe({ channel: "frame-9.png" })] },
      "no strong evidence",
    ],
    // The change review (2026-12-06), finding 5: a frame is a bare file
    // name in the memo's own folder, never a path out of it.
    [
      "a VoiceOver probe whose frame is another memo's, by a ../ path",
      {
        memo: "context/research/2026-12-01-no-frames.md",
        evidence: [
          probe({
            channel: "../2026-12-01-a-fixture-reader-fault/frame-0.png",
          }),
        ],
      },
      "no strong evidence",
    ],
    [
      "a VoiceOver probe whose frame names a subfolder",
      { evidence: [probe({ channel: "sub/frame-0.png" })] },
      "no strong evidence",
    ],
    [
      "a VoiceOver probe whose channel names no frame at all",
      { evidence: [probe({ channel: "§3's captions" })] },
      "no strong evidence",
    ],
    [
      "an evidence date that is not a date",
      { evidence: [{ kind: "source", at: "https://x", on: "2026-13-01" }] },
      "is not a date",
    ],
    [
      "a memo that does not exist",
      { memo: "context/research/2026-12-01-none.md" },
      "does not exist under context/research/",
    ],
    [
      "a memo that does not name the line's file",
      { memo: "context/research/2026-12-01-names-another-file.md" },
      "does not name error-summary.sr.ts",
    ],
    [
      "an agreedIn that does not exist",
      { agreedIn: "context/reviews/none-pr-2026-12-03.md" },
      "does not exist under context/reviews/",
    ],
    [
      "an agreedIn that does not name the pair",
      { agreedIn: "context/reviews/a-fixture-no-pair-pr-2026-12-03.md" },
      "does not name the line's pair",
    ],
    [
      "an agreedIn dated before checked",
      { since: "2026-12-01", checked: "2026-12-04", reviewBy: "2027-03-01" },
      "is not dated on or after checked",
    ],
    [
      "an X0 in expect.faults",
      { expect: { faults: [{ rule: "X0", says: "Enter a project name" }] } },
      "an X0 in expect.faults",
    ],
    [
      "an empty says",
      { expect: { faults: [{ rule: "L3", says: "" }] } },
      "an empty says",
    ],
    [
      "a says that is not a literal in the test file",
      { expect: { faults: [{ rule: "L3", says: "was read twice" }] } },
      "is not a string literal",
    ],
    [
      "a browser project as where",
      { where: { project: "chromium-light" } as never },
      "never a browser project",
    ],
    [
      "an upstream that is not https://",
      { upstream: "http://issues.chromium.org/1" },
      "upstream is not an https:// URL",
    ],
    ["a change", { change: "022a" }, "a reader line has no change"],
    [
      "a shown of two sentences",
      { shown: "Each message is said twice. Its title is not." },
      "shown is not one sentence",
    ],
    ["no reason", { reason: " " }, "no reason"],
    [
      "an empty version",
      { versions: { reader: "", browser: "156", os: "26.5" } },
      "versions.reader is empty",
    ],
    ["since after checked", { since: "2026-12-03" }, "since is after checked"],
  ];
  for (const [name, change, why] of cases)
    test(`refused: ${name}`, () => {
      const got = lineFaults({ ...READER, ...change } as ReaderLine, FIXTURES);
      expect(got.join("\n")).toContain(why);
    });

  test("strong evidence: source; tracker with confirmed; probe with a channel (VoiceOver: a kept frame)", () => {
    const yes = () => true;
    const no = () => false;
    expect(strong({ kind: "source", at: "u", on: "d" }, READER, no)).toBe(true);
    expect(strong({ kind: "tracker", at: "u", on: "d" }, READER, no)).toBe(
      false,
    );
    expect(
      strong({ kind: "tracker", at: "u", on: "d", confirmed: "c" }, READER, no),
    ).toBe(true);
    expect(
      strong(
        { kind: "probe", at: "u", on: "d", channel: "a.png" },
        READER,
        yes,
      ),
    ).toBe(true);
    expect(
      strong({ kind: "probe", at: "u", on: "d", channel: "a.png" }, READER, no),
    ).toBe(false);
    for (const bad of ["../x/a.png", "x/a.png", "x\\a.png", "..a.png"])
      expect(
        strong({ kind: "probe", at: "u", on: "d", channel: bad }, READER, yes),
      ).toBe(false);
    expect(strong({ kind: "pairing", at: "u", on: "d" }, READER, yes)).toBe(
      false,
    );
  });
});

describe("022af criterion 2: Kuiper lines are untouched", () => {
  test("the 022f lines pass lineFaults", () => {
    const f = LEDGER.filter((l) => !isReader(l) && l.change === "022f");
    expect(f.length).toBe(6);
    expect(f.flatMap((l) => lineFaults(l))).toEqual([]);
  });
  test("a mutation set's lines type-check as Kuiper lines", () => {
    const expected = JSON.parse(
      readFileSync("tests/sr/mutations/main/expected.json", "utf8"),
    ) as Expected;
    const lines: KuiperLine[] = PAIR_LIST.flatMap((p) =>
      mutationLines(expected, p.reader, p.browser),
    );
    expect(lines.every((l) => !isReader(l))).toBe(true);
  });
});

describe("022af criterion 5: no test is reader-lined in every pair", () => {
  const inPair = (reader: "voiceover" | "nvda", browser: string) => ({
    ...READER,
    where: { reader, browser },
    culprit: reader,
  });
  test("four pairs: refused; three: allowed", () => {
    const four = [
      inPair("voiceover", "webkit"),
      inPair("voiceover", "chromium"),
      inPair("nvda", "chromium"),
      inPair("nvda", "firefox"),
    ];
    expect(everyPairFaults(four).join("\n")).toContain("in every pair");
    expect(everyPairFaults(four.slice(1))).toEqual([]);
  });
});
