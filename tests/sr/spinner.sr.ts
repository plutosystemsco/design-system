/**
 * 022 decision 12: `spinner`. With a label it stands alone, and its label is
 * said from a status region. No page changes a labelled spinner's label
 * after load, so the test does: it empties the label (outside any window),
 * then, as the action, writes a label the page did not show. The region is
 * in the page throughout, so its change is spoken whole (L1), and not
 * before (L2). Test code only; no site file changes.
 *
 * 022bc: the label written is a change. Writing back the label shown at
 * load asked for a repeat, which VoiceOver with Chrome does not read (the
 * 022ak probe run's memo, row 21, §3.2: 0 of 3 the same, 3 of 3 changed);
 * a repeat is S2's and S4's case (rows 18 and 20), not this test's.
 */
import type { Page } from "@playwright/test";
import { appears, declared, test } from "./fixtures.ts";
import { L1, L2 } from "./rules.ts";

const PATH = "/example/spinner/variants/";
/** The label the page shows at load. */
const SHOWN = "Loading runs";
/** The label the test writes: a change, as the probe's `?different`. */
const CHANGED = "Loading builds";

/** The labelled spinner's visually hidden label, inside its status region. */
const label = (page: Page, text = SHOWN) =>
  page.locator('span[data-slot="spinner"] .sr-only', { hasText: text });

/** Writes `text` into the label, found empty or as the page shows it. */
const setLabel = (page: Page, text: string) =>
  page.evaluate(
    ([shown, t]) => {
      const el = [
        ...document.querySelectorAll('span[data-slot="spinner"] .sr-only'),
      ].find((e) => e.textContent === "" || e.textContent === shown);
      if (el) el.textContent = t!;
    },
    [SHOWN, text],
  );

test(
  "a labelled spinner's status region speaks its label when it changes, and not before",
  declared("spinner", ["L1", "L2"]),
  async ({ page, sr }) => {
    await sr.open(PATH);
    await appears(label(page), "the spinner's label", { state: "attached" });
    const atLoad = await label(page).textContent();
    sr.fact(
      `the label written differs from the label at load, ${JSON.stringify(atLoad)}`,
      atLoad !== CHANGED,
    );
    await setLabel(page, "");
    const before = await sr.before();
    const after = await sr.after(() => setLabel(page, CHANGED));
    sr.fact(
      `the label says ${JSON.stringify(CHANGED)}`,
      (await label(page, CHANGED).textContent()) === CHANGED,
    );
    await sr.judge(L1(after, CHANGED), L2(before, after, CHANGED));
  },
);

/**
 * 022bl: the item's own path. An app shows a labelled spinner when loading
 * starts, so the spinner enters the page with its label: the 022be probe
 * run heard that in no pair (0 of 20). The spinner's region now enters
 * empty and takes its label two frames later. The window's action presses
 * the example's button, which inserts the labelled spinner; its label is
 * spoken whole (L1), and not before (L2).
 */
const APPEARS = "/example/spinner/appears/";
/** The label the example's spinner appears with. */
const INSERTED = "Loading builds";

test(
  "a labelled spinner that appears speaks its label, and not before",
  declared("spinner", ["L1", "L2"]),
  async ({ page, sr }) => {
    await sr.open(APPEARS);
    const load = page.getByRole("button", { name: "Load builds", exact: true });
    const region = page.locator('span[data-slot="spinner"][role="status"]');
    sr.fact(
      "no labelled spinner is in the page before the press",
      (await region.count()) === 0,
    );
    // Focus the button outside any window: its name is not the label.
    await load.focus();
    const before = await sr.before();
    const after = await sr.after(() => page.keyboard.press("Enter"));
    sr.fact(
      `the spinner's region is in the page and says ${JSON.stringify(INSERTED)}`,
      await appears(
        region.filter({ hasText: INSERTED }),
        "the spinner's labelled region",
        { state: "attached" },
      ),
    );
    await sr.judge(L1(after, INSERTED), L2(before, after, INSERTED));
  },
);
