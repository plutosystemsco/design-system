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

/**
 * The instance's loop: each new `text` is written as `said(text, last)`, and
 * `last` keeps the last non-empty write. The same `text` set twice in a row
 * is no write at all, as in the component, so it is skipped here.
 */
function writes(texts: string[]): string[] {
  let last = "";
  let given: string | undefined;
  const out: string[] = [];
  for (const t of texts) {
    if (t === given) continue;
    given = t;
    const w = said(t, last);
    if (w) last = w;
    out.push(w);
  }
  return out;
}

/**
 * 022ac's change review, Medium 1: the instance's rule, run as written under
 * Svelte's runes. The instance script's lines from `const written` to the
 * end of `shown` are taken from the item, with `text` read from a props
 * object, as Svelte reads a prop passed as `text={upload.message}`: a new
 * object re-runs the derived even when its `text` is the same. The module is
 * compiled by `svelte/compiler` and run with Svelte's client runtime; an
 * effect records each value the region would show.
 */
async function instanceRule(): Promise<
  (steps: { text: string; n: number }[]) => string[]
> {
  const source = readFileSync(ITEM, "utf8");
  const module = /<script lang="ts" module>([\s\S]*?)<\/script>/.exec(source)!;
  const instance = /<script lang="ts">([\s\S]*?)<\/script>/.exec(source)![1]!;
  const from = instance.indexOf("const written");
  const shown = instance.indexOf("const shown");
  const to = instance.indexOf("\n  });", shown) + "\n  });".length;
  expect(from, "the instance keeps its writes in `written`").toBeGreaterThan(0);
  expect(shown, "and derives `shown`").toBeGreaterThan(from);
  const rule = instance
    .slice(from, to)
    .replace(/(?<![\w.$])text(?![\w:])/g, "props.text");
  const ts = `${module[1]!}
import { flushSync } from "svelte";
export function run(steps) {
  const seen = [];
  let props = $state({ text: "", n: 0 });
  const stop = $effect.root(() => {
    ${rule}
    $effect(() => {
      seen.push(shown);
    });
  });
  flushSync();
  for (const s of steps) {
    props = s;
    flushSync();
  }
  stop();
  return seen;
}
`;
  const js = new Bun.Transpiler({ loader: "ts" }).transformSync(ts);
  const { compileModule } = await import("svelte/compiler");
  const compiled = compileModule(js, {
    generate: "client",
    filename: "status-rule.svelte.js",
  }).js.code.replace(
    /from ["']svelte["']/g,
    // The client entry: bun's default conditions resolve "svelte" to the
    // server's, whose flushSync runs nothing.
    `from ${JSON.stringify(path.join(ROOT, "node_modules/svelte/src/index-client.js"))}`,
  );
  const dir = path.resolve(ROOT, ".svelte-kit", "kuiper-tests");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "status-rule.js");
  writeFileSync(file, compiled);
  return (await import(file)).run;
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

describe("022ac, the change review's Medium 1: only a new text writes", () => {
  let run: (steps: { text: string; n: number }[]) => string[];
  beforeAll(async () => {
    run = await instanceRule();
  });

  test("a props change that keeps the text writes nothing new", () => {
    expect(
      run([
        { text: "3 results", n: 1 },
        { text: "3 results", n: 2 },
        { text: "3 results", n: 3 },
      ]),
    ).toEqual(["", "3 results"]);
  });

  test("a repeat after a clear still ends in U+00A0, and holds through props changes", () => {
    expect(
      run([
        { text: "3 results", n: 1 },
        { text: "", n: 2 },
        { text: "3 results", n: 3 },
        { text: "3 results", n: 4 },
        { text: "", n: 5 },
        { text: "3 results", n: 6 },
      ]),
    ).toEqual(["", "3 results", "", `3 results${NBSP}`, "", "3 results"]);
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
