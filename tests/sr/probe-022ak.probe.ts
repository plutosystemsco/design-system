/**
 * 022ak: a probe set for run 9's rows, on eight bare-HTML pages served from
 * its folder by `page.route` (`probe.ts`). Loaded only when
 * `SR_PROBE=022ak` (`playwright.sr.config.ts`), each test its set's
 * `repeats` times (3).
 *
 * A probe judges nothing, as `probe-019f.probe.ts` does. It records every
 * window, and computes the rules each page's question names as `advisory`
 * (F1, T1, L1, L2, L3). After each test, pass or fail, one `[probe 022ak]
 * {...}` line goes to the job log and the same record is attached as
 * `probe.json`; also when the reader never started (022aw), with the
 * error's chain. A test fails only on the harness's own X0. A dry run
 * (`SR_DRY=1`) checks each page's DOM facts.
 *
 * - pagination, tooltip, at load: focus leaves (`away`, as tooltip T1),
 *   then lands on the target, by script.
 * - status: Save twice; each press empties the regions and writes 750 ms
 *   later.
 * - spinner: the label emptied outside any window, then written.
 * - two regions, alert names, insertion: one press.
 * - second submit: two presses; the old content node goes.
 */
import type { Locator, Page } from "@playwright/test";
import { appears, test, type Sr } from "./fixtures.ts";
import {
  PROBES,
  probeLine,
  probeRecord,
  probeUrl,
  serveProbe,
  type Check022ak,
  type ProbeCase,
} from "./probe.ts";
import { reader } from "./reader.ts";
import { F1, L1, L2, L3, T1, type Fault } from "./rules.ts";

const SET = "022ak";

type Advisory = Record<string, Fault[]>;
type Body = (
  page: Page,
  sr: Sr,
  c: ProbeCase,
  advisory: Advisory,
) => Promise<void>;

/** The case's query, as the page reads it. */
const query = (c: ProbeCase) => new URLSearchParams(c.mode);
const isFocused = (el: Element) => el === document.activeElement;
const text = (l: Locator) => l.evaluate((el) => el.textContent ?? "");
const attr = (l: Locator, name: string) =>
  l.evaluate((el, n) => el.getAttribute(n), name);
/** L1 and L3 of one message, in one window. */
const whole = (after: string[], message: string) => [
  ...L1(after, message),
  ...L3(after, message),
];

/** Move focus off whatever the reader's helper left it on, as tooltip T1 does. */
const away = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

/** Focus `target` by script, after an `away` window. */
async function focusWindow(
  page: Page,
  sr: Sr,
  target: Locator,
): Promise<string[]> {
  await sr.after(() => away(page), "away");
  const after = await sr.after(() => target.focus(), "focus");
  await sr.focused(target);
  return after;
}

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

// Row 5: the button's focus phrase, by variant.
const pagination: Body = async (page, sr, c, advisory) => {
  const target = page.locator("#target");
  const variant = c.mode.slice(1);
  sr.fact(
    `the button is variant ${variant}`,
    (await attr(target, "data-variant")) === variant,
  );
  const after = await focusWindow(page, sr, target);
  advisory.focus = F1(after, "Previous page");
};

