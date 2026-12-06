/**
 * 026 decision 20, step D2 (built at 022's merge, the review's finding 7):
 * `toast`, under a screen reader. Two announcers, rendered from the first
 * paint: the polite `toaster-status` (success, info, caution, neutral, the
 * promise's result) and the assertive `toaster-alert` (errors). F8 moves
 * focus into the region; Escape leaves it for the element that had focus.
 *
 * `hears` names the part each test judges, so the `toast-alert` mutation
 * expects exactly the tests that hear the assertive announcer (S2, S10).
 * A1, in `app-shell.sr.ts`, hears the shell's toaster (026 D1).
 */
import type { Page } from "@playwright/test";
import { appears, declared, focusArrives, test } from "./fixtures.ts";
import { B1, F1, L1, L2, L3, L4, U1 } from "./rules.ts";

/** The toast's parts a test may hear (026 decision 20). */
export const PARTS = ["assertive", "polite", "focus"];

const RAISE = "/example/toast/raise/";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first();

/** Focus a control outside any window, so its name is not the message. */
async function ready(page: Page, name: string): Promise<void> {
  await button(page, name).focus();
}
const press = (page: Page) => page.keyboard.press("Enter");

test(
  "S1 polite: Save's success is spoken whole, once, and not before",
  declared("toast", ["L1", "L2", "L3"], ["toast:polite"]),
  async ({ page, sr }) => {
    await sr.open(RAISE);
    await ready(page, "Save");
    const before = await sr.before();
    const after = await sr.after(() => press(page));
    const message = "Success: Project saved";
    await sr.judge(
      L1(after, message),
      L2(before, after, message),
      L3(after, message),
    );
  },
);

test(
  "S2 assertive: the error is spoken whole",
  declared("toast", ["L1"], ["toast:assertive"]),
  async ({ page, sr }) => {
    await sr.open(RAISE);
    await ready(page, "Save with an error");
    const after = await sr.after(() => press(page));
    await sr.judge(L1(after, "Error: Couldn't save. Check your connection"));
  },
);

test(
  "S3 not the buttons: the action toast's words are spoken, and no Dismiss",
  declared("toast", ["L1", "U1"], ["toast:polite"]),
  async ({ page, sr }) => {
    await sr.open("/example/toast/action/");
    await ready(page, "Delete message");
    const after = await sr.after(() => press(page));
    // 022q decision 6: the example's whole text, title, description and
    // hint (026 decision 10), as spoken forms (decision 5): NVDA says "F 8".
    const words = (key: string) =>
      `Message deleted. "Launch window moved" is in Trash. Press ${key}, or go to Notifications, to reach Undo`;
    await sr.judge(
      L1(after, [words("F8"), words("F 8")]),
      U1(after, "Dismiss"),
    );
  },
);

