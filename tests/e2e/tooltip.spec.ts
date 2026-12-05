/**
 * 022an: the tooltip's trigger is described before focus. NVDA with
 * Firefox does not speak a description added in the focus event's own task
 * (run 9, row 6), and bits-ui writes the trigger's `aria-describedby` at
 * Svelte's next flush, one microtask after its focus handler opens the
 * tooltip. The `022ak` probe's `?before`, a description present before
 * focus, was spoken in all four pairs, 12 of 12. So the trigger names a
 * description from its first render, and names exactly one node, open or
 * closed: two would make the readers that already speak the tip say it
 * twice.
 *
 * On example views in the project's scheme, at 1440 × 900. `states` is open
 * at load and is the speech test's page; `keyboard` and `variants` are shut
 * at load.
 */
import type { Locator, Page } from "@playwright/test";
import { expect, test } from "../test.ts";
import { openExample } from "./batch-a.ts";

const ITEM = "tooltip";

/** The text of the one node an `aria-describedby` names, and how many it names. */
async function described(trigger: Locator) {
  return trigger.evaluate((el) => {
    const ids = (el.getAttribute("aria-describedby") ?? "")
      .split(/\s+/)
      .filter(Boolean);
    const nodes = ids.map((id) =>
      Array.from(document.querySelectorAll(`[id="${CSS.escape(id)}"]`)),
    );
    return {
      ids: ids.length,
      each: nodes.map((n) => n.length),
      text: nodes
        .flat()
        .map((n) => (n.textContent ?? "").replace(/\s+/g, " ").trim())
        .join(" "),
    };
  });
}

/**
 * Lays a listener in the capture phase of the trigger's focus event, which
 * runs before bits-ui's own handler, and records what the trigger names
 * then: what a reader reads with the focus event.
 */
async function recordAtFocus(trigger: Locator) {
  await trigger.evaluate((el) => {
    el.addEventListener(
      "focus",
      () => {
        const ids = (el.getAttribute("aria-describedby") ?? "")
          .split(/\s+/)
          .filter(Boolean);
        (el as HTMLElement).dataset.describedAtFocus = ids
          .map((id) =>
            (document.getElementById(id)?.textContent ?? "")
              .replace(/\s+/g, " ")
              .trim(),
          )
          .join(" ");
      },
      { capture: true, once: true },
    );
  });
}

/** In Chromium, the trigger's description in the engine's own tree. */
async function engineDescription(page: Page, name: string) {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = (await cdp.send("Accessibility.getFullAXTree")) as {
    nodes: {
      ignored?: boolean;
      role?: { value: string };
      name?: { value: string };
      description?: { value: string };
    }[];
  };
  await cdp.detach();
  return nodes
    .filter(
      (n) => !n.ignored && n.role?.value === "button" && n.name?.value === name,
    )
    .map((n) => (n.description?.value ?? "").replace(/\s+/g, " ").trim());
}

/**
 * `tip` is the named node's text; `description`, the description computed
 * from it, which puts a space between the shortcut's two keys.
 */
const CASES = [
  {
    id: "states",
    name: "Deploy",
    tip: "Deploys main to production",
    description: "Deploys main to production",
  },
  { id: "keyboard", name: "Copy", tip: "Copy", description: "Copy" },
  {
    id: "variants",
    name: "Run",
    tip: "Run CtrlEnter",
    description: "Run Ctrl Enter",
  },
];

test.describe(
  "022an: the tooltip",
  { annotation: { type: "item", description: ITEM } },
  () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    for (const c of CASES)
      test(
        `1. the trigger is described by one node before focus, at focus and open, in ${c.id}`,
        { annotation: { type: "check", description: "structure" } },
        async ({ page, browserName }, info) => {
          await openExample(page, info, ITEM, c.id);
          const trigger = page.getByRole("button", {
            name: c.name,
            exact: true,
          });
          await expect(trigger).toHaveCount(1);
          await expect(trigger).not.toBeFocused();

          // Before focus: one node, holding the tip.
          expect(await described(trigger), "before focus").toEqual({
            ids: 1,
            each: [1],
            text: c.tip,
          });
          await expect(trigger).toHaveAccessibleDescription(c.description);
          if (browserName === "chromium")
            expect(
              await engineDescription(page, c.name),
              "the engine's description before focus",
            ).toEqual([c.description]);

          // At the focus event, before bits-ui's handler runs.
          await recordAtFocus(trigger);
          await trigger.focus();
          await expect(trigger).toHaveAttribute(
            "data-described-at-focus",
            c.tip,
          );

          // Open: the tooltip shows, and the trigger still names one node.
          await expect(page.getByRole("tooltip")).toBeVisible();
          expect(await described(trigger), "open").toEqual({
            ids: 1,
            each: [1],
            text: c.tip,
          });

          // Shut by Escape, focus kept: one node again.
          await page.keyboard.press("Escape");
          await expect(page.getByRole("tooltip")).toHaveCount(0);
          await expect(trigger).toBeFocused();
          expect(await described(trigger), "after Escape").toEqual({
            ids: 1,
            each: [1],
            text: c.tip,
          });
        },
      );

    // The change review of 022an, Medium 1: for a tooltip shut at load, the
    // description must not move to the tooltip bits-ui creates as focus
    // arrives (the probe's `?later`, unheard under NVDA with Firefox). The
    // node the trigger names is the same before focus, at the focus event,
    // open, and after Escape.
    for (const c of CASES.filter((x) => x.id !== "states"))
      test(
        `2. in ${c.id}, shut at load, the trigger names the same node before, at and after focus`,
        { annotation: { type: "check", description: "structure" } },
        async ({ page }, info) => {
          await openExample(page, info, ITEM, c.id);
          const trigger = page.getByRole("button", {
            name: c.name,
            exact: true,
          });
          await expect(page.getByRole("tooltip")).toHaveCount(0);
          const before = await trigger.getAttribute("aria-describedby");
          expect(before, "a description before focus").toBeTruthy();
          await trigger.evaluate((el) => {
            el.addEventListener(
              "focus",
              () => {
                (el as HTMLElement).dataset.idAtFocus =
                  el.getAttribute("aria-describedby") ?? "";
              },
              { capture: true, once: true },
            );
          });
          await trigger.focus();
          await expect(trigger).toHaveAttribute("data-id-at-focus", before!);
          await expect(page.getByRole("tooltip")).toBeVisible();
          await expect(trigger, "open").toHaveAttribute(
            "aria-describedby",
            before!,
          );
          await expect(trigger).toHaveAccessibleDescription(c.description);
          await page.keyboard.press("Escape");
          await expect(page.getByRole("tooltip")).toHaveCount(0);
          await expect(trigger, "after Escape").toHaveAttribute(
            "aria-describedby",
            before!,
          );
        },
      );
  },
);
