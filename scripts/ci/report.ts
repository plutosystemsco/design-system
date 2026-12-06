/**
 * 022 decision 14: the `report` job's work, after `merge-reports` wrote
 * `matrix-report/report.json`:
 *
 * - the job summary: totals per configuration, every flaky test, every
 *   ledgered test and whether it failed as its line says, and the time each
 *   configuration's tests took;
 * - `matrix-report/sr-logs/<reader>-<browser>/<item>.json`: every
 *   screen-reader test's phrases, windows and faults;
 * - exit 1 if any test carries a `ledger-mismatch` annotation;
 * - on a mutation run, the comparison of every screen-reader test's faults
 *   with the set's `expected.json` (decision 15), exit 1 on any difference;
 * - 022bf: the summary's "VoiceOver's capture faults" section, marks only:
 *   it changes no verdict and no exit code.
 * - 022af decision 9: the summary tells Kuiper lines from reader lines, and
 *   marks a reader line past its review date, whose culprit's pin moved, or
 *   whose test passed on an attempt; `matrix-report/ledgered.json`, one
 *   entry per ledgered test, which the release check reads; and, on a
 *   mutation run, each witness a reader line holds (decision 8).
 *
 * The record functions are pure; the file reading is at the bottom.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  appendFileSync,
} from "node:fs";
import path from "node:path";
import {
  heldWitnesses,
  strayHeld,
  verdict,
  type Expected,
} from "../../tests/sr/mutations/derive.ts";
import { PATCHES } from "../../tests/sr/mutations/table.ts";
import { LEDGER } from "../../tests/fault-ledger.ts";
import {
  ANNOTATION_LEDGER,
  ANNOTATION_MISMATCH,
  ANNOTATION_READER,
  ANNOTATION_VERSIONS,
  isReader,
  lineFor,
  pinMoved,
  readerCells,
  type LedgerLine,
  type ReaderLine,
  type Versions,
} from "../../tests/ledger.ts";
import {
  PRESENCE,
  resolves,
  type CaptionWindow,
  type JudgedFault,
} from "../../tests/sr/captions-match.ts";
import {
  standing,
  type Resolved,
  type Spoken,
} from "../../tests/sr/rules.ts";

type Attachment = {
  name: string;
  contentType?: string;
  path?: string;
  body?: string;
};
type Result = {
  status: string;
  duration: number;
  retry: number;
  attachments?: Attachment[];
  /** The attempt's own annotations (Playwright 1.64.1's JSON reporter). */
  annotations?: { type: string; description?: string }[];
};
type JsonTest = {
  projectName: string;
  status: "expected" | "unexpected" | "flaky" | "skipped";
  annotations?: { type: string; description?: string }[];
  results: Result[];
};
type JsonSpec = {
  title: string;
  file: string;
  tags?: string[];
  tests: JsonTest[];
};
type JsonSuite = {
  title: string;
  file?: string;
  specs?: JsonSpec[];
  suites?: JsonSuite[];
};

/** One test in one configuration: a browser project, or a reader and browser. */
export type Record_ = {
  file: string;
  title: string;
  project: string;
  reader?: string;
  status: JsonTest["status"];
  annotations: { type: string; description?: string }[];
  duration: number;
  last?: Result;
  /** 022bf: every attempt's result, in order, not only the last. */
  results: Result[];
};

/** Flatten the merged report into records, title paths below the file. */
export function records(report: { suites?: JsonSuite[] }): Record_[] {
  const out: Record_[] = [];
  const walk = (s: JsonSuite, trail: string[]) => {
    for (const sp of s.specs ?? [])
      for (const t of sp.tests) {
        const tags = sp.tags ?? [];
        const reader = tags
          .map((x) => x.replace(/^@/, ""))
          .find((x) => x.startsWith("reader-"))
          ?.slice("reader-".length);
        out.push({
          file: path.basename(sp.file),
          title: [...trail, sp.title].join(" › "),
          project: t.projectName,
          reader,
          status: t.status,
          annotations: t.annotations ?? [],
          duration: t.results.reduce((n, r) => n + r.duration, 0),
          last: t.results[t.results.length - 1],
          results: t.results,
        });
      }
    for (const x of s.suites ?? []) walk(x, [...trail, x.title]);
  };
  // The top suites are files; their titles are not part of the title path.
  for (const s of report.suites ?? []) walk(s, []);
  return out;
}

