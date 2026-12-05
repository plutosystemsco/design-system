/**
 * 019 decision 12, moved here by 022 decision 13: what the reader says when
 * the error summary appears, on the second submit, and when each of its
 * links is followed. The pass rule, in 022's rules: the title and every
 * message are spoken whole (L1), and none is read twice in a row (L3), on
 * the insertion and on the second submit; each link's field is spoken (F1).
 * A dry run checks the second submit's mechanism (022t decision 11): the old
 * content node is gone, and the root is focused; and the insertion's (019f
 * decision 12): the root is a group named Error summary, and the alert is
 * described by its title. A summary in the page at load, focused, speaks
 * its name and its title (F1; 019h), and a dry run checks that its root is
 * described by its title.
 *
 * `hears` omits `alert`: the summary passes `role="group"` to `Alert` and
 * sets its own inner `role="alert"`, so a change to alert's role map does
 * not reach it (022 decision 15).
 */
import { declared, test } from "./fixtures.ts";
import { L1, L2, L3, F1 } from "./rules.ts";

const PATH = "/example/error-summary/keyboard/";
const TITLE = "There is a problem";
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

const fixture = (page: import("@playwright/test").Page) =>
  page.getByTestId("keyboard-fixture");

/** Focus the submit button, outside any window: its name is not the message. */
const ready = (page: import("@playwright/test").Page) =>
  fixture(page).getByRole("button", { name: "Create project" }).focus();

/** Submit, from the focused button. */
const submit = (page: import("@playwright/test").Page) =>
  page.keyboard.press("Enter");

/**
 * 019f decision 12: the root's role and name, and the alert's description,
 * resolved in the page: the text of each element its `aria-describedby`
 * names, joined by a space, whitespace collapsed.
 */
const read = (page: import("@playwright/test").Page) =>
  fixture(page)
    .locator('[data-slot="error-summary"]')
    .evaluate((el) => {
      const content = el.querySelector('[data-slot="error-summary-content"]');
      const ids = (content?.getAttribute("aria-describedby") ?? "").split(
        /\s+/,
      );
      return {
        role: el.getAttribute("role"),
        name: el.getAttribute("aria-label"),
        description: ids
          .filter(Boolean)
          .map((id) => document.getElementById(id)?.textContent ?? "")
          .join(" ")
          .replace(/\s+/g, " ")
          .trim(),
      };
    });

/** L1 and L3 for the title and each message, in one window. */
const whole = (after: string[]) =>
  [TITLE, ...ERRORS].flatMap((m) => [...L1(after, m), ...L3(after, m)]);

test(
  "the insertion: the title and every message spoken whole, none twice in a row, none before",
  declared("error-summary", ["L1", "L2", "L3"]),
  async ({ page, sr }) => {
    await sr.open(PATH);
    await ready(page);
    const before = await sr.before();
    const after = await sr.after(() => submit(page));
    const now = await read(page);
    sr.fact(
      "the root is a group named Error summary",
      now.role === "group" && now.name === "Error summary",
    );
    sr.fact("the alert's description is its title", now.description === TITLE);
    await sr.judge(whole(after), L2(before, after, TITLE));
  },
);

test(
  "the second submit, unchanged: spoken whole again, none twice in a row",
  declared("error-summary", ["L1", "L3"]),
  async ({ page, sr }) => {
    await sr.open(PATH);
    await ready(page);
    await sr.after(() => submit(page), "first");
    await ready(page);
    // 022t decision 11: the example raises `attempt`, so the second submit
    // renders the content anew, and focus lands on the root that stays.
    const old = await fixture(page)
      .locator('[data-slot="error-summary-content"]')
      .elementHandle();
    const after = await sr.after(() => submit(page), "second");
    sr.fact(
      "the old content node is disconnected",
      !(await old!.evaluate((n) => n.isConnected)),
    );
    await sr.focused(fixture(page).locator('[data-slot="error-summary"]'));
    await sr.judge(whole(after));
  },
);

/**
 * 019h: a summary rendered at load (`announce={false}`), which the app
 * focuses. The root is described by its title, so the title is said with
 * the name as focus lands (the 022ak probe run, §3.8: "Error summary There
 * is a problem group" under VoiceOver, 6 of 6; NVDA's words unchanged). On
 * the variants example's second specimen, links only, as the probe's page.
 * Its dry fact: the root's description is its title.
 */
test(
  "the summary at load, focused: its name and its title spoken whole",
  declared("error-summary", ["F1"]),
  async ({ page, sr }) => {
    await sr.open("/example/error-summary/variants/");
    const root = page
      .getByTestId("summary-specimens")
      .locator('[data-slot="error-summary"]')
      .nth(1);
    await sr.after(
      () =>
        page.evaluate(() => (document.activeElement as HTMLElement)?.blur()),
      "away",
    );
    const description = await root.evaluate((el) =>
      (el.getAttribute("aria-describedby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id)?.textContent ?? "")
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
    );
    sr.fact(
      "the summary at load is described by its title",
      description === TITLE,
    );
    const after = await sr.after(() => root.focus(), "focus");
    await sr.focused(root);
    await sr.judge(F1(after, "Error summary"), F1(after, TITLE));
  },
);

test(
  "each link moves focus to its field, and the field's name is spoken",
  declared("error-summary", ["F1"]),
  async ({ page, sr }) => {
    await sr.open(PATH);
    await ready(page);
    await sr.after(() => submit(page), "insertion");
    const summary = fixture(page).locator('[data-slot="error-summary"]');
    const faults = [];
    for (const link of LINKS) {
      await summary.getByRole("link", { name: link.text }).focus();
      const after = await sr.after(
        () => page.keyboard.press("Enter"),
        `link: ${link.text}`,
      );
      faults.push(...F1(after, link.field));
    }
    await sr.judge(faults);
  },
);
