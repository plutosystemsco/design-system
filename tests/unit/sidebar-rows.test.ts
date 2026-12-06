/**
 * 022bk: a collapsed sidebar row whose tooltip only repeats its name takes
 * no description. The test is `repeatsName` in `sidebar-menu-button.svelte`'s
 * module script, not exported: the script is extracted and imported as
 * written, without compiling the component.
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dir, "../..");
const ITEM = path.join(
  ROOT,
  "src/lib/registry/ui/sidebar/sidebar-menu-button.svelte",
);

let repeatsName: (name: string, tip: string) => boolean;

beforeAll(async () => {
  const source = readFileSync(ITEM, "utf8");
  const script = /<script lang="ts" module>([\s\S]*?)<\/script>/.exec(source);
  expect(script, "the row has a module script").not.toBeNull();
  const dir = path.resolve(ROOT, ".svelte-kit", "kuiper-tests");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "sidebar-menu-button.module.ts");
  writeFileSync(file, `${script![1]!}\nexport { repeatsName };\n`);
  repeatsName = (await import(file)).repeatsName;
});

describe("022bk: repeatsName", () => {
  test("the same words repeat the name", () => {
    expect(repeatsName("Overview", "Overview")).toBe(true);
    expect(repeatsName("Ada Lovelace", "Ada Lovelace")).toBe(true);
  });

  test("spacing and case aside, they still repeat it", () => {
    expect(repeatsName("  Recent\n runs ", "Recent runs")).toBe(true);
    expect(repeatsName("Overview", "overview")).toBe(true);
  });

  test("a tip that says more, or other words, does not", () => {
    expect(repeatsName("Runs", "Runs: 3 failing")).toBe(false);
    expect(repeatsName("Overview", "Home")).toBe(false);
  });

  test("an empty tip, or a row with no words, does not", () => {
    expect(repeatsName("Overview", "")).toBe(false);
    expect(repeatsName("Overview", "   ")).toBe(false);
    expect(repeatsName("", "Overview")).toBe(false);
  });
});
