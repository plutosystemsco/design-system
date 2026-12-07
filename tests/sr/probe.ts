/**
 * 022ag: the screen-reader probe job's sets. A probe set is the bare-HTML
 * pages one research memo asks a reader to hear, and the cases it runs on
 * them. A `matrix` dispatch with `-f probe=<set>` sets `SR_PROBE`, and the
 * speech config then loads only that set's file, `probe-<set>.probe.ts`
 * (`playwright.sr.config.ts`). A normal run never loads one.
 *
 * The pages are served by `page.route` from the memo's own folder, so the
 * site and its build do not change. A probe judges nothing: it records
 * what the reader said.
 *
 * This file imports only Node's `fs` and `path`, and Playwright's types, so
 * the config and the unit tests load it alone.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Page, Route } from "@playwright/test";

/**
 * The 019f set's queries: none, the form-level message, or no focus move.
 * 022ak: a set may name its own; a mode is "" or a query, from its "?".
 */
export type ProbeMode = "" | "?message" | "?nofocus";

/** The 019f memo's §8.3: the insertion, the second submit, the links, the alert alone. */
export type ProbeCheck = "K1" | "K2" | "K3" | "K4";

/** 022ak: its checks, one per page's question (its spec, fix 3). */
export type Check022ak =
  | "pagination"
  | "tooltip"
  | "status"
  | "spinner"
  | "two-regions"
  | "alert-names"
  | "insertion"
  | "second-submit"
  | "at-load";

/** 022be: its checks, one per page. */
export type Check022be = "status" | "two-regions" | "spinner";

/** 022by: its one check, pagination P2's end. */
export type CheckPaginationEnd = "end";

/** One case: a check, on a page, in a mode. */
export type ProbeCase<C extends string = string, M extends string = string> = {
  check: C;
  page: string;
  mode: M;
};

export type ProbeSet<C extends string = string, M extends string = string> = {
  /** The memo's evidence folder, from the repository's root. */
  folder: string;
  /** Its pages, each `<name>.html` in the folder. */
  pages: string[];
  /**
   * 022bz: a case's page the site serves, by name: the path it opens, as
   * is (its mode is not added). A set with one starts the web server.
   */
  site?: Record<string, string>;
  cases: ProbeCase<C, M>[];
  /** 022ak: each case runs this many times (the config's `repeatEach`). */
  repeats: number;
};

const both = (
  check: ProbeCheck,
  pages: string[],
): ProbeCase<ProbeCheck, ProbeMode>[] =>
  pages.flatMap((page) => [
    { check, page, mode: "" as const },
    { check, page, mode: "?message" as const },
  ]);

const A = "a-list";
const B = "b-box";
const C = "c-list-described";
const D = "d-list-described-labelled-links";
const E = "e-list-text-only";
const G = "g-list-named-root";
const H = "h-combined";

/** 022ak's pages, in its folder (its spec's table). */
const PAGINATION = "pagination-end-words";
const TOOLTIP = "tooltip-described";
const STATUS = "status-repeat";
const SPINNER = "spinner-label";
const REGIONS = "two-regions";
const NAMES = "alert-names";
const I = "i-described-named-root";
const AT_LOAD = "summary-at-load";

const modes = <C extends string>(
  check: C,
  page: string,
  ms: string[],
): ProbeCase<C>[] => ms.map((mode) => ({ check, page, mode }));

/** 022be's pages, in its folder (its spec's table). */
const STATUS_BETWEEN = "status-words-between";
const REGIONS_REWRITE = "two-regions-rewrite";
const SPINNER_INSERT = "spinner-insert";

/** 022by's pages, in its folder (its spec's table). */
const AS_BUILT = "a-as-built";
const FOCUS_FIRST = "b-focus-first";
/** 022bz: the real example, P2's own page, served by the site. */
const THE_EXAMPLE = "c-the-example";

/**
 * Each set, by name. Typed by its own literal, so a set's file sees its
 * own checks; `SETS` is the same object, read by a name from outside.
 */
