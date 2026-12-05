/**
 * 022 decision 12: `dropdown-menu`, a portal menu with a sub-menu. Not
 * modal: O1 opening speaks its first item; O3 Escape returns to the
 * trigger, spoken and focused; O3s a sub-menu's Escape speaks its parent
 * item, which has focus.
 */
import type { Page } from "@playwright/test";
import { appears, declared, focusArrives, test } from "./fixtures.ts";
import { O1, O3, O3s } from "./rules.ts";

const PATH = "/example/dropdown-menu/keyboard/";
const TRIGGER = "Account";
const FIRST = "Profile";
const PARENT = "Invite users";

const trigger = (page: Page) =>
  page.getByTestId("keyboard-fixture").getByRole("button", { name: TRIGGER });
const menu = (page: Page) =>
  page.locator('[data-slot="dropdown-menu-content"]');
/** The sub-menu's trigger: the example has one, so its slot names it. */
const parent = (page: Page) =>
  menu(page).locator('[data-slot="dropdown-menu-sub-trigger"]', {
    hasText: PARENT,
  });

/**
 * 022x (a): where focus is, by `data-slot` and text, and whether it is the
 * parent item. The example has one sub-trigger, so its slot names it.
 */
async function focusIs(
  page: Page,
): Promise<{ onParent: boolean; where: string }> {
  const el = await page.evaluate(() => {
    const a = document.activeElement;
    return {
      slot: a?.getAttribute("data-slot") ?? "",
      tag: a?.tagName.toLowerCase() ?? "",
      text: (a?.textContent ?? "").replace(/\s+/g, " ").trim(),
    };
  });
  return {
    onParent: el.slot === "dropdown-menu-sub-trigger",
    where: `${el.tag}[data-slot="${el.slot}"] "${el.text}"`,
  };
}

/** From the focused trigger: the key alone, then the menu by its slot. */
async function open(page: Page): Promise<void> {
  await page.keyboard.press("Enter");
  await appears(menu(page), "the menu");
}

test(
  "opening speaks the menu's first item",
  declared("dropdown-menu", ["O1"]),
  async ({ page, sr }) => {
    await sr.open(PATH);
    await sr.after(() => trigger(page).focus(), "focus");
    const after = await sr.after(() => open(page));
    await sr.judge(O1(after, FIRST));
  },
);

test(
  "Escape closes it; the trigger is spoken and has focus",
  declared("dropdown-menu", ["O3"]),
  async ({ page, sr }) => {
    await sr.open(PATH);
    await sr.after(() => trigger(page).focus(), "focus");
    await sr.after(() => open(page), "open");
    const after = await sr.after(() => page.keyboard.press("Escape"), "escape");
    await sr.judge(O3(after, TRIGGER, await sr.focused(trigger(page))));
  },
);

test(
  "Escape in the sub-menu speaks its parent item, which has focus",
  declared("dropdown-menu", ["O3s"]),
  async ({ page, sr }) => {
    await sr.open(PATH);
    await sr.after(() => trigger(page).focus(), "focus");
    await sr.after(() => open(page), "open");
    // 022ax: the parent item, focused directly, as the trigger is above. The
    // rule is Escape in the sub-menu (O3s), not how the parent is reached.
    // By End, then ArrowUp (022al), VoiceOver's cursor settled on the last
    // item, "Sign out", and focus went back to it after ArrowUp: run 12,
    // 6 of 6 attempts under both VoiceOver pairs, with both of 022al's
    // waits passing (the 019f probe run's memo, §6.3). Now focus moves once,
    // from the first item, where the open window left VoiceOver, to the
    // parent: no key takes the cursor to a sibling first. The wait is
    // bounded and, since 022at, reads `document.activeElement`, as the fact
    // before ArrowRight does, not `:focus` (022al's review, finding 4), so a
    // focus that does not arrive, or is taken back, is named where it went.
    await sr.after(async () => {
      await parent(page).focus();
      await focusArrives(parent(page), `the parent item "${PARENT}"`);
    }, "parent");
    // 022x (a): ArrowRight opens the sub-menu only from its trigger. Record
    // that the trigger has focus, and bound the wait, so a sub-menu that
    // does not open fails in 10 s and says why, not at the test's timeout
    // (the fifth matrix run, §3.3: 10 minutes an attempt under VO chr).
    // The change review's finding 1: the timeout is caught inside the
    // action, so the window, its phrases and VoiceOver's item text are
    // still recorded, and the cause is judged as an X0 in `faults.json`.
    const before = await focusIs(page);
    sr.fact(
      `focus on the parent item "${PARENT}" before ArrowRight`,
      before.onParent,
    );
    // 022ay, from 022aw and 022ax's review, finding 7: whether the sub-menu
    // was already open before ArrowRight. A pointer resting on the parent
    // opens it by hover; VoiceOver moving focus does not. Recorded beside
    // the windows, in phrases.json, and judged by nothing: not a fact,
    // since a dry run asserts facts and this may be either.
    sr.windows["parent: expanded"] = [
      await page.evaluate(() => {
        const trigger = document.querySelector(
          '[data-slot="dropdown-menu-sub-trigger"]',
        );
        const open = !!document.querySelector(
          '[data-slot="dropdown-menu-sub-content"]',
        );
        return `aria-expanded=${trigger?.getAttribute("aria-expanded") ?? "(none)"}; sub-menu ${open ? "open" : "closed"}`;
      }),
    ];
    let opened = true;
    await sr.after(async () => {
      await page.keyboard.press("ArrowRight");
      opened = await page
        .locator('[data-slot="dropdown-menu-sub-content"]')
        .waitFor({ timeout: 10_000 })
        .then(
          () => true,
          // The re-check's note: only a timeout means "did not open".
          (e: unknown) => {
            if (e instanceof Error && e.name === "TimeoutError") return false;
            throw e;
          },
        );
    }, "sub-menu");
    if (!opened) {
      const now = await focusIs(page);
      sr.fact("the sub-menu opened within 10 s of ArrowRight", false);
      await sr.judge([
        {
          rule: "X0",
          message: `the sub-menu did not open within 10 s of ArrowRight; focus before it was on ${before.where}, and after the wait on ${now.where}`,
        },
      ]);
      return;
    }
    const after = await sr.after(() => page.keyboard.press("Escape"), "escape");
    // Read focus without waiting on the parent item: if Escape closed the
    // whole menu, it is gone, and the rule, not a timeout, must say so.
    const focused = sr.fact(
      `focus on the parent item "${PARENT}"`,
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute("data-slot") ===
          "dropdown-menu-sub-trigger",
      ),
    );
    await sr.judge(O3s(after, PARENT, focused));
  },
);
