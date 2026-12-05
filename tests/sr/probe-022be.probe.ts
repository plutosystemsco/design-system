/**
 * 022be: the status re-probe with words between, on three bare-HTML pages
 * served from its folder by `page.route` (`probe.ts`). Loaded only when
 * `SR_PROBE=022be` (`playwright.sr.config.ts`), each test its set's
 * `repeats` times (5).
 *
 * A probe judges nothing, as `probe-022ak.probe.ts` does. It records every
 * window, and computes the rules each page's question names as `advisory`
 * (F1, L1, L2). After each test, pass or fail, one `[probe 022be] {...}`
 * line goes to the job log and the same record is attached as
 * `probe.json`, also when the reader never started (022aw), with the
 * error's chain. A test fails only on the harness's own X0. A dry run
 * (`SR_DRY=1`) checks each page's DOM facts.
 *
 * - status: Save, then, in an unjudged `between` window, focus to Filter
 *   and back to Save, so VoiceOver's last phrase before the repeat is a
 *   button's name (the 022ak probe run's memo, §2.3); then Save again.
 *   Each press empties the regions and writes 750 ms later.
 * - two regions: one press; with `?rewrite`, the toaster's rewrite.
 * - spinner: the label emptied outside any window, then written
 *   (`?different`); or the labelled spinner inserted (`?insert`).
 */
import type { Locator, Page } from "@playwright/test";
import { appears, focusArrives, test, type Sr } from "./fixtures.ts";
import {
  PROBES,
  probeLine,
  probeRecord,
  probeUrl,
  serveProbe,
  type Check022be,
  type ProbeCase,
} from "./probe.ts";
import { reader } from "./reader.ts";
import { F1, L1, L2, type Fault } from "./rules.ts";

const SET = "022be";

type Advisory = Record<string, Fault[]>;
type Body = (
  page: Page,
  sr: Sr,
  c: ProbeCase,
  advisory: Advisory,
) => Promise<void>;

const text = (l: Locator) => l.evaluate((el) => el.textContent ?? "");
const attr = (l: Locator, name: string) =>
  l.evaluate((el, n) => el.getAttribute(n), name);

/** Press Enter on the focused button: one window. */
const enter = (page: Page, sr: Sr, name = "after") =>
  sr.after(() => page.keyboard.press("Enter"), name);

/** Focus `button` outside any window, take the before window, then press it. */
async function press(page: Page, sr: Sr, button: Locator) {
  await button.focus();
  const before = await sr.before();
  const after = await enter(page, sr);
  return { before, after };
}

/**
 * How long focus rests on Filter before it goes back to Save, so its name
 * is said before Save's (`between`).
 */
const BETWEEN_MS = 1_500;

// Rows 18 and 20: the same count again, with other words said between.
const FIRST = "3 results";
const status: Body = async (page, sr, c, advisory) => {
  const mode = c.mode.slice(1) || "w0";
  const save = page.getByRole("button", { name: "Save" });
  const filter = page.getByRole("button", { name: "Filter" });
  const s1 = page.locator("#s1");
  const s2 = page.locator("#s2");
  sr.fact(
    `the page's mode is ${mode}`,
    (await attr(page.locator("body"), "data-mode")) === mode,
  );
  if (mode === "w1")
    sr.fact(
      "the region's aria-relevant holds removals",
      (await attr(s1, "aria-relevant")) === "additions text removals",
    );
  await save.focus();
  const before = await sr.before();
  const first = await enter(page, sr, "first");
  advisory.first = [...L1(first, FIRST), ...L2(before, first, FIRST)];
  await appears(page.locator('body[data-written="1"]'), "the first write", {
    state: "attached",
  });
  sr.fact(`the region says "${FIRST}"`, (await text(s1)) === FIRST);
  // 022be: other words between the two writes, recorded and unjudged, so a
  // repeat is a new phrase to guidepup's log and to the caption panel.
  const between = await sr.after(async () => {
    await filter.focus();
    await focusArrives(filter, "Filter");
    await page.waitForTimeout(BETWEEN_MS);
    await save.focus();
    await focusArrives(save, "Save");
  }, "between");
  advisory.between = [...F1(between, "Filter"), ...F1(between, "Save")];
  await sr.focused(save);
  const again = await enter(page, sr, "again");
  const second = mode === "different" ? "4 results" : FIRST;
  advisory.again = L1(again, second);
  await appears(page.locator('body[data-written="2"]'), "the second write", {
    state: "attached",
  });
  const written = mode === "w3" ? s2 : s1;
  const want = mode === "w2" ? `${FIRST}\u00a0` : second;
  sr.fact(
    `the ${mode === "w3" ? "second" : "same"} region says ${JSON.stringify(want)}`,
    (await text(written)) === want,
  );
  if (mode === "w3")
    sr.fact("the first region is empty", (await text(s1)) === "");
};

