/**
 * 022 test 5a, decision 13a: annotations on screen-reader tests are static.
 * `item`, `rules` and `hears` are declared in each test's details (through
 * `declared()`), never added at run time, so `030` reads them from
 * `playwright test --list` without running a reader.
 */
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { declaredTests, testCalls } from "../sr/declared.ts";

/** The run-time writes to annotations in a source, by line. */
export function annotationWrites(source: string): number[] {
  const lines: number[] = [];
  source.split("\n").forEach((line, i) => {
    if (
      /\bannotations\s*\.\s*(push|unshift|splice)\s*\(/.test(line) ||
      /\bannotations\s*(\[[^\]]*\])?\s*=(?!=)/.test(line) ||
      /\.annotations\s*\.\s*length\s*=(?!=)/.test(line)
    )
      lines.push(i + 1);
  });
  return lines;
}

const DIR = "tests/sr";
const FILES = readdirSync(DIR, { recursive: true })
  .map(String)
  .filter((f) => f.endsWith(".ts") && !f.startsWith("mutations"));

describe("022 test 5a: no annotation is added at run time", () => {
  test("no file in tests/sr/ writes to annotations", () => {
    const writes = FILES.flatMap((f) =>
      annotationWrites(readFileSync(path.join(DIR, f), "utf8")).map(
        (l) => `${f}:${l}`,
      ),
    );
    expect(writes).toEqual([]);
  });

  test("the check sees a write (fixture)", () => {
    expect(
      annotationWrites(
        `testInfo.annotations.push({ type: "item", description: "x" });`,
      ),
    ).toEqual([1]);
    expect(
      annotationWrites(`\n test.info().annotations.push({ type: "rules" })`),
    ).toEqual([2]);
    expect(annotationWrites(`info.annotations = [];`)).toEqual([1]);
    expect(
      annotationWrites(`const n = info.annotations.length === 0;`),
    ).toEqual([]);
  });

  test("every test in a .sr.ts file declares item, rules and hears in its details", () => {
    const calls = FILES.filter((f) => f.endsWith(".sr.ts")).flatMap((f) =>
      testCalls(readFileSync(path.join(DIR, f), "utf8")).map((c) => ({
        ...c,
        file: f,
      })),
    );
    const declared = new Set(
      declaredTests().map((t) => `${t.file} › ${t.title}`),
    );
    const bare = calls
      .filter((c) => !declared.has(`${c.file} › ${c.title}`))
      .map((c) => `${c.file} › ${c.title}`);
    expect(calls.length).toBeGreaterThan(0);
    expect(bare).toEqual([]);
  });
});

/**
 * 022aa: the waits in a source that have no bound, as `file:line`. A wait is
 * a Playwright call that waits for the page (`waitFor`, `waitForSelector`,
 * `waitForFunction`, `waitForURL`, `waitForEvent`, `waitForLoadState`,
 * `waitForResponse`, `waitForRequest`), an `expect.poll` or a `toPass`. It
 * is bounded when its arguments name a `timeout` that is not 0. A
 * `waitForTimeout` is a bound in itself. A web-first assertion
 * (`toBeVisible()` and the rest) is bounded by the config's `expect.timeout`
 * (`matrix.test.ts`).
 */