export const PROBES = {
  /** [The 019f memo](../../context/research/2026-12-04-an-error-summary-every-reader-reads-once.md), §8. */
  "019f": {
    folder:
      "context/research/2026-12-04-an-error-summary-every-reader-reads-once",
    pages: [A, B, C, D, E, G, H],
    cases: [
      // K1, the insertion: every page, plain and with the message.
      ...both("K1", [A, B, C, D, E, G, H]),
      // K2, the unchanged second submit.
      ...both("K2", [A, C, D, H]),
      // K3, the links: A the control, D and H the labelled links.
      ...[A, D, H].map((page) => ({
        check: "K3" as const,
        page,
        mode: "" as const,
      })),
      // K4, the alert alone: H2's diagnostic.
      ...[A, C].map((page) => ({
        check: "K4" as const,
        page,
        mode: "?nofocus" as const,
      })),
    ],
    repeats: 3,
  } satisfies ProbeSet<ProbeCheck, ProbeMode>,
  /**
   * [022ak](../../context/specifications/022ak-a-probe-set-for-run-9s-rows.md):
   * run 9's rows 2, 5, 6, 18, 20, 21, 23 and 24, page I (C with G) and the
   * summary at load. 28 cases, three repeats: 84 runs a pair, 17 a
   * VoiceOver shard and 28 an NVDA shard (its spec's arithmetic).
   */
  "022ak": {
    folder: "context/research/2026-12-05-a-probe-set-for-run-9s-rows",
    pages: [PAGINATION, TOOLTIP, STATUS, SPINNER, REGIONS, NAMES, I, AT_LOAD],
    cases: [
      // Row 5: Kuiper's end words, the space outside, variant J.
      ...modes("pagination", PAGINATION, ["?a", "?b", "?j"]),
      // Row 6: the description before focus, at focus, later (calibration).
      ...modes("tooltip", TOOLTIP, ["?before", "?atfocus", "?later"]),
      // Rows 18 and 20: W0 (calibration), W1, W2, W3, a different count.
      ...modes("status", STATUS, ["", "?w1", "?w2", "?w3", "?different"]),
      // Row 21: the same label (calibration), a different one.
      ...modes("spinner", SPINNER, ["", "?different"]),
      // Rows 23 and 24: an alert and a status set in one task.
      ...modes("two-regions", REGIONS, [""]),
      // Row 2: each form alone, all five, and in the error summary's shape.
      ...modes("alert-names", NAMES, [
        "?only=1",
        "?only=2",
        "?only=3",
        "?only=4",
        "?only=5",
        "",
        "?summary",
      ]),
      // Page I, the markup 019f builds: the insertion, the second submit.
      ...modes("insertion", I, ["", "?message"]),
      ...modes("second-submit", I, [""]),
      // 019f decision 4: the summary at load, focused; the described root.
      ...modes("at-load", AT_LOAD, [
        "?a",
        "?cg",
        "?cg&describe-root",
        "?cg&describe-root&message",
      ]),
    ],
    repeats: 3,
  } satisfies ProbeSet<Check022ak>,
  /**
   * [022be](../../context/specifications/022be-the-status-re-probe-with-words-between.md):
   * 022ak's status page with other words spoken between the two writes, so
   * W0 can calibrate under VoiceOver; the toaster's rewrite for two
   * regions; the spinner inserted with its label. Nine cases, five
   * repeats: 45 runs a pair, 9 a VoiceOver shard and 15 an NVDA shard
   * (its spec's arithmetic).
   */
  "022be": {
    folder:
      "context/research/2026-12-05-the-status-re-probe-with-words-between",
    pages: [STATUS_BETWEEN, REGIONS_REWRITE, SPINNER_INSERT],
    cases: [
      // Rows 18 and 20: W0 (calibration), W1, W2, W3, a different count.
      ...modes("status", STATUS_BETWEEN, [
        "",
        "?w1",
        "?w2",
        "?w3",
        "?different",
      ]),
      // Rows 23 and 24: 022ak's page (calibration), the toaster's rewrite.
      ...modes("two-regions", REGIONS_REWRITE, ["", "?rewrite"]),
      // Row 21 and the item's path: a changed label (calibration), inserted.
      ...modes("spinner", SPINNER_INSERT, ["?different", "?insert"]),
    ],
    repeats: 5,
  } satisfies ProbeSet<Check022be>,
  /**
   * [022by](../../context/specifications/022by-a-probe-for-nvda-at-paginations-end.md):
   * pagination P2's steps on a bare copy of the item as built (A), and
   * with focus moved before the page changes (B); each with NVDA's log at
   * 022af's IO level (no query) and at the events depth (`?events`, the
   * probe file's `test.use`).
   * [022bz](../../context/specifications/022bz-the-probe-runs-the-real-example-too.md):
   * and P2's own steps on the real example (C), at both depths, so each
   * runner shows whether the bare page reproduces it. Six cases, fifteen
   * repeats: 90 runs a pair, so each NVDA shard runs each case five times,
   * interleaved, on one runner (the two specs' arithmetic).
   */
  "pagination-end": {
    folder: "context/research/2026-12-06-a-probe-for-nvda-at-paginations-end",
    pages: [AS_BUILT, FOCUS_FIRST],
    site: { [THE_EXAMPLE]: "/example/pagination/buttons/" },
    cases: [
      { check: "end", page: AS_BUILT, mode: "" },
      { check: "end", page: FOCUS_FIRST, mode: "" },
      { check: "end", page: THE_EXAMPLE, mode: "" },
      { check: "end", page: AS_BUILT, mode: "?events" },
      { check: "end", page: FOCUS_FIRST, mode: "?events" },
      { check: "end", page: THE_EXAMPLE, mode: "?events" },
    ],
    repeats: 15,
  } satisfies ProbeSet<CheckPaginationEnd>,
};

