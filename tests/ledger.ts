/**
 * 022 decision 16: the fault ledger's fixture, shared by the browser suite
 * (`tests/test.ts`) and the screen-reader suite (`tests/sr/fixtures.ts`).
 *
 * For a test with a line in `tests/fault-ledger.ts`, in that line's `where`:
 *
 * - before the test, it is marked `test.fail()`. A ledgered test that now
 *   passes turns the run red: its line must go.
 * - after the test, every error must match the line's `expect`. If one does
 *   not, the test's expected status is set back to "passed" and it carries a
 *   `ledger-mismatch` annotation: "a ledgered test failed for a reason the
 *   ledger does not name". The test is then red, and `report` also fails the
 *   run on the annotation (decision 14).
 *
 * Setting `testInfo.expectedStatus` after `use()` is undocumented. It works
 * in Playwright 1.64.1 by its source: test-scoped fixtures are torn down
 * before the worker sends the expected status to the runner. Criterion 19's
 * third case is re-run whenever Playwright is bumped, and so is `022af`'s
 * criterion 11: a reader line's held fault fails the test in the `sr`
 * fixture's teardown, which the ledger fixture, made first and torn down
 * last, sees in `info.errors`. Its cases include `022br`'s, with
 * `--retries=2`: a mismatch on attempt 1 and a held retry. Playwright then
 * keeps only the last attempt's expected status and test-level
 * annotations, so the test reads "expected"; `report.ts` reads the
 * mismatch from that attempt's own annotations and fails the run.
 *
 * 022af: a line has a `kind`. A Kuiper line (`kind` absent or "kuiper") is
 * Kuiper's own fault, waiting for its small change. A reader line
 * (`kind: "reader"`) is a fault in the screen reader or its browser,
 * shown with evidence (decisions 2 and 3); it names its rule faults
 * exactly (decision 6), and `Sr` holds them to the test's end (decision 7).
 */
import type { TestInfo } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { LEDGER } from "./fault-ledger.ts";
import { sameText, standing, type Spoken } from "./sr/rules.ts";

export type Where =
  { project: string } | { reader: "voiceover" | "nvda"; browser: string };

/** 022af decision 2: the product a reader line blames. */
export type Culprit = "voiceover" | "nvda" | "chromium" | "firefox" | "webkit";

/** 022af decision 3: one piece of a reader line's evidence. */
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

/** The failure a line accepts. */
export type Expect =
  /** A substring of every error's message. */
  | { error: string }
  /** The one axe rule id the reported violations name. */
  | { axeRule: string }
  /** The one rule fault id (`tests/sr/rules.ts`) the test's faults hold. */
  | { fault: string }
  /** A reader line's only form (022af decision 6). */
  | { faults: { rule: string; says: string }[] };

/** A test's reader, browser and OS, as the run read them (022af decision 9). */
export type Versions = { reader: string; browser: string; os: string };

export type KuiperLine = {
  kind?: "kuiper";
  /** The spec file, relative to its suite's folder. */
  file: string;
  /** The title path below the file: describes and title, joined by " › ". */
  title: string;
  where: Where;
  expect: Exclude<Expect, { faults: unknown }>;
  finding: string;
  /** The small change that fixes it, such as "022a". */
  change: string;
};

