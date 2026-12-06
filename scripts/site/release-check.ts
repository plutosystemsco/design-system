/**
 * `bun scripts/site/release-check.ts`: run by the design lead before the
 * release is tagged. It exits 1 if any check fails:
 *
 * 1. The site's address no longer holds the `<account>` placeholder.
 * 2. (022 decision 19, Q3, as 022af amends it) The fault ledger,
 *    `tests/fault-ledger.ts`, holds no Kuiper line, Kuiper's own fault
 *    waiting for its small change, and no due reader line (022af decisions
 *    5 and 10): one past its review date, whose culprit's pin moved in the
 *    qualifying run, whose test passed on an attempt there and is not
 *    `intermittent`, or that has no record in that run's `ledgered.json`.
 *    Every other reader line is allowed and printed (constitution §4.4).
 * 3. (022 decision 19) A `matrix` push run qualifies for HEAD
 *    (`scripts/ci/qualify.ts`), read through `gh`, with the job names that
 *    `matrix.yml` declares at HEAD. Without `gh`, or signed out, it refuses:
 *    it never passes on missing evidence.
 * 4. (024, the change review's finding 3; the design lead's ruling at 024's
 *    landing) Every page template has the CI runner's LCP figure
 *    (`tests/e2e/budgets.ts`, `ci`). Until 024 build step 7 re-bases LCP on
 *    022's first three green runs, LCP is reported on CI and not gated, so
 *    the tag waits for that re-base.
 * 5. (025 decision 16) The cost step: one full, quiet run of every item on
 *    the release machine, fresh and within budget (`scripts/cost/release.ts`).
 *
 * `--before-ci` (the design lead's ruling at 022's landing, 2026-11-15)
 * runs every check but those only CI's or the tag's evidence can satisfy, the
 * ledger, the matrix run, the runner's LCP figures and the cost run, names what it skipped, and
 * exits 0 if the rest pass. It warns of a reader line past its review date,
 * and still exits 0: a landing gate must not refuse because a day passed. Landing gates use it until push B; the tag uses
 * the full check.
 *
 * A script, not a test, so a clean clone's test run never depends on these.
 * Every check runs, so one refusal names every reason.
 */
import { LEDGER } from "../../tests/fault-ledger.ts";
import {
  isReader,
  pinMoved,
  type LedgerLine,
  type ReaderLine,
} from "../../tests/ledger.ts";
import type { LedgeredEntry } from "../ci/report.ts";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { SITE_ORIGIN } from "../../src/lib/site/site.ts";
import {
  TEMPLATE_IDS,
  TEMPLATES,
  type Template,
  type TemplateId,
} from "../../tests/e2e/budgets.ts";
import { matrixCheck } from "../ci/qualify.ts";
import { costCheck, SKIPPED_COST } from "../cost/release.ts";
import { jobNames, readWorkflow } from "../ci/workflow.ts";

export type Check = { ok: boolean; lines: string[] };

/** 1. The site's address holds no placeholder. Pure, so a unit test calls it. */
export function addressCheck(origin: string): Check {
  return origin.includes("<account>")
    ? {
        ok: false,
        lines: [
          `release-check: SITE_ORIGIN is still ${origin}. Set the account in src/lib/site/site.ts before tagging.`,
        ],
      }
    : { ok: true, lines: [`release-check: SITE_ORIGIN is ${origin}.`] };
}

export type { LedgeredEntry };

/**
 * 022af decision 10: the qualifying run's `ledgered.json`: its run id, and
 * its entries, or null with why when it could not be read.
 */
export type Ledgered = {
  run: string | null;
  entries: LedgeredEntry[] | null;
  why?: string;
};

const pairOf = (l: LedgerLine) =>
  "project" in l.where
    ? l.where.project
    : `${l.where.reader}-${l.where.browser}`;
const s = (n: number, one: string, many: string) => (n === 1 ? one : many);

/**
 * 022af decisions 5 and 10: each reason a reader line is due, or none.
 * A line is good through its `reviewBy` day.
 */
