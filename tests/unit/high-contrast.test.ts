/**
 * 031, high contrast: the unit half. T1 (the resolver's contexts and the
 * override files), T2 (the swatches are derived), T3 (every row at its
 * target), T4 (the block's shape), T5 (the fallback's sets) and T16 (no role
 * slips past). T11, `kuiper.css`'s eight blocks, is in
 * `tokens-published.test.ts` with the rest of `021`'s T9.
 *
 * The modules are read as namespaces, so a name this specification adds is
 * `undefined` before it lands and each test fails at its own assertion, not
 * at the file's import.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import postcss, { type AtRule, type Rule } from "postcss";
import * as C from "../../scripts/contrast.ts";
import * as T from "../../scripts/tokens.ts";
import { deltaEUnder } from "../helpers/colour.ts";

type Json = Record<string, any>;
type Theme = "light" | "dark";
const THEMES = ["light", "dark"] as const;
const DIR = "tokens";
const read = (file: string): Json =>
  existsSync(path.join(DIR, file))
    ? JSON.parse(readFileSync(path.join(DIR, file), "utf8"))
    : {};
const MORE_FILE = (s: Theme) => `kuiper.${s}-more.tokens.json`;
const SCHEME_FILE = (s: Theme) => `kuiper.${s}.tokens.json`;
const resolver = read("kuiper.resolver.json");
const contexts = (resolver.modifiers?.scheme?.contexts ?? {}) as Record<
  string,
  { $ref: string }[]
>;
const tokens = T.readTokens() as T.Tokens & { more?: Json };
const contrastFile = read("kuiper.contrast.json");
const more = (contrastFile.more ?? {}) as Json;

/** Every token in a tree, with its path. */
function walk(
  tree: Json,
  prefix: string[] = [],
): { path: string; token: Json }[] {
  const out: { path: string; token: Json }[] = [];
  for (const [name, value] of Object.entries(tree)) {
    if (name.startsWith("$") || typeof value !== "object" || value === null)
      continue;
    const p = [...prefix, name];
    if ("$value" in value) out.push({ path: p.join("."), token: value });
    else out.push(...walk(value, p));
  }
  return out;
}

/** The 25 swatches of decision 5's table, in its order, each with its scheme. */
const SWATCHES: [Theme, string][] = [
  ["light", "ink-soft-more"],
  ["light", "blue-more"],
  ["light", "red-more"],
  ["light", "green-more"],
  ["light", "yellow-more"],
  ["light", "line-more"],
  ["light", "red-tint-more"],
  ["light", "green-tint-more"],
  ["dark", "paper-soft-more"],
  ["dark", "blue-lifted-more"],
  ["dark", "red-lifted-more"],
  ["dark", "green-lifted-more"],
  ["dark", "paper-line-more"],
  ["dark", "red-tint-lifted-more"],
  ["dark", "green-tint-lifted-more"],
  ["light", "code-violet-more"],
  ["light", "code-blue-more"],
  ["light", "code-green-more"],
  ["light", "code-yellow-more"],
  ["light", "code-orange-more"],
  ["light", "code-plum-more"],
  ["light", "code-red-more"],
  ["light", "code-grey-more"],
  ["dark", "code-red-lifted-more"],
  ["dark", "code-grey-lifted-more"],
];
const TINTS = new Set([
  "red-tint-more",
  "green-tint-more",
  "red-tint-lifted-more",
  "green-tint-lifted-more",
]);
const base = read("kuiper.tokens.json");
const own = (name: string): Json =>
  base.primitive?.[name]?.$extensions?.["co.plutosystems.kuiper"] ?? {};
const hexOfPrimitive = (name: string): string =>
  base.primitive?.[name]?.$value?.hex ?? "";

