/**
 * 022 decisions 12, 13a and 16: the screen-reader suite's `test`, guidepup's
 * `screenReaderTest` extended with:
 *
 * - `capture: true`, so a live region and a tooltip's description, which
 *   speak after the first page of output, are captured (`"initial"`, the
 *   default, missed them: one reason `019`'s pass rested on the owner's ear);
 * - the fault ledger's automatic fixture, by reader and browser;
 * - `sr`, the windows, the sentinel and the judging, with each test's
 *   phrases and faults attached as `phrases.json` and `faults.json`;
 * - 022as: `recording`, an automatic fixture that records the screen
 *   around each attempt under VoiceOver (`record.ts`), and keeps the clip
 *   and its `recording.json` for a failed attempt, a retry, or every
 *   attempt on a probe run;
 * - 022aw: `startRetry`, an automatic fixture through which guidepup's
 *   start of VoiceOver is retried once when osascript timed out;
 * - 022bf: a kept attempt's captions read from its clip (`captions.ts`, in
 *   `recording`'s teardown), and each recorded window's focus names
 *   (`sr`). Landing 2 (decision 11): under VoiceOver, with the attempt
 *   recorded, `sr` holds a call of presence faults for the captions; it
 *   hands them over first in its teardown, and `recording`, which depends
 *   on `ledger` so that the ledger's match runs after it, decides each at
 *   its own teardown and fails the test on one the captions do not show.
 * - 022af: a test's reader line, handed to `Sr`, which holds the faults it
 *   names; a test that held one fails at its end (decision 7). Every test's
 *   `versions` annotation (decision 9). On a mutation run, each cell a
 *   reader line holds that a patch reaches is skipped (decision 8). On a
 *   probe run, NVDA logs its speech (decision 3).
 *
 * Every test declares `item`, `rules` and `hears` statically, through
 * `declared()` in its details. None is added at run time.
 */
