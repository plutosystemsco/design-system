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