/** 022af decision 2: a fault in the reader or its browser, not in Kuiper. */
export type ReaderLine = {
  kind: "reader";
  file: string;
  title: string;
  where: { reader: "voiceover" | "nvda"; browser: string };
  expect: { faults: { rule: string; says: string }[] };
  finding: string;
  culprit: Culprit;
  reason: string;
  versions: Versions;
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

/** Whether a line is a reader line (022af decision 1). */
export const isReader = (l: LedgerLine): l is ReaderLine => l.kind === "reader";

/**
 * 022af decision 3: whether one piece of evidence is strong. `source`;
 * `tracker` with `confirmed`; `probe` with a `channel`. Under an NVDA pair
 * the channel names NVDA's log lines. Under a VoiceOver pair it must name
 * one or more kept frames (`.png`), each a bare file name that exists in
 * the line's memo folder (`frameExists`, given the frame's name). Whether the frames
 * show what decision 3 asks is the agreeing review's to read.
 */
export function strong(
  e: Evidence,
  line: Pick<ReaderLine, "where">,
  frameExists: (frame: string) => boolean,
): boolean {
  if (e.kind === "source") return true;
  if (e.kind === "tracker") return !!e.confirmed?.trim();
  if (e.kind !== "probe" || !e.channel?.trim()) return false;
  if (line.where.reader !== "voiceover") return true;
  const frames = e.channel.match(/[^\s,;()]+\.png\b/g) ?? [];
  // The change review (2026-12-06), finding 5: a kept frame is a bare file
  // name in the memo's own folder: no "/", "\\" or "..".
  const bare = (f: string) => !/[\\/]/.test(f) && !f.includes("..");
  return frames.length > 0 && frames.every((f) => bare(f) && frameExists(f));
}

/** The cells reader lines hold: each line's test, in its pair (022af decision 8). */
export function readerCells(lines: LedgerLine[]): {
  file: string;
  title: string;
  reader: "voiceover" | "nvda";
  browser: string;
}[] {
  return lines.filter(isReader).map((l) => ({
    file: l.file,
    title: l.title,
    reader: l.where.reader,
    browser: l.where.browser,
  }));
}

/** The fields of a rule fault the matcher reads (`tests/sr/rules.ts`, `Fault`). */
export type LedgerFault = {
  rule: string;
  message?: string;
  text?: Spoken;
  after?: string;
  call?: number;
  held?: boolean;
  focus?: boolean;
  /** 022bf decision 11: the captions' resolution; a resolved fault is a record, not a fault (`standing()`). */
  resolved?: unknown;
};

/**
 * 022af decision 7: the error the `sr` fixture fails a test with, at its
 * end, when a reader line held a fault in it.
 */
export const HELD_AT_END =
  "a reader's own fault, held to the test's end (022af)";

/**
 * 022af decision 6: whether a reader line holds a fault, one predicate for
 * `Sr` and the matcher. A fault that is not an X0 is held when its rule is
 * an entry's and its message holds that entry's `says` quoted, as the rules
 * quote each spoken form. A follow-on X0 is held when its `after` rule has
 * a fault in `sameCall` that the line holds, about the same text
 * (`sameText`). Any other X0 is never held.
 *
 * The change review of 2026-12-06, finding 1: a fault about focus (`focus`)
 * is never held: where focus goes is Kuiper's, whatever a reader says. And
 * a fault that says its `text` is held only when that text is the entry's
 * `says` (`sameText`), so a message quoting a second text (U1's heard
 * phrase, B1's `then`) cannot match on it.
 */
export function heldBy(
  line: ReaderLine,
  fault: LedgerFault,
  sameCall: LedgerFault[],
): boolean {
  if (fault.rule === "X0") {
    if (!fault.after) return false;
    return sameCall.some(
      (g) =>
        g !== fault &&
        g.rule === fault.after &&
        g.rule !== "X0" &&
        heldBy(line, g, sameCall) &&
        sameText(g.text, fault.text),
    );
  }
  if (fault.focus) return false;
  return line.expect.faults.some(
    (e) =>
      e.rule === fault.rule &&
      (fault.message ?? "").includes(`"${e.says}"`) &&
      (fault.text === undefined || sameText(fault.text, e.says)),
  );
}

/**
 * 022af decision 9: whether the run's version of a reader line's culprit
 * differs from the line's: for a browser, `browser`; for NVDA, `reader`;
 * for VoiceOver, `reader` and `os`. "unknown" on either side counts as
 * moved. Each moved field, with both values; none when the pin held.
 */
export function pinMoved(
  line: Pick<ReaderLine, "culprit" | "versions">,
  run: Versions | null | undefined,
): string[] {
  const fields: (keyof Versions)[] =
    line.culprit === "voiceover"
      ? ["reader", "os"]
      : line.culprit === "nvda"
        ? ["reader"]
        : ["browser"];
  const moved: string[] = [];
  for (const k of fields) {
    const was = line.versions[k];
    const now = run?.[k] ?? "unknown";
    if (was === "unknown" || now === "unknown" || was !== now)
      moved.push(
        `${k} ${JSON.stringify(was)} in the line, ${JSON.stringify(now)} in the run`,
      );
  }
  return moved;
}

/** Where a running test is: its project, or its reader and browser. */
export type Context = { project: string } | { reader: string; browser: string };

export const ANNOTATION_LEDGER = "ledger";
export const ANNOTATION_MISMATCH = "ledger-mismatch";
/** 022af decision 9: beside `ledger`, for a reader line: "{culprit}; review by {reviewBy}". */
export const ANNOTATION_READER = "ledger-reader";
/** 022af decision 9: every speech test's `{ reader, browser, os }`, as JSON. */
export const ANNOTATION_VERSIONS = "versions";

const strip = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, "");

