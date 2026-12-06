/**
 * 021 tests T7 and T8, and criterion 6: the DTCG source lowers to the object
 * the build read before 021, so every byte the build writes is unchanged.
 *
 * The fixtures under tests/fixtures/021-before/ were recorded at 020's
 * landing, before any 021 change. They are deleted by the first
 * specification that changes a token's value on purpose.
 */
import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { generateTokenOutputs } from "../../scripts/build-tokens.ts";
import * as tokensModule from "../../scripts/tokens.ts";
import { readTokens } from "../../scripts/tokens.ts";

const FIXTURES = "tests/fixtures/021-before";
const fixture = (name: string) =>
  readFileSync(path.join(FIXTURES, name), "utf8");
const sha = (text: string) => createHash("sha256").update(text).digest("hex");

describe("021 T7: the lowering returns today's object", () => {
  // Read in each test, so a lowering that throws fails the test that reads it.
  const lowered = () => readTokens() as unknown as Record<string, unknown>;

  // 029 decision 10 adds four primitives, two roles per scheme and two
  // text pairs; 031a decisions 1 and 1a add two primitives, one role per
  // scheme, the four pairs allowed on sunken and the restricted block. Less
  // those, the object is 021's, key for key.
  const without029 = (tokens: Record<string, unknown>) => {
    const t = structuredClone(tokens) as {
      primitives: Record<string, string>;
      themes: Record<string, Record<string, string>>;
      contrast: {
        text: string[][];
        nonText: string[][];
        restricted?: unknown;
      };
    };
    for (const p of [
      "red-tint",
      "green-tint",
      "red-tint-lifted",
      "green-tint-lifted",
      "paper-sunken",
      "ink-sunken",
      // 031b decisions 9 and 11: six composites.
      "paper-sunken-line",
      "ink-sunken-line",
      "ink-half",
      "paper-half",
      "line-input-half",
      "paper-line-input-half",
    ])
      delete t.primitives[p];
    // 031 decision 5: the 25 high-contrast swatches, each named -more.
    for (const p of Object.keys(t.primitives))
      if (p.endsWith("-more")) delete t.primitives[p];
    // 031b decision 7: the hairline was 10% ink and 10% paper; it is solid.
    t.primitives.line = "#0B0F171A";
    t.primitives["paper-line"] = "#F3F0E81A";
    for (const scheme of Object.values(t.themes))
      for (const r of [
        "destructive-tint",
        "success-tint",
        "sunken",
        "sunken-line",
        "disabled",
        "disabled-foreground",
        "disabled-edge",
      ])
        delete scheme[r];
    t.contrast.text = t.contrast.text.filter(
      ([, ground]) => !ground.endsWith("-tint") && ground !== "sunken",
    );
    t.contrast.nonText = t.contrast.nonText.filter(
      ([, ground]) => ground !== "sunken",
    );
    delete t.contrast.restricted;
    delete (t.contrast as Record<string, unknown>).line;
    // 031 decision 13: the contrast file's more section, and the lowering's more.
    delete (t.contrast as Record<string, unknown>).more;
    delete (t as Record<string, unknown>).more;
    return t as unknown as Record<string, unknown>;
  };

  test("readTokens(), less descriptions, expressiveDarkMarks and 029's, 031a's and 031b's additions, equals the fixture in structure and key order", () => {
    const tokens = without029(lowered());
    const {
      descriptions: _descriptions,
      expressiveDarkMarks: _marks,
      ...rest
    } = tokens;
    // 029 also retires the contrast file's tints and forbidden rows.
    const before = JSON.parse(fixture("tokens.json")) as {
      contrast: Record<string, unknown>;
    };
    delete before.contrast.tints;
    delete before.contrast.forbidden;
    expect(JSON.stringify(rest)).toBe(JSON.stringify(before));
  });

  test("its two new fields: expressiveDarkMarks, the lifted four; descriptions, of 61 roles (68 with 029's, 031a's and 031b's) and 16 slots", () => {
    const tokens = lowered();
    expect(tokens.expressiveDarkMarks).toEqual([
      "blue-lifted",
      "red-lifted",
      "yellow-lifted",
      "green-lifted",
    ]);
    const words = JSON.parse(fixture("words.json"));
    const described = tokens.descriptions as {
      roles: Record<string, string>;
      code: Record<string, string>;
    };
    const {
      "destructive-tint": d,
      "success-tint": s,
      sunken: k,
      "sunken-line": sl,
      disabled: di,
      "disabled-foreground": df,
      "disabled-edge": de,
      ...roles
    } = described.roles;
    for (const w of [d, s, k, sl, di, df, de]) expect(w).toBeTruthy();
    expect({ roles, code: described.code }).toEqual(words);
  });
});

describe("021 criterion 6: one lowering", () => {
  test("readTokens(root) and lowerTokens(files) return the same object", () => {
    const { lowerTokens, readTokenFiles } = tokensModule as unknown as {
      lowerTokens: (files: unknown) => unknown;
      readTokenFiles: (root?: string) => unknown;
    };
    expect(typeof lowerTokens).toBe("function");
    expect(typeof readTokenFiles).toBe("function");
    const root = process.cwd();
    expect(JSON.stringify(lowerTokens(readTokenFiles(root)))).toBe(
      JSON.stringify(readTokens(root)),
    );
  });

  test("readTokens takes the repository root, not a file", () => {
    expect(JSON.stringify(readTokens(process.cwd()))).toBe(
      JSON.stringify(readTokens()),
    );
  });
});

describe("021 T8: the built CSS is byte-identical", () => {
  const hashes = JSON.parse(fixture("hashes.json")) as Record<string, string>;
  const registry = JSON.parse(readFileSync("registry.json", "utf8")) as {
    items: { name: string }[];
  };
  const item = (name: string) =>
    JSON.stringify(
      registry.items.find((i) => i.name === name),
      null,
      2,
    );

  // 029 changes the theme's CSS by design (its decisions 1 to 7), so the
  // theme's and src/app.css's hashes, which proved 021 changed nothing,
  // are retired; the font items still hash as before.
  test("the three font items in registry.json hash as before", () => {
    for (const name of [
      "font-geist",
      "font-heading-ibm-plex-sans",
      "font-jetbrains-mono",
    ])
      expect(sha(item(name)), name).toBe(hashes[`registry.json#${name}`]);
  });

  test("a fresh build equals the files on disk", async () => {
    const out = await generateTokenOutputs();
    expect(out.appCss).toBe(readFileSync("src/app.css", "utf8"));
    expect(out.registryJson).toBe(readFileSync("registry.json", "utf8"));
  });
});
