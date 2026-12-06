/**
 * 022 test 6, decision 15, criterion 16: the mutation patches stay
 * applicable, and each set's `expected.json` is what the patch table, the
 * tests' declarations and the reader pairs derive. It writes nothing.
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { declaredTests, type Declared } from "../sr/declared.ts";
import {
  derive,
  HELD_SKIP,
  heldWitnesses,
  mutationLines,
  mutationSkips,
  patchFiles,
  PAIRS,
  strayHeld,
  verdict,
  witnessFaults,
  type Cell,
  type Expected,
  type Patch,
} from "../sr/mutations/derive.ts";
import { PATCHES, SETS } from "../sr/mutations/table.ts";
import { LEDGER } from "../fault-ledger.ts";
import { readerCells } from "../ledger.ts";

const DIR = "tests/sr/mutations";
const TESTS = declaredTests();

const apply = (args: string[]) =>
  Bun.spawnSync(["git", "apply", "--check", ...args], { stderr: "pipe" });

describe("022 test 6: the patches apply", () => {
  for (const set of SETS) {
    const patches = PATCHES.filter((p) => p.set === set);
    for (const p of patches)
      test(`${set}/${p.patch}: git apply --check`, () => {
        const r = apply([path.join(DIR, set, p.patch)]);
        expect(r.stderr.toString()).toBe("");
        expect(r.exitCode).toBe(0);
      });
    test(`${set}: the whole set applies together`, () => {
      const r = apply(patches.map((p) => path.join(DIR, set, p.patch)));
      expect(r.stderr.toString()).toBe("");
      expect(r.exitCode).toBe(0);
    });
  }

  test("every patch file is in the table, and every table row has its file", () => {
    const files = SETS.flatMap((s) =>
      readdirSync(path.join(DIR, s))
        .filter((f) => f.endsWith(".patch"))
        .map((f) => `${s}/${f}`),
    ).sort();
    expect(files).toEqual(PATCHES.map((p) => `${p.set}/${p.patch}`).sort());
  });

  test("the main set has ten patches (022's seven, 026's and 027b's two); no two patches in a set touch the same file", () => {
    expect(PATCHES.filter((p) => p.set === "main")).toHaveLength(10); // 022's seven, 026's toast-alert, and 027b's pagination-status and tag-focus
    for (const set of SETS) {
      const seen = new Map<string, string>();
      for (const p of PATCHES.filter((x) => x.set === set))
        for (const f of patchFiles(
          readFileSync(path.join(DIR, set, p.patch), "utf8"),
        )) {
          expect(seen.get(f) ?? p.patch).toBe(p.patch);
          seen.set(f, p.patch);
        }
    }
  });

  test("each patch touches only its item's source, under src/lib/registry/", () => {
    for (const p of PATCHES) {
      const files = patchFiles(
        readFileSync(path.join(DIR, p.set, p.patch), "utf8"),
      );
      expect(files.length).toBeGreaterThan(0);
      for (const f of files)
        expect(f.startsWith("src/lib/registry/")).toBe(true);
    }
  });
});

// 027 decision 11, test 54: batch A's two patches each derive exactly the
// tests that hear their part with their fault, under every pair.
describe("027b test 54: the pagination-status and tag-focus patches", () => {
  const derived = derive("main", PATCHES, TESTS, []);
  const titles = (patch: string) =>
    [
      ...new Set(
        derived.expected
          .filter((e) => e.patch === patch)
          .map((e) => `${e.file} › ${e.title}`),
      ),
    ].sort();

  test("pagination-status derives exactly P1, under four pairs", () => {
    const p = PATCHES.find((x) => x.target === "pagination:status")!;
    expect(p.fault).toBe("L1");
    expect(titles(p.patch)).toEqual([`pagination.sr.ts › ${p.witness.title}`]);
    expect(p.witness.title).toStartWith("P1 ");
    expect(derived.expected.filter((e) => e.patch === p.patch)).toHaveLength(4);
  });

  test("tag-focus derives exactly T1, T2 and T3, under four pairs", () => {
    const p = PATCHES.find((x) => x.target === "tag:group")!;
    expect(p.fault).toBe("F1");
    const got = titles(p.patch);
    expect(got).toHaveLength(3);
    expect(got.map((t) => t.split(" › ")[1]!.slice(0, 2))).toEqual([
      "T1",
      "T2",
      "T3",
    ]);
    expect(p.witness.title).toStartWith("T1 ");
    expect(derived.expected.filter((e) => e.patch === p.patch)).toHaveLength(
      12,
    );
  });
});

describe("022 test 6: expected.json is derived", () => {
  for (const set of SETS)
    test(`${set}: expected.json equals its derivation; every patch has its witness under every pair`, () => {
      const file = JSON.parse(
        readFileSync(path.join(DIR, set, "expected.json"), "utf8"),
      ) as Expected;
      // 022af decision 8: derived with the reader lines' cells.
      const held = readerCells(LEDGER);
      const derived = derive(set, PATCHES, TESTS, file.notProvable, held);
      expect(file).toEqual(derived);
      // The change review, finding 6: held may name a cell only a reader
      // line holds; the equality above is the guard.
      for (const c of file.held) expect(held).toContainEqual(c);
      expect(
        witnessFaults(set, PATCHES, TESTS, file.notProvable, held),
      ).toEqual([]);
      expect(derived.expected.length).toBeGreaterThan(0);
    });

  test("notProvable entries carry a pair and a run id", () => {
    for (const set of SETS) {
      const file = JSON.parse(
        readFileSync(path.join(DIR, set, "expected.json"), "utf8"),
      ) as Expected;
      for (const n of file.notProvable) {
        expect(
          PAIRS.some((p) => p.reader === n.reader && p.browser === n.browser),
        ).toBe(true);
        expect(n.run).toMatch(/^\d+$/);
      }
    }
  });
});

describe("the review's finding 1: a mutation run's expected failures are ledger lines", () => {
  for (const set of SETS)
    test(`${set}: one line per expected test and pair, each naming its fault`, () => {
      const file = JSON.parse(
        readFileSync(path.join(DIR, set, "expected.json"), "utf8"),
      ) as Expected;
      const lines = PAIRS.flatMap((p) =>
        mutationLines(file, p.reader, p.browser),
      );
      expect(lines).toHaveLength(file.expected.length);
      for (const l of lines) {
        expect(l.expect.fault).toMatch(/^(L|F|O|T|C)/);
        expect(file.expected).toContainEqual(
          expect.objectContaining({
            file: l.file,
            title: l.title,
            reader: l.where.reader,
            browser: l.where.browser,
            fault: l.expect.fault,
          }),
        );
      }
    });

  test("fixtures.ts hands them to the ledger fixture under MUTATE=true", () => {
    const src = readFileSync("tests/sr/fixtures.ts", "utf8");
    expect(src).toContain('process.env.MUTATE === "true"');
    expect(src).toContain("[...LEDGER, ...MUTATION_LINES]");
  });
});

describe("022 test 6: the derivation itself (fixture tables)", () => {
  const t = (
    file: string,
    item: string,
    rules: string[],
    hears: string[],
    title = "t",
    parts: string[] = [],
  ): Declared => ({
    file,
    title,
    item,
    rules,
    hears,
    parts,
  });

  test("patches 1 and 4 with only the form blocks in common: the witness rule fails", () => {
    const patches: Patch[] = [
      {
        set: "main",
        patch: "1.patch",
        target: "alert",
        fault: "L1",
        witness: { file: "sign-in.sr.ts", title: "t" },
      },
      {
        set: "main",
        patch: "4.patch",
        target: "error-summary",
        fault: "L1",
        witness: { file: "sign-in.sr.ts", title: "t" },
      },
    ];
    const tests = [
      t("sign-in.sr.ts", "sign-in", ["L1"], ["alert", "error-summary"]),
    ];
    const faults = witnessFaults("main", patches, tests, []);
    expect(faults.length).toBeGreaterThan(0);
    expect(faults.join("\n")).toContain("another patch");
  });

  test("a part-qualified patch, toast:assertive with L1, reaches the assertive and the whole-item tests only", () => {
    const patches: Patch[] = [
      {
        set: "main",
        patch: "toast-alert.patch",
        target: "toast:assertive",
        fault: "L1",
        witness: { file: "toast.sr.ts", title: "S2" },
      },
    ];
    const parts = ["assertive", "polite", "focus"];
    const tests = [
      t("toast.sr.ts", "toast", ["L1"], ["toast:assertive"], "S2", parts),
      t("toast.sr.ts", "toast", ["L1"], ["toast:polite"], "S1", parts),
      t("toast.sr.ts", "toast", ["L1"], ["toast"], "S0", parts),
    ];
    const titles = [
      ...new Set(
        derive("main", patches, tests, []).expected.map((e) => e.title),
      ),
    ].sort();
    expect(titles).toEqual(["S0", "S2"]);
  });

  test("a patch that names only an item reaches every hears entry of that item, whole or part", () => {
    const patches: Patch[] = [
      {
        set: "main",
        patch: "x.patch",
        target: "toast",
        fault: "L1",
        witness: { file: "toast.sr.ts", title: "S1" },
      },
    ];
    const tests = [
      t("toast.sr.ts", "toast", ["L1"], ["toast:polite"], "S1", ["polite"]),
    ];
    expect(derive("main", patches, tests, []).expected).toHaveLength(
      PAIRS.length,
    );
  });

  test("a hears part not declared for its item fails", () => {
    const patches: Patch[] = [];
    const tests = [
      t("toast.sr.ts", "toast", ["L1"], ["toast:loud"], "S9", ["polite"]),
    ];
    expect(() => derive("main", patches, tests, [])).toThrow(/not declared/);
  });

  test("a test whose rules lack the patch's fault is not expected to fail", () => {
    const patches: Patch[] = [
      {
        set: "main",
        patch: "x.patch",
        target: "sheet",
        fault: "O2",
        witness: { file: "sheet.sr.ts", title: "a" },
      },
    ];
    const tests = [t("sheet.sr.ts", "sheet", ["O1"], ["sheet"], "a")];
    expect(derive("main", patches, tests, []).expected).toEqual([]);
    expect(witnessFaults("main", patches, tests, []).join("\n")).toContain(
      "no expected entry",
    );
  });
});

// 022af criterion 5: a reader line's cell in the mutation sets.
describe("022af criterion 5: held cells in the mutation sets", () => {
  const t = (
    file: string,
    item: string,
    rules: string[],
    hears: string[],
    title = "t",
  ): Declared => ({
    file,
    title,
    item,
    rules,
    hears,
    parts: [],
  });
  const patches: Patch[] = [
    {
      set: "main",
      patch: "x.patch",
      target: "alert",
      fault: "L1",
      witness: { file: "alert.sr.ts", title: "w" },
    },
  ];
  const tests = [
    t("alert.sr.ts", "alert", ["L1"], ["alert"], "w"),
    t("alert.sr.ts", "alert", ["L1"], ["alert"], "v"),
    t("sheet.sr.ts", "sheet", ["O2"], ["sheet"], "s"),
  ];
  // The witness, in one pair; and a held cell no patch reaches.
  const witness: Cell = {
    file: "alert.sr.ts",
    title: "w",
    reader: "voiceover",
    browser: "chromium",
  };
  const unreached: Cell = {
    file: "sheet.sr.ts",
    title: "s",
    reader: "nvda",
    browser: "firefox",
  };
  const held = [witness, unreached];
  const ex = derive("main", patches, tests, [], held);

  test("derive() leaves the held witness cell out and lists it in held; a held cell no patch reaches is not listed", () => {
    expect(ex.held).toEqual([witness]);
    expect(
      ex.expected.some(
        (e) =>
          e.file === witness.file &&
          e.title === witness.title &&
          e.reader === witness.reader &&
          e.browser === witness.browser,
      ),
    ).toBe(false);
    // The other three pairs of the witness, and both pairs of "v", stay.
    expect(ex.expected).toHaveLength(PAIRS.length * 2 - 1);
  });

  test("witnessFaults() reports no fault for the held witness, and heldWitnesses() names it", () => {
    expect(witnessFaults("main", patches, tests, [], held)).toEqual([]);
    // Without the held cell, the same witness is missing its entry.
    const bare = derive("main", patches, tests, []);
    expect(bare.held).toEqual([]);
    const names = heldWitnesses("main", patches, held);
    expect(names).toHaveLength(1);
    expect(names[0]).toContain("x.patch");
    expect(names[0]).toContain("alert.sr.ts › w @ voiceover-chromium");
    expect(names[0]).toContain("unprovable here while the reader line stands");
  });

  test("verdict() raises nothing for the held cell, and still raises an unheld failure", () => {
    const r = (
      file: string,
      title: string,
      reader: "voiceover" | "nvda",
      browser: string,
      ok: boolean,
    ) => ({
      file,
      title,
      reader,
      browser,
      ok,
      faults: ok ? [] : ["L1"],
    });
    const results = [
      ...ex.expected.map((e) => r(e.file, e.title, e.reader, e.browser, false)),
      // The held witness, skipped on the run: "ok" is false.
      r(witness.file, witness.title, witness.reader, witness.browser, false),
      r("sheet.sr.ts", "s", "voiceover", "webkit", false),
    ];
    expect(verdict(ex, results)).toEqual([
      "sheet.sr.ts › s @ voiceover-webkit failed, and no patch expects it",
    ]);
  });

  test("under MUTATE=true, the cells handed to the skip are exactly expected.held", () => {
    const skipped = (["voiceover", "nvda"] as const).flatMap((reader) =>
      mutationSkips(ex, reader, held),
    );
    expect(skipped).toEqual(ex.held);
    expect(skipped).not.toContainEqual(unreached);
    expect(mutationSkips(ex, "nvda", held)).toEqual([]);
    const src = readFileSync("tests/sr/fixtures.ts", "utf8");
    expect(src).toContain(
      "mutationSkips(MUTATION, READER, readerCells(LEDGER))",
    );
    expect(src).toContain("info.skip(held, HELD_SKIP)");
    expect(HELD_SKIP).toBe("held by a reader line; unprovable here (022af)");
  });
});

// The change review (2026-12-06), finding 3: on a mutation run, `checks`
// does not run, so the skip and the report each check `held` against the
// reader lines themselves.
describe("022af criterion 5, the review's finding 3: held is checked where the skip runs", () => {
  const cell: Cell = {
    file: "alert.sr.ts",
    title: "w",
    reader: "voiceover",
    browser: "chromium",
  };
  const ex: Expected = {
    set: "main",
    patches: [],
    expected: [],
    notProvable: [],
    held: [cell],
  };
  test("a held cell no reader line holds is not skipped", () => {
    expect(mutationSkips(ex, "voiceover", [])).toEqual([]);
    expect(mutationSkips(ex, "voiceover", [cell])).toEqual([cell]);
  });
  test("strayHeld() names each held cell no reader line holds, and report fails on it", () => {
    expect(strayHeld(ex, [])).toEqual([
      "alert.sr.ts › w @ voiceover-chromium is in expected.json's held, but no reader line holds it",
    ]);
    expect(strayHeld(ex, [cell])).toEqual([]);
    const src = readFileSync("scripts/ci/report.ts", "utf8");
    expect(src).toContain("strayHeld(expected, readerCells(LEDGER))");
  });
});

// 022bf criterion 2.7: verdict() reads faults through standing(). A fault
// the captions resolved is a record, not the fault a patch must cause.
describe("022bf 2.7: verdict() reads faults through standing()", () => {
  const cell = {
    reader: "voiceover" as const,
    browser: "webkit",
    file: "pagination.sr.ts",
    title: "P2",
  };
  const ex: Expected = {
    set: "main",
    patches: [],
    expected: [{ ...cell, patch: "p.patch", fault: "F1" }],
    notProvable: [],
    held: [],
  };
  const RESOLVED = {
    by: "captions",
    caption: { atMs: 670, text: "Page 12", frame: "f.png" },
    opening: { text: "main", frame: "o.png" },
  };

  test("a resolved F1 beside a standing L3 counts as L3 alone", () => {
    const run = (faults: { rule: string; resolved?: unknown }[]) =>
      verdict(ex, [{ ...cell, ok: false, faults }]);
    expect(run([{ rule: "F1", resolved: RESOLVED }, { rule: "L3" }])).toEqual([
      "pagination.sr.ts › P2 @ voiceover-webkit failed without F1 (its faults: L3)",
    ]);
    expect(run([{ rule: "F1" }, { rule: "L3" }])).toEqual([]);
    // X0 is still left out, as the report left it out before.
    expect(run([{ rule: "X0" }, { rule: "F1" }])).toEqual([]);
    // Rule ids alone, as before, still read.
    expect(verdict(ex, [{ ...cell, ok: false, faults: ["F1"] }])).toEqual([]);
  });
});
