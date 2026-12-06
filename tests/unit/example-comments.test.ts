/**
 * 031b's visual review, p3: an example's shown source is what a reader
 * copies, so its comments speak in the reader's words. No comment names an
 * internal specification by its number (`031b decision 13`, `027b test 40`).
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { shownSource } from "../../src/lib/site/shown-source.ts";

const ROOT = "src/lib/site/examples";
const files = readdirSync(ROOT, { recursive: true, encoding: "utf8" })
  .filter((f) => f.endsWith(".svelte"))
  .map((f) => path.join(ROOT, f))
  .sort();

/** Comments in a Svelte file: markup, block and line comments. */
const COMMENT = /<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|(?<![:"'`])\/\/[^\n]*/g;
/** A specification's number, as this repository writes them: 027b, 031a. */
const SPEC = /\b0\d{2}[a-z]{0,3}\b/;

describe("031b: no example's shown source names a specification", () => {
  test("the examples are found", () => {
    expect(files.length).toBeGreaterThan(100);
  });

  test("no comment in a shown source holds a specification's number", () => {
    const found = files.flatMap((f) =>
      [...shownSource(readFileSync(f, "utf8")).matchAll(COMMENT)]
        .filter((m) => SPEC.test(m[0]))
        .map((m) => `${f}: ${m[0].split("\n")[0]!.trim()}`),
    );
    expect(found).toEqual([]);
  });
});