export function due(
  line: ReaderLine,
  today: string,
  ledgered: { run: string | null; entries: LedgeredEntry[] },
): string[] {
  const reasons: string[] = [];
  if (today > line.reviewBy)
    reasons.push(`past its review date, ${line.reviewBy}`);
  const entry = ledgered.entries.find(
    (e) =>
      e.file === line.file && e.title === line.title && e.pair === pairOf(line),
  );
  if (!entry) {
    reasons.push(`no record of the line's test in run ${ledgered.run}`);
    return reasons;
  }
  // The change review (2026-12-06), finding 2: the run must show the test
  // failed as its line says, as a reader line's test. A skip, or any
  // other outcome, is no evidence.
  if (entry.kind !== "reader")
    reasons.push(
      `its test's record is not a reader line's in run ${ledgered.run} (${entry.kind})`,
    );
  const fine =
    entry.outcome === "expected" ||
    (entry.outcome === "flaky" && !!line.intermittent);
  if (!fine)
    reasons.push(
      `its test did not fail as its line says in run ${ledgered.run} (${entry.outcome})`,
    );
  const moved = pinMoved(line, entry.versions);
  if (moved.length)
    reasons.push(`a pin of its culprit moved: ${moved.join("; ")}`);
  if (entry.passed > 0 && !line.intermittent)
    reasons.push(
      `passed on an attempt in run ${ledgered.run} (${entry.passed} of its attempts), and it is not intermittent`,
    );
  return reasons;
}

/**
 * 2. The ledger (022 decision 19, Q3, as 022af decision 10 amends it).
 * Pure: the shell passes today's date in UTC and the qualifying run's
 * `ledgered.json`, fetched only when the ledger holds a reader line.
 */
export function ledgerCheck(
  ledger: LedgerLine[],
  today: string,
  ledgered: Ledgered | null,
): Check {
  if (!ledger.length)
    return { ok: true, lines: ["release-check: the fault ledger is empty."] };
  const kuiper = ledger.filter((l) => !isReader(l));
  const readers = ledger.filter(isReader);
  const refusals: string[] = [];
  if (kuiper.length)
    refusals.push(
      `release-check: the fault ledger holds ${kuiper.length} Kuiper ${s(kuiper.length, "line", "lines")}. Kuiper's own faults block the tag (022 Q3, as 022af amends it):`,
      ...kuiper.map(
        (l) => `  - ${l.change}: ${l.file} › ${l.title} (${pairOf(l)})`,
      ),
    );
  if (readers.length && !ledgered?.entries) {
    const run = ledgered?.run ?? null;
    refusals.push(
      `release-check: the fault ledger holds ${readers.length} reader ${s(readers.length, "line", "lines")}, and the qualifying run's ledgered.json could not be read${run ? ` from run ${run}` : ", since no run qualified"}${ledgered?.why ? ` (${ledgered.why})` : ""}. It never passes on missing evidence (022af decision 10). The remedy: ${run ? `re-run all jobs of run ${run}, or push; the owner's.` : "a green push run of HEAD: push, or re-run all jobs of the last run; the owner's."}`,
      // The change review, finding 8: a past review date needs no run.
      ...readers
        .filter((l) => today > l.reviewBy)
        .map(
          (l) =>
            `  - ${pairOf(l)}: ${l.file} › ${l.title}: past its review date, ${l.reviewBy}`,
        ),
    );
  }
  const allowed: string[] = [];
  if (readers.length && ledgered?.entries) {
    const got = { run: ledgered.run, entries: ledgered.entries };
    const dueLines = readers
      .map((l) => ({ l, why: due(l, today, got) }))
      .filter((x) => x.why.length);
    if (dueLines.length)
      refusals.push(
        `release-check: ${dueLines.length} reader ${s(dueLines.length, "line is", "lines are")} due for review; a due line blocks the tag (022af decision 5):`,
        ...dueLines.map(
          ({ l, why }) =>
            `  - ${pairOf(l)}: ${l.file} › ${l.title}: ${why.join("; ")}`,
        ),
      );
    const fine = readers.filter((l) => !dueLines.some((d) => d.l === l));
    if (fine.length)
      allowed.push(
        `release-check: ${fine.length} screen-reader ${s(fine.length, "fault is", "faults are")} the readers' own, ledgered, and ${s(fine.length, "does", "do")} not block the tag (constitution §4.4; 022af):`,
        ...fine.map(
          (l) =>
            `  - ${pairOf(l)}: ${l.file} › ${l.title}; culprit ${l.culprit}; review by ${l.reviewBy}; ${l.memo}`,
        ),
      );
  }
  return refusals.length
    ? { ok: false, lines: refusals }
    : { ok: true, lines: allowed };
}

/** 022af decision 10: `--before-ci`'s warning for each reader line past its review date. */
export function readerWarnings(ledger: LedgerLine[], today: string): string[] {
  return ledger
    .filter(isReader)
    .filter((l) => today > l.reviewBy)
    .map(
      (l) =>
        `release-check: warning: the reader line for ${pairOf(l)}: ${l.file} › ${l.title} is past its review date, ${l.reviewBy}; the tag refuses it until it is reviewed (022af decision 5).`,
    );
}

