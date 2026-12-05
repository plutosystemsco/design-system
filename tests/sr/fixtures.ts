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
 *   `recording`'s teardown), each recorded window's focus names (`sr`),
 *   and, on a probe run, the caption panel's text asked of System Events
 *   once (`sr`'s teardown). None changes a verdict.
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
import { ledgerFixture, type LedgerLine } from "../ledger.ts";
import { mutationLines, PAIRS, type Expected } from "./mutations/derive.ts";
import { reader } from "./reader.ts";
import { probeSet } from "./probe.ts";
import {
  ATTEMPT_MS,
  breakerShared,
  captionPanel,
  finishAttempt,
  readPanel,
  recordMode,
  recordSource,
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
} from "./sr.ts";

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
const MUTATION_LINES: LedgerLine[] =
  process.env.MUTATE === "true"
    ? PAIRS.filter((p) => p.reader === READER).flatMap((p) =>
        mutationLines(
          JSON.parse(
            readFileSync(
              path.join(
                import.meta.dirname,
                "mutations",
                process.env.MUTATION_SET || "main",
                "expected.json",
              ),
              "utf8",
            ),
          ) as Expected,
          p.reader,
          p.browser,
        ),
      )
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
/** 022bf decision 1: a probe run asks System Events for the panel's text. */
const PROBE = probeSet(process.env) !== null;

/** 022aw: what the start's one retry left for `sr` to record, if it ran. */
type StartRetry = { note: string | null };

export const test = screenReaderTest.extend<{
  recording: Attempt | null;
  startRetry: StartRetry;
  ledger: void;
  sr: Sr;
}>({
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
  // reader's start, the test and its teardown. It never changes a verdict:
  // whatever fails here prints a line, and the test goes on.
  recording: [
    async ({}: object, use: (a: Attempt | null) => Promise<void>, info) => {
      const options = {
        mode: RECORD,
        source: SOURCE,
        audio: !!process.env.CI,
        // 022av R5: shared through a file in CI; a local worker's own.
        shared: breakerShared(process.env),
      } as const;
      const attempt = await startAttempt(info, options);
      await use(attempt);
      if (attempt) await finishAttempt(attempt, info, options);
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
  screenReaderStartOptions:
    READER === "nvda"
      ? {
          capture: true,
          settings: { virtualBuffers: { passThroughAudioIndication: false } },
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
    [...LEDGER, ...MUTATION_LINES],
  ),
  // 022ad: a restart of VoiceOver inside `open()` starts it as this fixture did.
  sr: async (
    { page, screenReader, screenReaderStartOptions, recording, startRetry },
    use,
    info,
  ) => {
    const sr = new Sr(page, screenReader, info, {
      reader: READER,
      dry: DRY,
      start: screenReaderStartOptions,
      // 022bf decision 6: a recorded attempt's windows say what was
      // focused as each opened (read under VoiceOver only, never dry).
      focusNames: recording !== null,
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
    // 022bf decision 1: on a probe run, the panel's text through System
    // Events, once the test body is done and while VoiceOver still runs,
    // on the shard's first three recorded attempts. Bounded; never throws.
    await readPanel(recording, info.project.outputDir, {
      probe: PROBE,
      reader: READER,
      dry: DRY,
      shared: breakerShared(process.env),
    });
    await info.attach("phrases.json", {
      body: JSON.stringify(
        { reader: READER, browser: info.project.name, windows: sr.windows },
        null,
        2,
      ),
      contentType: "application/json",
    });
  },
});
