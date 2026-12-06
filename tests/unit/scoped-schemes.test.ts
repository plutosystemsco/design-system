/**
 * 029, scoped schemes: the theme item's shape. T1 (one value or a pair per
 * colour), T2 (the alias restates), T3 (no scheme-keyed descendant rule),
 * T5 (the fallback is the hex sets) and T7 (the CLI gets every utility).
 * Each expectation is computed from the token files, never from the
 * generator, so the generator cannot agree with itself by mistake.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import postcss from "postcss";
import {
  FIELDS,
  readTokenFiles,
  readTokens,
  resolveColor,
  resolveExpressive,
  RESOLVER_FILE,
  THEMES,
  type Theme,
} from "../../scripts/tokens.ts";

type CssTree = { [key: string]: string | CssTree };
type Vars = Record<string, string>;
type Item = {
  name: string;
  cssVars: { light: Vars; dark: Vars; theme: Vars };
  css: CssTree;
};

const tokens = readTokens();
const item = (JSON.parse(readFileSync("registry.json", "utf8")).items as Item[])
  .filter((i) => i.name === "kuiper-theme")
  .at(0)!;
const old = JSON.parse(
  readFileSync("static/v0.11.0/r/styles/maia/pluto-theme.json", "utf8"),
) as Item;
const removed = new Set(
  (
    JSON.parse(readFileSync("tokens/kuiper.removed.json", "utf8")) as {
      removed: { name: string }[];
    }
  ).removed.map((r) => r.name),
);

const FALLBACK = "@supports not (color: light-dark(#000, #fff))";
const DARK_SET =
  'html:root:is(.dark, [data-scheme="dark"]), html :is(.dark, [data-scheme="dark"], .surface-ink)';
const LIGHT_SET = 'html:root, html [data-scheme="light"]';
const ROOT_OFF = "html:root:not([data-scheme], .dark)";
const INK_FALLBACK = "html .surface-ink, .dark .surface-ink";
const LEGACY = {
  ink: ".dark .surface-ink",
  expressive: '.dark [data-mode="expressive"], [data-mode="expressive"].dark',
  productive: '.dark [data-mode="productive"], [data-mode="productive"].dark',
} as const;
// 031b decision 11: the two other lines join the copies, before the ground,
// since a field and a well set them.
const SURFACE_ROLES = [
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

/** 029 decision 1: one lower-case hex when the schemes agree, else the pair. */
const pair = (light: string, dark: string) => {
  const [l, d] = [light.toLowerCase(), dark.toLowerCase()];
  return l === d ? l : `light-dark(${l}, ${d})`;
};
const hex = (theme: Theme, role: string) =>
  resolveColor(tokens, theme, role).toLowerCase();
const rolePair = (role: string) => pair(hex("light", role), hex("dark", role));

/** Each scheme's own colours beyond the roles: fields, legends, glass. */
function brandHexes(theme: Theme): Vars {
  const out: Vars = {};
  for (const name of FIELDS) {
    const [fill, legend] = tokens.expressive.field[theme][name];
    out[`--${name}`] = tokens.primitives[fill].toLowerCase();
    out[`--${name}-foreground`] = tokens.primitives[legend].toLowerCase();
  }
  const glass = tokens.expressive.glass[theme];
  for (const part of ["tint", "rim", "edge", "fallback", "light"] as const)
    out[`--glass-${part}`] = resolveExpressive(
      tokens,
      glass[part],
    ).toLowerCase();
  return out;
}
const shadowParts = (theme: Theme) =>
  tokens.expressive.glass[theme].shadow.map((c) =>
    resolveExpressive(tokens, c).toLowerCase(),
  );
const marks = (theme: Theme) =>
  [1, 2, 3, 4].map((n) => hex(theme, `mark-${n}`));
const expressiveMarks = (theme: Theme) =>
  theme === "light"
    ? marks("light")
    : tokens.expressiveDarkMarks.map((p) => tokens.primitives[p].toLowerCase());