const config = (r: Record_) =>
  r.reader ? `${r.reader}-${r.project}` : r.project;
const at = (r: Record_) => `[${config(r)}] ${r.file} › ${r.title}`;

const has = (r: Record_, type: string) =>
  r.annotations.some((a) => a.type === type);
const isLedgered = (r: Record_) => has(r, ANNOTATION_LEDGER);

/**
 * 022br: the test's `ledger-mismatch`, from the test or from any attempt.
 * Playwright keeps only the last attempt's expected status and test-level
 * annotations, so a mismatch on attempt 1 followed by a retry that fails
 * as its line says reads "expected" at the test. Each result keeps its own.
 */
const mismatchOf = (r: Record_) =>
  r.annotations.find((a) => a.type === ANNOTATION_MISMATCH) ??
  r.results
    .flatMap((x) => x.annotations ?? [])
    .find((a) => a.type === ANNOTATION_MISMATCH);

/** 022br: the outcome the run reports. A mismatch in any attempt is red. */
export const outcomeOf = (r: Record_): Record_["status"] =>
  mismatchOf(r) && r.status !== "skipped" ? "unexpected" : r.status;
/** 022af decision 9: a reader line's test carries `ledger-reader` beside `ledger`. */
const isReaderLedgered = (r: Record_) =>
  isLedgered(r) && has(r, ANNOTATION_READER);

/** 022af decision 9: the test's `versions` annotation, the last attempt's, or null. */
export function versionsOf(r: Record_): Versions | null {
  const a = r.annotations.findLast((x) => x.type === ANNOTATION_VERSIONS);
  if (!a?.description) return null;
  try {
    const v = JSON.parse(a.description) as Partial<Versions>;
    return {
      reader: v.reader ?? "unknown",
      browser: v.browser ?? "unknown",
      os: v.os ?? "unknown",
    };
  } catch {
    return null;
  }
}

/** How many of the test's attempts passed. */
const passedAttempts = (r: Record_) =>
  r.results.filter((x) => x.status === "passed").length;

/** The reader line a record's test has, from the ledger. */
function readerLineOf(r: Record_, lines: LedgerLine[]): ReaderLine | null {
  if (!r.reader) return null;
  const l = lineFor(lines, r.file, r.title, {
    reader: r.reader,
    browser: r.project,
  });
  return l && isReader(l) ? l : null;
}

/**
 * The job summary, as Markdown. 022af decision 9: `today`, the run's
 * date (YYYY-MM-DD, UTC), is passed in, so the function stays pure; the
 * reader lines' own fields come from `lines`.
 */
export function summary(
  rs: Record_[],
  today: string,
  lines: LedgerLine[] = LEDGER,
): string {
  const by = new Map<string, Record_[]>();
  for (const r of rs) by.set(config(r), [...(by.get(config(r)) ?? []), r]);
  const out = [
    "## matrix",
    "",
    "| Configuration | Passed | Failed | Flaky | Skipped | Ledgered, Kuiper's | The reader's own | Test time |",
    "|---|---|---|---|---|---|---|---|",
  ];
  for (const [c, list] of [...by].sort()) {
    const n = (s: string) => list.filter((r) => outcomeOf(r) === s).length;
    // A ledgered test that failed as its line says is "expected"; one that
    // did not is "unexpected" and counts as failed (the review's write-in 5).
    const expected = list.filter(
      (r) => outcomeOf(r) === "expected" && isLedgered(r),
    );
    const reader = expected.filter(isReaderLedgered).length;
    const kuiper = expected.length - reader;
    const minutes = (list.reduce((m, r) => m + r.duration, 0) / 60_000).toFixed(
      1,
    );
    out.push(
      `| ${c} | ${n("expected") - expected.length} | ${n("unexpected")} | ${n("flaky")} | ${n("skipped")} | ${kuiper} | ${reader} | ${minutes} min |`,
    );
  }
  const flaky = rs.filter((r) => outcomeOf(r) === "flaky");
  out.push(
    "",
    `### Flaky (${flaky.length})`,
    "",
    ...flaky.map((r) => `- ${at(r)}`),
  );
  const asLined = (r: Record_) =>
    outcomeOf(r) === "expected"
      ? "failed as its line says"
      : "**did not fail as its line says**";
  const kuipers = rs.filter((r) => isLedgered(r) && !isReaderLedgered(r));
  out.push(
    "",
    `### Kuiper's faults: these block the tag (${kuipers.length})`,
    "",
    ...kuipers.map((r) => `- ${asLined(r)}: ${at(r)}`),
  );
  const readers = rs.filter(isReaderLedgered);
  out.push(
    "",
    `### The readers' own faults: these do not block the tag (${readers.length})`,
    "",
  );
  for (const r of readers) {
    const line = readerLineOf(r, lines);
    const run = versionsOf(r);
    const marks: string[] = [];
    let about = "its line is not in this commit's ledger";
    if (line) {
      if (today > line.reviewBy) marks.push("**past its review date**");
      const moved = pinMoved(line, run);
      if (moved.length) marks.push(`**a pin moved** (${moved.join("; ")})`);
      if (passedAttempts(r) > 0 && !line.intermittent)
        marks.push("**passed on an attempt; its line must be reviewed**");
      about = `culprit ${line.culprit}; review by ${line.reviewBy}; versions ${JSON.stringify(line.versions)} in the line, ${run ? JSON.stringify(run) : "none"} in the run`;
    }
    out.push(
      `- ${asLined(r)}: ${at(r)}: ${about}${marks.length ? `: ${marks.join(", ")}` : ""}`,
    );
  }
  if (rs.some((r) => r.reader === "voiceover"))
    out.push("", ...captureSection(rs));
  return out.join("\n") + "\n";
}