// Row 6: the description before focus, at focus, or later.
const TRIGGER = "Deploy";
const TIP = "Deploys main to production";
const tooltip: Body = async (page, sr, c, advisory) => {
  const trigger = page.locator("#trigger");
  const before = c.mode === "?before";
  sr.fact(
    `aria-describedby is ${before ? "set" : "absent"} before focus`,
    ((await attr(trigger, "aria-describedby")) === "tip") === before,
  );
  // The review's finding 1: when the description lands, against the focus
  // event. A listener added after the page's own reads it during the focus
  // handlers and at the first microtask after them, as Kuiper's tooltip
  // (bits-ui 2.20.2) sets it: absent, then present, in the focus's task.
  await trigger.evaluate((el) => {
    const w = window as unknown as { probeTiming?: object };
    el.addEventListener(
      "focus",
      () => {
        const during = el.hasAttribute("aria-describedby");
        queueMicrotask(() => {
          w.probeTiming = {
            during,
            microtask: el.hasAttribute("aria-describedby"),
          };
        });
      },
      { once: true },
    );
  });
  const after = await focusWindow(page, sr, trigger);
  advisory.focus = T1(after, TRIGGER, TIP);
  const timing = await page.evaluate(
    () =>
      (window as unknown as { probeTiming?: Record<string, boolean> })
        .probeTiming,
  );
  // ?before and ?atfocus: set during the handlers; ?later: Kuiper's timing.
  const during = c.mode !== "?later";
  sr.fact(
    `the description is ${during ? "set" : "absent"} during the focus handlers`,
    timing?.during === during,
  );
  sr.fact(
    "the description is set at the first microtask after the focus handlers",
    timing?.microtask === true,
  );
  await appears(
    page.locator('#trigger[aria-describedby="tip"]'),
    "the trigger's description",
    { state: "attached" },
  );
  sr.fact(
    "the description names the tip's text",
    (await text(page.locator("#tip"))) === TIP,
  );
};

// Rows 18 and 20: the same count again, and the workarounds.
const FIRST = "3 results";
const status: Body = async (page, sr, c, advisory) => {
  const mode = c.mode.slice(1) || "w0";
  const save = page.getByRole("button", { name: "Save" });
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
  const again = await enter(page, sr, "again");
  const second = mode === "different" ? "4 results" : FIRST;
  advisory.again = L1(again, second);
  await appears(page.locator('body[data-written="2"]'), "the second write", {
    state: "attached",
  });
  const written = mode === "w3" ? s2 : s1;
  const want = mode === "w2" ? `${FIRST} ` : second;
  sr.fact(
    `the ${mode === "w3" ? "second" : "same"} region says ${JSON.stringify(want)}`,
    (await text(written)) === want,
  );
  if (mode === "w3")
    sr.fact("the first region is empty", (await text(s1)) === "");
};

// Row 21: the label written back the same, or as different words.
const spinner: Body = async (page, sr, c, advisory) => {
  const label = page.locator("#l");
  const words = c.mode === "?different" ? "Loading builds" : "Loading runs";
  await label.evaluate((el) => (el.textContent = ""));
  const before = await sr.before();
  const after = await sr.after(() =>
    label.evaluate((el, t) => (el.textContent = t), words),
  );
  advisory.after = [...L1(after, words), ...L2(before, after, words)];
  sr.fact(`the label says "${words}"`, (await text(label)) === words);
};

// Rows 23 and 24: two regions set in one task.
const ERROR = "Error: Couldn't save Record B";
const SUCCESS = "Success: Record A saved";
const twoRegions: Body = async (page, sr, _c, advisory) => {
  const { after } = await press(
    page,
    sr,
    page.getByRole("button", { name: "Save two records" }),
  );
  advisory.after = [...L1(after, ERROR), ...L1(after, SUCCESS)];
  sr.fact(
    "the alert holds the error",
    (await text(page.locator("#assertive"))) === ERROR,
  );
  sr.fact(
    "the status holds the success",
    (await text(page.locator("#polite"))) === SUCCESS,
  );
};

// Row 2: five message forms, alone, together, and in the summary's shape.
const TITLE = "There is a problem";
const FORMS = [
  "Alpha message one",
  "Bravo message two",
  "Charlie message three",
  "Delta message four",
  "Echo message five",
];
const alertNames: Body = async (page, sr, c, advisory) => {
  const q = query(c);
  const only = Number(q.get("only")) || 0;
  const show = page.getByRole("button", { name: "Show" });
  const { after } = await press(page, sr, show);
  const shown = FORMS.filter((_, i) => !only || i + 1 === only);
  advisory.after = [TITLE, ...shown].flatMap((m) => whole(after, m));
  await appears(page.getByRole("alert"), "the alert");
  sr.fact(
    `the alert holds ${shown.length} message(s)`,
    (await page.locator('[role="alert"] li').count()) === shown.length,
  );
  if (q.has("summary")) await sr.focused(page.locator("#root"));
  else sr.fact("focus stays on Show", await show.evaluate(isFocused));
};

