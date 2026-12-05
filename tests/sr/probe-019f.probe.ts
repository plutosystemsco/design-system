/**
 * 022ag: the 019f memo's probes (§8.3), on its seven bare-HTML pages,
 * served from its folder by `page.route` (`probe.ts`). Loaded only when
 * `SR_PROBE=019f` (`playwright.sr.config.ts`), each test three times.
 *
 * A probe judges nothing. It records every window, and computes the rules
 * the memo names as `advisory`: L1 and L3 for the title and every message,
 * L2 for the title, F1 for each link's field. After each test, pass or
 * fail, one `[probe 019f] {...}` line goes to the job log and the same
 * record is attached as `probe.json`; 022aw: also when the reader never
 * started, with the error's chain. A test fails only on the harness's
 * own X0 (the page did not open, the reader did not reach it, NVDA's mode
 * is unknown). A dry run (`SR_DRY=1`) checks the DOM facts.
 *
 * - K1, the insertion, then K5, the walk: eight steps, NVDA in browse mode.
 * - K2, the unchanged second submit: the old content node goes.
 * - K3, each link focuses its field.
 * - K4, the alert alone (`?nofocus`): focus stays on the button.
 */
import type { Page } from "@playwright/test";
import { appears, test, type Sr } from "./fixtures.ts";
import {
  PROBES,
  probeLine,
  probeRecord,
  probeUrl,
  serveProbe,
  type ProbeCase,
  type ProbeCheck,
} from "./probe.ts";
import { reader } from "./reader.ts";
import { F1, L1, L2, L3, type Fault } from "./rules.ts";

const SET = "019f";

// The pages' own texts (each page's script).
const TITLE = "There is a problem";
const MESSAGE = "We could not create your project. Try again.";
const ERRORS = [
  "Enter a project name",
  "Enter the owner's email address",
  "Choose who can see the project",
];
const LINKS = [
  { text: ERRORS[0]!, field: "Project name" },
  { text: ERRORS[1]!, field: "Owner email" },
  { text: ERRORS[2]!, field: "Only me" },
];
/** K5: the steps taken from where the focus move left the reader. */
const WALK = 8;

const button = (page: Page) =>
  page.getByRole("button", { name: "Create project" });
const root = (page: Page) => page.locator("#summary");
const content = (page: Page) => page.locator('#summary [data-slot="content"]');

/** Focus the submit button, outside any window. */
const ready = (page: Page) => button(page).focus();
/** Submit, from the focused button. */
const submit = (page: Page) => page.keyboard.press("Enter");

/** The memo's `M`: the three messages, and the paragraph in `?message`. */
const messages = (c: ProbeCase) => [
  TITLE,
  ...(c.mode === "?message" ? [MESSAGE] : []),
  ...ERRORS,
];
/** L1 and L3 for the title and each of `M`, in one window. */
const whole = (after: string[], c: ProbeCase) =>
  messages(c).flatMap((m) => [...L1(after, m), ...L3(after, m)]);

type Advisory = Record<string, Fault[]>;
type Body = (
  page: Page,
  sr: Sr,
  c: ProbeCase,
  advisory: Advisory,
) => Promise<void>;

const isFocused = (el: Element) => el === document.activeElement;

/** K1 and K4: the insertion; after K1, K5's walk. */
const insertion: Body = async (page, sr, c, advisory) => {
  await ready(page);
  const before = await sr.before();
  const after = await sr.after(() => submit(page));
  advisory.after = [...whole(after, c), ...L2(before, after, TITLE)];
  await appears(content(page), "the summary's content node");
  if (c.mode === "?nofocus")
    sr.fact(
      "focus stays on the submit button",
      await button(page).evaluate(isFocused),
    );
  else await sr.focused(root(page));
  if (c.check !== "K1") return;
  await sr.browseMode("walk");
  await sr.steps(WALK, { name: "walk" });
};

/** K2: the unchanged second submit replaces the content node. */
const second: Body = async (page, sr, c, advisory) => {
  await ready(page);
  await sr.after(() => submit(page), "first");
  await appears(content(page), "the summary's content node");
  await ready(page);
  const old = await content(page).elementHandle();
  const after = await sr.after(() => submit(page), "second");
  advisory.second = whole(after, c);
  sr.fact(
    "the old content node is disconnected",
    !(await old!.evaluate((n) => n.isConnected)),
  );
  await appears(content(page), "the new content node");
  await sr.focused(root(page));
};

/** K3: each link moves focus to its field. */
const links: Body = async (page, sr, _c, advisory) => {
  await ready(page);
  await sr.after(() => submit(page), "insertion");
  for (const link of LINKS) {
    await root(page).getByRole("link", { name: link.text }).focus();
    const name = `link: ${link.text}`;
    const after = await sr.after(() => page.keyboard.press("Enter"), name);
    advisory[name] = F1(after, link.field);
    sr.fact(
      `${link.field} is focused`,
      await page.getByLabel(link.field, { exact: true }).evaluate(isFocused),
    );
  }
};

const BODIES: Record<ProbeCheck, { what: string; body: Body }> = {
  K1: { what: "the insertion, then the walk", body: insertion },
  K2: { what: "the unchanged second submit", body: second },
  K3: { what: "each link moves focus to its field", body: links },
  K4: { what: "the alert alone, no focus move", body: insertion },
};

/**
 * Each case, by its test's title, and each running test's advisory faults
 * and `Sr`, for `afterEach`. 022aw: the hook asks for no fixture and finds
 * its case by title, so a test whose reader never started (guidepup's
 * `screenReader` fixture threw before the body ran) still prints its
 * record, with its status and the error's chain.
 */
const CASES = new Map<string, ProbeCase>();
const RUNS = new Map<string, { advisory: Advisory; sr: Sr }>();
const READER = reader();

// One test is one shard's unit (the file alone would be one). The reader
// is still one at a time: the config keeps one worker.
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

for (const c of PROBES[SET]!.cases) {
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