const markVars = (light: string[], dark: string[]) =>
  Object.fromEntries(
    light.map((l, i) => [`--mark-${i + 1}`, pair(l, dark[i])]),
  );

/** Every rule's selector in a tree, with the at-rules it sits in. */
function rules(
  tree: CssTree,
  within: string[] = [],
): { selector: string; within: string[]; body: CssTree }[] {
  const out: { selector: string; within: string[]; body: CssTree }[] = [];
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === "string") continue;
    if (key.startsWith("@")) out.push(...rules(value, [...within, key]));
    else {
      out.push({ selector: key, within, body: value });
      out.push(...rules(value, within));
    }
  }
  return out;
}

function keysDeep(tree: CssTree): string[] {
  return Object.entries(tree).flatMap(([k, v]) =>
    typeof v === "string" ? [k] : [k, ...keysDeep(v)],
  );
}

describe("029 T1: each colour is one value or a pair", () => {
  test("every role in cssVars.light is its two schemes' pair, or one hex when they agree", () => {
    const roles = Object.keys(tokens.themes.light);
    expect(roles.length).toBe(68);
    const wrong = roles.filter(
      (role) => item.cssVars.light[role] !== rolePair(role),
    );
    expect(wrong).toEqual([]);
    // One hex where the schemes agree, as --groove-light does.
    expect(item.cssVars.light["groove-light"]).toBe("#00000000");
    expect(item.cssVars.light.background).toBe("light-dark(#f3f0e8, #16140f)");
  });

  test("css[':root'] holds the fields, legends and glass as pairs, and the glass shadow with a pair at each colour", () => {
    const root = item.css[":root"] as CssTree;
    const [light, dark] = [brandHexes("light"), brandHexes("dark")];
    for (const [name, value] of Object.entries(light))
      expect([name, root[name]]).toEqual([name, pair(value, dark[name])]);
    const [nearL, farL] = shadowParts("light");
    const [nearD, farD] = shadowParts("dark");
    expect(root["--glass-shadow"]).toBe(
      `0 1px 0 ${pair(nearL, nearD)}, 0 16px 32px -16px ${pair(farL, farD)}`,
    );
    expect(root["--glass-shadow"]).toContain("light-dark(");
  });

  test(":root declares the 16 code slots and the 10 surface copies once, and color-scheme: light dark", () => {
    const code = Object.keys(item.cssVars.light).filter((k) =>
      k.startsWith("code-"),
    );
    expect(code).toHaveLength(16);
    for (const [slot, semantic] of Object.entries(tokens.code))
      expect(item.cssVars.light[`code-${slot}`]).toBe(`var(--${semantic})`);
    const root = item.css[":root"] as CssTree;
    for (const role of SURFACE_ROLES)
      expect(root[`--surface-${role}`]).toBe(`var(--${role})`);
    expect(root["--ink-ground"]).toBe(hex("dark", "background"));
    expect(root["color-scheme"]).toBe("light dark");
  });

  test("every data-scheme value in the CSS is a THEMES value and a context of the resolver's scheme modifier", () => {
    const resolver = readTokenFiles()[RESOLVER_FILE] as {
      modifiers: { scheme: { contexts: Record<string, unknown> } };
    };
    const contexts = Object.keys(resolver.modifiers.scheme.contexts);
    const text = JSON.stringify(item.css) + readFileSync("src/app.css", "utf8");
    const values = new Set(
      [...text.matchAll(/data-scheme=\\?"([^"\\]*)\\?"/g)].map((m) => m[1]),
    );
    expect([...values].sort()).toEqual(["dark", "light"]);
    for (const v of values) {
      expect(THEMES as readonly string[]).toContain(v);
      expect(contexts).toContain(v);
    }
  });

  test("no key starts with @property", () => {
    expect(keysDeep(item.css).filter((k) => k.startsWith("@property"))).toEqual(
      [],
    );
  });
});