/** Every file named `name` under a folder, depth first. */
function findFile(dir: string, name: string): string | null {
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) {
      const got = findFile(p, name);
      if (got) return got;
    } else if (f === name) return p;
  }
  return null;
}

/**
 * 022af decision 10: the qualifying run's `ledgered.json`, through
 * `gh run download <id> -n matrix-report`. Never throws: a failure says
 * why, and the check refuses.
 */
async function fetchLedgered(run: number | undefined): Promise<Ledgered> {
  if (run === undefined)
    return {
      run: null,
      entries: null,
      why: "no matrix run qualified for HEAD",
    };
  const id = String(run);
  try {
    const dir = mkdtempSync(path.join(tmpdir(), "release-check-"));
    const p = Bun.spawn(
      ["gh", "run", "download", id, "-n", "matrix-report", "-D", dir],
      { stdout: "pipe", stderr: "pipe" },
    );
    const err = await new Response(p.stderr).text();
    if ((await p.exited) !== 0)
      return {
        run: id,
        entries: null,
        why: err.trim() || "gh run download failed",
      };
    const file = existsSync(dir) ? findFile(dir, "ledgered.json") : null;
    if (!file)
      return {
        run: id,
        entries: null,
        why: "the matrix-report artifact holds no ledgered.json",
      };
    return { run: id, entries: JSON.parse(readFileSync(file, "utf8")) };
  } catch (e) {
    return { run: id, entries: null, why: String(e) };
  }
}

/** 4. Every template has a runner LCP figure. Pure, so a unit test calls it. */
export function ciLcpCheck(templates: Record<TemplateId, Template>): Check {
  const missing = TEMPLATE_IDS.filter((id) => templates[id].ci === null);
  if (!missing.length)
    return {
      ok: true,
      lines: [
        "release-check: every page template has the CI runner's LCP figure (024 decision 8).",
      ],
    };
  return {
    ok: false,
    lines: [
      `release-check: ${missing.length} page template${missing.length === 1 ? " has" : "s have"} no CI runner LCP figure, so LCP is not gated on CI (024 build step 7: re-base on 022's first three green runs):`,
      ...missing.map((id) => `  - ${id}`),
    ],
  };
}

/** What `--before-ci` leaves out, named in its output. */
export const SKIPPED_BEFORE_CI = [
  "release-check: skipped (--before-ci): the fault ledger's Kuiper lines and due reader lines, which the tag checks (022 Q3, as 022af amends it).",
  "release-check: skipped (--before-ci): a green matrix push run of HEAD, which only CI can give (022 decision 19).",
  "release-check: skipped (--before-ci): the CI runner's LCP figures for every page template, which only 022's green runs can give (024 build step 7).",
  SKIPPED_COST,
];

function print(c: Check): void {
  (c.ok ? console.log : console.error)(c.lines.join("\n"));
}

if (import.meta.main) {
  const beforeCi = process.argv.includes("--before-ci");
  const address = addressCheck(SITE_ORIGIN);
  print(address);
  let ok = address.ok;

  // 022af decision 10: today, in UTC.
  const today = new Date().toISOString().slice(0, 10);
  if (beforeCi) {
    for (const l of SKIPPED_BEFORE_CI) console.log(l);
    for (const w of readerWarnings(LEDGER, today)) console.warn(w);
  } else {
    const head = Bun.spawnSync(["git", "rev-parse", "HEAD"])
      .stdout.toString()
      .trim();
    const expected = jobNames(readWorkflow(".github/workflows/matrix.yml"));
    const matrix = await matrixCheck(head, expected);

    // 022af decision 10: ledgered.json from the run the matrix check
    // qualified, fetched only when the ledger holds a reader line.
    const ledgered = LEDGER.some(isReader)
      ? await fetchLedgered(matrix.run)
      : null;
    const ledger = ledgerCheck(LEDGER, today, ledgered);
    print(ledger);
    ok &&= ledger.ok;

    print(matrix);
    ok &&= matrix.ok;

    const ci = ciLcpCheck(TEMPLATES);
    print(ci);
    ok &&= ci.ok;

    // 025's cost step, after 024's runner-figure step; 030's status step
    // follows it (030's release-check ordering).
    const cost = costCheck();
    print(cost);
    ok &&= cost.ok;
  }

  process.exit(ok ? 0 : 1);
}
