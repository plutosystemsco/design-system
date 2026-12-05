/**
 * 029 T4, decision 9: no registry item says `dark:`. Every difference between
 * the schemes lives in the tokens, so a part of a page in the other scheme
 * is right; a `dark:` class reads an ancestor's class, not the nearest
 * scope. Read over every file `itemFiles()` lists. The theme item's own CSS
 * is T3's (`scoped-schemes.test.ts`), and the site keeps `dark:` until
 * 0.15.0 (decision 4).
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { itemFiles } from "../../scripts/lint-literals.ts";

const FORMS: [name: string, pattern: RegExp][] = [
  ["a dark: variant", /(?<![\w-])dark:/g],
  ["@variant dark", /@variant\s+dark\b/g],
  ["@custom-variant", /@custom-variant\b/g],
  [":is(.dark", /:is\(\s*\.dark\b/g],
  ["[.dark_&]", /\[\.dark_&\]/g],
  [".dark in a selector", /(?<![\w-])\.dark\s+[.#[\w:*>]/g],
];

/** Every scheme-keyed form in a text, as `<form> at line <n>`. */
export function darkForms(text: string): string[] {
  const out: string[] = [];
  for (const [name, pattern] of FORMS)
    for (const m of text.matchAll(pattern))
      out.push(`${name} at line ${text.slice(0, m.index).split("\n").length}`);
  return out;
}

describe("029 T4: no dark: in items", () => {
  test("the reader counts 2 in a copy of alert.svelte as it was", () => {
    const before = readFileSync(
      "tests/unit/fixtures/029/alert-before.svelte.txt",
      "utf8",
    );
    expect(darkForms(before)).toEqual([
      "a dark: variant at line 10",
      "a dark: variant at line 12",
    ]);
  });

  test("the reader finds each form, and not a word that ends in dark", () => {
    expect(darkForms("@variant dark { }")).toHaveLength(1);
    // The line itself, its :is(.dark, and the .dark * inside it.
    expect(darkForms("@custom-variant dark (&:is(.dark *));")).toHaveLength(
      3,
    );
    expect(darkForms("[.dark_&]:bg-card")).toHaveLength(1);
    expect(darkForms(".dark .x { }")).toHaveLength(1);
    expect(darkForms('class="data-dark:x text-dark"')).toEqual([]);
  });

  test("0 in the files of every listed item", () => {
    const files = itemFiles();
    expect(files.length).toBeGreaterThan(150);
    const found = files.flatMap((f) =>
      darkForms(readFileSync(f, "utf8")).map((d) => `${f}: ${d}`),
    );
    expect(found).toEqual([]);
  });
});