describe("029 T2: the alias restates", () => {
  test("cssVars.dark is cssVars.light less radius, value for value", () => {
    const { radius, ...rest } = item.cssVars.light;
    expect(radius).toBeDefined();
    expect(item.cssVars.dark).toEqual(rest);
  });

  test("every name v0.11.0's .dark declared, less the removed, is in 0.13.0's .dark with :root's value", () => {
    const names = [
      ...Object.keys(old.cssVars.dark).map((k) => `--${k}`),
      ...Object.keys(old.css[".dark"] as CssTree),
    ].filter((n) => n !== "color-scheme" && !removed.has(n));
    // v0.11.0: 74 in cssVars.dark and 21 in css[".dark"], less color-scheme
    // and the 11 names removed since.
    expect(names).toHaveLength(83);
    const dark: Vars = {
      ...Object.fromEntries(
        Object.entries(item.cssVars.dark).map(([k, v]) => [`--${k}`, v]),
      ),
      ...(item.css[".dark"] as Vars),
    };
    const root: Vars = {
      ...Object.fromEntries(
        Object.entries(item.cssVars.light).map(([k, v]) => [`--${k}`, v]),
      ),
      ...(item.css[":root"] as Vars),
    };
    const wrong = names.filter((n) => !(n in dark) || dark[n] !== root[n]);
    expect(wrong).toEqual([]);
    expect((item.css[".dark"] as CssTree)["color-scheme"]).toBe("dark");
  });

  test("the three legacy selectors are v0.11.0's keys, byte for byte, each holding decision 4's values", () => {
    const oldKeys = Object.keys(old.css).filter((k) => k.startsWith(".dark "));
    expect(oldKeys.sort()).toEqual(Object.values(LEGACY).sort());
    expect(item.css[LEGACY.ink]).toEqual({
      "--background": `light-dark(${hex("light", "background")}, var(--ink-ground))`,
    });
    expect(item.css[LEGACY.expressive]).toEqual(
      markVars(expressiveMarks("light"), expressiveMarks("dark")),
    );
    expect(item.css[LEGACY.productive]).toEqual(
      markVars(marks("light"), marks("dark")),
    );
  });

  test("the mode rules and .surface-ink hold the same values as their legacy twins", () => {
    expect(item.css['[data-mode="expressive"]']).toEqual({
      "--radius-action": "var(--radius)",
      ...markVars(expressiveMarks("light"), expressiveMarks("dark")),
    });
    expect(item.css['[data-mode="productive"]']).toEqual({
      "--radius-action": "var(--radius)",
      ...markVars(marks("light"), marks("dark")),
    });
    const ink = item.css[".surface-ink"] as CssTree;
    expect(ink["color-scheme"]).toBe("dark");
    expect(ink["--background"]).toBe(
      (item.css[LEGACY.ink] as CssTree)["--background"],
    );
  });
});

/** Strips every parenthesised argument, so only a selector's own structure is left. */
const shallow = (selector: string) => {
  let s = selector;
  while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, "");
  return s;
};
/** The argument lists of a selector's functional pseudo-classes, each a selector list. */
const argumentsOf = (selector: string): string[] => {
  const out: string[] = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < selector.length; i++) {
    if (selector[i] === "(") {
      if (depth === 0) start = i + 1;
      depth++;
    } else if (selector[i] === ")") {
      depth--;
      if (depth === 0) out.push(selector.slice(start, i));
    }
  }
  return out;
};
/**
 * 029 T3: a complex selector in which `.dark` or `[data-scheme…]` is followed
 * by a combinator, or in which `.dark` is compounded with another simple
 * selector, at any depth of `:is()`, `:where()` or `:not()`.
 */
export function schemeKeyed(list: string): string[] {
  const bad: string[] = [];
  for (const complex of postcss.list.comma(list)) {
    const own = shallow(complex)
      .replace(/\[[^\]]*\]/g, (attr) =>
        attr.startsWith("[data-scheme") ? "[S]" : "[A]",
      )
      .trim();
    const compounds = own.split(/\s*[>+~]\s*|\s+/);
    const last = compounds.length - 1;
    compounds.forEach((compound, i) => {
      const scheme = /\.dark(?![\w-])|\[S\]/.test(compound);
      if (scheme && i < last) bad.push(complex);
      else if (/\.dark(?![\w-])/.test(compound) && compound !== ".dark")
        bad.push(complex);
    });
    for (const args of argumentsOf(complex)) bad.push(...schemeKeyed(args));
  }
  return [...new Set(bad)];
}