/** 022af decision 9: one entry of `matrix-report/ledgered.json`. */
export type LedgeredEntry = {
  kind: "kuiper" | "reader";
  file: string;
  title: string;
  /** The configuration: a browser project, or `{reader}-{browser}`. */
  pair: string;
  outcome: Record_["status"];
  /** How many attempts passed. */
  passed: number;
  versions: Versions | null;
};

/** 022af decision 9: `ledgered.json`'s entries, one per ledgered test. */
export function ledgered(rs: Record_[]): LedgeredEntry[] {
  return rs.filter(isLedgered).map((r) => ({
    kind: isReaderLedgered(r) ? "reader" : "kuiper",
    file: r.file,
    title: r.title,
    pair: config(r),
    outcome: outcomeOf(r),
    passed: passedAttempts(r),
    versions: versionsOf(r),
  }));
}

/** 022bf decision 10: a presence fault whose text a caption shows as new speech. */
export type Mark = {
  file: string;
  title: string;
  browser: string;
  attempt: number;
  rule: string;
  text: Spoken;
  caption: { atMs: number; text: string; frame: string | null };
};

/** 022bf decision 10: a failed VoiceOver attempt whose captions were not read, and why. */
export type NotRead = {
  file: string;
  title: string;
  browser: string;
  attempt: number;
  why: string;
};

/** 022bf decision 11: a held fault the captions resolved, as its attempt's last `faults.json` records it. */
export type ResolvedMark = {
  file: string;
  title: string;
  browser: string;
  attempt: number;
  rule: string;
  text: Spoken;
  resolved: Resolved;
};

const FAILED = new Set(["failed", "timedOut", "interrupted"]);

/**
 * 022bf decision 10: the marks of VoiceOver's capture faults. For each
 * failed VoiceOver attempt with a `captions.json`, each presence fault of
 * its **last** `faults.json` (read here by name, whatever `attachment()`
 * reads) that decision 8 would resolve, by `resolves()`, the one rule
 * landing 2 uses. And each failed attempt whose captions were not read,
 * or not all, with why. Pure: no verdict changes.
 *
 * 022bf decision 11 (landing 2): each fault an attempt's `recording`
 * fixture resolved, in any attempt, passed or failed, is listed as
 * `resolved`, from its own record; it is not marked again.
 */