test(
  "S4 repeat: Save twice, 3 s apart, is spoken twice",
  declared("toast", ["L1", "L4"], ["toast:polite"]),
  async ({ page, sr }) => {
    await sr.open(RAISE);
    await ready(page, "Save");
    const message = "Success: Project saved";
    // 022ac: every text the polite announcer holds, logged from here on,
    // outside any window, so the repeat's no-break space can be read after
    // the announcer has emptied again.
    await page.evaluate(() => {
      const el = document.querySelector('[data-slot="toaster-status"]')!;
      const log: string[] = [];
      (window as unknown as { politeWrites: string[] }).politeWrites = log;
      new MutationObserver(() => log.push(el.textContent ?? "")).observe(el, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    });
    const first = await sr.after(() => press(page), "first");
    await ready(page, "Save");
    const second = await sr.after(() => press(page), "second");
    const said = await page
      .waitForFunction(
        () => {
          const log = (window as unknown as { politeWrites: string[] })
            .politeWrites;
          const out = log.filter(Boolean);
          return out.length >= 2 ? out : null;
        },
        undefined,
        { timeout: 10_000 },
      )
      .then(
        (h) => h.jsonValue() as Promise<string[]>,
        () => [] as string[],
      );
    // The repeat ends in a no-break space, so it is a change every pair
    // reads (the 022be probe run's W2). The announcer's text ends in a full
    // stop, which the rules do not hear.
    sr.fact(
      `the announcer says the message, then the message and U+00A0 (said ${JSON.stringify(said)})`,
      said.length === 2 &&
        said[0]!.startsWith(message) &&
        said[1] === `${said[0]}\u00a0`,
    );
    const l1 = L1(first, message);
    await sr.judge(l1, L4(second, message, l1.length === 0));
  },
);

test(
  "S5 F8: focus moves into the notifications, and Newest first is spoken",
  declared("toast", ["F1"], ["toast:focus"]),
  async ({ page, sr }) => {
    await sr.open("/example/toast/keyboard/");
    await ready(page, "Raise two");
    await sr.after(() => press(page), "raise");
    const after = await sr.after(() => page.keyboard.press("F8"), "f8");
    await sr.judge(F1(after, "Newest first"));
  },
);

/**
 * 022q decision 6: the success toast leaves after at least 6 s (026), so
 * S6 waits, at most 10 s, until it is gone, and records that. Then only
 * the action toast is left, and the Escape after F8 and Tab closes it and
 * returns focus: that Escape's window is judged.
 */
const GONE_MS = 10_000;

test(
  "S6 Escape: once the success toast is gone, F8, Tab, Escape returns to the trigger, which is spoken",
  declared("toast", ["F1"], ["toast:focus"]),
  async ({ page, sr }) => {
    await sr.open("/example/toast/keyboard/");
    await ready(page, "Raise two");
    const success = page.locator('[data-slot="toast"][data-kind="success"]');
    // The change review, finding 8: a locator that matches nothing is
    // "detached" at once, so first record that the success toast appeared.
    // It is read inside the raise action, before its own 6 s can run out.
    let appeared = false;
    await sr.after(async () => {
      await press(page);
      appeared = await success
        .first()
        .waitFor({ state: "attached", timeout: 2_000 })
        .then(
          () => true,
          () => false,
        );
    }, "raise");
    sr.fact("the success toast appeared on the raise", appeared);
    sr.fact(
      "the success toast is gone before F8",
      await success
        .first()
        .waitFor({ state: "detached", timeout: GONE_MS })
        .then(
          () => true,
          () => false,
        ),
    );
    // 022at: each key waits, bounded, for its focus: F8 for the list, Tab
    // for Undo, the action toast's first button (026 decision 15). A key
    // the page has not acted on, or the reader took, fails here as X0
    // naming it and where focus was, not at the Escape. The window is not
    // judged, so the test judges what it judged.
    await sr.after(async () => {
      await page.keyboard.press("F8");
      await focusArrives(
        page.locator('[data-slot="toaster-list"]'),
        "the notifications list, after F8,",
      );
      await page.keyboard.press("Tab");
      await focusArrives(
        page
          .locator('[data-slot="toaster"]')
          .getByRole("button", { name: "Undo", exact: true }),
        '"Undo", after Tab,',
      );
    }, "into");
    const after = await sr.after(() => page.keyboard.press("Escape"), "escape");
    await sr.focused(button(page, "Raise two"));
    await sr.judge(F1(after, "Raise two"));
  },
);

test(
  "S7 fast promise: Saving is never spoken, the result is",
  declared("toast", ["U1", "L1"], ["toast:polite"]),
  async ({ page, sr }) => {
    await sr.open("/example/toast/promise/");
    await ready(page, "Save quickly");
    const after = await sr.after(() => press(page));
    await sr.judge(U1(after, "Saving"), L1(after, "Success: Saved"));
  },
);

test(
  "S8 after the title: the next page's title comes before the toast",
  declared("toast", ["B1"], ["toast:polite"]),
  async ({ page, sr }) => {
    await sr.open("/example/toast/route/");
    await ready(page, "Create project");
    const after = await sr.after(() => press(page));
    const title = await page.title();
    await sr.judge(B1(after, title, "Success: Project created"));
  },
);

// `hears` holds `toast:polite` only: `alert-dialog` is no dependency of `toast`
// (022 decision 12), so 026's table entry for it is not kept.
test(
  "S9 a modal holds: focus returns to the trigger before the success",
  declared("toast", ["B1", "L1"], ["toast:polite"]),
  async ({ page, sr }) => {
    await sr.open("/example/toast/from-a-dialog/");
    await ready(page, "Delete project");
    await sr.after(async () => {
      await press(page);
      await appears(page.getByRole("alertdialog"), "the alert dialog");
    }, "open");
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Delete project" })
      .focus();
    const after = await sr.after(() => press(page));
    const message = "Success: Project deleted";
    await sr.judge(B1(after, "Delete project", message), L1(after, message));
  },
);

test(
  "S10 both channels: the error and the success are each spoken whole",
  declared("toast", ["L1"], ["toast:assertive", "toast:polite"]),
  async ({ page, sr }) => {
    await sr.open(RAISE);
    await ready(page, "Save two records");
    const after = await sr.after(() => press(page));
    await sr.judge(
      L1(after, "Error: Couldn't save Record B"),
      L1(after, "Success: Record A saved"),
    );
  },
);