// Rows 23 and 24: two regions set in one task, and the toaster's rewrite.
const ERROR = "Error: Couldn't save Record B";
const SUCCESS = "Success: Record A saved";
type Write = { region: string; text: string; task: number };
const twoRegions: Body = async (page, sr, c, advisory) => {
  const rewrite = c.mode === "?rewrite";
  sr.fact(
    `the page's mode is ${rewrite ? "rewrite" : "same-task"}`,
    (await attr(page.locator("body"), "data-mode")) ===
      (rewrite ? "rewrite" : "same-task"),
  );
  const { after } = await press(
    page,
    sr,
    page.getByRole("button", { name: "Save two records" }),
  );
  advisory.after = [...L1(after, ERROR), ...L1(after, SUCCESS)];
  if (rewrite)
    await appears(
      page.locator("body[data-rewritten]"),
      "the status's rewrite, emptied",
      { state: "attached" },
    );
  const writes = await page.evaluate(
    () => (window as unknown as { probeWrites: Write[] }).probeWrites,
  );
  const want: Write[] = rewrite
    ? [
        { region: "polite", text: SUCCESS, task: 1 },
        { region: "assertive", text: ERROR, task: 1 },
        { region: "polite", text: "", task: 2 },
        { region: "assertive", text: "", task: 2 },
        { region: "polite", text: SUCCESS, task: 3 },
        { region: "polite", text: "", task: 4 },
      ]
    : [
        { region: "assertive", text: ERROR, task: 1 },
        { region: "polite", text: SUCCESS, task: 1 },
      ];
  sr.fact(
    rewrite
      ? "the status, then the alert, in one task; both emptied; the status written again, then emptied"
      : "the alert, then the status, in one task",
    JSON.stringify(writes) === JSON.stringify(want),
  );
};

// Row 21, and the item's own path: a changed label, or the spinner inserted.
const SHOWN = "Loading runs";
const CHANGED = "Loading builds";
const spinner: Body = async (page, sr, c, advisory) => {
  const insert = c.mode === "?insert";
  const region = page.locator('[data-slot="spinner"][role="status"]');
  const label = page.locator("#l");
  if (insert)
    sr.fact("no spinner is in the page before", (await region.count()) === 0);
  else {
    sr.fact(`the label at load says "${SHOWN}"`, (await text(label)) === SHOWN);
    await label.evaluate((el) => (el.textContent = ""));
  }
  const before = await sr.before();
  const after = await sr.after(() =>
    insert
      ? page.evaluate(() =>
          (window as unknown as { probeInsert: () => void }).probeInsert(),
        )
      : label.evaluate((el, t) => (el.textContent = t), CHANGED),
  );
  advisory.after = [...L1(after, CHANGED), ...L2(before, after, CHANGED)];
  sr.fact(
    `the spinner's status says "${CHANGED}"`,
    (await region.count()) === 1 && (await text(region)) === CHANGED,
  );
  if (insert)
    sr.fact(
      "the spinner was inserted with its label",
      JSON.stringify(
        await page.evaluate(
          () =>
            (window as unknown as { probeInserted: string[] }).probeInserted,
        ),
      ) === JSON.stringify([CHANGED]),
    );
};

const BODIES: Record<Check022be, { what: string; body: Body }> = {
  status: { what: "the same status text twice, words between", body: status },
  "two-regions": {
    what: "an alert and a status in one task",
    body: twoRegions,
  },
  spinner: { what: "the spinner's label changed or inserted", body: spinner },
};

/**
 * Each case, by its test's title, and each running test's advisory faults
 * and `Sr`, for `afterEach`. 022aw: the hook asks for no fixture and finds
 * its case by title, so a test whose reader never started still prints
 * its record, with its status and the error's chain.
 */
const CASES = new Map<string, ProbeCase>();
const RUNS = new Map<string, { advisory: Advisory; sr: Sr }>();
const READER = reader();

// One test is one shard's unit. The reader is still one at a time: the
// config keeps one worker.
test.describe.configure({ mode: "parallel" });

test.afterEach(async ({}, info) => {
  const run = RUNS.get(info.testId);
  RUNS.delete(info.testId);
  const record = probeRecord(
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
  );
  console.log(probeLine(SET, record));
  await info.attach("probe.json", {
    body: JSON.stringify(record, null, 2),
    contentType: "application/json",
  });
});

for (const c of PROBES[SET].cases) {
  const { what, body } = BODIES[c.check];
  const title = `${c.check} ${c.page}${c.mode}: ${what}`;
  CASES.set(title, c);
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
      await body(page, sr, c, advisory);
      // A real run judges no speech; a dry run checks the DOM facts.
      await sr.judge([]);
    },
  );
}