describe("029 T3: no scheme-keyed descendant rule", () => {
  test("the reader finds a descendant, a child, a compound and a nested one", () => {
    expect(schemeKeyed(".dark .x")).toEqual([".dark .x"]);
    expect(schemeKeyed('[data-scheme="dark"] > .x')).toHaveLength(1);
    expect(schemeKeyed(".x.dark")).toEqual([".x.dark"]);
    expect(schemeKeyed(":where(.dark .x)")).toEqual([".dark .x"]);
    expect(schemeKeyed('html [data-scheme="dark"]')).toEqual([]);
    expect(schemeKeyed(".dark, .darker .x")).toEqual([]);
  });

  test("outside the fallback and the three legacy selectors, the theme's css holds none", () => {
    const legacy = new Set<string>(Object.values(LEGACY));
    const offending = rules(item.css)
      .filter((r) => !r.within.includes(FALLBACK) && !legacy.has(r.selector))
      .flatMap((r) => schemeKeyed(r.selector));
    expect(offending).toEqual([]);
  });

  test("the three legacy selectors are the only exemptions, and each holds pairs", () => {
    for (const selector of Object.values(LEGACY)) {
      const body = item.css[selector] as Vars;
      for (const value of Object.values(body))
        expect(value.startsWith("light-dark(")).toBe(true);
    }
  });
});

describe("029 T5: the fallback is the hex sets", () => {
  const fallback = () => item.css[FALLBACK] as CssTree;
  const expected = (theme: Theme): Vars => {
    const out: Vars = {};
    for (const role of Object.keys(tokens.themes.light))
      out[`--${role}`] = hex(theme, role);
    Object.assign(out, brandHexes(theme));
    const [near, far] = shadowParts(theme);
    out["--glass-shadow"] = `0 1px 0 ${near}, 0 16px 32px -16px ${far}`;
    for (const [slot, semantic] of Object.entries(tokens.code))
      out[`--code-${slot}`] = `var(--${semantic})`;
    for (const role of SURFACE_ROLES)
      out[`--surface-${role}`] = `var(--${role})`;
    marks(theme).forEach((m, i) => (out[`--_mark-productive-${i + 1}`] = m));
    expressiveMarks(theme).forEach(
      (m, i) => (out[`--_mark-expressive-${i + 1}`] = m),
    );
    return out;
  };

  test("the block exists once, at the top level", () => {
    expect(Object.keys(item.css).filter((k) => k === FALLBACK)).toHaveLength(1);
    expect(
      rules(item.css).filter((r) => r.within.includes(FALLBACK)).length,
    ).toBeGreaterThan(0);
  });

  // 031 decision 3: the two high-contrast sets follow, last.
  test("its keys are decision 6's, in order: dark set, light set, the root with scripts off, ink, the modes, then 031's two sets", () => {
    expect(Object.keys(fallback())).toEqual([
      DARK_SET,
      LIGHT_SET,
      ROOT_OFF,
      INK_FALLBACK,
      '[data-mode="productive"], .dark [data-mode="productive"], [data-mode="productive"].dark',
      '[data-mode="expressive"], .dark [data-mode="expressive"], [data-mode="expressive"].dark',
      'html:root[data-contrast="more"]:is(.dark, [data-scheme="dark"]), html[data-contrast="more"] :is(.dark, [data-scheme="dark"], .surface-ink)',
      'html:root[data-contrast="more"], html[data-contrast="more"] [data-scheme="light"]',
    ]);
  });

  test("the dark set holds every scheme variable as its dark hex, the copies, and the dark mark copies", () => {
    expect(fallback()[DARK_SET]).toEqual(expected("dark"));
  });

  test("the light set holds every scheme variable as its light hex, the copies, and the light mark copies", () => {
    expect(fallback()[LIGHT_SET]).toEqual(expected("light"));
  });

  test("the sets hold no pair", () => {
    expect(JSON.stringify(fallback())).not.toContain("light-dark(");
  });

  test("the root with scripts off is light, with the light page's ink ground; ink reads the ground; the modes read their copies", () => {
    const f = fallback();
    expect(f[ROOT_OFF]).toEqual({
      "color-scheme": "light",
      "--ink-ground": hex("dark", "background"),
    });
    expect(f[INK_FALLBACK]).toEqual({ "--background": "var(--ink-ground)" });
    for (const mode of ["productive", "expressive"]) {
      const key = Object.keys(f).find((k) =>
        k.startsWith(`[data-mode="${mode}"]`),
      )!;
      expect(f[key]).toEqual(
        Object.fromEntries(
          [1, 2, 3, 4].map((n) => [`--mark-${n}`, `var(--_mark-${mode}-${n})`]),
        ),
      );
    }
  });
});