describe("031 T1: the resolver's contrast contexts", () => {
  test("scheme has the contexts light, dark, light-more and dark-more", () => {
    expect(Object.keys(contexts)).toEqual([
      "light",
      "dark",
      "light-more",
      "dark-more",
    ]);
  });

  test.each([...THEMES])(
    "%s-more lists the scheme's file, then its override file",
    (s) => {
      expect((contexts[`${s}-more`] ?? []).map((r) => r.$ref)).toEqual([
        SCHEME_FILE(s),
        MORE_FILE(s),
      ]);
    },
  );

  test("every context name is a THEMES value, or one followed by -more", () => {
    const names = Object.keys(contexts);
    expect(names.length).toBeGreaterThan(2);
    for (const name of names)
      expect(
        T.THEMES.some((t) => name === t || name === `${t}-more`),
        name,
      ).toBe(true);
    expect((T as Json).CONTRASTS).toEqual(["standard", "more"]);
  });

  test.each([...THEMES])(
    "%s: the override file's paths are a subset of the scheme file's, in order, each with the same $type and $description",
    (s) => {
      const overrides = walk(read(MORE_FILE(s)));
      const scheme = walk(read(SCHEME_FILE(s)));
      const at = new Map(scheme.map((t, i) => [t.path, i]));
      expect(overrides.length).toBeGreaterThan(0);
      let last = -1;
      for (const { path: p, token } of overrides) {
        expect(at.has(p), p).toBe(true);
        const i = at.get(p)!;
        expect(i, `${p} is in order`).toBeGreaterThan(last);
        last = i;
        expect(token.$type, p).toBe(scheme[i].token.$type);
        expect(token.$description, p).toBe(scheme[i].token.$description);
        expect(token.$value, `${p} differs`).not.toEqual(
          scheme[i].token.$value,
        );
      }
    },
  );

  test("light holds 28 roles, 2 fields and 2 glass; dark 18 roles and 2 glass", () => {
    const count = (s: Theme, group: string) =>
      walk(read(MORE_FILE(s))).filter((t) => t.path.startsWith(`${group}.`))
        .length;
    expect([
      count("light", "role"),
      count("light", "field"),
      count("light", "glass"),
    ]).toEqual([28, 2, 2]);
    expect([
      count("dark", "role"),
      count("dark", "field"),
      count("dark", "glass"),
    ]).toEqual([18, 0, 2]);
  });

  test("the primitives are the tree's 60 and the 25: 85", () => {
    expect(Object.keys(tokens.primitives)).toHaveLength(85);
  });

  test("the removed record is unchanged: 24 names, none of them new", () => {
    const removed = read("kuiper.removed.json").removed as { name: string }[];
    expect(removed).toHaveLength(24);
    for (const { name } of removed)
      expect(name.endsWith("-more"), name).toBe(false);
  });

  // 021's change review, finding 4: a context that names a missing file fails.
  test("a context naming a missing file fails, naming it", () => {
    const files = T.readTokenFiles();
    expect(Object.keys(files)).toContain(MORE_FILE("light"));
    const { [MORE_FILE("light")]: _gone, ...rest } = files;
    expect(() => T.lowerTokens(rest)).toThrow(MORE_FILE("light"));
  });

  test("the lowering's `more` holds each context's partial maps", () => {
    expect(tokens.more?.light?.primary).toBe("blue-more");
    expect(tokens.more?.dark?.primary).toBe("blue-lifted-more");
    expect(Object.keys(tokens.more?.light ?? {})).toHaveLength(28);
    expect(Object.keys(tokens.more?.dark ?? {})).toHaveLength(18);
    expect(tokens.more?.field).toEqual({
      light: { "field-2": "red-more", "field-4": "green-more" },
      dark: {},
    });
    expect(tokens.more?.glass?.light).toEqual({
      tint: "#FBFAF6",
      edge: "line-more",
    });
    expect(tokens.more?.glass?.dark).toEqual({
      tint: "ink-raised",
      edge: "paper-line-more",
    });
    // A role the override file does not hold keeps its standard primitive.
    expect(T.resolveColor(tokens, "light", "foreground", "more" as never)).toBe(
      T.resolveColor(tokens, "light", "foreground"),
    );
    expect(
      (T.resolveColor as Function)(tokens, "light", "primary", "more"),
    ).toBe("#1D2AB8");
  });
});