/**
 * NVDA's own log on a probe run, as settings merged into the session's
 * `nvda.ini` (guidepup writes `true` as `True`).
 *
 * - `io`, 022af decision 3: every probe's. `general.loggingLevel` "IO"
 *   records each "Speaking [...]" (NVDA 2026.3, `speech/speech.py:1199`).
 * - `events`, 022by: "DEBUG" (10, below IO's 12, so the speech is still
 *   there), and four of `config/configSpec.py`'s `[debugLog]` categories
 *   (lines 336–355), read at tag `release-2026.3`:
 *   - `MSAA`: each winEvent, focus included, as NVDA receives it and the
 *     NVDA event made from it ("Processing focus winEvent", "Successfully
 *     created NVDA event gainFocus for …"; `IAccessibleHandler/
 *     __init__.py:538–612, 702–705`). Chrome's web content reaches NVDA
 *     through IAccessible2, so this is the category its focus events log in.
 *     A line names a winEvent by window, class, objectID, childID and
 *     process, and the NVDA object only by Python's default repr
 *     (`IAccessibleHandler/utils.py:46–69`), never by its name. So a focus
 *     event is tied to Page 12 only through the page's own focus log
 *     (`probeLog`: exactly one focus after the Enter, "focus page 12"):
 *     INFERRED. Only speech lines carry words, and "Speaking [...]" is
 *     logged before the speech manager may cancel it (`speech/speech.py:
 *     1197–1199`): speech made, not heard.
 *   - `speechManager`: what is queued, spoken and cancelled, as
 *     "SpeechManager- …" (`speech/manager.py:43–49`), so a focus report
 *     dropped as expired (`featureFlag.cancelExpiredFocusSpeech`) shows.
 *   - `events`: a focus event dropped below the lock screen
 *     (`eventHandler.py:181, 324, 381`), its only use.
 *   - `timeSinceInput`: "… sec since input" at IO before speech
 *     (`inputCore.py:1073–1078`).
 *   Not taken: `UIA` (Chrome's document is not UIA here), `speech` (a type
 *   check, no lines), and the rest (braille, audio, add-ons).
 */
export const NVDA_LOG = {
  io: { general: { loggingLevel: "IO" } },
  events: {
    general: { loggingLevel: "DEBUG" },
    debugLog: {
      MSAA: true,
      events: true,
      speechManager: true,
      timeSinceInput: true,
    },
  },
} as const;

/**
 * NVDA's start options: `capture`, 022q decision 2's setting, and a log,
 * if given. The fixtures use it for every NVDA test; a probe file's
 * `test.use` for a case that logs deeper (022by).
 */
export function nvdaStartOptions(log: object | null) {
  return {
    capture: true,
    settings: {
      virtualBuffers: { passThroughAudioIndication: false },
      ...log,
    },
  };
}

/**
 * A probe case's own reader start, for its file's `test.use`, or null to
 * keep the fixtures' (022af's IO level on a probe run). NVDA only: the
 * other readers take no settings.
 *
 * - `?events` (022by): the events depth.
 * - 022bz, the design lead's ruling on its review (2026-12-06): a site
 *   page with no query (C) starts NVDA exactly as P2 does in a push run,
 *   `nvdaStartOptions(null)`, at NVDA's default log level (INFO), so C
 *   differs from P2 in nothing. guidepup 0.40.0 rebuilds the session's
 *   `nvda.ini` from its base at each start (`NVDA.js:315–317`,
 *   `createGuidepupConfig.js:16–36`), so no earlier case's level carries.
 */
export function probeStartOptions(
  reader: string,
  set: string,
  c: ProbeCase,
): ReturnType<typeof nvdaStartOptions> | null {
  if (reader !== "nvda") return null;
  if (c.mode === "?events") return nvdaStartOptions(NVDA_LOG.events);
  if (SETS[set]?.site?.[c.page]) return nvdaStartOptions(null);
  return null;
}

/**
 * 022by: one attempt's NVDA log written to `to`, its own output; null when
 * there is no log to keep. NVDA renames `nvda.log` at each start
 * (`logHandler.py:640–652`), and guidepup starts one NVDA a test, so the
 * job's end-of-run upload (022af) holds only the last two (`022bq`).
 */
export function keepLog(text: string | null, to: string): string | null {
  if (text === null) return null;
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to, text);
  return to;
}

/** Every set, read by a name the config or a request gives. */
export const SETS: Record<string, ProbeSet> = PROBES;

