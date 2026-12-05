/**
 * 028 test 6, criterion 9: nothing changes outside the mode. Each changed
 * item's class candidates are compiled twice with Tailwind's `compile`, the
 * compiler the pinned `@tailwindcss/vite` 4.3.3 brings (`@tailwindcss/node`
 * 4.3.3 in `bun.lock`): once as they are, and once without the tokens `028`
 * adds (a `forced-colors:` variant, `forced-color-adjust`, or a system
 * colour). Every rule outside `@media (forced-colors: active)` is identical.
 * Both compiles read one tree, so another lane's landing cannot make it red.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { compile } from "@tailwindcss/node";
import { CHANGED_ITEMS } from "../e2e/forced/cases.ts";
import { listedItems } from "../status/interactive.ts";
import { systemColoursIn } from "../../scripts/lint-literals.ts";
import { classStrings, tokens } from "./forced-twins-check.ts";

const APP_CSS = readFileSync("src/app.css", "utf8");
const BASE = path.resolve("src");

/** A token `028` adds: under the mode, an adjust, or naming a system colour. */
export const added = (t: string) =>
  t.includes("forced-colors:") ||
  t.includes("forced-color-adjust") ||
  systemColoursIn(t).length > 0;

async function css(candidates: string[]): Promise<string> {
  // A compiler keeps every candidate it has built, so each build is fresh.
  const c = await compile(APP_CSS, { base: BASE, onDependency: () => {} });
  return c.build(candidates);
}

/** The stylesheet with every `@media (forced-colors: active)` block removed. */
export function outsideTheMode(text: string): string {
  let out = "";
  let i = 0;
  const open = /@media\s*\(forced-colors:\s*active\)\s*\{/g;
  for (let m = open.exec(text); m; m = open.exec(text)) {
    out += text.slice(i, m.index);
    let depth = 1;
    let j = m.index + m[0].length;
    for (; j < text.length && depth > 0; j++) {
      if (text[j] === "{") depth++;
      else if (text[j] === "}") depth--;
    }
    i = j;
    open.lastIndex = j;
  }
  return (out + text.slice(i)).replace(/\n\s*\n/g, "\n");
}

/** The `@layer utilities` block: every rule an item's classes make. */
function utilities(text: string): string {
  const at = text.indexOf("@layer utilities {");
  if (at < 0) return "";
  let depth = 0;
  for (let j = text.indexOf("{", at); j < text.length; j++) {
    if (text[j] === "{") depth++;
    else if (text[j] === "}" && --depth === 0) return text.slice(at, j + 1);
  }
  return text.slice(at);
}

/** Every line outside the utilities layer, trimmed. */
function rest(text: string): string[] {
  return text
    .replace(utilities(text), "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

/** A line that draws nothing alone: a custom property, or a property's registration. */
const INERT =
  /^(?:--[\w-]+:.*;|@property [\w-]+ \{|syntax: .*;|inherits: .*;|initial-value: .*;|\})$/;

function candidatesOf(item: string): string[] {
  const files = listedItems().find((i) => i.name === item)?.files ?? [];
  return [
    ...new Set(
      files.flatMap((f) =>
        classStrings(readFileSync(f.path, "utf8")).flatMap((s) =>
          tokens(s).map((t) => t.text),
        ),
      ),
    ),
  ];
}

describe("028 test 6: nothing changes outside the mode", () => {
  test("the scratch leak fails: hover:bg-[Highlight] beside its forced form", async () => {
    const all = [
      "bg-card",
      "forced-colors:bg-[Highlight]",
      "hover:bg-[Highlight]",
    ];
    const a = outsideTheMode(await css(all));
    const b = outsideTheMode(await css(all.filter((t) => !added(t))));
    expect(a).not.toBe(b);
    // Without the leak, the two are the same.
    const clean = ["bg-card", "forced-colors:bg-[Highlight]"];
    expect(outsideTheMode(await css(clean))).toBe(
      outsideTheMode(await css(clean.filter((t) => !added(t)))),
    );
  });

  test("the changed items are derived from source", () => {
    console.log(
      `028 test 6: ${CHANGED_ITEMS.length} changed items: ${CHANGED_ITEMS.join(", ")}`,
    );
    expect(CHANGED_ITEMS.length).toBeGreaterThan(0);
  });

  for (const item of CHANGED_ITEMS)
    test(`${item}: the rules outside @media (forced-colors: active) are identical`, async () => {
      const all = candidatesOf(item);
      const kept = all.filter((t) => !added(t));
      expect(all.length).toBeGreaterThan(kept.length);
      const a = outsideTheMode(await css(all));
      const b = outsideTheMode(await css(kept));
      // The items' rules, exactly.
      expect(utilities(a)).toBe(utilities(b));
      // Beside them, the forced rules may add only what they use: a theme
      // variable's declaration or a property's registration, which draw
      // nothing alone. Nothing is removed.
      const left = new Map<string, number>();
      for (const l of rest(a)) left.set(l, (left.get(l) ?? 0) + 1);
      for (const l of rest(b)) {
        expect(left.get(l) ?? 0, `kept line: ${l}`).toBeGreaterThan(0);
        left.set(l, left.get(l)! - 1);
      }
      const extra = [...left].filter(([, n]) => n > 0).map(([l]) => l);
      expect(extra.filter((l) => !INERT.test(l))).toEqual([]);
    });
});