export function unboundedWaits(source: string, file = ""): string[] {
  const call =
    /\.\s*(?:waitFor(?:Selector|Function|URL|Event|LoadState|Response|Request)?|toPass)\s*\(|\bexpect\s*\.\s*poll\s*\(/g;
  const found: string[] = [];
  for (const m of source.matchAll(call)) {
    // The call's arguments: to the parenthesis that closes it, past strings.
    let depth = 1;
    let i = m.index + m[0].length;
    const from = i;
    for (let quote = ""; i < source.length && depth > 0; i++) {
      const c = source[i]!;
      if (quote) {
        if (c === "\\") i++;
        else if (c === quote) quote = "";
      } else if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "(") depth++;
      else if (c === ")") depth--;
    }
    const args = source.slice(from, i - 1);
    if (!/\btimeout\b/.test(args) || /\btimeout\s*:\s*0\b/.test(args))
      found.push(`${file}:${source.slice(0, m.index).split("\n").length}`);
  }
  return found;
}

/**
 * 022al: a key pressed straight after another, as `file:line` of the
 * second. Between two presses a speech test waits for the first key's
 * effect (focus moved, a region shown), so a key the page has not acted on
 * yet, or the reader took, is named where it was lost. Comment lines and
 * blank lines between the two do not count as a wait.
 */
export function pressesInARow(source: string, file = ""): string[] {
  const found: string[] = [];
  let last = false;
  source.split("\n").forEach((line, i) => {
    const code = line.trim();
    if (!code || code.startsWith("//") || code.startsWith("*")) return;
    const press = /\.\s*keyboard\s*\.\s*press\s*\(/.test(code);
    if (press && last) found.push(`${file}:${i + 1}`);
    last = press;
  });
  return found;
}

describe("022al: no key pressed straight after another", () => {
  // The dropdown menu's file alone. Across tests/sr/ the check also finds
  // toast S6 (F8, then Tab) and pagination P3 (six Enters, then Enter);
  // they are not this change's, and are left to the design lead (022al's
  // landing notes).
  test("every key in dropdown-menu.sr.ts waits for the one before it", () => {
    const f = "dropdown-menu.sr.ts";
    expect(pressesInARow(readFileSync(path.join(DIR, f), "utf8"), f)).toEqual(
      [],
    );
  });

  test("the check sees two presses in a row, and lets a wait between them through (fixture)", () => {
    expect(
      pressesInARow(
        `await page.keyboard.press("End");\nawait page.keyboard.press("ArrowUp");`,
      ),
    ).toEqual([":2"]);
    expect(
      pressesInARow(
        `await page.keyboard.press("End");\n\n  // then up\nawait page.keyboard.press("ArrowUp");`,
      ),
    ).toEqual([":4"]);
    expect(
      pressesInARow(
        `await page.keyboard.press("End");\nawait appears(last(page), "x");\nawait page.keyboard.press("ArrowUp");`,
      ),
    ).toEqual([]);
    expect(
      pressesInARow(
        `await page.keyboard.type("Estimate pi");\nawait page.keyboard.press("Enter");`,
      ),
    ).toEqual([]);
  });
});

/**
 * 022ax: the keys a test's body presses before its first press of `key`,
 * in order. The body runs from the test's title to the next top-level
 * `test(`. A key pressed inside a helper the body calls is not counted.
 */
export function keysBefore(
  source: string,
  title: string,
  key: string,
): string[] {
  const from = source.indexOf(JSON.stringify(title));
  if (from < 0) throw new Error(`no test titled ${JSON.stringify(title)}`);
  const next = source.indexOf("\ntest(", from);
  const body = source.slice(from, next < 0 ? undefined : next);
  const until = body.indexOf(`press(${JSON.stringify(key)})`);
  const before = until < 0 ? body : body.slice(0, until);
  return [
    ...before.matchAll(/\.\s*keyboard\s*\.\s*press\(\s*"([^"]+)"\s*\)/g),
  ].map((m) => m[1]!);
}

describe("022ax: the sub-menu test reaches its parent item without walking past a sibling", () => {
  const f = "dropdown-menu.sr.ts";
  const source = readFileSync(path.join(DIR, f), "utf8");
  const title =
    "Escape in the sub-menu speaks its parent item, which has focus";

  // The probe run's memo, §6.3: after End, VoiceOver's cursor settled on
  // "Sign out", and focus went back to it after ArrowUp, 6 of 6 attempts.
  test("no key is pressed before ArrowRight; the parent item is focused directly", () => {
    expect(keysBefore(source, title, "ArrowRight")).toEqual([]);
    const body = source.slice(source.indexOf(JSON.stringify(title)));
    expect(body).toMatch(/parent\(page\)\.focus\(\)/);
    expect(source).toMatch(
      /const parent = \(page: Page\) =>\s*menu\(page\)\.locator\('\[data-slot="dropdown-menu-sub-trigger"\]'/,
    );
  });

  test("the check sees keys before the one named, and none in a helper (fixture)", () => {
    const fixture = `test("a", x, async () => {\n  await open(page);\n  await page.keyboard.press("End");\n  await page.keyboard.press("ArrowUp");\n  await page.keyboard.press("ArrowRight");\n  await page.keyboard.press("Escape");\n});\ntest("b", x, async () => {\n  await page.keyboard.press("Tab");\n});\n`;
    expect(keysBefore(fixture, "a", "ArrowRight")).toEqual(["End", "ArrowUp"]);
    expect(keysBefore(fixture, "a", "End")).toEqual([]);
    expect(keysBefore(fixture, "b", "ArrowRight")).toEqual(["Tab"]);
    expect(() => keysBefore(fixture, "c", "End")).toThrow();
  });
});

describe("022aa: no screen-reader wait without a bound", () => {
  test("every wait in tests/sr/ has a timeout", () => {
    const found = FILES.flatMap((f) =>
      unboundedWaits(readFileSync(path.join(DIR, f), "utf8"), f),
    );
    expect(found).toEqual([]);
  });

  test("the check sees each form (fixture)", () => {
    expect(unboundedWaits(`await page.getByRole("dialog").waitFor();`)).toEqual(
      [":1"],
    );
    expect(
      unboundedWaits(
        `await menu(page)\n  .first()\n  .waitFor({ state: "attached" });`,
      ),
    ).toEqual([":3"]);
    expect(unboundedWaits(`await x.waitFor({ timeout: 0 });`)).toEqual([":1"]);
    expect(unboundedWaits(`await page.waitForSelector("main");`)).toEqual([
      ":1",
    ]);
    expect(unboundedWaits(`await page.waitForFunction(() => ok());`)).toEqual([
      ":1",
    ]);
    expect(unboundedWaits(`await expect.poll(() => n()).toBe(1);`)).toEqual([
      ":1",
    ]);
    expect(unboundedWaits(`await expect(async () => f()).toPass();`)).toEqual([
      ":1",
    ]);
    expect(
      unboundedWaits(
        `await x.waitFor({ state: "detached", timeout: 2000 });\nawait page.waitForTimeout(900);\nawait expect.poll(() => n(), { timeout: 5_000 }).toBe(1);\nawait x.filter({ hasText: "a (b" }).waitFor({ timeout: WAIT_MS });`,
      ),
    ).toEqual([]);
  });
});