export function captureMarks(rs: Record_[]): {
  marks: Mark[];
  notRead: NotRead[];
  resolved: ResolvedMark[];
} {
  const marks: Mark[] = [];
  const notRead: NotRead[] = [];
  const resolved: ResolvedMark[] = [];
  for (const r of rs) {
    if (r.reader !== "voiceover") continue;
    r.results.forEach((res, i) => {
      const where = {
        file: r.file,
        title: r.title,
        browser: r.project,
        attempt: i + 1,
      };
      const all =
        (lastAttachment(res, "faults.json") as JudgedFault[] | undefined) ?? [];
      for (const f of all)
        if (f.resolved && f.text !== undefined)
          resolved.push({
            ...where,
            rule: f.rule,
            text: f.text,
            resolved: f.resolved,
          });
      if (!FAILED.has(res.status)) return;
      const captions = lastAttachment(res, "captions.json") as
        { windows?: CaptionWindow[]; notRead?: string | null } | undefined;
      if (!captions) {
        notRead.push({ ...where, why: "no captions.json: not recorded" });
        return;
      }
      if (captions.notRead) notRead.push({ ...where, why: captions.notRead });
      const windows = captions.windows ?? [];
      const faults = standing(all);
      const phrases =
        (
          lastAttachment(res, "phrases.json") as
            { windows?: Record<string, string[]> } | undefined
        )?.windows ?? {};
      for (const f of faults) {
        if (!PRESENCE.includes(f.rule) || !f.window || f.text === undefined)
          continue;
        const w = windows.findLast((x) => x.name === f.window);
        if (!w) continue;
        const got = resolves(w, f, { windows, phrases });
        if ("why" in got) continue;
        marks.push({
          ...where,
          rule: f.rule,
          text: f.text,
          caption: {
            atMs: got.caption.atMs,
            text: got.caption.text ?? "",
            frame: got.caption.frame,
          },
        });
      }
    });
  }
  return { marks, notRead, resolved };
}

/**
 * 022bf decision 10: the summary's section, after "Ledgered". Landing 2
 * (decision 11) lists each resolved fault too, "resolved: capture", with
 * its caption's and the opening caption's frames; its count joins the
 * heading's.
 */
function captureSection(rs: Record_[]): string[] {
  const { marks, notRead, resolved } = captureMarks(rs);
  const head = (x: {
    file: string;
    title: string;
    browser: string;
    attempt: number;
  }) => `[voiceover-${x.browser}] ${x.file} › ${x.title}, attempt ${x.attempt}`;
  const shown = (t: Spoken) =>
    typeof t === "string"
      ? JSON.stringify(t)
      : t.map((f) => JSON.stringify(f)).join(" or ");
  const at = (c: { atMs: number; text: string; frame: string | null }) =>
    `${(c.atMs / 1000).toFixed(2)} s (${JSON.stringify(c.text)}), frame ${c.frame}`;
  return [
    `### VoiceOver's capture faults (${marks.length + resolved.length})`,
    "",
    "A presence fault whose text a caption shows as new speech in its window (022bf decision 8), and the log lacks. The verdict stands.",
    ...(resolved.length
      ? [
          "",
          "A held fault the captions resolved is listed as resolved: its attempt passed on it (022bf decision 11).",
        ]
      : []),
    "",
    ...marks.map(
      (m) =>
        `- capture: ${head(m)}: ${m.rule} ${shown(m.text)}, captioned at ${at(m.caption)}`,
    ),
    ...resolved.map(
      (m) =>
        `- resolved: capture: ${head(m)}: ${m.rule} ${shown(m.text)}, captioned at ${at(m.resolved.caption)}${m.resolved.then ? `; then at ${at(m.resolved.then)}` : ""}; opening ${JSON.stringify(m.resolved.opening.text)}, frame ${m.resolved.opening.frame}`,
    ),
    ...notRead.map((n) => `- captions not read: ${head(n)}: ${n.why}`),
  ];
}

/** Every test that failed for a reason the ledger does not name, in any attempt (022br). */
export function mismatches(rs: Record_[]): string[] {
  return rs
    .filter((r) => mismatchOf(r))
    .map((r) => `${at(r)}: ${mismatchOf(r)!.description}`);
}

/**
 * 022af decision 6: an attempt's **last** attachment of `name`: each
 * `judge()` call attaches `faults.json` anew, cumulatively.
 */
function attachment(r: Result | undefined, name: string): unknown {
  return lastAttachment(r, name);
}

/** 022bf: an attempt's last attachment of `name`: each `judge()` attaches `faults.json` anew. */
function lastAttachment(r: Result | undefined, name: string): unknown {
  return parsed(r?.attachments?.findLast((x) => x.name === name));
}