/** The line for a test, if the ledger holds one for it here. */
export function lineFor(
  lines: LedgerLine[],
  file: string,
  title: string,
  ctx: Context,
): LedgerLine | undefined {
  return lines.find((l) => {
    if (l.file !== file || l.title !== title) return false;
    if ("project" in l.where)
      return "project" in ctx && ctx.project === l.where.project;
    return (
      "reader" in ctx &&
      ctx.reader === l.where.reader &&
      ctx.browser === l.where.browser
    );
  });
}

/** The axe rule ids a failure's message reports, as `axe.spec.ts` words them. */
export function axeRules(message: string): string[] {
  const ids = new Set<string>();
  for (const m of strip(message).matchAll(
    /"([a-z][a-z0-9-]*) \((?:minor|moderate|serious|critical|null)\):/g,
  ))
    ids.add(m[1]!);
  return [...ids];
}

/**
 * Why a ledgered test's failure does not match its line, or null when it
 * does. `faults` are a screen-reader test's rule faults, from its last
 * `faults.json` (022af decision 6), read through `standing()`: a fault
 * the captions resolved is a record, not a fault (022bf decision 11).
 */
export function mismatch(
  line: LedgerLine,
  errors: { message?: string }[],
  all: LedgerFault[] = [],
): string | null {
  if (!errors.length) return null; // a pass: test.fail() already turns it red
  const faults = standing(all);
  if (isReader(line)) return readerMismatch(line, errors, faults);
  const ex = line.expect;
  if ("error" in ex) {
    const bad = errors.find((e) => !strip(e.message ?? "").includes(ex.error));
    if (bad)
      return `an error does not contain ${JSON.stringify(ex.error)}: ${strip(bad.message ?? "").split("\n")[0]}`;
    // The review's finding 3: a list compared with toEqual holds the named
    // failure and maybe a new one. Every received entry must be the named one.
    for (const e of errors) {
      const extra = receivedEntries(e.message ?? "").filter(
        (r) => !r.includes(ex.error),
      );
      if (extra.length)
        return `the failure also holds ${extra.map((r) => JSON.stringify(r)).join(", ")}`;
    }
    return null;
  }
  if ("axeRule" in ex) {
    const ids = errors.flatMap((e) => axeRules(e.message ?? ""));
    if (!ids.includes(ex.axeRule))
      return `axe did not report ${ex.axeRule}${ids.length ? `; it reported ${ids.join(", ")}` : ""}`;
    const other = ids.filter((i) => i !== ex.axeRule);
    return other.length ? `axe also reported ${other.join(", ")}` : null;
  }
  if (!("fault" in ex)) return "a Kuiper line names no faults list";
  const rules = [...new Set(faults.map((f) => f.rule))];
  if (!rules.includes(ex.fault))
    return `no ${ex.fault} fault${rules.length ? `; the faults were ${rules.join(", ")}` : "; the test failed before its rules ran"}`;
  // X0 beside the named fault is its consequence (L3 has nothing to judge
  // once L1 fails); alone it is a set-up failure, caught above.
  const other = rules.filter((r) => r !== ex.fault && r !== "X0");
  return other.length ? `other faults too: ${other.join(", ")}` : null;
}

