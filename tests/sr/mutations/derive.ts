/**
 * 022 decision 15: what a mutation set must make fail, derived, never
 * written by hand. A test is expected to fail for patch p, under every
 * reader and browser pair, when its `rules` include p's fault and its
 * `hears` matches p's target:
 *
 * - a patch that names a part (`toast:assertive`) matches a `hears` entry
 *   for that part, or for the whole item (`toast`);
 * - a patch that names only an item (`sheet`) matches any `hears` entry for
 *   that item, whole or part.
 *
 * 022af decision 8: a cell a reader line holds, which a patch reaches, has
 * no expected entry. It is listed in `held`, and a mutation run skips it
 * (`tests/sr/fixtures.ts`): the patch would break the test, its reader
 * line would see an unnamed fault, and nothing would be proven there.
 */
import type { Declared } from "../declared.ts";
import { standing } from "../rules.ts";

export type Patch = {
  set: string;
  patch: string;
  /** An item, or `item:part`. */
  target: string;
  /** The rule fault id the patch must cause. */
  fault: string;
  why?: string;
  witness: { file: string; title: string };
};

export type Pair = { reader: "voiceover" | "nvda"; browser: string };

/** 022 decision 10 and Q5: the four pairs. */
export const PAIRS: Pair[] = [
  { reader: "voiceover", browser: "webkit" },
  { reader: "voiceover", browser: "chromium" },
  { reader: "nvda", browser: "chromium" },
  { reader: "nvda", browser: "firefox" },
];

export type Entry = Pair & {
  patch: string;
  file: string;
  title: string;
  fault: string;
};

/** A pair where a patch's fault was shown unprovable, with the run that showed it. */
export type NotProvable = Pair & { patch: string; run: string };

/** One test in one pair (022af's _cell_). */
export type Cell = Pair & { file: string; title: string };

export type Expected = {
  set: string;
  patches: { patch: string; target: string; fault: string }[];
  expected: Entry[];
  notProvable: NotProvable[];
  /** 022af decision 8: the cells reader lines hold that a patch of the set reaches. */
  held: Cell[];
};

/** Does a `hears` entry match a patch's target? */
export function reaches(target: string, hears: string): boolean {
  const [ti, tp] = target.split(":");
  const [hi, hp] = hears.split(":");
  if (ti !== hi) return false;
  if (tp === undefined) return true;
  return hp === undefined || hp === tp;
}

function checkParts(tests: Declared[]): void {
  for (const t of tests)
    for (const h of t.hears) {
      const [item, part] = h.split(":");
      if (part === undefined) continue;
      const parts =
        tests.find((x) => x.file === `${item}.sr.ts`)?.parts ??
        (item === t.item ? t.parts : []);
      if (!parts.includes(part))
        throw new Error(
          `${t.file} › ${t.title}: ${h}'s part is not declared for ${item}`,
        );
    }
}

const key = (e: { file: string; title: string } & Pair) =>
  `${e.file} › ${e.title} @ ${e.reader}-${e.browser}`;

/**
 * The set's expected.json. `held` is the cells reader lines hold
 * (`readerCells(LEDGER)`, `tests/ledger.ts`).
 */
export function derive(
  set: string,
  patches: Patch[],
  tests: Declared[],
  notProvable: NotProvable[],
  held: Cell[] = [],
): Expected {
  checkParts(tests);
  const mine = patches.filter((p) => p.set === set);
  const skip = new Set(
    notProvable.map((n) => `${n.patch} ${n.reader}-${n.browser}`),
  );
  const isHeld = new Set(held.map(key));
  const reached = new Map<string, Cell>();
  const expected: Entry[] = [];
  for (const p of mine)
    for (const t of tests) {
      if (!t.rules.includes(p.fault)) continue;
      if (!t.hears.some((h) => reaches(p.target, h))) continue;
      for (const pair of PAIRS) {
        if (skip.has(`${p.patch} ${pair.reader}-${pair.browser}`)) continue;
        const cell = { file: t.file, title: t.title, ...pair };
        if (isHeld.has(key(cell))) {
          reached.set(key(cell), cell);
          continue;
        }
        expected.push({
          patch: p.patch,
          file: t.file,
          title: t.title,
          ...pair,
          fault: p.fault,
        });
      }
    }
  expected.sort((a, b) =>
    `${a.patch} ${key(a)}`.localeCompare(`${b.patch} ${key(b)}`),
  );
  return {
    set,
    patches: mine.map(({ patch, target, fault }) => ({ patch, target, fault })),
    expected,
    notProvable,
    held: [...reached.values()].sort((a, b) => key(a).localeCompare(key(b))),
  };
}

/**
 * Each patch's witness, under every pair not ruled unprovable: why it is
 * missing. 022af decision 8: a witness whose cell a reader line holds is
 * not a fault here; `heldWitnesses()` names it.
 */
export function witnessFaults(
  set: string,
  patches: Patch[],
  tests: Declared[],
  notProvable: NotProvable[],
  held: Cell[] = [],
): string[] {
  const { expected } = derive(set, patches, tests, notProvable, held);
  const isHeld = new Set(held.map(key));
  const faults: string[] = [];
  for (const p of patches.filter((x) => x.set === set))
    for (const pair of PAIRS) {
      if (
        notProvable.some(
          (n) =>
            n.patch === p.patch &&
            n.reader === pair.reader &&
            n.browser === pair.browser,
        )
      )
        continue;
      const w = { ...p.witness, ...pair };
      if (isHeld.has(key(w))) continue;
      const mine = expected.find(
        (e) => e.patch === p.patch && key(e) === key(w),
      );
      if (!mine) {
        faults.push(`${p.patch}: its witness ${key(w)} has no expected entry`);
        continue;
      }
      const other = expected.find(
        (e) => e.patch !== p.patch && key(e) === key(w) && e.fault === p.fault,
      );
      if (other)
        faults.push(
          `${p.patch}: its witness ${key(w)} is also reached by another patch, ${other.patch}, with ${p.fault}`,
        );
    }
  return faults;
}

