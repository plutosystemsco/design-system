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
  // 022af decision 9 names one run-time annotation, `versions`, which the
  // `sr` fixture adds to every speech test, and the release check reads
  // from the run's report, never from `--list`. It is the one write
  // allowed: in fixtures.ts, the push whose next line is its type. This
  // narrows decision 13a; the build's Landing notes ask the design lead to
  // rule on it.
  const versionsWrite = (f: string, source: string, l: number) =>
    f === "fixtures.ts" &&
    /^\s*type: ANNOTATION_VERSIONS,\s*$/.test(source.split("\n")[l] ?? "");
  test("no file in tests/sr/ writes to annotations, but fixtures.ts's versions (022af)", () => {
    const writes = FILES.flatMap((f) => {
      const source = readFileSync(path.join(DIR, f), "utf8");
      return annotationWrites(source)
        .filter((l) => !versionsWrite(f, source, l))
        .map((l) => `${f}:${l}`);
    });
    expect(writes).toEqual([]);
    const fixtures = readFileSync(path.join(DIR, "fixtures.ts"), "utf8");
    expect(
      annotationWrites(fixtures).filter((l) =>
        versionsWrite("fixtures.ts", fixtures, l),
      ),
    ).toHaveLength(1);
  });

  test("the versions allowance takes only that write (fixture)", () => {
    const src = `info.annotations.push({\n  type: ANNOTATION_VERSIONS,\n});\ninfo.annotations.push({\n  type: "item",\n});`;
    const writes = annotationWrites(src);
    expect(writes).toEqual([1, 4]);
    expect(writes.filter((l) => !versionsWrite("fixtures.ts", src, l))).toEqual(
      [4],
    );
    expect(writes.filter((l) => !versionsWrite("record.ts", src, l))).toEqual([
      1, 4,
    ]);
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
 * 022at: a source with its comments blanked, every other character where
 * it was, so an offset still gives its line. Strings, template literals and
 * regular expression literals are kept whole, so a `//` or a quote inside
 * one is not taken for a comment's start. With `masked`, their contents
 * are blanked too, so a key or a wait named inside a string is not one.
 */
export function codeOnly(source: string, masked = false): string {
  let out = "";
  let i = 0;
  // The last character that was not space: a `/` after one of these opens
  // a regular expression literal, not a division.
  let prev = "";
  const skip = (to: number, keepNewlines: boolean) => {
    for (; i < to; i++) out += keepNewlines && source[i] === "\n" ? "\n" : " ";
  };
  /** A literal from `from` to `i`: whole, or masked between its delimiters. */
  const literal = (from: number) =>
    masked
      ? source[from] +
        source.slice(from + 1, i - 1).replace(/[^\n]/g, " ") +
        source[i - 1]
      : source.slice(from, i);
  while (i < source.length) {
    const c = source[i]!;
    const d = source[i + 1];
    if (c === "/" && d === "/") {
      const end = source.indexOf("\n", i);
      skip(end < 0 ? source.length : end, false);
    } else if (c === "/" && d === "*") {
      const end = source.indexOf("*/", i + 2);
      skip(end < 0 ? source.length : end + 2, true);
    } else if (c === '"' || c === "'" || c === "`") {
      const from = i++;
      while (i < source.length && source[i] !== c)
        i += source[i] === "\\" ? 2 : 1;
      i++;
      out += literal(from);
      prev = c;
    } else if (c === "/" && (prev === "" || /[(,=:[!&|?{};]/.test(prev))) {
      const from = i++;
      for (let inClass = false; i < source.length; i++) {
        const r = source[i]!;
        if (r === "\\") i++;
        else if (r === "[") inClass = true;
        else if (r === "]") inClass = false;
        else if ((r === "/" && !inClass) || r === "\n") break;
      }
      i++;
      out += literal(from);
      prev = "/";
    } else {
      out += c;
      if (!/\s/.test(c)) prev = c;
      i++;
    }
  }
  return out;
}

/** The offset just past the parenthesis that closes the one before `from`. */
function closing(code: string, from: number): number {
  let depth = 1;
  let i = from;
  for (let quote = ""; i < code.length && depth > 0; i++) {
    const c = code[i]!;
    if (quote) {
      if (c === "\\") i++;
      else if (c === quote) quote = "";
    } else if (c === '"' || c === "'" || c === "`") quote = c;
    else if (c === "(") depth++;
    else if (c === ")") depth--;
  }
  return i;
}

/**
 * A key sent to the page: `press`, `down` or `up` (a key, which may move
 * focus or open something), or `type`, `insertText` or `pressSequentially`
 * (text entry, which puts characters in the focused field), on `keyboard`
 * or on a locator.
 */
export type KeyCall = {
  start: number;
  end: number;
  method: string;
  /** Text entry that holds no newline, return or tab (022ba). */
  text: boolean;
  /** The key or the text, when it is a literal; else the call's arguments. */
  arg: string;
};

const KEY_METHOD =
  /\.\s*(?:keyboard\s*\.\s*(press|down|up|type|insertText)|(press|pressSequentially|type))\s*\(/g;

/** 022at: every key method a source calls, in order, comments left out. */
export function keyCalls(source: string): KeyCall[] {
  const code = codeOnly(source);
  return [...codeOnly(source, true).matchAll(KEY_METHOD)].map((m) => {
    const method = (m[1] ?? m[2])!;
    const open = m.index + m[0].length;
    const end = closing(code, open);
    const args = code.slice(open, end - 1);
    const literal = /^\s*(["'`])((?:\\.|(?!\1)[^\\])*)\1\s*(?:,|$)/.exec(args);
    const arg = literal ? literal[2]! : args.trim();
    return {
      start: m.index,
      end,
      method,
      // 022ba: text that holds a newline, a return or a tab sends Enter or
      // Tab, so it is a key.
      text:
        !["press", "down", "up"].includes(method) &&
        !(literal && /\\[nrt]|[\n\r\t]/.test(arg)),
      arg,
    };
  });
}

/**
 * 022at: a bounded wait for a state, the only thing that may stand between
 * a key and the next: `appears()`, `focusArrives()`, a Playwright
 * `waitFor…` (each bounded, by 022aa's check), `expect.poll` or `toPass`.
 * A `waitForTimeout` is a pause, not a wait for the key's effect; a window
 * (`sr.after()`, `sr.before()`) or a `focus()` is not one either.
 */
const WAIT_FOR_STATE =
  /\bappears\s*\(|\bfocusArrives\s*\(|\.\s*waitFor(?!Timeout\b)\w*\s*\(|\bexpect\s*\.\s*poll\s*\(|\.\s*toPass\s*\(/;

/** A locator's `focus()`, which puts focus where the next key acts. */
const FOCUS_CALL = /\.\s*focus\s*\(\s*\)/;

/**
 * Where a top-level function or test starts: at column 0, a `function`, a
 * `class`, a `test` or `describe` call, or a `const` bound to an arrow
 * function. Keys in two of them are not one sequence.
 */
const TOP =
  /\n(?:export\s+)?(?:(?:async\s+)?function\b|class\b|test\b|describe\b|const\s+\w+\s*=\s*(?:async\s*)?\()/g;

/**
 * A loop's header, at its keyword: `for (…)`, `for await (…)` (022ba),
 * `while (…)` or `do`.
 */
const LOOP = /\b(?:for(?:\s+await)?|while)\s*\(|\bdo\b(?=\s*\{)/g;

/**
 * 022ba: an array method whose callback runs once an item and is not
 * awaited in turn: an `async` callback's keys go out together, so no wait
 * inside it orders one item's key after the last one's effect.
 */
const CALLBACK = /\.\s*(?:forEach|map|flatMap)\s*\(/g;

/** 022ba: a window whose rule judges its action's effect: `sr.after(…)`. */
const WINDOW = /\bsr\s*\.\s*after\s*\(/g;

/**
 * 022al, widened by 022at: a key sent before the effect of the key before
 * it was waited for, as `file:line` of the later one. Between a key and
 * the next key or text entry, a speech test waits, bounded, for the first
 * key's effect (focus moved, a region shown, a page turned), so a key the
 * page has not acted on yet, or the reader took, is named where it was
 * lost.
 *
 * Two rulings, each narrowed to its cases by 022ba (the change review of
 * 022at to 022az, finding 1):
 * - Text entry needs no wait before `Enter` or before more text entry
 *   (022al's fixture, the composer and the marker: a typed string, then
 *   Enter; the search field: more letters). Its characters go into the
 *   focused field, and focus stays there even where typing opens a list,
 *   so Enter and more text act where the text went. Any other key after
 *   text waits: typing opens a combobox's list, and ArrowDown acts on it.
 *   Text that holds a newline, a return or a tab is a key (`keyCalls()`).
 * - A locator's `focus()` between two keys starts a new sequence only when
 *   the key before it was sent inside a window (`sr.after(…)`): the next
 *   key acts where the test put focus, and the last key's effect is that
 *   window's rule to judge (the error summary's links, each pressed inside
 *   its window after its own `focus()`, F1 judged on each). After a key
 *   outside a window nothing judges its effect, so it is waited for.
 *
 * Keys are read in source order inside each top-level statement (a line
 * that starts at column 0), comments left out, so two keys on one line,
 * after a block's `}` or after a block comment are seen. A key inside a
 * loop's body (`for`, `for await`, `while`, `do`) also follows itself: the
 * body must wait after its last key or before its first. A key inside a
 * `forEach`, `map` or `flatMap` callback is flagged, waits or not: the
 * callbacks are not awaited in turn.
 *
 * What it does not see: a key sent inside a helper the test calls is seen
 * in the helper, not where the helper is called; a key in another array
 * method's callback (`reduce`, say) is read as straight-line code. Two
 * false alarms fail safe: a web-first `toBeFocused()` between two keys is
 * not taken as a wait (`focusArrives()` is), and tests indented inside a
 * `test.describe` are read as one sequence.
 */
export function pressesInARow(source: string, file = ""): string[] {
  const code = codeOnly(source, true);
  const calls = keyCalls(source);
  const lineOf = (at: number) => source.slice(0, at).split("\n").length;
  const top = (at: number) => code.slice(0, at).match(TOP)?.length ?? 0;
  /** Each call of `re`: from inside its parenthesis to just past its end. */
  const spans = (re: RegExp) =>
    [...code.matchAll(re)].map((m) => {
      const open = m.index + m[0].length;
      return [open, closing(code, open)] as const;
    });
  const windows = spans(WINDOW);
  const inWindow = (c: KeyCall) =>
    windows.some(([from, to]) => c.start >= from && c.end <= to);
  /** Whether what lies after key `a` waits for its effect. */
  const waits = (between: string, a: KeyCall) =>
    WAIT_FOR_STATE.test(between) || (inWindow(a) && FOCUS_CALL.test(between));
  /** Text entry needs no wait before Enter or more text entry. */
  const free = (a: KeyCall, b: KeyCall) =>
    a.text && (b.text || (b.method === "press" && b.arg === "Enter"));
  const found = new Set<number>();
  for (let i = 1; i < calls.length; i++) {
    const [a, b] = [calls[i - 1]!, calls[i]!];
    if (free(a, b) || top(a.start) !== top(b.start)) continue;
    if (!waits(code.slice(a.end, b.start), a)) found.add(lineOf(b.start));
  }
  for (const m of code.matchAll(LOOP)) {
    let from = m.index + m[0].length;
    if (m[0] !== "do") from = closing(code, from);
    while (/\s/.test(code[from] ?? "")) from++;
    const to =
      code[from] === "{"
        ? closing(
            code.replace(/[{}]/g, (c) => (c === "{" ? "(" : ")")),
            from + 1,
          )
        : code.indexOf(";", from) + 1;
    const inside = calls.filter((c) => c.start >= from && c.end <= to);
    const [first, last] = [inside[0], inside.at(-1)];
    if (!first || !last || free(last, first)) continue;
    const around = code.slice(last.end, to) + code.slice(from, first.start);
    if (!waits(around, last)) found.add(lineOf(first.start));
  }
  for (const [from, to] of spans(CALLBACK)) {
    const first = calls.find((c) => c.start >= from && c.end <= to);
    if (first) found.add(lineOf(first.start));
  }
  return [...found].sort((x, y) => x - y).map((l) => `${file}:${l}`);
}

/**
 * 022at: the selectors in a source that name `:focus`, as `file:line`. A
 * selector is the arguments of a `locator`, `waitForSelector`, `$`, `$$`,
 * `querySelector`, `querySelectorAll`, `matches` or `closest` call. 022ba:
 * a variable bound to a string that names `:focus` is seen where a
 * selector call uses it. A selector built at run time is not seen.
 */
export function focusSelectors(source: string, file = ""): string[] {
  const code = codeOnly(source);
  const FOCUS = /:focus(?![-\w])/;
  const call =
    /\.\s*(?:locator|waitForSelector|\$\$?|querySelector(?:All)?|matches|closest)\s*\(/g;
  const held = [
    ...code.matchAll(
      /\b(?:const|let|var)\s+([\w$]+)\s*=\s*(["'`])((?:\\.|(?!\2)[^\\])*)\2/g,
    ),
  ]
    .filter((m) => FOCUS.test(m[3]!))
    .map(
      (m) => new RegExp(`(?<![\\w$.])${m[1]!.replace(/\$/g, "\\$")}(?![\\w$])`),
    );
  const found: string[] = [];
  for (const m of code.matchAll(call)) {
    const open = m.index + m[0].length;
    const args = code.slice(open, closing(code, open));
    const at = [FOCUS, ...held]
      .map((re) => re.exec(args)?.index)
      .filter((i): i is number => i !== undefined);
    if (at.length)
      found.push(
        `${file}:${source.slice(0, open + Math.min(...at)).split("\n").length}`,
      );
  }
  return found;
}

describe("022al, widened by 022at: no key pressed before the last one's effect is waited for", () => {
  // 022at: all of tests/sr/, the probe files included. 022al ran it over
  // the dropdown menu's file alone; across the folder it also found toast
  // S6 (F8, then Tab) and pagination P3 (six Enters, then Enter).
  test("every key in tests/sr/ waits for the effect of the key before it", () => {
    const found = FILES.flatMap((f) =>
      pressesInARow(readFileSync(path.join(DIR, f), "utf8"), f),
    );
    expect(found).toEqual([]);
  });

  // 022al's review, finding 3: the line check missed each of these.
  test("the check sees every key method, a loop, one line, and a press after a block or a block comment (fixture)", () => {
    const k = (s: string) => pressesInARow(s);
    // A key on a locator, held or let go.
    expect(
      k(`await page.keyboard.press("End");\nawait menu.press("ArrowUp");`),
    ).toEqual([":2"]);
    expect(
      k(
        `await page.keyboard.down("Shift");\nawait page.keyboard.press("Tab");\nawait page.keyboard.up("Shift");`,
      ),
    ).toEqual([":2", ":3"]);
    // Two keys on one line.
    expect(
      k(`await page.keyboard.press("F8"); await page.keyboard.press("Tab");`),
    ).toEqual([":1"]);
    // A key in a loop follows itself; the key after the loop follows it.
    expect(
      k(
        `for (let i = 0; i < 6; i++) await page.keyboard.press("Enter");\nconst after = await sr.after(() => page.keyboard.press("Enter"));`,
      ),
    ).toEqual([":1", ":2"]);
    expect(
      k(
        `while (more) {\n  await page.keyboard.press("ArrowDown");\n}\nawait page.keyboard.press("Enter");`,
      ),
    ).toEqual([":2", ":4"]);
    // A press after a block's closing brace, and after a block comment.
    expect(
      k(
        `await sr.after(async () => {\n  await page.keyboard.press("F8");\n}, "f8");\nawait page.keyboard.press("Tab");`,
      ),
    ).toEqual([":4"]);
    expect(
      k(
        `await page.keyboard.press("F8");\n/* then\n   Tab */\nawait page.keyboard.press("Tab");`,
      ),
    ).toEqual([":4"]);
    // A key typed after a key: the typing goes where the key left focus.
    expect(
      k(`await page.keyboard.press("Tab");\nawait page.keyboard.type("x");`),
    ).toEqual([":2"]);
  });

  test("the check takes a bounded wait for a state between keys, and nothing else (fixture)", () => {
    const k = (s: string) => pressesInARow(s);
    for (const wait of [
      `await appears(menu(page), "the menu");`,
      `await focusArrives(parent(page), "the parent item");`,
      `await x.waitFor({ state: "attached", timeout: 2_000 });`,
      `await page.waitForFunction(() => ok(), null, { timeout: 5_000 });`,
      `await expect.poll(() => n(), { timeout: 5_000 }).toBe(1);`,
    ])
      expect(
        k(
          `await page.keyboard.press("Enter");\n${wait}\nawait page.keyboard.press("Enter");`,
        ),
        wait,
      ).toEqual([]);
    expect(
      k(
        `for (let to = 7; to <= 12; to++) {\n  await page.keyboard.press("Enter");\n  await focusArrives(next(page, to), "Next");\n}\nconst after = await sr.after(() => page.keyboard.press("Enter"));`,
      ),
    ).toEqual([]);
    // A focus() puts the next key where the test says, so it starts afresh
    // (022ba: after a key whose effect its window judges).
    for (const between of [
      `await sr.after(() => page.getByRole("button").focus(), "focus");`,
      `await button(page).focus();`,
    ])
      expect(
        k(
          `await sr.after(() => page.keyboard.press("Enter"), "x");\n${between}\nawait page.keyboard.press("Enter");`,
        ),
        between,
      ).toEqual([]);
    expect(
      k(
        `for (const link of LINKS) {\n  await link.focus();\n  await sr.after(() => page.keyboard.press("Enter"), "link");\n}`,
      ),
    ).toEqual([]);
    // A pause or a window alone is not a wait for the key's effect.
    for (const between of [
      `await page.waitForTimeout(900);`,
      `await sr.after(() => sr.fact("x", true), "nothing");`,
      `const before = await sr.before();`,
      `const s = "await appears(x)";`,
    ])
      expect(
        k(
          `await page.keyboard.press("Enter");\n${between}\nawait page.keyboard.press("Enter");`,
        ),
        between,
      ).toEqual([":3"]);
    // A key, a comment or a string that only names a key is not a key.
    expect(
      k(
        `// await page.keyboard.press("End");\nconst s = 'page.keyboard.press("x")';\nawait page.keyboard.press("Enter");`,
      ),
    ).toEqual([]);
    // Keys in two top-level functions are not one sequence.
    expect(
      k(
        `async function open(page) {\n  await page.keyboard.press("Enter");\n}\ntest("a", async () => {\n  await page.keyboard.press("Escape");\n});`,
      ),
    ).toEqual([]);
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
 * 022at (from 022aw and 022ax's review, finding 5): every key method
 * `keyCalls()` sees, with any quote, comments left out; text entry is
 * listed by its text.
 */
export function keysBefore(
  source: string,
  title: string,
  key: string,
): string[] {
  const from = source.indexOf(JSON.stringify(title));
  if (from < 0) throw new Error(`no test titled ${JSON.stringify(title)}`);
  const next = source.indexOf("\ntest(", from);
  const calls = keyCalls(source.slice(from, next < 0 ? undefined : next));
  const until = calls.findIndex((c) => !c.text && c.arg === key);
  return calls.slice(0, until < 0 ? undefined : until).map((c) => c.arg);
}

/**
 * 022ay: a test's body, comments left out, from its title to its first
 * press of `key` (or to the next top-level `test(` if it has none).
 */
export function codeBefore(source: string, title: string, key: string): string {
  const from = source.indexOf(JSON.stringify(title));
  if (from < 0) throw new Error(`no test titled ${JSON.stringify(title)}`);
  const next = source.indexOf("\ntest(", from);
  const body = source.slice(from, next < 0 ? undefined : next);
  const at = keyCalls(body).find((c) => !c.text && c.arg === key);
  return codeOnly(body).slice(0, at?.start);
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
    // 022ay, from 022aw and 022ax's review, finding 5: the focus is looked
    // for before ArrowRight, not anywhere after the title.
    expect(codeBefore(source, title, "ArrowRight")).toMatch(
      /parent\(page\)\.focus\(\)/,
    );
    expect(source).toMatch(
      /const parent = \(page: Page\) =>\s*menu\(page\)\.locator\('\[data-slot="dropdown-menu-sub-trigger"\]'/,
    );
  });

  // 022ay, from the review's finding 7: whether the sub-menu was already
  // open before ArrowRight, recorded beside the windows and judged by
  // nothing, so the next run can tell the pointer (it opens the sub-menu
  // by hover) from VoiceOver moving focus.
  test("the sub-menu's open state is recorded before ArrowRight, unjudged", () => {
    const before = codeBefore(source, title, "ArrowRight");
    expect(before).toMatch(/sr\.windows\["parent: expanded"\] =/);
    expect(before).toMatch(/aria-expanded/);
    expect(before).toMatch(/dropdown-menu-sub-content/);
    // Not a fact: a dry run asserts facts, and this one may be either.
    expect(before).not.toMatch(/sr\.fact\([^)]*expanded/);
  });

  test("codeBefore stops at the key's first press, comments left out (fixture)", () => {
    const fixture = `test("a", x, async () => {\n  // parent(page).focus()\n  await page.keyboard.press("ArrowRight");\n  await parent(page).focus();\n});\n`;
    expect(codeBefore(fixture, "a", "ArrowRight")).not.toMatch(
      /parent\(page\)\.focus\(\)/,
    );
    expect(codeBefore(fixture, "a", "Escape")).toMatch(
      /parent\(page\)\.focus\(\)/,
    );
  });

  test("the check sees keys before the one named, and none in a helper (fixture)", () => {
    const fixture = `test("a", x, async () => {\n  await open(page);\n  await page.keyboard.press("End");\n  await page.keyboard.press("ArrowUp");\n  await page.keyboard.press("ArrowRight");\n  await page.keyboard.press("Escape");\n});\ntest("b", x, async () => {\n  await page.keyboard.press("Tab");\n});\n`;
    expect(keysBefore(fixture, "a", "ArrowRight")).toEqual(["End", "ArrowUp"]);
    expect(keysBefore(fixture, "a", "End")).toEqual([]);
    expect(keysBefore(fixture, "b", "ArrowRight")).toEqual(["Tab"]);
    expect(() => keysBefore(fixture, "c", "End")).toThrow();
  });

  // 022aw and 022ax's review, finding 5, folded into 022at: every key
  // method, any quote, a press on a locator.
  test("the check sees every key method and any quote (fixture)", () => {
    const fixture = `test("a", x, async () => {\n  await menu(page).press('End');\n  await page.keyboard.down("Shift");\n  await page.keyboard.up(\`Shift\`);\n  await page.keyboard.type("ab");\n  await box.pressSequentially("cd");\n  await page.keyboard.insertText("ef");\n  await page.keyboard.press('ArrowRight');\n});\n`;
    expect(keysBefore(fixture, "a", "ArrowRight")).toEqual([
      "End",
      "Shift",
      "Shift",
      "ab",
      "cd",
      "ef",
    ]);
    // A commented-out key is not pressed.
    expect(
      keysBefore(
        `test("a", x, async () => {\n  // await page.keyboard.press("End");\n  await page.keyboard.press("ArrowRight");\n});\n`,
        "a",
        "ArrowRight",
      ),
    ).toEqual([]);
  });
});

/**
 * 022at, from 022al's review, finding 4: a wait for focus reads
 * `document.activeElement`, as `focusIs`, `Sr.focused` and
 * `focusArrives()` do. The `:focus` pseudo-class also needs the window to
 * have the system's focus, which a headed browser under a reader may not.
 */
describe("022at: no wait in tests/sr/ reads focus through :focus", () => {
  test("no selector in tests/sr/ names :focus", () => {
    const found = FILES.flatMap((f) =>
      focusSelectors(readFileSync(path.join(DIR, f), "utf8"), f),
    );
    expect(found).toEqual([]);
  });
  test("the check sees :focus in a selector, and not :focus-visible, :focus-within or a part's name (fixture)", () => {
    expect(
      focusSelectors(
        `await appears(\n  menu(page).locator('[data-slot="x"]:focus'),\n  "x",\n);`,
      ),
    ).toEqual([":2"]);
    expect(focusSelectors(`page.locator("button:focus, a")`)).toEqual([":1"]);
    expect(focusSelectors(`await page.waitForSelector(":focus");`)).toEqual([
      ":1",
    ]);
    expect(focusSelectors(`page.locator("button:focus-visible")`)).toEqual([]);
    expect(focusSelectors(`page.locator("div:focus-within")`)).toEqual([]);
    expect(
      focusSelectors(`declared("toast", ["F1"], ["toast:focus"])`),
    ).toEqual([]);
    expect(focusSelectors(`// page.locator("a:focus")`)).toEqual([]);
  });
});

/**
 * 022ba, from the change review of 022at to 022az, finding 1: the two
 * rulings narrowed to their cases, and the forms the scanner missed.
 */
describe("022ba: the key scanner's rulings fit their cases, and it sees what it missed", () => {
  const k = (s: string) => pressesInARow(s);

  test("a focus() starts afresh only after a key sent inside a window (fixture)", () => {
    // The key's effect is judged by nothing: Escape is neither waited for
    // nor inside a window.
    expect(
      k(
        `await page.keyboard.press("Escape");\nawait other(page).focus();\nawait page.keyboard.press("Enter");`,
      ),
    ).toEqual([":3"]);
    // Inside a window, the key's effect is that window's rule to judge.
    expect(
      k(
        `await sr.after(() => page.keyboard.press("Escape"), "x");\nawait other(page).focus();\nawait page.keyboard.press("Enter");`,
      ),
    ).toEqual([]);
    // A loop's body: the same, either way.
    expect(
      k(
        `for (const link of LINKS) {\n  await link.focus();\n  await page.keyboard.press("Enter");\n}`,
      ),
    ).toEqual([":3"]);
  });

  test("text entry needs no wait only before Enter or more text (fixture)", () => {
    // Typing opens a combobox's list: the key after it acts on what opened.
    expect(
      k(
        `await page.keyboard.type("de");\nawait page.keyboard.press("ArrowDown");`,
      ),
    ).toEqual([":2"]);
    expect(
      k(
        `await box.pressSequentially("de");\nawait page.keyboard.press("Tab");`,
      ),
    ).toEqual([":2"]);
    // The composer's and the marker's case, and the search field's.
    expect(
      k(
        `await page.keyboard.type("Estimate pi");\nawait page.keyboard.press("Enter");`,
      ),
    ).toEqual([]);
    expect(
      k(`await page.keyboard.type("de");\nawait page.keyboard.type("s");`),
    ).toEqual([]);
  });

  test("text that holds a newline or a tab is a key (fixture)", () => {
    expect(keyCalls(`await page.keyboard.type("x\\n");`)[0]!.text).toBe(false);
    expect(keyCalls(`await box.fill; await box.type('a\\tb');`)[0]!.text).toBe(
      false,
    );
    expect(keyCalls(`await page.keyboard.type("x");`)[0]!.text).toBe(true);
    expect(
      k(`await page.keyboard.type("x\\n");\nawait page.keyboard.press("Tab");`),
    ).toEqual([":2"]);
    expect(
      k(`await page.keyboard.type("x\\n");\nawait page.keyboard.type("y");`),
    ).toEqual([":2"]);
  });

  test("a for await loop is a loop (fixture)", () => {
    expect(
      k(
        `for await (const key of keys) {\n  await page.keyboard.press(key);\n}`,
      ),
    ).toEqual([":2"]);
    expect(
      k(
        `for await (const key of keys) {\n  await page.keyboard.press(key);\n  await appears(x, "x");\n}`,
      ),
    ).toEqual([]);
  });

  test("a key inside a forEach, map or flatMap callback is flagged, waits or not (fixture)", () => {
    for (const method of ["forEach", "map", "flatMap"])
      expect(
        k(
          `keys.${method}(async (key) => {\n  await page.keyboard.press(key);\n  await appears(x, "x");\n});`,
        ),
        method,
      ).toEqual([":2"]);
    // A callback with no key is nothing.
    expect(k(`const n = xs.map((x) => x + 1);`)).toEqual([]);
  });

  test("a :focus selector held in a variable is seen where it is used (fixture)", () => {
    expect(
      focusSelectors(
        `const SEL = "a:focus";\nawait page.locator(SEL).waitFor();`,
      ),
    ).toEqual([":2"]);
    expect(
      focusSelectors(
        `const sel = '[data-slot="x"]:focus';\nawait appears(\n  menu(page).locator(sel),\n  "x",\n);`,
      ),
    ).toEqual([":3"]);
    expect(
      focusSelectors(
        `const SEL = "a:focus-visible";\nawait page.locator(SEL).waitFor();`,
      ),
    ).toEqual([]);
    // Held, but not used as a selector.
    expect(
      focusSelectors(`const PART = "toast:focus";\ndeclared("toast", [PART]);`),
    ).toEqual([]);
  });
});

/**
 * 022ay, from 022aw and 022ax's review, finding 6: Playwright loads the
 * speech suite under Node when it runs as `bunx playwright` (its `cli.js`
 * is `#!/usr/bin/env node`), so a file it loads uses `import.meta.dirname`
 * (Node 20.11 and Bun), never Bun's own `import.meta.dir`, which is
 * undefined under Node: `MUTATE=true` failed to list there.
 */
describe("022ay: no file Playwright loads for the speech suite is Bun-only", () => {
  const BUN_DIR = /\bimport\.meta\.dir(?![\w$])/;
  test("tests/sr/, the shared harness and the speech config name no import.meta.dir", () => {
    const files = [
      ...FILES.map((f) => path.join(DIR, f)),
      "tests/ledger.ts",
      "tests/fault-ledger.ts",
      "tests/server.ts",
      "playwright.sr.config.ts",
    ];
    const found = files.filter((f) =>
      BUN_DIR.test(codeOnly(readFileSync(f, "utf8"), true)),
    );
    expect(found).toEqual([]);
  });
  test("the pattern sees import.meta.dir, and not import.meta.dirname (fixture)", () => {
    expect(BUN_DIR.test("path.join(import.meta.dir, 'x')")).toBe(true);
    expect(BUN_DIR.test("path.join(import.meta.dirname, 'x')")).toBe(false);
    expect(BUN_DIR.test("import.meta.dir;")).toBe(true);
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

/**
 * 022bc: the texts each call of `call` names, resolved, one list a call. A
 * string literal is its text. An upper-case `const` bound to a string
 * literal in the same source is that string. Any other argument is left
 * out, and comments are not read.
 */
export function textsIn(source: string, call: RegExp): string[][] {
  const code = codeOnly(source);
  const consts = new Map(
    [...code.matchAll(/\bconst\s+([A-Z][A-Z0-9_]*)\s*=\s*"([^"\\]*)"/g)].map(
      (m) => [m[1]!, m[2]!],
    ),
  );
  const found: string[][] = [];
  for (const m of code.matchAll(new RegExp(call.source, "g"))) {
    const open = m.index + m[0].length;
    const args = code.slice(open, closing(code, open) - 1);
    found.push(
      [...args.matchAll(/"([^"\\]*)"|\b([A-Z][A-Z0-9_]*)\b/g)]
        .map((a) => a[1] ?? consts.get(a[2]!))
        .filter((t): t is string => t !== undefined),
    );
  }
  return found;
}

/**
 * 022bc, from the 022ak probe run's memo, row 21 (§3.2): the spinner's
 * speech test is titled "speaks its label when it changes", but it wrote
 * back the label the page shows at load. VoiceOver with Chrome reads no
 * repeat there (0 of 3) and reads a changed label (3 of 3), so the test
 * asked for row 18's repeat, not a change. It writes a label the page does
 * not show, and L1 and L2 judge that label, as they judged the old one.
 */
describe("022bc: the spinner's speech test writes a changed label", () => {
  // 022bl adds a second test, of a spinner that appears; this check reads
  // the file up to it: the first test, and the constants it uses.
  const whole = readFileSync(path.join(DIR, "spinner.sr.ts"), "utf8");
  const second = whole.indexOf("\ntest(", whole.indexOf("\ntest(") + 1);
  const source = second < 0 ? whole : whole.slice(0, second);
  const example = readFileSync(
    "src/lib/site/examples/spinner/variants.svelte",
    "utf8",
  );
  const shown = /<Spinner\s+label="([^"]+)"/.exec(example)?.[1];
  const AFTER = /\bsr\s*\.\s*after\s*\(/;

  test("the label written in the after window is not the one the page shows", () => {
    expect(shown).toBe("Loading runs");
    const written = textsIn(source, AFTER);
    expect(written.length).toBe(1);
    expect(written[0]!.length).toBe(1);
    expect(written[0]![0]).not.toBe(shown);
  });

  test("L1 and L2 judge the label written, and the test declares the same rules", () => {
    const [written] = textsIn(source, AFTER)[0]!;
    expect(textsIn(source, /\bL1\s*\(/)).toEqual([[written!]]);
    expect(textsIn(source, /\bL2\s*\(/)).toEqual([[written!]]);
    expect(source).toMatch(/declared\("spinner", \["L1", "L2"\]\)/);
  });

  test("the check resolves a literal and a constant, and sees the same label written back (fixture)", () => {
    const same = `const LABEL = "Loading runs";\nawait sr.after(() => setLabel(page, LABEL));\nL1(after, LABEL);`;
    expect(textsIn(same, AFTER)).toEqual([["Loading runs"]]);
    expect(textsIn(same, /\bL1\s*\(/)).toEqual([["Loading runs"]]);
    expect(
      textsIn(`await sr.after(() => setLabel(page, "Loading builds"));`, AFTER),
    ).toEqual([["Loading builds"]]);
    // A commented call is not read, and a lower-case name is not a text.
    expect(
      textsIn(
        `// sr.after(() => x("a"))\nawait sr.after(() => go(page));`,
        AFTER,
      ),
    ).toEqual([[]]);
  });
});

/**
 * 022bl, from the 022be probe run's memo (§4): a labelled spinner that
 * appears with its label was said by no pair. The spinner's second speech
 * test is that path: its window's action writes no text, it presses the
 * example's button, which inserts the spinner; L1 and L2 judge the label
 * the example's spinner has.
 */
describe("022bl: the spinner's speech test of a spinner that appears", () => {
  const whole = readFileSync(path.join(DIR, "spinner.sr.ts"), "utf8");
  const second = whole.indexOf("\ntest(", whole.indexOf("\ntest(") + 1);
  const AFTER = /\bsr\s*\.\s*after\s*\(/;
  const example = readFileSync(
    "src/lib/site/examples/spinner/appears.svelte",
    "utf8",
  );
  const label = /<Spinner\s+label="([^"]+)"/.exec(example)?.[1];

  test("a second test, on the example where the spinner appears", () => {
    expect(second).toBeGreaterThan(0);
    expect(whole).toMatch(/const APPEARS = "\/example\/spinner\/appears\/";/);
    expect(whole.slice(second)).toMatch(/sr\.open\(APPEARS\)/);
    expect(example).toMatch(/\{#if loading\}[\s\S]*<Spinner\s+label=/);
  });

  test("its window's action presses Enter and writes no label; L1 and L2 judge the example's label", () => {
    // The whole file, so the constants above the test resolve; its last
    // calls are the second test's.
    expect(textsIn(whole.slice(second), AFTER)).toEqual([["Enter"]]);
    expect(label).toBe("Loading builds");
    expect(textsIn(whole, /\bL1\s*\(/).at(-1)).toEqual([label!]);
    expect(textsIn(whole, /\bL2\s*\(/).at(-1)).toEqual([label!]);
    expect(whole.slice(second)).toMatch(
      /declared\("spinner", \["L1", "L2"\]\)/,
    );
  });
});
