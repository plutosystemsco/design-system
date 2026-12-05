/**
 * 028 test 1, criterion 1: every interactive item has a forced-colours
 * case, and every other listed item is excluded with a reason. The
 * interactive set is derived from source (`tests/status/interactive.ts`,
 * decision 13a), so a new interactive item fails here until it has a case.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ENGINE_ONLY } from "../e2e/engine-only.ts";
import { CASES, EXCLUDED } from "../e2e/forced/cases.ts";
import {
  FILL_GRAPHICS,
  FORCED_CHECKED,
  FORCED_PROJECTS,
  FORCED_SKIPS,
  FORCED_WEBKIT_GAP,
  interactiveItems,
  interactiveReasons,
  listedItems,
} from "../status/interactive.ts";

const listed = listedItems();
const interactive = interactiveItems(listed);
const cased = CASES.map((c) => c.item);
const SPEC = "forced/items.spec.ts";
const ALL_PROJECTS = [
  "chromium-light",
  "chromium-dark",
  "firefox-light",
  "firefox-dark",
  "webkit-light",
  "webkit-dark",
];

describe("028 test 1: every interactive item has a forced-colours case", () => {
  test("the counts at landing: 82 listed, 52 interactive, 54 checked, 28 excluded", () => {
    console.log(
      `028 test 1: ${listed.length} listed, ${interactive.length} interactive, ${FORCED_CHECKED.length} checked, ${Object.keys(EXCLUDED).length} excluded`,
    );
    expect(listed).toHaveLength(82);
    expect(interactive).toHaveLength(52);
    expect(FORCED_CHECKED).toHaveLength(54);
    expect(Object.keys(EXCLUDED)).toHaveLength(28);
  });

  test("FORCED_CHECKED is the interactive set plus meter and progress, and the cases' names", () => {
    expect(FORCED_CHECKED).toEqual([...interactive, ...FILL_GRAPHICS]);
    expect(new Set(cased).size).toBe(cased.length);
    expect([...cased].sort()).toEqual([...FORCED_CHECKED].sort());
  });

  test("every other listed item is excluded, with a reason; none is in both", () => {
    const rest = listed
      .map((i) => i.name)
      .filter((n) => !FORCED_CHECKED.includes(n));
    expect(Object.keys(EXCLUDED).sort()).toEqual(rest.sort());
    for (const [name, why] of Object.entries(EXCLUDED)) {
      expect(why.trim().length, name).toBeGreaterThan(0);
      expect(cased).not.toContain(name);
    }
  });

  test("each interactive item's reason names its file or the item it composes", () => {
    for (const [name, why] of interactiveReasons(listed))
      expect(why, name).toMatch(
        /\(src\/lib\/registry\/.+\)$|^through [a-z-]+$/,
      );
  });

  test("a composite reaches a state of the items it composes, or says why not", () => {
    const withRoles = new Set(
      CASES.filter((c) => c.roles?.length).map((c) => c.item),
    );
    for (const c of CASES) {
      const deps =
        listed.find((i) => i.name === c.item)?.registryDependencies ?? [];
      if (!deps.some((d) => withRoles.has(d))) continue;
      const driven =
        !!c.flips?.length ||
        !!c.statics?.length ||
        !!c.layers?.length ||
        !!c.before?.length ||
        !!c.roles?.length;
      expect(
        driven || !!c.noState?.trim(),
        `${c.item} composes ${deps.filter((d) => withRoles.has(d)).join(", ")}`,
      ).toBe(true);
    }
  });

  test("each disabled form in an item's source has a role in G (decision 13)", () => {
    const formsOf = (name: string) => {
      const files = listed.find((i) => i.name === name)?.files ?? [];
      const out = new Set<string>();
      for (const f of files)
        for (const m of readFileSync(f.path, "utf8").matchAll(
          /(?<![\w:-])((?:[\w[\]=/()&*>.:-]+?)):opacity-50\b/g,
        ))
          if (!m[1]!.startsWith("forced-colors")) out.add(m[1]!);
      return out;
    };
    const rolesOf = (names: string[]) =>
      new Set(
        CASES.filter((c) => names.includes(c.item))
          .flatMap((c) => c.roles ?? [])
          .map((r) => r.form)
          .filter(Boolean),
      );
    for (const name of FORCED_CHECKED) {
      const want = [...formsOf(name)];
      const have = rolesOf([name]);
      expect(
        want.filter((f) => !have.has(f)),
        name,
      ).toEqual([]);
    }
    // field and label are display items: input's and checkbox's cases read them.
    const shown = rolesOf(["input", "checkbox"]);
    for (const name of ["field", "label"])
      expect(
        [...formsOf(name)].filter((f) => !shown.has(f)),
        name,
      ).toEqual([]);
  });
});

describe("028 decisions 13a and 15: the projects and WebKit's gap", () => {
  const entries = ENGINE_ONLY.filter((e) => e.file === SPEC);
  const runsIn = (title: string) => {
    let projects = [...ALL_PROJECTS];
    for (const e of entries.filter((e) => e.title === title)) {
      if (e.helper === "notIn")
        projects = projects.filter((p) => !p.startsWith(`${e.engine}-`));
      if (e.helper === "onlyProjects")
        projects = projects.filter((p) => e.projects!.includes(p));
    }
    return projects;
  };

  test("the draw test runs in FORCED_PROJECTS.draw, the compute test in .compute", () => {
    expect(runsIn("028: forced colours, drawn")).toEqual([
      ...FORCED_PROJECTS.draw,
    ]);
    expect(runsIn("028: forced colours, computed")).toEqual([
      ...FORCED_PROJECTS.compute,
    ]);
  });

  test("the dark projects' skips carry decision 15's reasons", () => {
    const reasons = new Set(entries.map((e) => e.reason));
    expect(reasons.has(FORCED_SKIPS["firefox-dark"])).toBe(true);
    expect(reasons.has(FORCED_SKIPS["webkit-dark"])).toBe(true);
  });

  test("every WebKit skip of a forced-colours test carries FORCED_WEBKIT_GAP", () => {
    const forced = ENGINE_ONLY.filter(
      (e) =>
        e.helper === "notIn" &&
        e.engine === "webkit" &&
        (e.file === SPEC ||
          /forced colours/i.test(e.title) ||
          /forced/i.test(e.reason)),
    );
    expect(forced.length).toBeGreaterThanOrEqual(5);
    for (const e of forced) {
      expect(e.reason, `${e.file} › ${e.title}`).toBe(FORCED_WEBKIT_GAP.reason);
      expect(e.gap, `${e.file} › ${e.title}`).toBe(FORCED_WEBKIT_GAP.gap);
      expect(e.shown, `${e.file} › ${e.title}`).toBe(FORCED_WEBKIT_GAP.shown);
    }
  });

  test("018's forced-colors.spec.ts runs in the three light projects", () => {
    const fc = ENGINE_ONLY.filter((e) => e.file === "forced-colors.spec.ts");
    expect(fc).toHaveLength(1);
    expect(fc[0]!.projects).toEqual([
      "chromium-light",
      "firefox-light",
      "webkit-light",
    ]);
    expect(fc[0]!.reason).toBe("light schemes only");
  });
});
