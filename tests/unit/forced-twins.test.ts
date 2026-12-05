/**
 * 028 test 8: a forced-colours class carries the variant it overrides
 * (decision 2's specificity rule), read from every checked item's source,
 * and `field`'s and `label`'s, as the lint reads class strings.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { FORCED_CHECKED, listedItems } from "../status/interactive.ts";
import { twinFaults } from "./forced-twins-check.ts";

const READ = [...FORCED_CHECKED, "field", "label"];
const items = listedItems().filter((i) => READ.includes(i.name));

describe("028 test 8: a forced-colours class carries the variant it overrides", () => {
  test(`reads the ${READ.length} items: the checked ones, field and label`, () => {
    expect(items.map((i) => i.name).sort()).toEqual([...READ].sort());
  });

  for (const item of items)
    test(`${item.name}: every forced class is stacked on the state it overrides`, () => {
      const faults = (item.files ?? []).flatMap((f) =>
        twinFaults(readFileSync(f.path, "utf8")).map((x) => `${f.path}: ${x}`),
      );
      expect(faults).toEqual([]);
    });
});

/**
 * 028 decision 16: test 8 is proven against the specification's first
 * draft, its bare thumb class and its twelve bare opacity twins, each in a
 * copy of the class string it was written beside.
 */
describe("028 decision 16: the first draft's classes fail test 8", () => {
  const DRAFT: Record<string, string> = {
    "switch's thumb":
      "data-checked:translate-x-8 data-checked:bg-primary-foreground data-unchecked:translate-x-0 data-unchecked:bg-card forced-colors:bg-[ButtonText]",
    accordion:
      "hover:underline disabled:pointer-events-none disabled:opacity-50 forced-colors:opacity-100",
    button:
      "aria-invalid:border-destructive disabled:opacity-50 aria-disabled:opacity-50 forced-colors:opacity-100",
    checkbox:
      "group-has-disabled/field:opacity-50 disabled:opacity-50 forced-colors:opacity-100",
    input:
      "aria-invalid:border-destructive disabled:opacity-50 forced-colors:opacity-100",
    "input-otp":
      "has-disabled:opacity-50 has-[:focus-visible]:focus-ring forced-colors:opacity-100",
    "native-select":
      "has-[select:disabled]:opacity-50 forced-colors:opacity-100",
    "radio-group":
      "disabled:opacity-50 data-checked:border-primary forced-colors:opacity-100",
    switch:
      "data-checked:bg-primary data-unchecked:bg-input data-disabled:opacity-50 forced-colors:opacity-100",
    tabs: "disabled:opacity-50 data-active:text-foreground forced-colors:opacity-100",
    textarea:
      "aria-invalid:border-destructive disabled:opacity-50 forced-colors:opacity-100",
    toggle:
      "disabled:opacity-50 data-[state=on]:bg-foreground forced-colors:opacity-100",
    "toggle-group":
      "disabled:opacity-50 data-[state=on]:bg-foreground forced-colors:opacity-100",
  };

  test("13 strings, each failing; the thumb on its rest state", () => {
    const failing = Object.entries(DRAFT).filter(
      ([, s]) => twinFaults(`const c = "${s}";`).length > 0,
    );
    expect(failing.map(([k]) => k)).toEqual(Object.keys(DRAFT));
    expect(failing).toHaveLength(13);
    expect(twinFaults(`"${DRAFT["switch's thumb"]}"`)).toEqual([
      "data-checked:bg-primary-foreground: no forced-colors twin setting background on data-checked",
      "data-unchecked:bg-card: no forced-colors twin setting background on data-unchecked",
    ]);
  });

  test("the stacked forms pass", () => {
    expect(
      twinFaults(
        `"data-checked:bg-primary-foreground data-unchecked:bg-card forced-colors:data-checked:bg-[HighlightText] forced-colors:data-unchecked:bg-[ButtonText]"`,
      ),
    ).toEqual([]);
    expect(
      twinFaults(
        `"disabled:opacity-50 aria-disabled:opacity-50 forced-colors:aria-disabled:opacity-100 forced-colors:disabled:opacity-100"`,
      ),
    ).toEqual([]);
  });

  test("hover is not a state the rule reads (028's checkpoint ruling)", () => {
    expect(
      twinFaults(
        `"hover:bg-accent forced-colors:data-[state=on]:bg-[CanvasText] data-[state=on]:bg-foreground forced-colors:data-[state=on]:bg-[CanvasText]"`,
      ),
    ).toEqual([]);
  });
});
