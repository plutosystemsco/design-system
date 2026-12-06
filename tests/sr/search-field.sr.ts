/**
 * 027 decision 11: `search-field`, under a screen reader. Its hidden status
 * speaks the result count once typing pauses (750 ms) and the count is for
 * what is typed now; Clear empties the field and returns focus to the
 * input, whose name is spoken.
 *
 * S4 uses `026`'s `unspoken` rule (U1): the late server example must never
 * speak an older query's count.
 */
import type { Page } from "@playwright/test";
import { appears, declared, test } from "./fixtures.ts";
import { F1, L1, L2, L3, U1 } from "./rules.ts";

/** The search field's parts a test may hear (027 decision 11). */
export const PARTS = ["status", "input"];

const FILTER = "/example/search-field/filter/";
const box = (page: Page) =>
  page.getByRole("searchbox", { name: "Search projects", exact: true });
/** The field's hidden status, where the count is said. */
const status = (page: Page) =>
  page.locator('[data-slot="search-field-status"]').first();

test(
  "S1 the count: typing des speaks 3 results after the pause, once, and not before",
  declared("search-field", ["L1", "L2", "L3"], ["search-field:status"]),
  async ({ page, sr }) => {
    await sr.open(FILTER);
    await box(page).focus();
    const before = await sr.before();
    const after = await sr.after(() => page.keyboard.type("des"));
    const message = "3 results";
    await sr.judge(
      L1(after, message),
      L2(before, after, message),
      L3(after, message),
    );
  },
);

test(
  "S2 the count again: one more letter with the same count is spoken again",
  declared("search-field", ["L1"], ["search-field:status"]),
  async ({ page, sr }) => {
    await sr.open(FILTER);
    await box(page).focus();
    await sr.after(() => page.keyboard.type("des"), "first");
    // Outside any window: the first count has been written (a dry window
    // is shorter than the pause), so "i" asks for a repeat.
    const count = status(page).filter({ hasText: "3 results" });
    await appears(count, "the first count", { state: "attached" });
    const second = await sr.after(() => page.keyboard.type("i"), "second");
    await appears(count, "the second count", { state: "attached" });
    // 022ac: the repeat ends in a no-break space, so it is a change every
    // pair reads (the 022be probe run's W2).
    sr.fact(
      'the second count is "3 results" and U+00A0',
      (await status(page).textContent()) === "3 results\u00a0",
    );
    await sr.judge(L1(second, "3 results"));
  },
);

test(
  "S3 Clear: focus returns to the input, whose name is spoken",
  declared("search-field", ["F1"], ["search-field:input"]),
  async ({ page, sr }) => {
    await sr.open(FILTER);
    await box(page).focus();
    await sr.after(() => page.keyboard.type("des"), "type");
    await page.getByRole("button", { name: "Clear search" }).focus();
    const after = await sr.after(() => page.keyboard.press("Enter"));
    await sr.focused(box(page));
    await sr.judge(F1(after, "Search projects"));
  },
);

test(
  "S4 the late count: the server's count is spoken when it arrives, and no older count",
  declared("search-field", ["L1", "U1"], ["search-field:status"]),
  async ({ page, sr }) => {
    await sr.open("/example/search-field/from-a-server/");
    await box(page).focus();
    // The review's finding 6: "de" is asked at its pause (750 ms) and
    // answered at 1,150 ms, after "s" is typed at 900 ms. That late
    // "12 results" belongs to "de", so it must stay unspoken.
    const after = await sr.after(async () => {
      await page.keyboard.type("de");
      await page.waitForTimeout(900);
      await page.keyboard.type("s");
    });
    await sr.judge(L1(after, "3 results"), U1(after, "12 results"));
  },
);
