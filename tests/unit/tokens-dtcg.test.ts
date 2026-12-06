/**
 * 021 tests T1 to T6: the token source is DTCG 2025.10. A resolver names a
 * base file and one file per scheme; every token in them has the format's
 * shape; every alias resolves in each scheme; the two scheme files hold the
 * same paths; and every role, code slot and group says what it is for.
 *
 * The walk here is the test's own, written from the format, not imported
 * from the build, so a fault in the build's reader cannot hide one here.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { THEMES } from "../../scripts/tokens.ts";

const DIR = "tokens";
const FORMAT = "https://www.designtokens.org/schemas/2025.10/format.json";
const RESOLVER = "https://www.designtokens.org/schemas/2025.10/resolver.json";
const VENDOR = "co.plutosystems.kuiper";
const BASE = "kuiper.tokens.json";
const SCHEME_FILE = (scheme: string) => `kuiper.${scheme}.tokens.json`;
const TOKEN_FILES = [BASE, ...THEMES.map(SCHEME_FILE)];

type Json = Record<string, unknown>;
const read = (file: string): Json =>
  existsSync(path.join(DIR, file))
    ? JSON.parse(readFileSync(path.join(DIR, file), "utf8"))
    : {};
const isObject = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Every token in a tree, with its path, and every group, with its path. */
function walk(tree: Json, prefix: string[] = []) {
  const tokens: { path: string; token: Json }[] = [];
  const groups: { path: string; group: Json }[] = [];
  for (const [name, value] of Object.entries(tree)) {
    if (name.startsWith("$") || !isObject(value)) continue;
    const p = [...prefix, name];
    if ("$value" in value) tokens.push({ path: p.join("."), token: value });
    else {
      groups.push({ path: p.join("."), group: value });
      const inner = walk(value, p);
      tokens.push(...inner.tokens);
      groups.push(...inner.groups);
    }
  }
  return { tokens, groups };
}

/** The names in a tree that are neither `$`-properties nor valid names. */
function badNames(tree: Json, prefix = ""): string[] {
  const out: string[] = [];
  for (const [name, value] of Object.entries(tree)) {
    if (name.startsWith("$")) continue;
    if (!/^[^${}.][^{}.]*$/.test(name)) out.push(`${prefix}${name}`);
    if (isObject(value) && !("$value" in value))
      out.push(...badNames(value, `${prefix}${name}.`));
  }
  return out;
}

const files = Object.fromEntries(TOKEN_FILES.map((f) => [f, read(f)]));
const resolver = read("kuiper.resolver.json");

/** One scheme's base and scheme file, merged token by token, the later winning. */
function flatten(scheme: string): Json {
  const out: Json = {};
  const merge = (into: Json, from: Json) => {
    for (const [k, v] of Object.entries(from)) {
      if (isObject(v) && !("$value" in v) && isObject(into[k]))
        merge(into[k] as Json, v);
      else into[k] = structuredClone(v);
    }
  };
  merge(out, files[BASE]);
  merge(out, files[SCHEME_FILE(scheme)]);
  return out;
}

function lookup(tree: Json, p: string): Json | undefined {
  let at: unknown = tree;
  for (const part of p.split(".")) {
    if (!isObject(at)) return undefined;
    at = at[part];
  }
  return isObject(at) && "$value" in at ? at : undefined;
}

const ALIAS = /^\{([^{}]+)\}$/;
const aliasOf = (token: Json) =>
  typeof token.$value === "string" ? ALIAS.exec(token.$value)?.[1] : undefined;