// Page I: C with G, its ids fixed.
const MESSAGE = "We could not create your project. Try again.";
const ERRORS = [
  "Enter a project name",
  "Enter the owner's email address",
  "Choose who can see the project",
];
const submit = (page: Page) =>
  page.getByRole("button", { name: "Create project" });
const root = (page: Page) => page.locator("#summary");
const content = (page: Page) => page.locator('#summary [data-slot="content"]');
const said = (c: ProbeCase) => [
  TITLE,
  ...(query(c).has("message") ? [MESSAGE] : []),
  ...ERRORS,
];

/** The facts of page I's summary after a submit: its role, name, description and ids. */
async function summaryFacts(page: Page, sr: Sr, c: ProbeCase): Promise<void> {
  await appears(content(page), "the summary's content node");
  await sr.focused(root(page));
  sr.fact(
    'the root is a group named "Error summary"',
    (await attr(root(page), "role")) === "group" &&
      (await attr(root(page), "aria-label")) === "Error summary",
  );
  const want = query(c).has("message")
    ? "summary-title summary-message"
    : "summary-title";
  sr.fact(
    `the alert is described by ${want}`,
    (await attr(content(page), "role")) === "alert" &&
      (await attr(content(page), "aria-describedby")) === want,
  );
  sr.fact(
    "each id is in the page once",
    await page.evaluate(
      (ids) =>
        ids.every((id) => document.querySelectorAll(`#${id}`).length < 2),
      ["summary-title", "summary-message"],
    ),
  );
}

const insertion: Body = async (page, sr, c, advisory) => {
  const { before, after } = await press(page, sr, submit(page));
  advisory.after = [
    ...said(c).flatMap((m) => whole(after, m)),
    ...L2(before, after, TITLE),
  ];
  await summaryFacts(page, sr, c);
};

const secondSubmit: Body = async (page, sr, c, advisory) => {
  await submit(page).focus();
  await enter(page, sr, "first");
  await appears(content(page), "the summary's content node");
  const old = await content(page).elementHandle();
  // Back to the button, outside any window, as 019f's K2 does.
  await submit(page).focus();
  const after = await enter(page, sr, "second");
  advisory.second = said(c).flatMap((m) => whole(after, m));
  sr.fact(
    "the old content node is disconnected",
    !(await old!.evaluate((n) => n.isConnected)),
  );
  await summaryFacts(page, sr, c);
};

// 019f decision 4: the summary at load, focused by the app.
const atLoad: Body = async (page, sr, c, advisory) => {
  const q = query(c);
  sr.fact(
    "no element has a live role",
    (await page.locator('[role="alert"], [role="status"]').count()) === 0,
  );
  sr.fact(
    "the content node has no description",
    (await attr(content(page), "aria-describedby")) === null,
  );
  const named = q.has("cg");
  sr.fact(
    named
      ? 'the root is a group named "Error summary"'
      : "the root has no role",
    named
      ? (await attr(root(page), "role")) === "group" &&
          (await attr(root(page), "aria-label")) === "Error summary"
      : (await attr(root(page), "role")) === null,
  );
  const describes = q.has("describe-root")
    ? q.has("message")
      ? "summary-title summary-message"
      : "summary-title"
    : null;
  sr.fact(
    `the root's description is ${describes ?? "absent"}`,
    (await attr(root(page), "aria-describedby")) === describes,
  );
  const after = await focusWindow(page, sr, root(page));
  advisory.focus = whole(after, TITLE);
};

const BODIES: Record<Check022ak, { what: string; body: Body }> = {
  pagination: { what: "focus lands on Previous page", body: pagination },
  tooltip: { what: "focus lands on the described trigger", body: tooltip },
  status: { what: "the same status text twice", body: status },
  spinner: { what: "the spinner's label written", body: spinner },
  "two-regions": {
    what: "an alert and a status in one task",
    body: twoRegions,
  },
  "alert-names": { what: "the alert's five message forms", body: alertNames },
  insertion: { what: "page I's insertion", body: insertion },
  "second-submit": {
    what: "page I's unchanged second submit",
    body: secondSubmit,
  },
  "at-load": { what: "the summary at load, focused", body: atLoad },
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
