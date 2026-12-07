/**
 * 022by: a probe for NVDA at pagination's end, on two bare-HTML pages
 * served from its folder by `page.route` (`probe.ts`). Loaded only when
 * `SR_PROBE=pagination-end` (`playwright.sr.config.ts`), each test its
 * set's `repeats` times (15).
 *
 * Each case takes pagination P2's steps (`pagination.sr.ts`): from page 5,
 * Page 12, then Page 11, each pressed by Enter; then Next, focused, and
 * Enter in the one window, `after`. Page A is the item as built; page B
 * moves focus to Page 12 before the page changes. Its F1 of "Page 12",
 * with the status's "Page 12 of 12" taken out, is P2's judgement, kept as
 * `advisory`.
 *
 * A probe judges nothing, as `probe-022be.probe.ts` does. After each test,
 * pass or fail, one `[probe pagination-end] {...}` line goes to the job log
 * and the same record is attached as `probe.json`, also when the reader
 * never started (022aw), with the error's chain. A test fails only on the
 * harness's own X0. A dry run (`SR_DRY=1`) checks the pages' DOM facts:
 * focus on Page 12, and the order of the focus and Next's removal.
 *
 * Under NVDA, a `?events` case starts NVDA with its log at the events
 * depth (`NVDA_LOG.events`); the others at 022af's IO level. Each NVDA
 * attempt's own log is copied to its output folder, `nvda.log`, before the
 * next start renames it (`022bq`'s finding), and the record names it.
 */
import type { Locator, Page } from "@playwright/test";
import { test, type Sr } from "./fixtures.ts";
import {
  keepLog,
  NVDA_LOG,
  nvdaStartOptions,
  PROBES,
  probeLine,
  probeRecord,
  probeUrl,
  serveProbe,
  type ProbeCase,
} from "./probe.ts";
import { reader } from "./reader.ts";
import { F1, type Fault } from "./rules.ts";
import { nvdaLog } from "./versions.ts";

const SET = "pagination-end";
const READER = reader();

type Advisory = Record<string, Fault[]>;

const button = (page: Page, name: string) =>
  page
    .locator('[data-slot="pagination"]')
    .getByRole("button", { name, exact: true });
const attr = (l: Locator, name: string) =>
  l.evaluate((el, n) => el.getAttribute(n), name);

/** Presses a control by Enter, with focus on it, as P2 does. */
async function press(page: Page, name: string): Promise<void> {
  await button(page, name).focus();
  await page.keyboard.press("Enter");
}

/** What the page logs of the judged Enter: A removes Next, then focuses; B the reverse. */
const ORDER: Record<string, string[]> = {
  "a-as-built": ["remove Next, focused", "focus page 12"],
  "b-focus-first": ["focus page 12", "remove Next"],
};

async function end(
  page: Page,
  sr: Sr,
  c: ProbeCase,
  advisory: Advisory,
): Promise<void> {
  await press(page, "Page 12");
  await press(page, "Page 11");
  await button(page, "Next page").focus();
  await page.evaluate(() => {
    (window as unknown as { probeLog: string[] }).probeLog.length = 0;
  });
  const after = await sr.after(() => page.keyboard.press("Enter"));
  const target = button(page, "Page 12");
  await sr.focused(target);
  // P2's judgement: the status's text taken out of each phrase (022q
  // decision 6), then Page 12's name.
  advisory.after = F1(sr.without(after, "Page 12 of 12"), "Page 12");
  sr.fact(
    "Page 12 is the current page",
    (await attr(target, "aria-current")) === "page",
  );
  sr.fact(
    "Next is gone",
    (await page.locator('[data-slot="pagination-next-control"]').count()) === 0,
  );
  sr.fact(
    'the status says "Page 12 of 12"',
    (await page.locator('[role="status"]').textContent()) === "Page 12 of 12",
  );
  const order = await page.evaluate(
    () => (window as unknown as { probeLog: string[] }).probeLog,
  );
  const want = ORDER[c.page]!;
  sr.fact(
    `the Enter's order: ${want.join(", then ")}`,
    JSON.stringify(order) === JSON.stringify(want),
  );
}

const WHAT: Record<string, string> = {
  "a-as-built": "Next onto the last page, as built",
  "b-focus-first": "Next onto the last page, focus first",
};

/**
 * Each case, by its test's title, and each running test's advisory faults
 * and `Sr`, for `afterEach`. 022aw: the hook asks for no fixture and finds
 * its case by title, so a test whose reader never started still prints
 * its record, with its status and the error's chain.
 */
const CASES = new Map<string, ProbeCase>();
const RUNS = new Map<string, { advisory: Advisory; sr: Sr }>();

// One test is one shard's unit. The reader is still one at a time: the
// config keeps one worker.
test.describe.configure({ mode: "parallel" });

test.afterEach(async ({}, info) => {
  const run = RUNS.get(info.testId);
  RUNS.delete(info.testId);
  // 022by: this attempt's NVDA log, kept before the next start renames it.
  // Only when the body ran, so NVDA started for this attempt and the log
  // is its own. A copy that fails costs the log, never the record.
  let log: string | null = null;
  try {
    log =
      run && READER === "nvda"
        ? keepLog(nvdaLog(), info.outputPath("nvda.log"))
        : null;
  } catch (e) {
    console.log(`[probe ${SET}] NVDA's log not kept: ${String(e)}`);
  }
  const record = {
    ...probeRecord(
      SET,
      run?.sr.options.reader ?? READER,
      CASES.get(info.title),
      info,
      run && {
        advisory: run.advisory,
        windows: run.sr.windows,
        dom: run.sr.dom,
        faults: run.sr.faults,
      },
    ),
    // In the attempt's own output folder, under test-results/.
    nvdaLog: log ? "nvda.log" : null,
  };
  console.log(probeLine(SET, record));
  await info.attach("probe.json", {
    body: JSON.stringify(record, null, 2),
    contentType: "application/json",
  });
});

for (const c of PROBES[SET].cases) {
  const title = `${c.check} ${c.page}${c.mode}: ${WHAT[c.page]}`;
  CASES.set(title, c);
  test.describe(() => {
    // The events depth, for NVDA only: the other readers take no settings.
    if (READER === "nvda" && c.mode === "?events")
      test.use({
        screenReaderStartOptions: nvdaStartOptions(NVDA_LOG.events),
      });
    test(
      title,
      {
        annotation: [
          { type: "item", description: `probe-${SET}` },
          { type: "probe", description: `${c.check} ${c.page}${c.mode}` },
        ],
      },
      async ({ page, sr }, info) => {
        const advisory: Advisory = {};
        RUNS.set(info.testId, { advisory, sr });
        await serveProbe(page, SET);
        await sr.open(probeUrl(SET, c));
        await end(page, sr, c, advisory);
        // A real run judges no speech; a dry run checks the DOM facts.
        await sr.judge([]);
      },
    );
  });
}