function parsed(a: Attachment | undefined): unknown {
  if (!a) return undefined;
  try {
    if (a.body)
      return JSON.parse(Buffer.from(a.body, "base64").toString("utf8"));
    if (a.path && existsSync(a.path))
      return JSON.parse(readFileSync(a.path, "utf8"));
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * The screen-reader records, each with its item, phrases and faults. 022bf
 * decision 11: `faults` are read through `standing()`; a fault the
 * captions resolved is kept apart, in `resolved`.
 */
export function srLogs(rs: Record_[]) {
  return rs
    .filter((r) => r.reader)
    .map((r) => {
      const all =
        (attachment(r.last, "faults.json") as
          | { rule: string; resolved?: unknown }[]
          | undefined) ?? [];
      return {
        reader: r.reader!,
        browser: r.project,
        item:
          r.annotations.find((a) => a.type === "item")?.description ??
          "unknown",
        file: r.file,
        title: r.title,
        status: r.status,
        // The last attempt's own result: on a mutation run an expected
        // failure is ledgered, so its status reads "expected" (finding 1).
        result: r.last?.status ?? "",
        phrases: attachment(r.last, "phrases.json") ?? null,
        faults: standing(all),
        resolved: all.filter((f) => f.resolved),
        // 022bf decision 10: the last attempt's captions, or null.
        captions: attachment(r.last, "captions.json") ?? null,
      };
    });
}

if (import.meta.main) {
  const report = JSON.parse(readFileSync("matrix-report/report.json", "utf8"));
  const rs = records(report);
  let ok = true;

  // 022af decision 9: the run's date, in UTC, for the review-date mark.
  const md = summary(rs, new Date().toISOString().slice(0, 10));
  console.log(md);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, md);

  const logs = srLogs(rs);
  const grouped = new Map<string, typeof logs>();
  for (const l of logs) {
    const k = `${l.reader}-${l.browser}/${l.item}.json`;
    grouped.set(k, [...(grouped.get(k) ?? []), l]);
  }
  for (const [k, list] of grouped) {
    const file = path.join("matrix-report/sr-logs", k);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(list, null, 2) + "\n");
  }
  console.log(`sr-logs: ${grouped.size} files`);

  // 022af decision 9: the release check reads this from the qualifying run.
  const entries = ledgered(rs);
  mkdirSync("matrix-report", { recursive: true });
  writeFileSync(
    "matrix-report/ledgered.json",
    JSON.stringify(entries, null, 2) + "\n",
  );
  console.log(`ledgered.json: ${entries.length} ledgered tests`);

  const bad = mismatches(rs);
  if (bad.length) {
    ok = false;
    console.error(
      `ledger-mismatch (${bad.length}):\n${bad.map((b) => `  - ${b}`).join("\n")}`,
    );
  }

  if (process.env.MUTATE === "true") {
    const set = process.env.MUTATION_SET || "main";
    const expected = JSON.parse(
      readFileSync(`tests/sr/mutations/${set}/expected.json`, "utf8"),
    ) as Expected;
    const results = logs.map((l) => ({
      reader: l.reader as "voiceover" | "nvda",
      browser: l.browser,
      file: l.file,
      title: l.title,
      ok: l.result === "passed",
      // 022bf decision 11: verdict() reads them through standing(), X0 left out.
      faults: l.faults,
    }));
    // The change review (2026-12-06), finding 3: held names only cells a
    // reader line holds; checks, which tests it, does not run here.
    const stray = strayHeld(expected, readerCells(LEDGER));
    if (stray.length) {
      ok = false;
      console.error(
        `mutation ${set}: expected.json's held names ${stray.length} cell${stray.length === 1 ? "" : "s"} no reader line holds:\n${stray.map((d) => `  - ${d}`).join("\n")}`,
      );
    }
    // 022af decision 8: the witnesses a reader line holds, unprovable here.
    for (const w of heldWitnesses(set, PATCHES, expected.held ?? []))
      console.log(`mutation ${set}: ${w}`);
    const diff = verdict(expected, results);
    if (diff.length) {
      ok = false;
      console.error(
        `mutation ${set}: ${diff.length} differences from expected.json:\n${diff.map((d) => `  - ${d}`).join("\n")}`,
      );
    } else
      console.log(
        `mutation ${set}: exactly the expected tests failed, each with its fault.`,
      );
  }
  process.exit(ok ? 0 : 1);
}