import {
  screenReaderTest,
  type ScreenReaderPlaywright,
} from "@guidepup/playwright";
import {
  orcaKeyCodeCommands,
  screenReader as guidepupReader,
} from "@guidepup/guidepup";
import type { TestDetails } from "@playwright/test";
import { expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { LEDGER } from "../fault-ledger.ts";
import {
  ANNOTATION_VERSIONS,
  identify,
  isReader,
  ledgerFixture,
  readerCells,
  lineFor,
  type LedgerLine,
} from "../ledger.ts";
import {
  HELD_SKIP,
  mutationLines,
  mutationSkips,
  PAIRS,
  type Expected,
} from "./mutations/derive.ts";
import { reader } from "./reader.ts";
import { probeSet } from "./probe.ts";
import {
  ATTEMPT_MS,
  breakerShared,
  captionPanel,
  finishAttempt,
  handOver,
  recordMode,
  recordSource,
  settleHeld,
  startAttempt,
  type Attempt,
} from "./record.ts";
import type { RuleId } from "./rules.ts";
import {
  appears,
  focusArrives,
  onceWrapped,
  READY,
  Sr,
  START_RESERVE_MS,
  startWithRetry,
  failHeld,
} from "./sr.ts";
import { nvdaLog, readVersions, swVers } from "./versions.ts";
import os from "node:os";

export { appears, expect, focusArrives, READY, Sr };

/** Local only: drive the steps with no reader. Nothing is judged. */
export const DRY = !process.env.CI && !!process.env.SR_DRY;

/**
 * A test's static details: the item it judges, the rules it applies, and
 * what those rules hear (by default its own item; `item:part` names one
 * region or element of an item).
 */
export function declared(
  item: string,
  rules: RuleId[],
  hears: string[] = [item],
): TestDetails {
  return {
    annotation: [
      { type: "item", description: item },
      { type: "rules", description: rules.join(",") },
      { type: "hears", description: hears.join(",") },
    ],
  };
}

/** A reader that hears nothing, for a dry run. */
function silent(): ScreenReaderPlaywright {
  const none = async () => undefined;
  return new Proxy({} as ScreenReaderPlaywright, {
    get: (_t, key) =>
      key === "spokenPhraseLog" || key === "itemTextLog"
        ? async () => []
        : key === "lastSpokenPhrase" || key === "itemText"
          ? async () => ""
          : key === "capture"
            ? async (action: () => Promise<unknown>) => ({
                result: await action(),
                spokenPhrase: "",
                itemText: "",
              })
            : none,
  });
}

const READER = reader();

/**
 * The review's finding 1: on a `mutate` dispatch (`MUTATE=true`), the set's
 * expected failures join the ledger, so a perfect mutation run's reader
 * jobs succeed and `gate` can pass. `report` still compares every test's
 * faults with `expected.json`. 022ay: `import.meta.dirname`, which Node
 * and Bun both give, so the suite lists under `bunx playwright` (Node).
 */
const MUTATION: Expected | null =
  process.env.MUTATE === "true"
    ? (JSON.parse(
        readFileSync(
          path.join(
            import.meta.dirname,
            "mutations",
            process.env.MUTATION_SET || "main",
            "expected.json",
          ),
          "utf8",
        ),
      ) as Expected)
    : null;
const MUTATION_LINES: LedgerLine[] = MUTATION
  ? PAIRS.filter((p) => p.reader === READER).flatMap((p) =>
      mutationLines(MUTATION, p.reader, p.browser),
    )
  : [];

/** The lines the ledger fixture and `sr` read: the ledger's, and a mutation run's. */
const LINES: LedgerLine[] = [...LEDGER, ...MUTATION_LINES];

/**
 * 022af decision 8: on a mutation run, the cells reader lines hold that a
 * patch reaches (`expected.held`), skipped: the patch is meant to break
 * them, so nothing is proven there.
 */
const HELD_SKIPS = MUTATION
  ? mutationSkips(MUTATION, READER, readerCells(LEDGER))
  : [];

/**
 * Orca only, for the container rehearsal (022 Q9), never evidence:
 * `@guidepup/playwright` 0.21.0 reads Orca's commands flat
 * (`orcaKeyCodeCommands.PresentTitle`), and guidepup 0.40.0 groups them by
 * service (`WhereAmIPresenter.PresentTitle`). Found by the rehearsal.
 * VoiceOver's and NVDA's commands are flat in both, so nothing changes for
 * them.
 */
if (READER === "orca") {
  const flat = orcaKeyCodeCommands as unknown as Record<string, unknown>;
  for (const group of Object.values(orcaKeyCodeCommands) as object[])
    for (const [name, command] of Object.entries(group))
      if (typeof command === "object" && command && "service" in command)
        flat[name] ??= command;
}

/**
 * 022as: which attempts are recorded (`SR_RECORD`; only under VoiceOver on
 * macOS, or a dry run that asks), and from what: the screen, or, locally,
 * ffmpeg's test pattern (`SR_RECORD_SOURCE=pattern`).
 */
const RECORD = recordMode(process.env, READER);
const SOURCE = RECORD === "off" ? "screen" : recordSource(process.env);
/** 022af decision 3: on a probe run, NVDA logs what it speaks. */
const PROBE = probeSet(process.env) !== null;

/** 022aw: what the start's one retry left for `sr` to record, if it ran. */
type StartRetry = { note: string | null };

export const test = screenReaderTest.extend<{
  heldSkip: void;
  recording: Attempt | null;
  startRetry: StartRetry;
  ledger: void;
  sr: Sr;
}>({
  // 022af decision 8: first, so a held cell on a mutation run is skipped
  // before anything else of this suite's is set up.
  heldSkip: [
    async ({}: object, use: (r: void) => Promise<void>, info) => {
      const { file, title } = identify(info);
      const held = HELD_SKIPS.some(
        (c) =>
          c.file === file &&
          c.title === title &&
          c.browser === info.project.name,
      );
      info.skip(held, HELD_SKIP);
      await use();
    },
    { auto: true },
  ],
  // 022aw: automatic, so it is set up before guidepup's `screenReader`
  // fixture calls `start()`. Under VoiceOver, that one call goes through
  // `startWithRetry()`: "VoiceOver cannot be started" by osascript's
  // timeout is tried once more, and any other error is thrown on. guidepup
  // is not changed: the wrapper is set on its `screenReader` object for one
  // call, so 022ad's restart reaches guidepup's own `start()`.
  startRetry: [
    async ({}: object, use: (s: StartRetry) => Promise<void>, info) => {
      const state: StartRetry = { note: null };
      if (READER !== "voiceover" || DRY) return use(state);
      // 022ba: the retry ends before the test's timeout, less a reserve,
      // so its failure is named. No timeout (0) sets no deadline.
      const began = Date.now();
      const restore = onceWrapped(
        guidepupReader,
        "start",
        (original) => async (options) => {
          state.note = await startWithRetry(
            () => original.call(guidepupReader, options),
            {
              reader: READER,
              title: info.title,
              deadline: info.timeout
                ? began + info.timeout - START_RESERVE_MS
                : undefined,
            },
          );
        },
      );
      try {
        await use(state);
      } finally {
        restore();
      }
    },
    { auto: true },
  ],
  // 022as: automatic, so it is set up before guidepup's `screenReader`
  // starts VoiceOver and torn down after it stops; the clip holds the
  // reader's start, the test and its teardown. A recording never fails a
  // test: whatever fails here prints a line, and the test goes on.
  //
  // 022bf decision 11: it depends on `ledger`, so Playwright tears it down
  // first, and the ledger's match runs on the last `faults.json`, after
  // the captions have decided. Once the clip is kept and its captions
  // read, each fault `sr` held for them is decided: the test fails here
  // on one the captions do not show, with the judge's message: the
  // judge's verdict, deferred.
  recording: [
    async (
      { ledger }: { ledger: void },
      use: (a: Attempt | null) => Promise<void>,
      info,
    ) => {
      void ledger;
      const options = {
        mode: RECORD,
        source: SOURCE,
        audio: !!process.env.CI,
        // 022av R5: shared through a file in CI; a local worker's own.
        shared: breakerShared(process.env),
      } as const;
      const attempt = await startAttempt(info, options);
      await use(attempt);
      if (!attempt) return;
      const found = await finishAttempt(attempt, info, options);
      await settleHeld(attempt, found, info);
    },
    // The review's finding 4: its own time slot, so a teardown before it
    // that uses up the test's time (guidepup's `stop()`, say) cannot skip
    // the clip's stop.
    { auto: true, timeout: ATTEMPT_MS },
  ],
  // 022q decision 2, amended after the change review (finding 1): NVDA
  // reports a mode change by a sound while `passThroughAudioIndication` is
  // on, its default. guidepup's NVDA `start()` merges `settings` into the
  // session's nvda.ini, so the mode is spoken. VoiceOver's `start()` would
  // write `settings` to its own preferences, so they go to NVDA only.
  //
  // 022af decision 3: on a probe run, NVDA also logs what it speaks, at
  // its IO level (`general.loggingLevel`, "IO"; NVDA 2026.3's
  // `config/configSpec.py:28–29`, and `speech/speech.py:1199`, which logs
  // "Speaking [...]" at IO), for the `nvda` job to upload.
  screenReaderStartOptions:
    READER === "nvda"
      ? {
          capture: true,
          settings: {
            virtualBuffers: { passThroughAudioIndication: false },
            ...(PROBE ? { general: { loggingLevel: "IO" } } : {}),
          },
        }
      : { capture: true },
  ...(DRY
    ? {
        screenReader: async (
          {}: object,
          use: (r: ScreenReaderPlaywright) => Promise<void>,
        ) => use(silent()),
      }
    : {}),
  ledger: ledgerFixture(
    (info) => ({ reader: READER, browser: info.project.name }),
    LINES,
  ),
  // 022ad: a restart of VoiceOver inside `open()` starts it as this fixture did.
  sr: async (
    { page, screenReader, screenReaderStartOptions, recording, startRetry },
    use,
    info,
  ) => {
    // 022af decision 7: the test's reader line, read from the lines the
    // ledger fixture reads.
    const { file, title } = identify(info);
    const line = lineFor(LINES, file, title, {
      reader: READER,
      browser: info.project.name,
    });
    const sr = new Sr(page, screenReader, info, {
      reader: READER,
      dry: DRY,
      start: screenReaderStartOptions,
      // 022bf decision 6: a recorded attempt's windows say what was
      // focused as each opened (read under VoiceOver only, never dry).
      focusNames: recording !== null,
      line: line && isReader(line) ? line : undefined,
      // 022bf decision 11: a recorded VoiceOver attempt's presence faults
      // may wait for its captions.
      captions: recording !== null && READER === "voiceover" && !DRY,
    });
    // 022af decision 9: every speech test's versions, once its reader runs.
    info.annotations.push({
      type: ANNOTATION_VERSIONS,
      description: JSON.stringify(
        readVersions({
          reader: READER,
          dry: DRY,
          platform: process.platform,
          browser: page.context().browser()?.version() ?? null,
          swVers,
          release: () => os.release(),
          nvdaLog,
        }),
      ),
    });
    // 022aw: a start retried once keeps its first error beside the windows.
    if (startRetry.note) sr.windows["start: retry"] = [startRetry.note];
    if (recording) {
      // 022as: the windows' times go into the clip's recording.json, and,
      // once VoiceOver is up, the caption panel is read and turned on.
      recording.times = sr.times;
      if (READER === "voiceover" && !DRY)
        recording.captionPanel = await captionPanel();
    }
    await use(sr);
    // 022bf decision 11: first, before 022af's held-fault failure can
    // throw, the faults held for the captions, the DOM facts and the
    // phrases go to the attempt, which decides them at its teardown.
    if (recording) handOver(recording, sr);
    await info.attach("phrases.json", {
      body: JSON.stringify(
        { reader: READER, browser: info.project.name, windows: sr.windows },
        null,
        2,
      ),
      contentType: "application/json",
    });
    // 022af decision 7: last, so the phrases are attached first.
    failHeld(sr);
  },
});