describe("031 T2: the swatches are derived, and approved", () => {
  test("the 25 exist, each since 0.13.0, with derived or composite", () => {
    for (const [, name] of SWATCHES) {
      expect(hexOfPrimitive(name), name).toMatch(/^#[0-9A-F]{6}$/);
      expect(own(name).since, name).toBe("0.13.0");
      if (TINTS.has(name)) expect(own(name).composite, name).toBeDefined();
      else
        expect(Object.keys(own(name).derived ?? {}).sort(), name).toEqual([
          "direction",
          "from",
          "target",
        ]);
    }
  });

  test.each(SWATCHES.filter(([, n]) => !TINTS.has(n)))(
    "%s %s: re-derived from the contrast file's rows within 1 per channel; meets every row; hue in tolerance",
    (theme, name) => {
      const { from, target, direction } = own(name).derived ?? {};
      expect(typeof C.deriveForContrast).toBe("function");
      const rows = C.swatchRows(tokens, theme, name);
      expect(rows.length, `${name} is in a row`).toBeGreaterThan(0);
      const stored = hexOfPrimitive(name);
      if (!own(name).adjusted) {
        const made = C.deriveForContrast(
          tokens.primitives[from],
          rows,
          target,
          direction,
        );
        const bytes = (h: string) =>
          [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        const diff = bytes(made).map((b, i) => Math.abs(b - bytes(stored)[i]));
        expect(
          Math.max(...diff),
          `${name}: derived ${made}, stored ${stored}`,
        ).toBeLessThanOrEqual(1);
      }
      for (const row of rows) {
        const against =
          typeof row.against === "function" ? row.against(stored) : row.against;
        expect(
          C.contrastRatio(stored, against),
          `${name} against ${row.label}`,
        ).toBeGreaterThanOrEqual(row.min ?? target);
      }
      expect(C.hueWithin(tokens.primitives[from], stored), name).toBe(true);
    },
  );

  test("each tint equals its text at 10% over its card", () => {
    for (const name of TINTS) {
      const { of, over, alpha } = own(name).composite ?? {};
      expect(alpha, name).toBe(0.1);
      expect(
        C.compositeTenths(tokens.primitives[of], tokens.primitives[over], 0.1),
        name,
      ).toBe(hexOfPrimitive(name));
    }
  });

  test("every primitive hex is unique", () => {
    const hexes = Object.values(tokens.primitives);
    expect(new Set(hexes).size).toBe(hexes.length);
  });

  test("decision 5's hue rule: max(1°, atan(0.0025 / C)); a 5° move of blue-more at the same L fails it", () => {
    expect(C.hueTolerance(0.2)).toBe(1);
    expect(C.hueTolerance(0.016)).toBeCloseTo(8.88, 1);
    const blue = tokens.primitives["blue-more"];
    const { l, c, h } = C.oklch(blue);
    const moved = C.fromOklch(l, c, h + 5);
    expect(C.hueWithin(tokens.primitives.blue, blue)).toBe(true);
    expect(C.hueWithin(tokens.primitives.blue, moved)).toBe(false);
  });

  test("the validator refuses an incomplete derived record and a hue moved past the rule", () => {
    const files = T.readTokenFiles();
    const broken = structuredClone(files);
    const ext = (broken["kuiper.tokens.json"] as Json).primitive["blue-more"]
      .$extensions["co.plutosystems.kuiper"];
    delete ext.derived.direction;
    expect(() => T.lowerTokens(broken)).toThrow("blue-more");
    const moved = structuredClone(files);
    const value = (moved["kuiper.tokens.json"] as Json).primitive["blue-more"]
      .$value;
    const { l, c, h } = C.oklch(value.hex);
    value.hex = C.fromOklch(l, c, h + 5);
    value.components = [1, 3, 5].map(
      (i) =>
        Math.round((parseInt(value.hex.slice(i, i + 2), 16) / 255) * 10000) /
        10000,
    );
    expect(() => T.lowerTokens(moved)).toThrow(/blue-more.*hue/);
  });
});

describe("031 T3: every row at its target", () => {
  const rows = (theme: Theme) => C.highContrastRows(tokens, theme);

  test("220 rows, 105 light and 115 dark", () => {
    expect(typeof C.highContrastRows).toBe("function");
    expect([rows("light").length, rows("dark").length]).toEqual([105, 115]);
  });

  test.each([...THEMES])(
    "%s: 0 rows below target; text at 7, the rest at 4.5; no exception",
    (theme) => {
      const all = rows(theme);
      const fails = all.filter((r) => r.ratio < r.minimum);
      expect(fails.map((r) => `${r.label} ${r.ratio}`)).toEqual([]);
      for (const r of all) {
        expect(r.result, r.label).toBe("pass");
        expect(r.minimum, r.label).toBe(r.kind === "text" ? 7 : 4.5);
      }
      const low = all.reduce((a, b) =>
        b.ratio - b.minimum < a.ratio - a.minimum ? b : a,
      );
      console.log(
        `${theme} more: closest row ${low.label}, ${low.ratio} against ${low.minimum}`,
      );
    },
  );

  test.each([...THEMES])(
    "%s: contrastTable under more holds sunken's allowed rows, read from the contrast file",
    (theme) => {
      const labels = C.contrastTable(tokens, theme, "more" as never).map(
        (r) => r.label,
      );
      for (const label of [
        "foreground on sunken",
        "muted-foreground on sunken",
        "primary on sunken",
        "ring on sunken",
        "sunken-line on sunken",
      ])
        expect(labels, label).toContain(label);
    },
  );

  test("no row names a restricted pair, in any of the four contexts", () => {
    const restricted = new Set(
      tokens.contrast.restricted.map((r) => r.pair.join(" on ")),
    );
    for (const theme of THEMES) {
      for (const r of C.contrastTable(tokens, theme))
        expect(restricted.has(r.label), r.label).toBe(false);
      for (const r of rows(theme))
        expect(restricted.has(r.label), r.label).toBe(false);
    }
  });

  test.each([...THEMES])(
    "%s: 031b's disabled floors hold under more as at standard",
    (theme) => {
      const hex = (role: string) =>
        (T.resolveColor as Function)(tokens, theme, role, "more") as string;
      const at = (fg: string, bg: string) => C.contrastRatio(hex(fg), hex(bg));
      for (const bg of ["disabled", "card", "background", "muted"])
        expect(at("disabled-foreground", bg), bg).toBeGreaterThanOrEqual(3);
      expect(at("background", "disabled-foreground")).toBeGreaterThanOrEqual(3);
      for (const bg of ["background", "card", "muted", "disabled"])
        expect(at("disabled-edge", bg), bg).toBeGreaterThanOrEqual(1.5);
      // The disabled roles do not change.
      for (const role of ["disabled", "disabled-foreground", "disabled-edge"])
        expect(hex(role), role).toBe(T.resolveColor(tokens, theme, role));
    },
  );

  test("the fields, the solid glass, the glass's edge, the scrim and the code, each at its target", () => {
    const kinds = new Set(
      THEMES.flatMap((t) => rows(t).map((r) => r.label.split(" ")[0])),
    );
    expect(kinds.has("field-1-foreground")).toBe(true);
    const labels = THEMES.flatMap((t) => rows(t).map((r) => r.label));
    expect(labels).toContain("muted-foreground on glass");
    expect(labels).toContain("glass-edge on muted");
    expect(labels.some((l) => l.includes("under the scrim"))).toBe(true);
    expect(labels).toContain("syntax-grey on syntax-active-line");
  });

  test("light field-1 is at least 7.0, the closest field", () => {
    const f1 = rows("light").find(
      (r) => r.label === "field-1-foreground on field-1",
    );
    expect(f1?.ratio).toBeGreaterThanOrEqual(7);
  });

  test("the code's distinctness under more: no two coloured roles under ΔE 5.0", () => {
    const COLOURED = [
      "keyword",
      "function",
      "type",
      "string",
      "number",
      "constant",
      "meta",
      "special",
    ];
    for (const theme of THEMES) {
      const hex = (slot: string) =>
        (T.resolveColor as Function)(
          tokens,
          theme,
          tokens.code[slot],
          "more",
        ) as string;
      const pairs = COLOURED.flatMap((a, i) =>
        COLOURED.slice(i + 1).map((b) => ({
          pair: `${a}–${b}`,
          d: C.deltaE(hex(a), hex(b)),
        })),
      );
      const closest = pairs.reduce((x, y) => (y.d < x.d ? y : x));
      console.log(
        `${theme} more: closest coloured pair ${closest.pair}, ΔE ${closest.d.toFixed(1)}`,
      );
      expect(pairs.filter((p) => p.d < 5)).toEqual([]);
    }
  });

  test("the light chart pair under deuteranopia is at least 4.1 ΔE under more: a floor", () => {
    const hex = (n: number) =>
      (T.resolveColor as Function)(
        tokens,
        "light",
        `chart-${n}`,
        "more",
      ) as string;
    let low = Infinity;
    for (let i = 1; i <= 5; i++)
      for (let j = i + 1; j <= 5; j++)
        low = Math.min(low, deltaEUnder(hex(i), hex(j), "deuteranopia"));
    console.log(
      `light more: closest chart pair under deuteranopia, ΔE ${low.toFixed(1)}`,
    );
    expect(Math.round(low * 10) / 10).toBeGreaterThanOrEqual(4.1);
    expect(hex(3)).toBe(tokens.primitives["yellow-text"]);
  });
});

describe("031 T16: no role slips past", () => {
  test("every role of both scheme files is in a row, or exempt with its reason; every exempt name is a role", () => {
    expect(typeof C.unclassifiedRoles).toBe("function");
    expect(C.unclassifiedRoles(tokens)).toEqual([]);
    const exempt = (more.exempt ?? {}) as Record<string, string>;
    expect(Object.keys(exempt).length).toBeGreaterThan(0);
    for (const [name, why] of Object.entries(exempt)) {
      expect(name in tokens.themes.light, name).toBe(true);
      expect(why.length, name).toBeGreaterThan(0);
    }
  });

  test("a mutation: a new role in both schemes with no row is named", () => {
    const mutated = structuredClone(tokens) as T.Tokens;
    mutated.themes.light.ghost = "paper";
    mutated.themes.dark.ghost = "graphite";
    expect(C.unclassifiedRoles(mutated)).toEqual(["ghost"]);
  });

  // The change review's finding 3: the standard `line` rows are a 1.1:1
  // floor, so a line role is classified by the `more` section's 4.5:1 rows.
  test("every pair of the standard line rows is a line row under more", () => {
    const added = new Set(
      tokens.contrast.more.nonTextAdded.map((p) => p.join(" on ")),
    );
    for (const p of tokens.contrast.line)
      expect(added.has(p.join(" on ")), p.join(" on ")).toBe(true);
  });

  test("a mutation: a new line role in the standard line rows alone is named", () => {
    const mutated = structuredClone(tokens) as T.Tokens;
    mutated.themes.light.ghost = "line";
    mutated.themes.dark.ghost = "paper-line";
    mutated.contrast.line.push(["ghost", "background"]);
    expect(C.unclassifiedRoles(mutated)).toEqual(["ghost"]);
  });

  // The change review's finding 4: `raised` is exempt as `card`'s twin, so
  // the two must stay one colour in all four contexts.
  test("raised and card resolve to the same hex in all four contexts", () => {
    for (const theme of THEMES)
      for (const contrast of ["standard", "more"] as const)
        expect(
          T.resolveColor(tokens, theme, "raised", contrast),
          `${theme} ${contrast}`,
        ).toBe(T.resolveColor(tokens, theme, "card", contrast));
    expect(more.exempt?.raised).toContain("card");
  });
});

// ---------- T4 and T5: the CSS ----------

type CssTree = { [key: string]: string | CssTree };
const item = (
  JSON.parse(readFileSync("registry.json", "utf8")).items as {
    name: string;
    css: CssTree;
  }[]
).find((i) => i.name === "kuiper-theme")!;
const SUPPORTS = "@supports (color: light-dark(#000, #fff))";
const MEDIA = "@media (prefers-contrast: more)";
const ATTR_RULE =
  'html[data-contrast="more"], html[data-contrast="more"] .dark';
const MEDIA_RULE =
  'html:not([data-contrast="standard"]), html:not([data-contrast="standard"]) .dark';
const FALLBACK = "@supports not (color: light-dark(#000, #fff))";
const DARK_MORE =
  'html:root[data-contrast="more"]:is(.dark, [data-scheme="dark"]), html[data-contrast="more"] :is(.dark, [data-scheme="dark"], .surface-ink)';
const LIGHT_MORE =
  'html:root[data-contrast="more"], html[data-contrast="more"] [data-scheme="light"]';

const pair = (l: string, d: string) =>
  l.toLowerCase() === d.toLowerCase()
    ? l.toLowerCase()
    : `light-dark(${l.toLowerCase()}, ${d.toLowerCase()})`;
const at = (
  theme: Theme,
  contrast: "standard" | "more",
  name: string,
): string => {
  const m = (tokens.more ?? {}) as Json;
  if (name.startsWith("field-")) {
    const std = tokens.expressive.field[theme][name as "field-1"][0];
    return tokens.primitives[
      contrast === "more" ? (m.field?.[theme]?.[name] ?? std) : std
    ];
  }
  if (name.startsWith("glass-")) {
    const part = name.slice(6) as "tint" | "edge";
    const v =
      contrast === "more"
        ? (m.glass?.[theme]?.[part] ?? tokens.expressive.glass[theme][part])
        : tokens.expressive.glass[theme][part];
    return tokens.primitives[v] ?? v;
  }
  const prim =
    contrast === "more"
      ? (m[theme]?.[name] ?? tokens.themes[theme][name])
      : tokens.themes[theme][name];
  return tokens.primitives[prim];
};
/** The block's names: every one whose pair differs at high contrast, with every shipped name. */
const computed = [
  ...Object.keys(tokens.themes.light),
  ...T.FIELDS,
  "glass-tint",
  "glass-edge",
].filter(
  (n) =>
    pair(at("light", "more", n), at("dark", "more", n)) !==
    pair(at("light", "standard", n), at("dark", "standard", n)),
);
const shipped = (more.shipped ?? []) as string[];
const names = [...new Set([...computed, ...shipped])];

describe("031 T4: the block's shape", () => {
  const supports = item.css[SUPPORTS] as CssTree | undefined;

  test("32 names today: the union of the computed set and shipped", () => {
    expect(computed).toHaveLength(32);
    expect([...shipped].sort()).toEqual([...computed].sort());
  });

  test("one @supports key holding exactly the attribute rule and the media rule, which holds the same declarations", () => {
    expect(supports).toBeDefined();
    expect(Object.keys(supports ?? {})).toEqual([ATTR_RULE, MEDIA]);
    const media = (supports?.[MEDIA] ?? {}) as CssTree;
    expect(Object.keys(media)).toEqual([MEDIA_RULE]);
    expect(media[MEDIA_RULE]).toEqual(supports?.[ATTR_RULE] as CssTree);
  });

  test("each declared name holds its HC pair, matching the two -more contexts", () => {
    const rule = (supports?.[ATTR_RULE] ?? {}) as Record<string, string>;
    expect(Object.keys(rule).sort()).toEqual(names.map((n) => `--${n}`).sort());
    for (const n of names)
      expect(rule[`--${n}`], n).toBe(
        pair(at("light", "more", n), at("dark", "more", n)),
      );
  });

  test("a mutation: a shipped name no longer computed is still declared, at its standard pair", async () => {
    const { contrastBlock } =
      (await import("../../scripts/build-tokens.ts")) as Json;
    expect(typeof contrastBlock).toBe("function");
    const mutated = structuredClone(tokens) as Json;
    delete mutated.more.light["muted-foreground"];
    delete mutated.more.dark["muted-foreground"];
    const block = contrastBlock(mutated)[SUPPORTS][ATTR_RULE];
    expect(block["--muted-foreground"]).toBe(
      pair(
        at("light", "standard", "muted-foreground"),
        at("dark", "standard", "muted-foreground"),
      ),
    );
  });

  test("no selector reads [data-contrast except directly on html; no :root or .dark is a list item inside an at-rule", () => {
    const visit = (tree: CssTree, inAt: boolean) => {
      for (const [key, value] of Object.entries(tree)) {
        if (typeof value === "string") continue;
        if (key.startsWith("@")) {
          visit(value, true);
          continue;
        }
        for (const sel of postcss.list.comma(key)) {
          if (sel.includes("[data-contrast"))
            expect(sel, key).toMatch(
              /^html(:root)?(\[data-contrast="more"\]|:not\(\[data-contrast="standard"\]\))/,
            );
          if (inAt) expect([":root", ".dark"], key).not.toContain(sel.trim());
        }
        visit(value, inAt);
      }
    };
    visit(item.css, false);
  });

  test("every --surface-* and --code-* copy that .dark declares is a var()", async () => {
    const app = postcss.parse(readFileSync("src/app.css", "utf8"));
    let copies = 0;
    app.walkRules(".dark", (rule) => {
      rule.walkDecls(/^--(surface|code)-/, (d) => {
        copies++;
        expect(d.value, d.prop).toMatch(/^var\(--[a-z0-9-]+\)$/);
      });
    });
    expect(copies).toBe(10 + 16);
  });

  test("the glass rule exists twice, as decision 9 gives it, outside the @supports", () => {
    const none = {
      "-webkit-backdrop-filter": "none",
      "backdrop-filter": "none",
    };
    expect(item.css['html[data-contrast="more"] .glass']).toEqual(none);
    expect(
      (item.css[MEDIA] as CssTree | undefined)?.[
        'html:not([data-contrast="standard"]) .glass'
      ],
    ).toEqual(none);
  });

  test("src/app.css holds the same block, as nested at-rules", () => {
    const app = postcss.parse(readFileSync("src/app.css", "utf8"));
    const found: AtRule[] = [];
    app.walkAtRules("supports", (a) => {
      if (a.params === "(color: light-dark(#000, #fff))") found.push(a);
    });
    expect(found).toHaveLength(1);
    const kids = (found[0]?.nodes ?? []) as (Rule | AtRule)[];
    const label = (k: Rule | AtRule) =>
      k.type === "rule"
        ? postcss.list.comma(k.selector).join(", ")
        : `@${k.name} ${k.params}`;
    expect(kids.map(label)).toEqual([ATTR_RULE, MEDIA]);
  });
});

describe("031 T5: the fallback's sets", () => {
  const fallback = (item.css[FALLBACK] ?? {}) as CssTree;
  const keys = Object.keys(fallback);

  test("two rules with decision 3's selectors, after 029's sets, last in the fallback", () => {
    expect(keys.slice(-2)).toEqual([DARK_MORE, LIGHT_MORE]);
    expect(keys.indexOf('html:root, html [data-scheme="light"]')).toBeLessThan(
      keys.indexOf(DARK_MORE),
    );
  });

  test.each([
    ["dark", DARK_MORE],
    ["light", LIGHT_MORE],
  ] as const)(
    "the %s set holds every name as its HC hex, then the surface and code copies",
    (theme, key) => {
      const set = (fallback[key] ?? {}) as Record<string, string>;
      for (const n of names)
        expect(set[`--${n}`], n).toBe(at(theme, "more", n).toLowerCase());
      const surface = Object.keys(set).filter((k) =>
        k.startsWith("--surface-"),
      );
      const code = Object.keys(set).filter((k) => k.startsWith("--code-"));
      expect(surface).toHaveLength(10);
      expect(code).toHaveLength(16);
      for (const k of [...surface, ...code])
        expect(set[k], k).toMatch(/^var\(--[a-z0-9-]+\)$/);
    },
  );
});

// The change re-check's finding 9: the theme page's More contrast example
// shows an app the two frames, and none of the site's frame sizing.
describe("031: the More contrast example's shown source", () => {
  test("holds the two frames and no frame-sizing code", async () => {
    const { shownSource } = await import("../../src/lib/site/shown-source.ts");
    const shown = shownSource(
      readFileSync(
        "src/lib/site/examples/kuiper-theme/more-contrast.svelte",
        "utf8",
      ),
    );
    expect(shown.match(/<iframe/g)).toHaveLength(1);
    for (const word of [
      "ResizeObserver",
      "style.height",
      "scrollHeight",
      "@attach",
    ])
      expect(shown, word).not.toContain(word);
  });
});