/**
 * The entries of a string list a failed `toEqual` received, read from its
 * diff (`+   "…",`) or its `Received: [...]` line. Empty for any other
 * failure.
 */
export function receivedEntries(message: string): string[] {
  const m = strip(message);
  const diff = [...m.matchAll(/^\+\s+"((?:\\.|[^"\\])*)",?\s*$/gm)].map((x) =>
    JSON.parse(`"${x[1]}"`),
  );
  if (diff.length) return diff;
  const line = m.match(/^Received:\s+(\[.*\])\s*$/m);
  if (!line) return [];
  try {
    const list = JSON.parse(line[1]!);
    return Array.isArray(list) ? list.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/**
 * 022af decision 6, the matcher for a reader line, in order: every fault
 * of the last `faults.json` is marked held by `Sr`, and `heldBy` holds it
 * over its own call's faults; at least one held fault is not an X0; and
 * every error of the test is decision 7's held-at-end failure.
 */
function readerMismatch(
  line: ReaderLine,
  errors: { message?: string }[],
  faults: LedgerFault[],
): string | null {
  const said = (f: LedgerFault) =>
    `${f.rule}${f.message ? ` (${f.message})` : ""}`;
  for (const f of faults) {
    const call = faults.filter((g) => g.call === f.call);
    if (!f.held || !heldBy(line, f, call))
      return `the reader line does not hold a fault: ${said(f)}`;
  }
  if (!faults.some((f) => f.rule !== "X0"))
    return "no fault the reader line holds, other than X0, was recorded";
  const bad = errors.find((e) => !strip(e.message ?? "").includes(HELD_AT_END));
  if (bad)
    return `an error other than the held reader's fault: ${strip(bad.message ?? "").split("\n")[0]}`;
  return null;
}

/**
 * A screen-reader test's faults, from its **last** `faults.json`
 * attachment: each `judge()` call attaches the cumulative list anew
 * (022af decision 6), and the `recording` fixture attaches it again once
 * the captions decided its held faults (022bf decision 11). Read through
 * `standing()`: a resolved fault is left out.
 */
export function faultsOf(info: TestInfo): LedgerFault[] {
  const a = info.attachments.findLast((x) => x.name === "faults.json");
  if (!a) return [];
  try {
    const text = a.body
      ? a.body.toString()
      : a.path
        ? readFileSync(a.path, "utf8")
        : "[]";
    return standing(JSON.parse(text) as LedgerFault[]);
  } catch {
    return [];
  }
}

/** The test's file relative to its suite's folder, and its title path. */
export function identify(info: TestInfo): { file: string; title: string } {
  const file = path
    .relative(info.project.testDir, info.file)
    .split(path.sep)
    .join("/");
  return { file, title: info.titlePath.slice(1).join(" › ") };
}

/**
 * The ledger fixture, automatic, for `test.extend()`. `where` says which
 * project, or which reader and browser, the running test is in.
 */
export function ledgerFixture(
  where: (info: TestInfo) => Context,
  lines: LedgerLine[] = LEDGER,
) {
  const run = async (
    {}: object,
    use: (r: void) => Promise<void>,
    info: TestInfo,
  ): Promise<void> => {
    const { file, title } = identify(info);
    const line = lineFor(lines, file, title, where(info));
    if (!line) return use();
    info.annotations.push({
      type: ANNOTATION_LEDGER,
      description: isReader(line)
        ? `${line.culprit}'s own (022af): ${line.finding}`
        : `${line.change}: ${line.finding}`,
    });
    if (isReader(line))
      info.annotations.push({
        type: ANNOTATION_READER,
        description: `${line.culprit}; review by ${line.reviewBy}`,
      });
    info.fail();
    await use();
    const why = mismatch(line, info.errors, faultsOf(info));
    if (why) {
      info.expectedStatus = "passed";
      info.annotations.push({
        type: ANNOTATION_MISMATCH,
        description: `a ledgered test failed for a reason the ledger does not name (${isReader(line) ? `${line.culprit}'s own, 022af` : line.change}): ${why}`,
      });
    }
  };
  return [run, { auto: true }] as [typeof run, { auto: true }];
}