/**
 * 022af decision 8: each patch's witness whose cell a reader line holds,
 * named with its line, as `019b` decision 9 recorded by hand. `report`
 * prints them on a mutation run.
 */
export function heldWitnesses(
  set: string,
  patches: Patch[],
  held: Cell[],
): string[] {
  const isHeld = new Set(held.map(key));
  const out: string[] = [];
  for (const p of patches.filter((x) => x.set === set))
    for (const pair of PAIRS) {
      const w = { ...p.witness, ...pair };
      if (isHeld.has(key(w)))
        out.push(
          `${p.patch}: its witness ${key(w)} is held by its reader line; unprovable here while the reader line stands (022af)`,
        );
    }
  return out;
}

/**
 * 022af decision 8: the cells a mutation run skips under one reader:
 * `expected.held`, in that reader's pairs. `fixtures.ts` skips each,
 * before the test body runs. The change review (2026-12-06), finding 3:
 * only a cell a reader line also holds (`lines`, `readerCells(LEDGER)`),
 * since `mutations.test.ts`, which checks `held`, does not run on a
 * mutation run.
 */
export function mutationSkips(
  expected: Expected,
  reader: string,
  lines: Cell[],
): Cell[] {
  const held = new Set(lines.map(key));
  return (expected.held ?? []).filter(
    (c) => c.reader === reader && held.has(key(c)),
  );
}

/**
 * The change review, finding 3: each cell `expected.held` names that no
 * reader line holds. `report.ts` fails a mutation run on any.
 */
export function strayHeld(expected: Expected, lines: Cell[]): string[] {
  const held = new Set(lines.map(key));
  return (expected.held ?? [])
    .filter((c) => !held.has(key(c)))
    .map(
      (c) =>
        `${key(c)} is in expected.json's held, but no reader line holds it`,
    );
}

/** 022af decision 8: why `fixtures.ts` skips a held cell on a mutation run. */
export const HELD_SKIP = "held by a reader line; unprovable here (022af)";

/**
 * A mutation run's expected failures as ledger lines, for one reader and
 * browser pair (the review's finding 1). On a `mutate` dispatch the
 * screen-reader jobs hand these to the ledger fixture: each expected test
 * is marked to fail with its patch's fault, so a perfect mutation run's
 * jobs succeed and `gate` can pass. A test expected to fail that passes,
 * or fails on another rule, still turns its job red; `report` keeps the
 * exact comparison with `expected.json`.
 */
export function mutationLines(
  expected: Expected,
  reader: string,
  browser: string,
): {
  file: string;
  title: string;
  where: { reader: "voiceover" | "nvda"; browser: string };
  expect: { fault: string };
  finding: string;
  change: string;
}[] {
  const mine = expected.expected.filter(
    (e) => e.reader === reader && e.browser === browser,
  );
  const seen = new Set<string>();
  for (const e of mine) {
    const k = `${e.file} › ${e.title}`;
    if (seen.has(k))
      throw new Error(
        `${k} is expected by two patches in set ${expected.set}; a ledger line names one fault`,
      );
    seen.add(k);
  }
  return mine.map((e) => ({
    file: e.file,
    title: e.title,
    where: { reader: e.reader, browser: e.browser },
    expect: { fault: e.fault },
    finding: `mutation ${expected.set}: ${e.patch}`,
    change: `mutation-${expected.set}`,
  }));
}

/** The files a unified diff touches. */
export function patchFiles(diff: string): string[] {
  return [...diff.matchAll(/^\+\+\+ b\/(.+)$/gm)].map((m) => m[1]!);
}

/**
 * The mutation run's verdict (decision 15): every expected test failed
 * under its pair with its fault; no other screen-reader test failed; no
 * expected test failed only on set-up (no fault, or X0 alone).
 *
 * 022bf decision 11: a result's faults are rule ids, or faults read
 * through `standing()`, so a fault the captions resolved is no fault here;
 * X0 is left out, as `report.ts` always left it out.
 */
export function verdict(
  expected: Expected,
  given: (Pair & {
    file: string;
    title: string;
    ok: boolean;
    faults: (string | { rule: string; resolved?: unknown })[];
  })[],
): string[] {
  const results = given.map((r) => ({
    ...r,
    faults: r.faults
      .filter((f) => typeof f === "string" || standing([f]).length > 0)
      .map((f) => (typeof f === "string" ? f : f.rule))
      .filter((f) => f !== "X0"),
  }));
  const out: string[] = [];
  const want = new Map<string, string[]>();
  for (const e of expected.expected)
    want.set(key(e), [...(want.get(key(e)) ?? []), e.fault]);
  // 022af decision 8: a held cell is skipped on a mutation run; its reader
  // line, not the set, judges it.
  const held = new Set((expected.held ?? []).map(key));
  for (const r of results) {
    if (held.has(key(r))) continue;
    const faults = want.get(key(r));
    if (!faults) {
      if (!r.ok) out.push(`${key(r)} failed, and no patch expects it`);
      continue;
    }
    if (r.ok) {
      out.push(`${key(r)} passed; it must fail with ${faults.join(", ")}`);
      continue;
    }
    for (const f of faults)
      if (!r.faults.includes(f))
        out.push(
          `${key(r)} failed without ${f}${r.faults.length ? ` (its faults: ${r.faults.join(", ")})` : " (a set-up failure)"}`,
        );
  }
  for (const k of want.keys())
    if (!results.some((r) => key(r) === k)) out.push(`${k} did not run`);
  return out;
}