describe("029 T7: the CLI gets every utility", () => {
  test("cssVars.theme holds color-<name>: var(--<name>) for every colour key of cssVars.light", () => {
    const colours = Object.keys(item.cssVars.light).filter(
      (k) => k !== "radius",
    );
    expect(colours.length).toBe(68 + 16);
    const missing = colours.filter(
      (name) => item.cssVars.theme[`color-${name}`] !== `var(--${name})`,
    );
    expect(missing).toEqual([]);
    expect(item.cssVars.theme["color-destructive-tint"]).toBe(
      "var(--destructive-tint)",
    );
  });
});

describe("029 decisions 2 and 3: the scheme rules, the ink ground and the scope rule", () => {
  test("the two data-scheme rules set color-scheme, unlayered", () => {
    expect(
      item.css['html[data-scheme="light"], html [data-scheme="light"]'],
    ).toEqual({ "color-scheme": "light" });
    expect(
      item.css['html[data-scheme="dark"], html [data-scheme="dark"]'],
    ).toEqual({ "color-scheme": "dark" });
  });

  test("each scope writes its own ink ground as a hex, with the system's for a root with neither", () => {
    const [ink, card] = [hex("dark", "background"), hex("dark", "card")];
    expect(item.css["@media (prefers-color-scheme: dark)"]).toEqual({
      "html:not([data-scheme], .dark)": { "--ink-ground": card },
    });
    expect(
      item.css[
        'html:is([data-scheme="dark"], .dark), html :is([data-scheme="dark"], .dark):not(.surface-ink)'
      ],
    ).toEqual({ "--ink-ground": card });
    expect(
      item.css[
        'html[data-scheme="light"], html [data-scheme="light"]:not(.surface-ink)'
      ],
    ).toEqual({ "--ink-ground": ink });
  });

  test("the scope rule, first in @layer base, restores ten roles and paints the ground and the text", () => {
    const base = item.css["@layer base"] as CssTree;
    const scope =
      ':where([data-scheme="light"], [data-scheme="dark"], .dark, .surface-ink)';
    expect(Object.keys(base)[0]).toBe(scope);
    expect(base[scope]).toEqual({
      ...Object.fromEntries(
        SURFACE_ROLES.map((r) => [`--${r}`, `var(--surface-${r})`]),
      ),
      color: "var(--foreground)",
      "background-color": "var(--background)",
    });
  });

  test("print order: the scheme rules and ink rules, .surface-ink, its legacy twin, the modes, their legacy twins, then the fallback", () => {
    const keys = Object.keys(item.css);
    const at = (k: string) => {
      const i = keys.indexOf(k);
      expect([k, i >= 0]).toEqual([k, true]);
      return i;
    };
    const order = [
      'html[data-scheme="dark"], html [data-scheme="dark"]',
      ".surface-ink",
      LEGACY.ink,
      '[data-mode="productive"]',
      '[data-mode="expressive"]',
      LEGACY.expressive,
      LEGACY.productive,
      FALLBACK,
    ].map(at);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });
});