const round4 = (n: number) => Math.round(n * 10000) / 10000;
function bytesOf(hex: string) {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/** The shape each `$type` used here takes, or a reason it does not. */
function shapeFault(type: unknown, value: unknown): string | null {
  if (typeof value === "string" && ALIAS.test(value)) return null;
  switch (type) {
    case "color": {
      if (!isObject(value)) return "a colour is an object";
      if (value.colorSpace !== "srgb") return "colorSpace is srgb";
      const c = value.components;
      if (
        !Array.isArray(c) ||
        c.length !== 3 ||
        !c.every((n) => typeof n === "number" && n >= 0 && n <= 1)
      )
        return "three components from 0 to 1";
      if (
        "alpha" in value &&
        (typeof value.alpha !== "number" || value.alpha < 0 || value.alpha > 1)
      )
        return "alpha from 0 to 1";
      if (typeof value.hex !== "string" || !/^#[0-9A-F]{6}$/.test(value.hex))
        return "hex is #RRGGBB, upper case";
      const want = bytesOf(value.hex).map((b) => round4(b / 255));
      if (c.join() !== want.join())
        return `components ${c.join(", ")} disagree with ${value.hex}: write ${want.join(", ")}`;
      return null;
    }
    case "dimension":
      return isObject(value) &&
        typeof value.value === "number" &&
        (value.unit === "px" || value.unit === "rem") &&
        Object.keys(value).length === 2
        ? null
        : "a dimension is { value, unit: px | rem }";
    case "duration":
      return isObject(value) &&
        typeof value.value === "number" &&
        (value.unit === "ms" || value.unit === "s")
        ? null
        : "a duration is { value, unit: ms | s }";
    case "cubicBezier":
      return Array.isArray(value) &&
        value.length === 4 &&
        value.every((n) => typeof n === "number") &&
        value[0] >= 0 &&
        value[0] <= 1 &&
        value[2] >= 0 &&
        value[2] <= 1
        ? null
        : "a cubic Bézier is four numbers, x1 and x2 from 0 to 1";
    case "fontFamily":
      return typeof value === "string" ||
        (Array.isArray(value) &&
          value.length > 0 &&
          value.every((s) => typeof s === "string" && s.length > 0))
        ? null
        : "a font family is a name or an array of names";
    case "fontWeight":
      return typeof value === "number" && value >= 1 && value <= 1000
        ? null
        : "a font weight is 1 to 1000";
    case "number":
      return typeof value === "number" ? null : "a number";
    default:
      return `no type ${String(type)} is used here`;
  }
}

describe("021 T1: the files declare 2025.10", () => {
  test("each token file's first key is $schema, the 2025.10 format", () => {
    for (const file of TOKEN_FILES) {
      expect(Object.keys(files[file])[0], file).toBe("$schema");
      expect(files[file].$schema, file).toBe(FORMAT);
    }
  });

  test("the resolver is 2025.10, with one modifier, scheme, defaulting to light", () => {
    expect(Object.keys(resolver)[0]).toBe("$schema");
    expect(resolver.$schema).toBe(RESOLVER);
    expect(resolver.version).toBe("2025.10");
    const modifiers = (resolver.modifiers ?? {}) as Json;
    expect(Object.keys(modifiers)).toEqual(["scheme"]);
    expect((modifiers.scheme as Json).default).toBe("light");
  });

  test("each THEMES value names a scheme context that lists its scheme file", () => {
    const contexts = ((resolver.modifiers as Json)?.scheme as Json)
      ?.contexts as Record<string, { $ref: string }[]> | undefined;
    expect(contexts).toBeDefined();
    for (const scheme of THEMES)
      expect(
        (contexts?.[scheme] ?? []).map((s) => s.$ref),
        scheme,
      ).toContain(SCHEME_FILE(scheme));
  });

  test("the base set lists the base file, and the order is base, then scheme", () => {
    const sets = (resolver.sets ?? {}) as Record<
      string,
      { sources: { $ref: string }[] }
    >;
    expect(sets.base?.sources.map((s) => s.$ref)).toEqual([BASE]);
    expect(resolver.resolutionOrder).toEqual([
      { $ref: "#/sets/base" },
      { $ref: "#/modifiers/scheme" },
    ]);
  });
});

describe("021 T2: every token conforms", () => {
  test("every name matches the format's pattern", () => {
    for (const file of TOKEN_FILES) {
      expect(Object.keys(files[file]).length, file).toBeGreaterThan(2);
      expect(badNames(files[file]), file).toEqual([]);
    }
  });

  test("every token has $value and its own $type; no group has $value or $type", () => {
    for (const file of TOKEN_FILES) {
      const { tokens, groups } = walk(files[file]);
      expect(tokens.length, file).toBeGreaterThan(0);
      for (const { path: p, token } of tokens)
        expect(typeof token.$type, `${file}: ${p}`).toBe("string");
      for (const { path: p, group } of groups) {
        expect("$value" in group, `${file}: ${p}`).toBe(false);
        expect("$type" in group, `${file}: ${p}`).toBe(false);
      }
    }
  });

  test("every value has its type's shape; each colour's components equal its hex bytes ÷ 255 at 4 decimals", () => {
    const faults: string[] = [];
    let n = 0;
    for (const file of TOKEN_FILES)
      for (const { path: p, token } of walk(files[file]).tokens) {
        n++;
        const fault = shapeFault(token.$type, token.$value);
        if (fault) faults.push(`${file}: ${p}: ${fault}`);
        const v = token.$value as Json;
        if (token.$type === "color" && isObject(v) && "alpha" in v) {
          const alpha = v.alpha as number;
          if (round4(Math.round(alpha * 255) / 255) !== alpha)
            faults.push(`${file}: ${p}: alpha ${alpha} is not a byte ÷ 255`);
        }
      }
    expect(faults).toEqual([]);
    expect(n).toBeGreaterThan(300);
  });

  test("no $ref in a token file; extension keys are only the vendor key", () => {
    for (const file of TOKEN_FILES) {
      const text = readFileSync(path.join(DIR, file), "utf8");
      expect(text.includes('"$ref"'), file).toBe(false);
      const keys = new Set<string>();
      const visit = (v: unknown) => {
        if (!isObject(v)) return;
        if (isObject(v.$extensions))
          for (const k of Object.keys(v.$extensions)) keys.add(k);
        for (const [k, inner] of Object.entries(v))
          if (k !== "$extensions") visit(inner);
      };
      visit(files[file]);
      expect([...keys], file).toEqual([VENDOR]);
    }
  });

  // 021 criterion 2: 48 primitives, 61 roles in each scheme, 16 code slots,
  // 8 field colours and 7 glass colours in each scheme, and the 4
  // expressive-mark colours in each scheme. 029 decision 10 adds the four
  // tint primitives and the two tint roles per scheme: 52 and 63. 031a
  // decision 1 adds the two sunken primitives and one role: 54 and 64.
  // 031b decisions 9 and 11 add six composite primitives and four roles:
  // 60 and 68. 031 decision 5 adds 25 high-contrast primitives: 85. Its
  // override files are counted in its own test (031 T1).
  test("holds 275 colours: 85 + 68 × 2 + 16 + 8 × 2 + 7 × 2 + 4 × 2", () => {
    const colours = (file: string, group: string) =>
      walk(files[file]).tokens.filter(
        (t) => t.token.$type === "color" && t.path.startsWith(`${group}.`),
      ).length;
    expect(colours(BASE, "primitive")).toBe(85);
    expect(colours(BASE, "code")).toBe(16);
    for (const scheme of THEMES) {
      const f = SCHEME_FILE(scheme);
      expect(colours(f, "role"), scheme).toBe(68);
      expect(colours(f, "field"), scheme).toBe(8);
      expect(colours(f, "glass"), scheme).toBe(7);
      expect(colours(f, "expressive-mark"), scheme).toBe(4);
    }
    const all = TOKEN_FILES.flatMap((f) =>
      walk(files[f]).tokens.filter((t) => t.token.$type === "color"),
    );
    expect(all).toHaveLength(85 + 68 * 2 + 16 + 8 * 2 + 7 * 2 + 4 * 2);
  });

  test("every role and code slot is an alias", () => {
    let n = 0;
    for (const { path: p, token } of walk(files[BASE]).tokens.filter((t) =>
      t.path.startsWith("code."),
    )) {
      n++;
      expect(aliasOf(token), p).toBeDefined();
    }
    for (const scheme of THEMES)
      for (const { path: p, token } of walk(
        files[SCHEME_FILE(scheme)],
      ).tokens.filter((t) => t.path.startsWith("role."))) {
        n++;
        expect(aliasOf(token), `${scheme}: ${p}`).toBeDefined();
      }
    expect(n).toBe(16 + 68 * 2);
  });

  // 021 decision 5 and criterion 3: no 2025.10 type carries em or vw, so each
  // is a number with its unit in the extension.
  test("exactly 18 tokens carry a unit extension: 13 em, 5 vw; no dimension is in another unit", () => {
    const units: Record<string, string[]> = {};
    for (const file of TOKEN_FILES)
      for (const { path: p, token } of walk(files[file]).tokens) {
        const unit = ((token.$extensions as Json)?.[VENDOR] as Json)?.unit;
        if (unit === undefined) continue;
        expect(token.$type, p).toBe("number");
        (units[unit as string] ??= []).push(p);
      }
    expect(Object.keys(units).sort()).toEqual(["em", "vw"]);
    expect(units.em).toHaveLength(13);
    expect(units.vw).toHaveLength(5);
    expect(units.em.sort()).toEqual(
      [
        "mark.dot",
        "mark.gap",
        "mark.rise",
        "mark.lockup-gap",
        "mark.orbit",
        "font.tracking.display",
        "font.tracking.section",
        "font.tracking.eyebrow",
        "font.tracking.mark",
        "expressive.display.display.tracking",
        "expressive.display.section.tracking",
        "expressive.display.proof.tracking",
        "expressive.display.poster.tracking",
      ].sort(),
    );
    expect(units.vw.sort()).toEqual(
      [
        "expressive.display.display.size.preferred",
        "expressive.display.section.size.preferred",
        "expressive.display.proof.size.preferred",
        "expressive.display.poster.size.preferred",
        "expressive.gutter.preferred",
      ].sort(),
    );
  });
});

describe("021 T3: aliases resolve", () => {
  test.each([...THEMES])(
    "%s: every alias resolves, to a token of its own type, with no cycle",
    (scheme) => {
      const tree = flatten(scheme);
      let aliases = 0;
      for (const { path: p, token } of walk(tree).tokens) {
        if (aliasOf(token) !== undefined) aliases++;
        const seen = new Set([p]);
        let at: Json | undefined = token;
        let target = aliasOf(token);
        while (target !== undefined) {
          expect(seen.has(target), `${p}: a cycle through ${target}`).toBe(
            false,
          );
          seen.add(target);
          at = lookup(tree, target);
          expect(at, `${p} → {${target}}`).toBeDefined();
          expect(at!.$type, `${p} → {${target}}`).toBe(token.$type);
          target = aliasOf(at!);
        }
      }
      expect(aliases).toBeGreaterThan(61 + 16);
    },
  );

  test.each([...THEMES])(
    "%s: roles alias primitives, code slots alias roles, elevation aliases ladder steps",
    (scheme) => {
      const tree = flatten(scheme);
      for (const { path: p, token } of walk(tree).tokens) {
        const target = aliasOf(token);
        if (p.startsWith("role."))
          expect(target, p).toMatch(/^primitive\.[^.]+$/);
        if (p.startsWith("code.")) expect(target, p).toMatch(/^role\.[^.]+$/);
        if (p === "elevation.y" || p === "elevation.blur")
          expect(target, p).toMatch(/^spacing\.ladder\.\d+$/);
      }
      expect(aliasOf(lookup(tree, "elevation.y") ?? {})).toBe(
        "spacing.ladder.3",
      );
      expect(aliasOf(lookup(tree, "elevation.blur") ?? {})).toBe(
        "spacing.ladder.8",
      );
    },
  );
});

describe("021 T4: the schemes match", () => {
  const scheme = (s: string) => walk(files[SCHEME_FILE(s)]).tokens;

  test("the light and dark files hold the same token paths in the same order", () => {
    const light = scheme("light").map((t) => t.path);
    expect(light.length).toBeGreaterThan(0);
    expect(scheme("dark").map((t) => t.path)).toEqual(light);
  });

  test("the base and scheme files share no top-level group", () => {
    const groups = (f: string) =>
      Object.keys(files[f]).filter((k) => !k.startsWith("$"));
    expect(groups(BASE)).toEqual([
      "primitive",
      "radius",
      "spacing",
      "font",
      "motion",
      "mark",
      "line",
      "focus",
      "elevation",
      "expressive",
      "code",
    ]);
    for (const s of THEMES) {
      expect(groups(SCHEME_FILE(s)), s).toEqual([
        "role",
        "field",
        "glass",
        "expressive-mark",
      ]);
    }
  });

  test("each role's $description is the same in both", () => {
    const words = (s: string) =>
      scheme(s)
        .filter((t) => t.path.startsWith("role."))
        .map((t) => [t.path, t.token.$description]);
    expect(words("light")).toHaveLength(68);
    expect(words("dark")).toEqual(words("light"));
  });

  test("each scheme file names its scheme in its root extension", () => {
    for (const s of THEMES)
      expect((files[SCHEME_FILE(s)].$extensions as Json)?.[VENDOR], s).toEqual({
        scheme: s,
        colorScheme: s,
      });
  });
});

describe("021 T5: roles and code are described", () => {
  const before = JSON.parse(
    readFileSync("tests/fixtures/021-before/words.json", "utf8"),
  ) as { roles: Record<string, string>; code: Record<string, string> };

  // 029 decision 10's two tint roles, and 031a decision 1's sunken, are
  // described from birth, not from the site's words; the 61 that were keep
  // theirs verbatim.
  // 031b's four are described from birth too.
  const TINT_ROLES = [
    "destructive-tint",
    "success-tint",
    "sunken",
    "sunken-line",
    "disabled",
    "disabled-foreground",
    "disabled-edge",
  ];
  const without029 = (roles: Record<string, unknown>) =>
    Object.fromEntries(
      Object.entries(roles).filter(([name]) => !TINT_ROLES.includes(name)),
    );

  test("61 roles have a $description equal to the words the site held, verbatim; 029's two, 031a's one and 031b's four are described too", () => {
    for (const s of THEMES) {
      const roles = Object.fromEntries(
        walk(files[SCHEME_FILE(s)])
          .tokens.filter((t) => t.path.startsWith("role."))
          .map((t) => [t.path.slice("role.".length), t.token.$description]),
      );
      expect(Object.keys(roles), s).toHaveLength(68);
      expect(without029(roles), s).toEqual(before.roles);
      for (const w of Object.values(roles)) expect(w).toMatch(/^[A-Z].*\.$/);
    }
  });

  test("16 code slots have a $description equal to the words the site held, verbatim", () => {
    const code = Object.fromEntries(
      walk(files[BASE])
        .tokens.filter((t) => t.path.startsWith("code."))
        .map((t) => [t.path.slice("code.".length), t.token.$description]),
    );
    expect(Object.keys(code)).toHaveLength(16);
    expect(code).toEqual(before.code);
    for (const w of Object.values(code)) expect(w).toMatch(/^[A-Z].*\.$/);
  });

  // 021 decision 9 and criteria 5 and 12: the words move into the files, and
  // the site's tables say what they said.
  test("words.ts is gone, and the tables read the same words from the files", async () => {
    expect(existsSync("src/lib/site/foundations/words.ts")).toBe(false);
    const { readTokens } = await import("../../scripts/tokens.ts");
    const { codeRows, tokenRows } =
      await import("../../src/lib/site/foundations/tables.ts");
    const tokens = readTokens();
    expect(
      without029(
        Object.fromEntries(
          tokenRows(tokens)
            .filter((r) => r.kind === "role")
            .map((r) => [r.name, r.words]),
        ),
      ),
    ).toEqual(before.roles);
    expect(
      Object.fromEntries(codeRows(tokens).map((r) => [r.role, r.words])),
    ).toEqual(before.code);
  });
});

describe("021 T6: groups are described", () => {
  test("every file and every group has a non-empty $description", () => {
    for (const file of TOKEN_FILES) {
      expect(typeof files[file].$description, file).toBe("string");
      const { groups } = walk(files[file]);
      expect(groups.length, file).toBeGreaterThan(0);
      for (const { path: p, group } of groups) {
        expect(typeof group.$description, `${file}: ${p}`).toBe("string");
        expect((group.$description as string).length, p).toBeGreaterThan(0);
      }
    }
  });

  test("every number token with a unit extension names that unit in its $description", () => {
    let n = 0;
    for (const file of TOKEN_FILES)
      for (const { path: p, token } of walk(files[file]).tokens) {
        const unit = ((token.$extensions as Json)?.[VENDOR] as Json)?.unit as
          string | undefined;
        if (!unit) continue;
        n++;
        expect(token.$description, p).toMatch(new RegExp(`\\b${unit}\\b`));
      }
    expect(n).toBe(18);
  });
});

/**
 * 029 T8 and decision 10: alert's tints are tokens, solid. Four primitives,
 * each its text role composited over the card's primitive at the scheme's
 * alpha, recorded in its extension; two roles per scheme that alias them,
 * with the same words in both files.
 */
describe("029 T8: the tints are tokens", () => {
  const base = read(BASE);
  const primitive = base.primitive as Record<string, Json>;
  const TINTS = {
    "red-tint": ["#F9E9EA", "red-text", "raised", 0.1],
    "green-tint": ["#E6F1EE", "green-text", "raised", 0.1],
    "red-tint-lifted": ["#4E3631", "red-lifted", "ink-raised", 0.2],
    "green-tint-lifted": ["#2E4032", "green-lifted", "ink-raised", 0.2],
  } as const;

  test.each(Object.entries(TINTS))(
    "primitive.%s is its composite, recorded from 0.13.0",
    async (name, [hex, of, over, alpha]) => {
      const { compositeTenths } = await import("../../scripts/contrast.ts");
      const token = primitive[name];
      expect(isObject(token)).toBe(true);
      expect((token.$value as Json).hex).toBe(hex);
      expect(typeof token.$description).toBe("string");
      const own = (token.$extensions as Json)[VENDOR] as Json;
      expect(own).toEqual({ since: "0.13.0", composite: { of, over, alpha } });
      const hexOf = (p: string) =>
        ((primitive[p] as Json).$value as Json).hex as string;
      expect(compositeTenths(hexOf(of), hexOf(over), alpha)).toBe(hex);
    },
  );

  test("role.destructive-tint and role.success-tint alias them in both schemes, with the same words", () => {
    const light = read(SCHEME_FILE("light")).role as Record<string, Json>;
    const dark = read(SCHEME_FILE("dark")).role as Record<string, Json>;
    expect(light["destructive-tint"].$value).toBe("{primitive.red-tint}");
    expect(light["success-tint"].$value).toBe("{primitive.green-tint}");
    expect(dark["destructive-tint"].$value).toBe("{primitive.red-tint-lifted}");
    expect(dark["success-tint"].$value).toBe("{primitive.green-tint-lifted}");
    for (const role of ["destructive-tint", "success-tint"]) {
      expect(light[role].$description).toBeTruthy();
      expect(dark[role].$description).toBe(light[role].$description);
      expect((light[role].$extensions as Json)[VENDOR]).toEqual({
        cssVariable: `--${role}`,
        since: "0.13.0",
      });
    }
  });
});

/**
 * 031a test 1 (decisions 1 and 1b): `sunken` is a public role, the ground
 * below the page. Two primitives, one role per scheme with the same words,
 * one pair on `:root` and a line in each of the fallback's hex sets, a
 * colour utility, `kuiper.css`'s value and the copyable list in its header,
 * and `surface-sunken`: `surface-plain`'s restorations less the roles the
 * well sets itself, then its ground and its text, in that order.
 */
describe("031a test 1: sunken is a role, and surface-sunken is its list", () => {
  const base = read(BASE);
  const primitive = base.primitive as Record<string, Json>;
  const WORDS =
    "The ground below the page, for a well or an inset region. Paint it with surface-sunken. On it, set text in foreground, muted-foreground or primary. Set status messages, controls, badges and charts on a surface-plain card inside the well.";
  const PAIR = "light-dark(#dcd7ca, #0b0a07)";
  /**
   * surface-plain's restorations, in SURFACE_ROLES' order (011 decision 6);
   * 031b decision 11 adds the two other lines and the ground.
   */
  const PLAIN = [
    "foreground",
    "muted-foreground",
    "card-foreground",
    "primary",
    "ring",
    "primary-foreground",
    "border",
    "groove-line",
    "sidebar-border",
    "background",
  ];
  /** The roles the well sets itself (decision 1b): 031b's ground and lines. */
  const WELL_SETS: string[] = [
    "background",
    "border",
    "groove-line",
    "sidebar-border",
  ];
  /** 031b decision 11's four lines, after the ground and its text. */
  const WELL_LINES: [string, string][] = [
    ["--background", "var(--sunken)"],
    ["--border", "var(--sunken-line)"],
    ["--groove-line", "var(--sunken-line)"],
    ["--sidebar-border", "var(--sunken-line)"],
  ];
  const SUNKEN_LIST: [string, string][] = [
    ...PLAIN.filter((r) => !WELL_SETS.includes(r)).map(
      (r): [string, string] => [`--${r}`, `var(--surface-${r})`],
    ),
    ["background-color", "var(--sunken)"],
    ["color", "var(--foreground)"],
    ...WELL_LINES,
  ];

  test.each([
    ["paper-sunken", "#DCD7CA", [0.8627, 0.8431, 0.7922]],
    ["ink-sunken", "#0B0A07", [0.0431, 0.0392, 0.0275]],
  ] as const)(
    "primitive.%s is %s, described, from 0.13.0",
    (name, hex, components) => {
      const token = primitive[name];
      expect(isObject(token), name).toBe(true);
      expect(token.$type).toBe("color");
      expect(token.$value).toEqual({ colorSpace: "srgb", components, hex });
      expect(typeof token.$description).toBe("string");
      expect((token.$description as string).length).toBeGreaterThan(0);
      expect((token.$extensions as Json)[VENDOR]).toEqual({ since: "0.13.0" });
    },
  );

  test("role.sunken aliases them in both schemes, with the same words", () => {
    const light = read(SCHEME_FILE("light")).role as Record<string, Json>;
    const dark = read(SCHEME_FILE("dark")).role as Record<string, Json>;
    expect(light.sunken?.$value).toBe("{primitive.paper-sunken}");
    expect(dark.sunken?.$value).toBe("{primitive.ink-sunken}");
    expect(light.sunken.$description).toBe(WORDS);
    expect(dark.sunken.$description).toBe(WORDS);
    for (const role of [light.sunken, dark.sunken])
      expect((role.$extensions as Json)[VENDOR]).toEqual({
        cssVariable: "--sunken",
        since: "0.13.0",
      });
  });

  type Item = {
    name: string;
    cssVars: Record<string, Record<string, string>>;
    css: Record<string, unknown>;
  };
  const theme = (
    JSON.parse(readFileSync("registry.json", "utf8")).items as Item[]
  ).find((i) => i.name === "kuiper-theme")!;

  test("kuiper-theme carries --sunken as one pair, and its colour utility", () => {
    expect(theme.cssVars.light.sunken).toBe(PAIR);
    expect(theme.cssVars.dark.sunken).toBe(PAIR);
    expect(theme.cssVars.theme["color-sunken"]).toBe("var(--sunken)");
  });

  test("src/app.css declares the pair on :root, and each fallback set its hex", async () => {
    const postcss = (await import("postcss")).default;
    const root = postcss.parse(readFileSync("src/app.css", "utf8"));
    const found: [string, string][] = [];
    root.walkDecls("--sunken", (d) => {
      const rule = d.parent as { selector?: string };
      found.push([(rule.selector ?? "?").replace(/\s+/g, " "), d.value]);
    });
    const at = (start: string) =>
      found.filter(([s]) => s.startsWith(start)).map(([, v]) => v);
    expect(at(":root")).toEqual([PAIR]);
    expect(at(".dark")).toEqual([PAIR]);
    expect(at('html:root:is(.dark, [data-scheme="dark"])')).toEqual([
      "#0b0a07",
    ]);
    expect(at('html:root, html [data-scheme="light"]')).toEqual(["#dcd7ca"]);
  });

  /** A utility's declarations, in order, from the generated CSS. */
  async function utility(css: string, name: string) {
    const postcss = (await import("postcss")).default;
    const out: [string, string][] = [];
    postcss.parse(css).walkAtRules("utility", (at) => {
      if (at.params !== name) return;
      at.each((node) => {
        if (node.type === "decl") out.push([node.prop, node.value]);
      });
    });
    return out;
  }

  test("surface-sunken is surface-plain's restorations, then the ground and its text, then 031b's ground and lines, in order", async () => {
    const app = readFileSync("src/app.css", "utf8");
    expect(await utility(app, "surface-sunken")).toEqual(SUNKEN_LIST);
    // Generated from the same list as surface-plain, so the two cannot drift.
    const plain = await utility(app, "surface-plain");
    expect(plain.map(([p]) => p)).toEqual(PLAIN.map((r) => `--${r}`));
    expect(SUNKEN_LIST.slice(0, -2 - WELL_LINES.length)).toEqual(
      plain.filter(([p]) => !WELL_SETS.includes(p.slice(2))),
    );
    // The item carries the same list, in the same order.
    expect(
      Object.entries(
        (theme.css["@utility surface-sunken"] ?? {}) as Record<string, string>,
      ),
    ).toEqual(SUNKEN_LIST);
  });

  test("kuiper.css carries the role, and its header gives surface-sunken's list to copy", () => {
    for (const file of [
      "static/r/tokens/kuiper.css",
      "static/v0.13.0/r/tokens/kuiper.css",
    ]) {
      const css = readFileSync(file, "utf8");
      expect(css, file).toContain(`--sunken: ${PAIR};`);
      const header = css.slice(0, css.indexOf("*/"));
      expect(header, file).toContain("surface-sunken");
      // Each declaration of the list, in order, in the header comment.
      let at = header.indexOf("surface-sunken");
      for (const [prop, value] of SUNKEN_LIST) {
        const next = header.indexOf(`${prop}: ${value};`, at);
        expect(next, `${file}: ${prop}`).toBeGreaterThan(at);
        at = next;
      }
    }
  });
});

/**
 * 031b test 1 (decisions 7 and 9): no role is translucent but the scrim.
 * Every role of both scheme files resolves to a primitive of alpha 1, or 0
 * (`clear`): only a layer's paint, the scrim, lets what is below show
 * through.
 */
describe("031b test 1: no role is translucent but the scrim", () => {
  test.each([...THEMES])("%s: every role is solid or clear", (scheme) => {
    const tree = flatten(scheme);
    const translucent: string[] = [];
    for (const { path: p, token } of walk(tree).tokens) {
      if (!p.startsWith("role.") || p === "role.scrim") continue;
      let at: Json | undefined = token;
      for (let t = aliasOf(token); t !== undefined; t = aliasOf(at!))
        at = lookup(tree, t);
      const alpha = ((at?.$value as Json)?.alpha as number | undefined) ?? 1;
      if (alpha > 0 && alpha < 1) translucent.push(`${p} at ${alpha}`);
    }
    expect(translucent).toEqual([]);
  });
});

/**
 * 031b test 2 (decisions 7, 9 and 11): the hairline, the sunken line and
 * the disabled primitives are composites (029 decision 10's record); the
 * four new roles alias them in both schemes, described; `surface-sunken`
 * sets the well's ground and its three lines, and `bg-sunken` sets none.
 */
describe("031b test 2: the hairline, stage-line and disabled primitives are composites", () => {
  const base = read(BASE);
  const primitive = base.primitive as Record<string, Json>;
  const COMPOSITES = {
    line: ["#DCDAD3", "ink", "paper", 0.1],
    "paper-line": ["#37342E", "paper", "ink-raised", 0.1],
    "paper-sunken-line": ["#C7C3B8", "ink", "paper-sunken", 0.1],
    "ink-sunken-line": ["#22211E", "paper", "ink-sunken", 0.1],
    "ink-half": ["#7F8080", "ink", "paper", 0.5],
    "paper-half": ["#8B8881", "paper", "ink-raised", 0.5],
    "line-input-half": ["#BCB7AC", "line-input", "paper", 0.5],
    "paper-line-input-half": ["#4E4940", "paper-line-input", "ink-raised", 0.5],
  } as const;

  test.each(Object.entries(COMPOSITES))(
    "primitive.%s is its composite, solid, described",
    async (name, [hex, of, over, alpha]) => {
      const { compositeTenths } = await import("../../scripts/contrast.ts");
      const token = primitive[name];
      expect(isObject(token), name).toBe(true);
      const value = token.$value as Json;
      expect(value.hex).toBe(hex);
      expect("alpha" in value, `${name} has no alpha`).toBe(false);
      expect(typeof token.$description).toBe("string");
      expect(token.$description as string).toMatch(/^[A-Z].*\.$/);
      const own = (token.$extensions as Json)[VENDOR] as Json;
      expect((own.composite as Json) ?? null).toEqual({ of, over, alpha });
      const hexOf = (p: string) =>
        ((primitive[p] as Json).$value as Json).hex as string;
      expect(compositeTenths(hexOf(of), hexOf(over), alpha)).toBe(hex);
    },
  );

  const ROLES = {
    "sunken-line": ["paper-sunken-line", "ink-sunken-line"],
    disabled: ["wash", "ink-wash"],
    "disabled-foreground": ["ink-half", "paper-half"],
    "disabled-edge": ["line-input-half", "paper-line-input-half"],
  } as const;

  test.each(Object.entries(ROLES))(
    "role.%s aliases its primitives in both schemes, with the same words, from 0.13.0",
    (role, [light, dark]) => {
      const l = (read(SCHEME_FILE("light")).role as Record<string, Json>)[role];
      const d = (read(SCHEME_FILE("dark")).role as Record<string, Json>)[role];
      expect(l?.$value, `light ${role}`).toBe(`{primitive.${light}}`);
      expect(d?.$value, `dark ${role}`).toBe(`{primitive.${dark}}`);
      expect(l.$description as string).toMatch(/^[A-Z].*\.$/);
      expect(d.$description).toBe(l.$description);
      for (const t of [l, d])
        expect((t.$extensions as Json)[VENDOR]).toEqual({
          cssVariable: `--${role}`,
          since: "0.13.0",
        });
    },
  );

  test("sunken-line's words point at surface-sunken", () => {
    const role = (read(SCHEME_FILE("light")).role as Record<string, Json>)[
      "sunken-line"
    ];
    expect(role?.$description).toBe(
      "The line on the sunken ground. surface-sunken sets the line variables to it.",
    );
  });

  /** A rule's or a utility's declarations, in order, from generated CSS. */
  async function declarations(css: string, match: (node: unknown) => boolean) {
    const postcss = (await import("postcss")).default;
    const out: [string, string][] = [];
    postcss.parse(css).walk((node) => {
      if (!match(node)) return;
      (node as { each: (f: (n: unknown) => void) => void }).each((n) => {
        const d = n as { type: string; prop: string; value: string };
        if (d.type === "decl") out.push([d.prop, d.value]);
      });
    });
    return out;
  }

  test("surface-sunken sets the ground and the three lines after its ground and text; bg-sunken sets none", async () => {
    const app = readFileSync("src/app.css", "utf8");
    const sunken = await declarations(app, (n) => {
      const a = n as { type: string; name?: string; params?: string };
      return (
        a.type === "atrule" &&
        a.name === "utility" &&
        a.params === "surface-sunken"
      );
    });
    expect(sunken.slice(-6)).toEqual([
      ["background-color", "var(--sunken)"],
      ["color", "var(--foreground)"],
      ["--background", "var(--sunken)"],
      ["--border", "var(--sunken-line)"],
      ["--groove-line", "var(--sunken-line)"],
      ["--sidebar-border", "var(--sunken-line)"],
    ]);
    const bare = await declarations(app, (n) => {
      const a = n as {
        type: string;
        name?: string;
        params?: string;
        selector?: string;
      };
      return (
        (a.type === "atrule" &&
          a.name === "utility" &&
          a.params === "bg-sunken") ||
        (a.type === "rule" && /\.bg-sunken\b/.test(a.selector ?? ""))
      );
    });
    expect(bare).toEqual([]);
  });
});
