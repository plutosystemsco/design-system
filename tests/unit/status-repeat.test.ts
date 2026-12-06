/**
 * 022ac: `Status` says a repeated text. A repeat of the last non-empty text
 * it wrote ends in one U+00A0 (W2 of the 022be probe run), the next repeat
 * drops it again, and anything else is written as given. The rule is
 * `said` in `status.svelte`'s module script, not exported: the script is
 * extracted and imported as written, without compiling the component.
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "../..");
const ITEM = path.join(ROOT, "src/lib/registry/ui/status/status.svelte");
const NBSP = "\u00a0";

let said: (text: string, last: string) => string;

beforeAll(async () => {
  const source = readFileSync(ITEM, "utf8");
  const script = /<script lang="ts" module>([\s\S]*?)<\/script>/.exec(source);
  expect(script, "status.svelte has a module script").not.toBeNull();
  const dir = path.resolve(ROOT, ".svelte-kit", "kuiper-tests");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "status.module.ts");
  writeFileSync(file, `${script![1]!}\nexport { said };\n`);
  said = (await import(file)).said;
});

/** The instance's loop: each write is `said(text, last)`; `last` keeps the last non-empty one. */
function writes(texts: string[]): string[] {
  let last = "";
  return texts.map((t) => {
    const out = said(t, last);
    if (out) last = out;
    return out;
  });
}

describe("022ac: a repeat alternates a trailing no-break space", () => {
  test("the first write, and a different text, are written as given", () => {
    expect(said("3 results", "")).toBe("3 results");
    expect(said("4 results", "3 results")).toBe("4 results");
    expect(said("4 results", `3 results${NBSP}`)).toBe("4 results");
  });

  test('"" is written as "", whatever came before', () => {
    expect(said("", "")).toBe("");
    expect(said("", "3 results")).toBe("");
    expect(said("", `3 results${NBSP}`)).toBe("");
  });

  test("a repeat of a plain text ends in U+00A0; a repeat of that drops it", () => {
    expect(said("3 results", "3 results")).toBe(`3 results${NBSP}`);
    expect(said("3 results", `3 results${NBSP}`)).toBe("3 results");
  });

  test("three equal texts with clears between: plain, U+00A0, plain", () => {
    expect(writes(["3 results", "", "3 results", "", "3 results"])).toEqual([
      "3 results",
      "",
      `3 results${NBSP}`,
      "",
      "3 results",
    ]);
  });

  test("a different text between two equal ones: each is written as given", () => {
    expect(writes(["3 results", "", "4 results", "", "3 results"])).toEqual([
      "3 results",
      "",
      "4 results",
      "",
      "3 results",
    ]);
  });

  test("each non-empty write differs from the non-empty write before it", () => {
    const out = writes([
      "Saved",
      "",
      "Saved",
      "Saved",
      "",
      "Saved",
      "Copied",
      "Copied",
      "",
      "Copied",
    ]).filter(Boolean);
    for (let i = 1; i < out.length; i++) expect(out[i]).not.toBe(out[i - 1]);
  });
});

describe("022ac: what the item and the changelog say", () => {
  test("the item's comment no longer says a repeat is not announced", () => {
    const source = readFileSync(ITEM, "utf8");
    expect(source).not.toContain("not announced again");
    expect(source).toContain("U+00A0");
  });

  test("the item's page no longer says a repeat is not announced", () => {
    const page = readFileSync(
      path.join(ROOT, "src/routes/(site)/components/status/+page.svelte"),
      "utf8",
    );
    expect(page).not.toContain("not announced again");
  });

  test("the changelog's status bullet tells textContent's readers about U+00A0", () => {
    const changelog = readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
    const unreleased = changelog.split(/^## /m)[1]!;
    const bullet = unreleased
      .split("\n")
      .find((l) => l.startsWith("- `status`:"));
    expect(bullet, "a `status` bullet in 0.13.0").toBeDefined();
    expect(bullet).toContain("U+00A0");
    expect(bullet).toContain("textContent");
    expect(bullet).toContain("no interface change");
  });
});