/** The dispatch input's value for a normal run. */
export const NO_PROBE = "none";

/**
 * Which set this run serves, from `SR_PROBE`, or null for a normal run
 * (unset, empty, or `none`). An unknown set throws, so a typo fails the
 * job, not silently runs the suite.
 */
export function probeSet(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const given = env.SR_PROBE ?? "";
  if (given === "" || given === NO_PROBE) return null;
  if (!Object.hasOwn(SETS, given))
    throw new Error(
      `SR_PROBE names no probe set: ${JSON.stringify(given)}; the sets are ${Object.keys(SETS).join(", ")}`,
    );
  return given;
}

/** The suite's own files, as before 022ag. */
export const SUITE_MATCH = /\.sr\.ts$/;

/** The one file a probe run loads. */
export const probeMatch = (set: string): RegExp =>
  new RegExp(`probe-${set}\\.probe\\.ts$`);

const prefix = (set: string) => `/probe/${set}/`;

/**
 * The path a case opens: the set's routed page with its mode, or, 022bz,
 * a site page's own path, unchanged.
 */
export const probeUrl = (set: string, c: ProbeCase): string =>
  SETS[set]?.site?.[c.page] ?? `${prefix(set)}${c.page}.html${c.mode}`;

/** 022bz: whether a set's run needs the web server, for a site page. */
export const probeNeedsSite = (set: string): boolean =>
  Object.keys(SETS[set]?.site ?? {}).length > 0;

/** The repository's root, which a set's folder is relative to. */
const ROOT = path.resolve(import.meta.dirname, "..", "..");

/**
 * The answer to one request under `/probe/<set>/`: a page of the set, whole,
 * or 404. Only a name in `pages` is read, so no other file can be served.
 */
export function probeResponse(
  set: string,
  url: string,
  root = ROOT,
): { status: number; contentType: string; body: string } {
  const missing = {
    status: 404,
    contentType: "text/plain; charset=utf-8",
    body: "not a probe page",
  };
  const probe = SETS[set];
  if (!probe) return missing;
  const { pathname } = new URL(url);
  if (!pathname.startsWith(prefix(set))) return missing;
  const name = pathname.slice(prefix(set).length);
  const page = probe.pages.find((p) => `${p}.html` === name);
  if (!page) return missing;
  const file = path.join(root, probe.folder, `${page}.html`);
  if (!existsSync(file)) return missing;
  return {
    status: 200,
    contentType: "text/html; charset=utf-8",
    body: readFileSync(file, "utf8"),
  };
}

/** Route every request under `/probe/<set>/` to the set's folder. */
export async function serveProbe(
  page: Pick<Page, "route">,
  set: string,
  root = ROOT,
): Promise<void> {
  await page.route(
    (url: URL) => url.pathname.startsWith(prefix(set)),
    (route: Route) =>
      route.fulfill(probeResponse(set, route.request().url(), root)),
  );
}

/** An error as Playwright reports it on `TestInfo.error`. */
export type ReportedError = {
  message?: string;
  value?: string;
  cause?: ReportedError;
};

/** 022aw: a reported error's messages (or thrown values), outermost first, joined by ←. */
export function reportedChain(e: ReportedError | undefined): string | null {
  const links: string[] = [];
  for (let at = e; at && links.length < 8; at = at.cause)
    links.push(at.message ?? at.value ?? "");
  return links.length ? links.join(" ← ") : null;
}

/** What a probe test that ran has to record: `Sr`'s, and its advisory faults. */
export type ProbeRun = {
  advisory: object;
  windows: object;
  dom: object[];
  faults: object[];
};

/**
 * 022ag fix 6, and 022aw: one probe test's record, pass or fail. `run` is
 * absent when the test body never ran, as when the reader never started
 * (the probe run's lost case): the record then still names the case, the
 * status and the error's chain, with empty windows. `error` is null when
 * the test raised none.
 */
export function probeRecord(
  set: string,
  reader: string,
  c: ProbeCase | undefined,
  info: {
    project: { name: string };
    repeatEachIndex: number;
    retry: number;
    status?: string;
    error?: ReportedError;
  },
  run?: ProbeRun,
) {
  return {
    set,
    reader,
    browser: info.project.name,
    ...c,
    repeat: info.repeatEachIndex,
    retry: info.retry,
    status: info.status,
    windows: run?.windows ?? {},
    advisory: run?.advisory ?? {},
    dom: run?.dom ?? [],
    faults: run?.faults ?? [],
    error: reportedChain(info.error),
  };
}

/** The job log's line for one probe test: its set, then its record as JSON. */
export const probeLine = (set: string, record: object): string =>
  `[probe ${set}] ${JSON.stringify(record)}`;
