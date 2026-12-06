/**
 * `bun run build:tokens`: turns the token files into
 *   (a) the token-owned fields of four items in `registry.json`
 *       (`kuiper-theme`'s `cssVars` and `css`, and each font item's `font`),
 *   (b) `src/app.css`, the stylesheet an app holds after `add kuiper-theme`, and
 *   (c) the published token files (021 decision 13): `kuiper.css`, the DTCG
 *       source, each scheme flattened, and the record of removed names, in
 *       `static/r/tokens/` and `static/v<version>/r/tokens/`.
 * Each is formatted through prettier's API before it is written, and each
 * is written only when its formatted content changes (001 decision 15).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import * as prettier from "prettier";
import {
  FIELDS,
  flattenScheme,
  lowerTokens,
  readTokenFiles,
  REMOVED_FILE,
  RESOLVER_FILE,
  resolveColor,
  resolveExpressive,
  THEMES,
  TOKENS_DIR,
  CONTEXTS,
  type Contrast,
  type Family,
  type Fluid,
  type Theme,
  type TokenFiles,
  type Tokens,
} from "./tokens.ts";

export const REGISTRY_PATH = "registry.json";
export const APP_CSS_PATH = "src/app.css";
/** 021 decision 13: the current release's folder; the release's own is `static/v<version>/r/tokens`. */
export const PUBLISHED_DIR = "static/r/tokens";
export const publishedDirs = (version: string) => [
  PUBLISHED_DIR,
  `static/v${version}/r/tokens`,
];

type CssTree = { [key: string]: string | CssTree };
type Vars = Record<string, string>;
type FontObject = {
  family: string;
  provider: "google";
  import: string;
  variable: string;
  subsets: string[];
  selector?: string;
  dependency: string;
};

const RADIUS_STEPS = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"];

/**
 * 011 decision 10: the step response of a damped spring as a `linear()`
 * easing. x(t) = 1 − e^(−ζωt) (cos(ω_d t) + ζ/√(1 − ζ²) sin(ω_d t)), with
 * ω_d = ω√(1 − ζ²), sampled at `samples + 1` even times from 0 to T, where
 * ωT = ln(1 / settle) / ζ; each value rounded to four decimals, the last 1.
 */
export function springEase({
  dampingRatio: zeta,
  settle,
  samples,
}: Tokens["expressive"]["motion"]["spring"]): string {
  const end = Math.log(1 / settle) / zeta;
  const damped = Math.sqrt(1 - zeta * zeta);
  const points = Array.from({ length: samples + 1 }, (_, k) => {
    if (k === samples) return 1;
    const u = (end * k) / samples;
    const x =
      1 -
      Math.exp(-zeta * u) *
        (Math.cos(damped * u) + (zeta / damped) * Math.sin(damped * u));
    return Math.round(x * 10000) / 10000;
  });
  return `linear(${points.join(", ")})`;
}

/** The roles a field sets to its legend, and that `surface-plain` restores (011 decision 6). */
const FIELD_ROLES = [
  "foreground",
  "muted-foreground",
  "card-foreground",
  "primary",
  "ring",
] as const;
/**
 * `--surface-*`'s roles: the field's, the primary fill's text, which a field
 * sets to its own colour, and the lines, which it sets to its legend at 24%
 * over its fill. 031b decision 11: also the two other lines and the ground,
 * which a well sets, so `surface-plain` (a card) restores all four inside a
 * well or a field.
 */
const SURFACE_ROLES = [
  ...FIELD_ROLES,
  "primary-foreground",
  "border",
  "groove-line",
  "sidebar-border",
  "background",
] as const;

/**
 * 029 decision 1: a colour's value in both schemes, as one variable. One
 * lower-case hex when the two agree; otherwise `light-dark(<light>,
 * <dark>)`, which the browser resolves by the used colour scheme of the
 * element that paints with it.
 */
export function pair(light: string, dark: string): string {
  const [l, d] = [light.toLowerCase(), dark.toLowerCase()];
  return l === d ? l : `light-dark(${l}, ${d})`;
}

/** A role's hex in one scheme, lower case. */
const hexOf = (tokens: Tokens, theme: Theme, role: string) =>
  resolveColor(tokens, theme, role).toLowerCase();

/** The scheme's own colours beyond the roles: each field and legend, and the glass. */
function brandHexes(tokens: Tokens, theme: Theme): Vars {
  const { field, glass } = tokens.expressive;
  const out: Vars = {};
  for (const name of FIELDS) {
    const [fill, legend] = field[theme][name];
    out[`--${name}`] = tokens.primitives[fill].toLowerCase();
    out[`--${name}-foreground`] = tokens.primitives[legend].toLowerCase();
  }
  const own = glass[theme];
  for (const part of ["tint", "rim", "edge", "fallback", "light"] as const)
    out[`--glass-${part}`] = resolveExpressive(tokens, own[part]).toLowerCase();
  return out;
}

/** The glass's shadow's two colours, near and far, in one scheme. */
const shadowOf = (tokens: Tokens, theme: Theme) =>
  tokens.expressive.glass[theme].shadow.map((c) =>
    resolveExpressive(tokens, c).toLowerCase(),
  );
const glassShadow = (near: string, far: string) =>
  `0 1px 0 ${near}, 0 16px 32px -16px ${far}`;

/**
 * 011 decisions 6 and 8, and 029 decision 1: the brand variables, each a
 * pair. A field's fill and legend; the `--surface-*` copies, each
 * `var(--<role>)`, declared once on `:root`: the copy holds the role's whole
 * pair, so it resolves where it is painted, in any scope; and the glass,
 * whose shadow holds a pair at each colour, since `light-dark()` takes
 * colours only. `--surface-background` is read by the scope rule (decision
 * 2) and, from 031b, by `surface-plain`.
 */
function brandPairs(tokens: Tokens): Vars {
  const [light, dark] = [
    brandHexes(tokens, "light"),
    brandHexes(tokens, "dark"),
  ];
  const out: Vars = {};
  for (const name of Object.keys(light)) {
    if (name.startsWith("--glass-")) continue;
    out[name] = pair(light[name], dark[name]);
  }
  for (const role of SURFACE_ROLES) out[`--surface-${role}`] = `var(--${role})`;
  for (const name of Object.keys(light))
    if (name.startsWith("--glass-")) out[name] = pair(light[name], dark[name]);
  const [nearL, farL] = shadowOf(tokens, "light");
  const [nearD, farD] = shadowOf(tokens, "dark");
  out["--glass-shadow"] = glassShadow(pair(nearL, nearD), pair(farL, farD));
  return out;
}

/** The roles a scope restores: every `--surface-*` copy, its own ground among them (029 decision 2). */
const SCOPE_ROLES = SURFACE_ROLES;

/** The roles of `surface-plain`, restored from the `--surface-*` copies. */
function surfacePlain(): Record<string, string> {
  return Object.fromEntries(
    SURFACE_ROLES.map((role) => [`--${role}`, `var(--surface-${role})`]),
  );
}

/**
 * 031a decision 1b and 031b decision 11: the roles a well sets itself, so
 * `surface-sunken` does not restore them first: its ground, and its three
 * lines, on `sunken-line`, so a divider in a well stays visible.
 */
const WELL_ROLES: readonly string[] = [
  "background",
  "border",
  "groove-line",
  "sidebar-border",
];

/**
 * 031a decision 1b: `surface-sunken`, a well. `surface-plain`'s restorations,
 * from the same list less the roles the well sets itself, so the two cannot
 * drift and a well inside a field gets the theme's text; then the ground
 * and its text.
 */
function surfaceSunken(): Record<string, string> {
  return {
    ...Object.fromEntries(
      SURFACE_ROLES.filter((role) => !WELL_ROLES.includes(role)).map((role) => [
        `--${role}`,
        `var(--surface-${role})`,
      ]),
    ),
    "background-color": "var(--sunken)",
    color: "var(--foreground)",
    // 031b decision 11: the ground and the lines inside the well.
    "--background": "var(--sunken)",
    "--border": "var(--sunken-line)",
    "--groove-line": "var(--sunken-line)",
    "--sidebar-border": "var(--sunken-line)",
  };
}

/** The mark's four variables set from four values, in the mark's order. */
function marks(values: readonly string[]): Record<string, string> {
  return Object.fromEntries(values.map((v, i) => [`--mark-${i + 1}`, v]));
}

/** A mode's four mark colours in one scheme (009 decision 7, 011 decision 3, 021 decision 6). */
function modeMarks(
  tokens: Tokens,
  mode: "productive" | "expressive",
  theme: Theme,
): string[] {
  if (mode === "expressive" && theme === "dark")
    return tokens.expressiveDarkMarks.map((name) =>
      tokens.primitives[name].toLowerCase(),
    );
  // The light expressive mark is the light roles' copy (021 decision 6).
  return [1, 2, 3, 4].map((n) => hexOf(tokens, theme, `mark-${n}`));
}

/** A mode's four marks as pairs (029 decision 3). */
function markPairs(tokens: Tokens, mode: "productive" | "expressive"): Vars {
  const light = modeMarks(tokens, mode, "light");
  const dark = modeMarks(tokens, mode, "dark");
  return marks(light.map((l, i) => pair(l, dark[i])));
}

/**
 * 006 decision 4: where each dot starts, as multiples of `--mark-orbit`, in
 * the design book's directions and reading order: blue from the lower left,
 * red from the upper right, yellow from the upper left, green from the lower
 * right.
 */
const ENTRANCE_OFFSETS: [x: number, y: number][] = [
  [-1, 0.6],
  [0.8, -0.8],
  [-0.6, -1],
  [1, 0.8],
];

/** 006 decision 4: one dot's share of the entrance budget. */
const ENTRANCE_DOT =
  "calc(var(--motion-entrance) * var(--motion-entrance-dot))";

/** Pixels become rem at the default 16 px root (001 decision 9). */
const rem = (px: number) => `${px / 16}rem`;
const em = (n: number) => `${n}em`;
const ms = (n: number) => `${n}ms`;
const px = (n: number) => `${n}px`;
/** 009 decision 5: a fluid size, its ends in rem. */
const clamp = ({ minPx, vw, maxPx }: Fluid) =>
  `clamp(${rem(minPx)}, ${vw}vw, ${rem(maxPx)})`;

/** Every role as its pair (029 decision 1), in the token files' order. */
function colours(tokens: Tokens): Vars {
  const out: Vars = {};
  for (const name of Object.keys(tokens.themes.light))
    out[name] = pair(hexOf(tokens, "light", name), hexOf(tokens, "dark", name));
  return out;
}

/** `kuiper-theme`'s `cssVars`: light, dark and Tailwind's `@theme inline`. */
export function themeCssVars(tokens: Tokens): {
  light: Vars;
  dark: Vars;
  theme: Vars;
} {
  const radius = rem(tokens.radius.case);
  const theme: Vars = { radius };
  for (const step of RADIUS_STEPS) theme[`radius-${step}`] = "var(--radius)";
  theme.spacing = rem(tokens.spacing.atom);
  for (const [step, { px: size, lineHeight }] of Object.entries(
    tokens.type.scale,
  )) {
    theme[`text-${step}`] = rem(size);
    theme[`text-${step}--line-height`] = String(lineHeight);
  }
  for (const [name, value] of Object.entries(tokens.type.tracking)) {
    theme[`tracking-${name}`] = em(value);
  }
  for (const [name, value] of Object.entries(tokens.type.weight)) {
    theme[`font-weight-${name}`] = String(value);
  }
  for (const [name, value] of Object.entries(tokens.type.leading)) {
    theme[`leading-${name}`] = String(value);
  }
  theme["ease-entrance"] =
    `cubic-bezier(${tokens.motion.easeEntrance.join(", ")})`;
  theme["default-transition-duration"] = ms(tokens.motion.microMs);

  // 002 decision 7: elevation is a hairline spread plus a shadow, both from tokens.
  theme["shadow-elevation"] =
    `0 0 0 var(--line-width) var(--elevation-line), 0 ${rem(tokens.elevation.y)} ${rem(tokens.elevation.blur)} 0 var(--elevation-shadow)`;
  // 002 decision 3: a fade in and out over the micro budget. The curve is written
  // out, because --ease-entrance lives in @theme inline and is never a variable.
  const curve = `cubic-bezier(${tokens.motion.easeEntrance.join(", ")})`;
  theme["animate-enter"] = `kuiper-enter var(--motion-micro) ${curve}`;
  theme["animate-exit"] = `kuiper-exit var(--motion-micro) ${curve} forwards`;

  // 004 decision 5 and 007 decision 4: the code slots. Each is a reference to
  // a semantic colour and each becomes a utility. 029 decision 1: a `var()`
  // inside a custom property is substituted where it is declared, so before
  // 029 a slot was repeated in `.dark` to take the dark colour there. Now
  // the role it names holds both colours as a pair, the copy on `:root`
  // holds the whole pair, and the browser picks where the slot is painted:
  // one declaration serves every scope.
  const code: Vars = {};
  for (const [slot, semantic] of Object.entries(tokens.code)) {
    code[`code-${slot}`] = `var(--${semantic})`;
    theme[`color-code-${slot}`] = `var(--code-${slot})`;
  }
  // 029 decision 7: a colour utility for every role, from the item. The CLI
  // treats a value as a colour only if it starts with a hex or a colour
  // function it knows, and `light-dark(` is not one, so it would write no
  // `--color-<name>` of its own.
  const roles = colours(tokens);
  for (const name of Object.keys(roles))
    theme[`color-${name}`] = `var(--${name})`;

  // 029 decision 4: `.dark`, the alias, restates every variable with the
  // same pair until 0.15.0, so the CLI overwrites an installed app's old
  // dark hexes.
  const light = { radius, ...roles, ...code };

  // 029d decision 1: `--<name>: initial` for every colour. The CLI writes
  // these first, then finds each name held and derives no
  // `--<name>: var(--<name>)` of its own, which Tailwind would print under
  // `:root, :host`: inside a shadow root that loads the app's stylesheet
  // only `:host` matches, so the colour would refer to itself and be unset.
  // Tailwind drops an `initial` line, so the colour inherits from the host.
  // Decision 4: a colour named like a key written above would erase it.
  for (const name of Object.keys(light)) {
    if (name === "radius") continue;
    if (name in theme)
      throw new Error(
        `029d: the colour "${name}" is named like a key of @theme inline`,
      );
    theme[name] = "initial";
  }
  const { radius: _radius, ...dark } = light;
  return { light, dark, theme };
}

/**
 * 009 decision 2: expressive mode's runtime variables, every one in
 * `css[":root"]`. Not in `cssVars`, where the CLI would make each a utility
 * that L22 could not see; not in `@theme inline`, where a value is inlined
 * and a subtree could not set it again. 012 decision 1 removes the stage, its
 * light, the stage radius and the veil's blur.
 */
function expressiveRoot(tokens: Tokens): Record<string, string> {
  const { display, motion, size, gutter } = tokens.expressive;
  const out: Record<string, string> = {};
  // Decision 5: the display slot holds the heading family's string. A subtree
  // that sets it again changes every display line inside it.
  out["--font-face-display"] = tokens.type.families[display.family].family;
  for (const [step, value] of Object.entries(display.steps)) {
    out[`--type-${step}-size`] = clamp(value);
    out[`--type-${step}-leading`] = String(value.lineHeight);
    out[`--type-${step}-tracking`] = em(value.tracking);
  }
  // Decision 6: motion, shape and size.
  out["--motion-press"] = ms(motion.press);
  out["--motion-slide"] = ms(motion.slide);
  out["--motion-busy"] = ms(motion.busy);
  out["--motion-reveal"] = ms(motion.reveal);
  out["--motion-fill"] = ms(motion.fill);
  // 011 decision 8: how long the glass's rim stays lit after the pointer stops.
  out["--motion-light"] = ms(motion.light);
  out["--ease-standard"] = `cubic-bezier(${motion.easeStandard.join(", ")})`;
  // 011 decision 10: the spring, for the mark's dots only (L23).
  out["--ease-spring"] = springEase(motion.spring);
  out["--press-scale"] = String(motion.pressScale);
  // Decision 7: the mode's one value, productive on `:root`.
  out["--radius-action"] = "var(--radius)";
  out["--size-bar"] = rem(size.bar);
  out["--size-action"] = rem(size.action);
  out["--size-action-small"] = rem(size.actionSmall);
  out["--size-track"] = rem(size.track);
  // A hero under a sticky bar fills the screen.
  out["--size-hero-fill"] = "calc(100svh - var(--size-bar))";
  out["--gutter-stage"] = clamp(gutter);
  // 011 decisions 6 and 8: the fields, surface copies and glass, as pairs
  // (029 decision 1), then the glass's blur, the same in both themes. Frost
  // only: no lens (decisions.md, 2026-11-07).
  Object.assign(out, brandPairs(tokens));
  out["--glass-blur"] = px(tokens.expressive.glass.blur);
  return out;
}

/**
 * 029 decision 3: the ink ground of a light scope, the dark `background`,
 * and of a dark scope, the dark `card` ("ink on a light page, card on a dark
 * one", 007). Each scope writes its own as a hex; the ink surface never
 * does, so it inherits its parent scope's. Private: not a token.
 */
const inkGrounds = (tokens: Tokens) => ({
  light: hexOf(tokens, "dark", "background"),
  dark: hexOf(tokens, "dark", "card"),
});

/** 029 decision 2: the two rules that make any element a scope, unlayered at (0,1,1). */
function schemeRules(): CssTree {
  return Object.fromEntries(
    THEMES.map((theme) => [
      `html[data-scheme="${theme}"], html [data-scheme="${theme}"]`,
      { "color-scheme": theme },
    ]),
  );
}

/**
 * 029 decision 2: the scope rule, at no weight. It restores the roles a
 * field resets, and the ground an ink surface sets, from the copies on
 * `:root`, then paints the scope's ground and text, since an inherited
 * `color` keeps its parent's resolved value.
 */
function scopeRule(list: string[]): CssTree {
  return {
    [`:where(${list.join(", ")})`]: {
      ...Object.fromEntries(
        SCOPE_ROLES.map((role) => [`--${role}`, `var(--surface-${role})`]),
      ),
      color: "var(--foreground)",
      "background-color": "var(--background)",
    },
  };
}
const SCOPES = [
  '[data-scheme="light"]',
  '[data-scheme="dark"]',
  ".dark",
  ".surface-ink",
];

/** 029 decision 3: each scope's ink ground, and the system's for a root with neither. */
function inkRules(tokens: Tokens): CssTree {
  const ground = inkGrounds(tokens);
  return {
    "@media (prefers-color-scheme: dark)": {
      "html:not([data-scheme], .dark)": { "--ink-ground": ground.dark },
    },
    // The light rule prints after the dark one, so on an element with both
    // the class and the attribute, the attribute wins (decision 2).
    'html:is([data-scheme="dark"], .dark), html :is([data-scheme="dark"], .dark):not(.surface-ink)':
      { "--ink-ground": ground.dark },
    'html[data-scheme="light"], html [data-scheme="light"]:not(.surface-ink)': {
      "--ink-ground": ground.light,
    },
  };
}

/** 007 decision 8 and 029 decision 3: the ink surface's ground, a light `background` in a light scope inside it. */
const inkBackground = (tokens: Tokens) =>
  `light-dark(${hexOf(tokens, "light", "background")}, var(--ink-ground))`;

/**
 * 029 decision 4: the three selectors v0.11.0 shipped with hexes, by their
 * exact text, restated with the values their new rules hold, so the CLI
 * overwrites an installed app's hexes. Until 0.15.0.
 */
export const LEGACY_SELECTORS = {
  ink: ".dark .surface-ink",
  expressive: '.dark [data-mode="expressive"], [data-mode="expressive"].dark',
  productive: '.dark [data-mode="productive"], [data-mode="productive"].dark',
} as const;

export const FALLBACK = "@supports not (color: light-dark(#000, #fff))";

/** 031 decision 2: the high-contrast block's condition: an engine with `light-dark()`. */
export const CONTRAST_SUPPORTS = "@supports (color: light-dark(#000, #fff))";
export const CONTRAST_MEDIA = "@media (prefers-contrast: more)";
/** 031 decision 1: high contrast is set on <html> alone, by hand or by the system. */
const BY_HAND = 'html[data-contrast="more"]';
const BY_SYSTEM = 'html:not([data-contrast="standard"])';

/**
 * 031 decision 6: a colour variable's hex in one scheme at a contrast: a
 * role, a field's fill, or the glass's tint or edge.
 */
function variableHex(
  tokens: Tokens,
  theme: Theme,
  name: string,
  contrast: Contrast,
): string {
  const high = contrast === "more";
  if ((FIELDS as readonly string[]).includes(name)) {
    const fill =
      (high ? tokens.more.field[theme][name] : undefined) ??
      tokens.expressive.field[theme][name as (typeof FIELDS)[number]][0];
    return tokens.primitives[fill].toLowerCase();
  }
  if (name === "glass-tint" || name === "glass-edge") {
    const part = name.slice(6) as "tint" | "edge";
    return resolveExpressive(
      tokens,
      (high ? tokens.more.glass[theme][part] : undefined) ??
        tokens.expressive.glass[theme][part],
    ).toLowerCase();
  }
  return resolveColor(tokens, theme, name, contrast).toLowerCase();
}

/**
 * 031 decision 6: the variables the high-contrast block declares, in the
 * token files' order (roles, the fields, the glass): every one whose pair
 * differs at high contrast, and every one the `more` section's `shipped`
 * lists. The CLI never removes a declaration, so a shipped variable stays
 * in the block, at its standard pair if it no longer differs.
 */
export function contrastNames(tokens: Tokens): string[] {
  const { shipped } = tokens.contrast.more;
  const at = (name: string, contrast: Contrast) =>
    pair(
      variableHex(tokens, "light", name, contrast),
      variableHex(tokens, "dark", name, contrast),
    );
  return [
    ...Object.keys(tokens.themes.light),
    ...FIELDS,
    "glass-tint",
    "glass-edge",
  ].filter(
    (name) =>
      shipped.includes(name) || at(name, "more") !== at(name, "standard"),
  );
}

/** 031 decision 2: each of the block's variables as its high-contrast pair. */
function contrastPairs(tokens: Tokens): Vars {
  return Object.fromEntries(
    contrastNames(tokens).map((name) => [
      `--${name}`,
      pair(
        variableHex(tokens, "light", name, "more"),
        variableHex(tokens, "dark", name, "more"),
      ),
    ]),
  );
}

/**
 * 031 decision 2: the high-contrast block. `light-dark()` holds two values,
 * so the contrast is not a third arm: it chooses which pair each variable
 * holds, on <html>, and the scheme then picks the arm where each colour is
 * painted. By hand with `data-contrast="more"`, or by the system unless
 * the page says `standard`. Each rule lists `.dark` too, at (0,2,1), so the
 * alias, which restates every standard pair, follows until 0.15.0. Inside
 * the positive `@supports`, so an engine without `light-dark()` ignores it
 * and reads decision 3's hex sets.
 */
export function contrastBlock(tokens: Tokens): CssTree {
  const vars = contrastPairs(tokens);
  return {
    [CONTRAST_SUPPORTS]: {
      [`${BY_HAND}, ${BY_HAND} .dark`]: vars,
      [CONTRAST_MEDIA]: {
        [`${BY_SYSTEM}, ${BY_SYSTEM} .dark`]: { ...vars },
      },
    },
  };
}

/**
 * 031 decision 9: under high contrast the glass is solid. Its tint and edge
 * are in the block; this drops the backdrop filter, as the reduced
 * transparency rule does. Outside the `@supports`, so the fallback engines
 * get it too.
 */
function contrastGlassRule(): CssTree {
  const none = { "-webkit-backdrop-filter": "none", "backdrop-filter": "none" };
  return {
    [`${BY_HAND} .glass`]: none,
    [CONTRAST_MEDIA]: { [`${BY_SYSTEM} .glass`]: { ...none } },
  };
}

/**
 * 031 decision 3: the fallback's two high-contrast sets, printed after
 * 029's: every variable of the block as its hex, then the copies, since a
 * copy is fixed where it is declared in the fallback. Keyed on the
 * attribute alone; the head script always writes it.
 */
function contrastFallbackSets(tokens: Tokens, theme = true): CssTree {
  const set = (scheme: Theme): Vars => {
    const out: Vars = {};
    for (const name of contrastNames(tokens))
      out[`--${name}`] = variableHex(tokens, scheme, name, "more");
    for (const role of SCOPE_ROLES) out[`--surface-${role}`] = `var(--${role})`;
    for (const [slot, semantic] of Object.entries(tokens.code))
      out[`--code-${slot}`] = `var(--${semantic})`;
    return out;
  };
  const dark = theme
    ? '.dark, [data-scheme="dark"], .surface-ink'
    : '.dark, [data-scheme="dark"]';
  return {
    [`html:root${BY_HAND.slice(4)}:is(.dark, [data-scheme="dark"]), ${BY_HAND} :is(${dark})`]:
      set("dark"),
    [`html:root${BY_HAND.slice(4)}, ${BY_HAND} [data-scheme="light"]`]:
      set("light"),
  };
}

/**
 * 029 decision 6: the CSS of a browser without `light-dark()`, in which
 * every pair is invalid. Each scheme's every variable as its hex, with the
 * copies redeclared, as each scheme's own block wrote them before 0.13.0,
 * extended to the attribute and to
 * nesting. The dark set first; the light set wins over it by order on an
 * element with both the class and the attribute. `kuiper.css` takes it
 * without the ink surface and the mode, which are the theme's.
 */
function fallback(tokens: Tokens, theme = true): CssTree {
  const set = (scheme: Theme): Vars => {
    const out: Vars = {};
    for (const role of Object.keys(tokens.themes.light))
      out[`--${role}`] = hexOf(tokens, scheme, role);
    Object.assign(out, brandHexes(tokens, scheme));
    out["--glass-shadow"] = glassShadow(
      ...(shadowOf(tokens, scheme) as [string, string]),
    );
    for (const [slot, semantic] of Object.entries(tokens.code))
      out[`--code-${slot}`] = `var(--${semantic})`;
    for (const role of SCOPE_ROLES) out[`--surface-${role}`] = `var(--${role})`;
    if (theme)
      for (const mode of ["productive", "expressive"] as const)
        modeMarks(tokens, mode, scheme).forEach(
          (hex, i) => (out[`--_mark-${mode}-${i + 1}`] = hex),
        );
    return out;
  };
  const darkScopes = [".dark", '[data-scheme="dark"]'];
  const below = theme ? [...darkScopes, ".surface-ink"] : darkScopes;
  const out: CssTree = {
    [`html:root:is(${darkScopes.join(", ")}), html :is(${below.join(", ")})`]:
      set("dark"),
    'html:root, html [data-scheme="light"]': set("light"),
    // An older engine with scripts off reads the light set, so its root is
    // light too, not the system's (decision 6, item 3).
    "html:root:not([data-scheme], .dark)": theme
      ? { "color-scheme": "light", "--ink-ground": inkGrounds(tokens).light }
      : { "color-scheme": "light" },
  };
  if (!theme)
    return { [FALLBACK]: { ...out, ...contrastFallbackSets(tokens, false) } };
  // The legacy selectors are listed, so the fallback wins over their pairs,
  // which an older engine reads as invalid, by order at equal weight.
  out[`html .surface-ink, ${LEGACY_SELECTORS.ink}`] = {
    "--background": "var(--ink-ground)",
  };
  for (const mode of ["productive", "expressive"] as const)
    out[
      `[data-mode="${mode}"], .dark [data-mode="${mode}"], [data-mode="${mode}"].dark`
    ] = Object.fromEntries(
      [1, 2, 3, 4].map((n) => [`--mark-${n}`, `var(--_mark-${mode}-${n})`]),
    );
  // 031 decision 3: the high-contrast sets, last.
  Object.assign(out, contrastFallbackSets(tokens));
  return { [FALLBACK]: out };
}

/** `kuiper-theme`'s `css`. No rule nested in an at-rule may use `:root` or `.dark` (001 decision 14). */
export function themeCss(tokens: Tokens): CssTree {
  const { mark, motion, line, focus } = tokens;
  const steps = tokens.expressive.display.steps;
  return {
    ":root": {
      "--mark-dot": em(mark.dot),
      "--mark-gap": em(mark.gap),
      "--mark-rise": em(mark.rise),
      "--mark-lockup-gap": em(mark.lockupGap),
      // 011 decision 7: the lockup sets its mark at a fraction of the word.
      // The em is resolved where the size is used: on the lockup's mark,
      // against the word around it.
      "--mark-lockup-scale": String(mark.lockupScale),
      "--mark-lockup-size": "calc(var(--mark-lockup-scale) * 1em)",
      "--mark-lift":
        "calc(var(--mark-rise) + var(--mark-dot) + var(--mark-gap))",
      // 006 decision 4: how far a dot travels before it docks.
      "--mark-orbit": em(mark.orbit),
      "--motion-entrance": ms(motion.entranceMs),
      "--motion-micro": ms(motion.microMs),
      // 006 decision 4: the entrance's shares of the budget, unitless. The
      // last dot ends at start + 3 × stagger + dot = 1.00 of the budget.
      "--motion-entrance-dot": String(motion.entranceDot),
      "--motion-entrance-start": String(motion.entranceStart),
      "--motion-entrance-stagger": String(motion.entranceStagger),
      "--line-width": px(line.width),
      "--focus-width": px(focus.width),
      "--focus-offset": px(focus.offset),
      ...expressiveRoot(tokens),
      // 029 decision 3: the root's ink ground, for a light page.
      "--ink-ground": inkGrounds(tokens).light,
      // 029 decision 1: a page with no data-scheme follows the system,
      // before any script and with scripts off.
      "color-scheme": "light dark",
    },
    // 029 decision 4: the alias, until 0.15.0. The same pairs as :root.
    ".dark": {
      ...brandPairs(tokens),
      "color-scheme": "dark",
    },
    "@media (prefers-reduced-motion: reduce)": {
      // 009 decision 6: the five new durations join the two at 0ms, so a
      // script that reads them sees 0, and a press never scales.
      "html:root": {
        "--motion-entrance": "0ms",
        "--motion-micro": "0ms",
        "--motion-press": "0ms",
        "--motion-slide": "0ms",
        "--motion-busy": "0ms",
        "--motion-reveal": "0ms",
        "--motion-fill": "0ms",
        "--motion-light": "0ms",
        "--press-scale": "1",
      },
      "*, ::before, ::after": {
        "animation-duration": "0.01ms !important",
        "animation-iteration-count": "1 !important",
        "transition-duration": "0.01ms !important",
        "scroll-behavior": "auto !important",
      },
      // 006 decision 4: with no animation the dots show their own style, the
      // composed mark, before any frame. Under the 0.01 ms catch-all alone,
      // `fill: both` would hold the first frame (hidden) for one paint.
      '.mark-entrance [data-slot="four-dot-dot"]': {
        animation: "none",
      },
    },
    "@utility groove": {
      "border-top": "var(--line-width) solid var(--groove-line)",
      "box-shadow": "inset 0 var(--line-width) 0 var(--groove-light)",
    },
    // 002 decision 8: a container draws the ring for a child; the one sanctioned drop.
    "@utility focus-ring": {
      outline: "var(--focus-width) solid var(--ring)",
      "outline-offset": "var(--focus-offset)",
    },
    "@utility focus-ring-none": {
      outline: "none",
    },
    // 004 decision 5: a native scroll box's bar from tokens, in place of scroll-area.
    "@utility scrollbar": {
      "scrollbar-color": "var(--input) var(--muted)",
      "scrollbar-width": "thin",
    },
    // 014 decision 5: the same bar for a scroll box inside code, its track the
    // code ground, so a white block carries no wash stripe.
    "@utility scrollbar-code": {
      "scrollbar-color": "var(--input) var(--code-background)",
      "scrollbar-width": "thin",
    },
    // 005 decision 5: the horizontal groove turned on its side. The inset
    // beside a sidebar owns it on its start edge: the hairline first, then
    // the light inside it, light from the top-left. An outer shadow on the
    // sidebar is painted over by its sibling and shows nothing.
    "@utility groove-s": {
      "border-inline-start": "var(--line-width) solid var(--groove-line)",
      "box-shadow": "inset var(--line-width) 0 0 var(--groove-light)",
    },
    // 006 decision 4: the groove as a bottom edge, for the shell's header:
    // the hairline, then the light just below it onto the next ground. In
    // dark the light is clear and the hairline alone remains.
    "@utility groove-b": {
      "border-bottom": "var(--line-width) solid var(--groove-line)",
      "box-shadow": "0 var(--line-width) 0 var(--groove-light)",
    },
    // 006 decision 4: the mark's one entrance, the four dots docking. Each
    // dot glides from its orbit offset at 0.4 scale over a share of the
    // budget, staggered; the end state is the dot's own style. A plain
    // animate-* utility cannot carry four delays and four offsets (002
    // decision 9's motion rule, R14).
    "@utility mark-entrance": {
      // 011 decision 10: two animations, the dock on the spring and the fade
      // on the entrance curve, since colour and light never bounce. The
      // shorthand names both with no timing, so Tailwind keeps their
      // @keyframes (it reads names from `animation` alone); the timing is a
      // longhand after it, so an engine without linear() runs both on the
      // initial ease instead of dropping the animation.
      '& > [data-slot="four-dot-dot"]': {
        animation: `kuiper-mark-dock ${ENTRANCE_DOT} both, kuiper-mark-fade ${ENTRANCE_DOT} both`,
        "animation-timing-function": "var(--ease-spring), var(--ease-entrance)",
      },
      ...Object.fromEntries(
        ENTRANCE_OFFSETS.map(([ox, oy], i) => [
          `& > [data-slot="four-dot-dot"]:nth-child(${i + 1})`,
          {
            "--_ox": String(ox),
            "--_oy": String(oy),
            "animation-delay": `calc(var(--motion-entrance) * (var(--motion-entrance-start) + ${i} * var(--motion-entrance-stagger)))`,
          },
        ]),
      ),
    },
    // 008 decision 5: the mark's hover reveal, a response, not an entrance.
    // The entrance's path and shares on the micro budget: each dot glides in
    // from its orbit offset when the parent is hovered, the last at its place
    // at 200 ms, and leaves at the same pace with no delay. Only where the
    // primary pointer can hover, as Tailwind's own `hover:` variant does.
    "@utility mark-reveal": {
      '& > [data-slot="four-dot-dot"]': {
        opacity: "0",
        transform:
          "translate(calc(var(--mark-orbit) * var(--_ox)), calc(var(--mark-orbit) * var(--_oy))) scale(0.4)",
        "transition-property": "opacity, transform",
        "transition-duration":
          "calc(var(--motion-micro) * var(--motion-entrance-dot))",
        // 011 decision 10: the opacity on the entrance curve, the transform
        // on the spring.
        "transition-timing-function":
          "var(--ease-entrance), var(--ease-spring)",
      },
      ...Object.fromEntries(
        ENTRANCE_OFFSETS.map(([ox, oy], i) => [
          `& > [data-slot="four-dot-dot"]:nth-child(${i + 1})`,
          { "--_ox": String(ox), "--_oy": String(oy) },
        ]),
      ),
    },
    // 008 decision 5: the reveal's hover rules, as plain rules in a top-level
    // media query. The CLI writes an `@media` nested in an `@utility` as a
    // selector and flattens its rules out of it, so they live here, unlayered,
    // where they also win over the utility's rest state.
    "@media (hover: hover)": {
      ':hover > .mark-reveal > [data-slot="four-dot-dot"]': {
        opacity: "1",
        transform: "none",
      },
      ...Object.fromEntries(
        ENTRANCE_OFFSETS.map((_, i) => [
          `:hover > .mark-reveal > [data-slot="four-dot-dot"]:nth-child(${i + 1})`,
          {
            "transition-delay": `calc(var(--motion-micro) * (var(--motion-entrance-start) + ${i} * var(--motion-entrance-stagger)))`,
          },
        ]),
      ),
    },
    // 029 decision 2: data-scheme makes any element a scope; the nearest
    // scope wins, since color-scheme inherits.
    ...schemeRules(),
    ...inkRules(tokens),
    // 007 decision 8 and 029 decision 3: the ink surface, a dark scope of its
    // own, so `class="surface-ink"` alone is enough. A plain rule, not an
    // `@utility`: a utility is layered and loses to the unlayered `.dark` on
    // `class="dark surface-ink"`, which keeps working while the alias does;
    // printed after the theme blocks, it wins over `.dark` by order. Its
    // ground is its parent scope's ink ground, and a light scope inside it
    // is light again. The code ground and the editor's ground go flush with
    // the surface; the active line is `muted`, one step above the ground.
    ".surface-ink": {
      "color-scheme": "dark",
      "--background": inkBackground(tokens),
      "--code-background": "var(--background)",
      "--code-active-line": "var(--muted)",
      "background-color": "var(--background)",
      color: "var(--foreground)",
    },
    [LEGACY_SELECTORS.ink]: { "--background": inkBackground(tokens) },
    // 009 decision 7: the mode. `data-mode="expressive"` sets the mode's
    // values for its subtree and `data-mode="productive"` resets them, so a
    // productive island inside a stage stays productive: a variable inherits
    // from its nearest ancestor. 011 decision 5 (H1): the action radius is the
    // case radius in both modes. 011 decision 3 and 029 decision 3: the
    // marks, as pairs on the mode element, so a dark scope inside a stage
    // shows the lifted four, at any depth. Printed after `.dark`, so the
    // mode wins on an element that carries both.
    '[data-mode="productive"]': {
      "--radius-action": "var(--radius)",
      ...markPairs(tokens, "productive"),
    },
    '[data-mode="expressive"]': {
      "--radius-action": "var(--radius)",
      ...markPairs(tokens, "expressive"),
    },
    [LEGACY_SELECTORS.expressive]: markPairs(tokens, "expressive"),
    [LEGACY_SELECTORS.productive]: markPairs(tokens, "productive"),
    // 031 decision 2: high contrast, after the data-scheme rules and the ink
    // and mode rules, which it does not touch.
    ...contrastBlock(tokens),
    ...fallback(tokens),
    // 031a decision 1b: a well, on the ground below the page, in any mode.
    // Items paint `sunken` only through it (the literal lint's L28).
    "@utility surface-sunken": surfaceSunken(),
    // 009 decision 7: the action radius. The fallback keeps 8 px corners in
    // an app that re-installs button but declines the theme update.
    "@utility rounded-action": {
      "border-radius": "var(--radius-action, var(--radius))",
    },
    // 009 decision 6: an action that gives under the finger. Under reduced
    // motion `--press-scale` is 1.
    "@utility action-press": {
      transition: "transform var(--motion-press) var(--ease-standard)",
      "&:active": { transform: "scale(var(--press-scale))" },
    },
    // 009 decision 5: the display steps, `type-*`, since `cn` reads a
    // `text-<word>` as a colour and would drop the step. Each reads the
    // display slot and its step's fluid size; the weight lives here.
    ...Object.fromEntries(
      Object.entries(steps).map(([step, value]) => [
        `@utility type-${step}`,
        {
          "font-family": "var(--font-face-display)",
          "font-size": `var(--type-${step}-size)`,
          "line-height": `var(--type-${step}-leading)`,
          "letter-spacing": `var(--type-${step}-tracking)`,
          "font-weight": String(value.weight),
          ...(value.tabular ? { "font-variant-numeric": "tabular-nums" } : {}),
        },
      ]),
    ),
    // 011 decision 6: the four colour fields. Each paints its fill and sets
    // the roles its text, links and ring read to its legend, the only colour
    // measured on it. A field never shares an element with `.dark`: the
    // unlayered `.dark` would win over this layered utility.
    ...Object.fromEntries(
      FIELDS.map((name) => [
        `@utility ${name}`,
        {
          "background-color": `var(--${name})`,
          color: `var(--${name}-foreground)`,
          ...Object.fromEntries(
            FIELD_ROLES.map((role) => [
              `--${role}`,
              `var(--${name}-foreground)`,
            ]),
          ),
          // 031b decision 8: the field's own line, its legend at 24%
          // composited over its fill, so nothing behind shows through; a
          // groove or a sidebar's edge on the field draws the same line.
          ...Object.fromEntries(
            ["border", "groove-line", "sidebar-border"].map((role) => [
              `--${role}`,
              `color-mix(in srgb, var(--${name}-foreground) 24%, var(--${name}))`,
            ]),
          ),
          // A primary fill on the field (a badge, a meter) inverts to the one
          // pair measured on it: the legend as fill, the field as its text.
          "--primary-foreground": `var(--${name})`,
        },
      ]),
    ),
    // 011 decision 6: an opaque surface inside a field takes the theme's own
    // roles back. The item that paints the ground carries it.
    "@utility surface-plain": surfacePlain(),
    // 011 decision 8 (I9): liquid glass, expressive only. A frosted tint, a
    // lit edge, the case radius, and the theme's own roles (surface-plain's)
    // with the text colour set from them. The specular rim is the ::after,
    // masked to the border ring so light never falls on the text; it shows
    // only while `pointerLight` sets --glass-lit.
    "@utility glass": {
      position: "relative",
      isolation: "isolate",
      "background-color": "var(--glass-tint)",
      "-webkit-backdrop-filter": "blur(var(--glass-blur))",
      "backdrop-filter": "blur(var(--glass-blur))",
      border: "var(--line-width) solid var(--glass-edge)",
      "border-radius": "var(--radius)",
      "box-shadow": "inset 0 1px 0 var(--glass-rim), var(--glass-shadow)",
      ...surfacePlain(),
      color: "var(--foreground)",
      "&::after": {
        content: '""',
        position: "absolute",
        inset: "calc(-1 * var(--line-width))",
        padding: "var(--line-width)",
        "border-radius": "inherit",
        "pointer-events": "none",
        background:
          "radial-gradient(160px circle at var(--glass-x, 50%) var(--glass-y, 0%), var(--glass-light), transparent 70%)",
        // The prefixed pair first: Firefox reads -webkit-mask as mask, so the
        // standard declaration must come last.
        "-webkit-mask":
          "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
        "-webkit-mask-composite": "xor",
        mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
        opacity: "var(--glass-lit, 0)",
        transition: "opacity var(--motion-reveal) var(--ease-standard)",
      },
    },
    // 011 decision 8: the glass turns opaque where blur is unsupported, under
    // reduced transparency and under forced colours. Plain rules printed
    // after the utility, so they win over it.
    "@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))":
      { ".glass": glassOpaque() },
    "@media (prefers-reduced-transparency: reduce)": {
      ".glass": glassOpaque(),
    },
    "@media (forced-colors: active)": {
      ".glass": { ...glassOpaque(), "border-color": "CanvasText" },
    },
    // 031 decision 9: solid under high contrast; its colours are the block's.
    ...contrastGlassRule(),
    // 012 decision 5: a flat card answers a run with an edge drawn inside it,
    // in the primary, against its own ground; no shadow at rest. A utility,
    // since L3 bans ring-* classes.
    "@utility busy-edge": {
      transition: "box-shadow var(--motion-busy) var(--ease-standard)",
      "&[data-busy]": {
        "box-shadow": "inset 0 0 0 calc(2 * var(--line-width)) var(--primary)",
      },
    },
    // 002 decision 3: the keyframes behind animate-enter and animate-exit.
    "@keyframes kuiper-enter": { from: { opacity: "0" } },
    "@keyframes kuiper-exit": { to: { opacity: "0" } },
    // 006 decision 4: a dot's start, small at its orbit offset. No `to`: the
    // end state is the composed mark. 011 decision 10 splits the opacity
    // into its own keyframes, so the dock alone takes the spring.
    "@keyframes kuiper-mark-dock": {
      from: {
        transform:
          "translate(calc(var(--mark-orbit) * var(--_ox)), calc(var(--mark-orbit) * var(--_oy))) scale(0.4)",
      },
    },
    "@keyframes kuiper-mark-fade": { from: { opacity: "0" } },
    "@layer base": {
      // 029 decision 2: the scope rule. In the base layer and inside
      // `:where()`, so a utility on the same element wins, and on <html>
      // the unlayered :root and .dark win over its restorations.
      ...scopeRule(SCOPES),
      body: { "@apply bg-background text-foreground": {} },
      "h1, h2, h3, h4, h5, h6": { "@apply font-heading": {} },
      ":focus-visible": {
        outline: "var(--focus-width) solid var(--ring)",
        "outline-offset": "var(--focus-offset)",
      },
      // Code shows the characters that were typed (004). JetBrains Mono's
      // contextual ligatures drew `!=` as one glyph, which copy does not
      // return. The same rule sits on the editor's scroller.
      [monoSelector(tokens)]: { "font-variant-ligatures": "none" },
      // 014 decision 15: inline code, a code element outside a pre and a
      // heading, is a chip on the code ground edged by the hairline, as a
      // block is: the case radius, one atom of side padding and none above
      // or below, so the line height holds. Inside a link it takes the link
      // colour. In the base layer, a class an item sets on its code wins.
      "code:not(pre code, :is(h1, h2, h3, h4, h5, h6) code)": {
        "@apply rounded border border-border bg-code-background px-1 text-code-text box-decoration-clone":
          {},
      },
      "a code:not(pre code, :is(h1, h2, h3, h4, h5, h6) code)": {
        "@apply text-code-link": {},
      },
      // 009 decision 6: a sticky bar that marks itself never hides focus
      // (WCAG 2.4.11). 019 decision 5: a default, in the base layer at no
      // specificity, so an app's own scroll-padding-top wins in any layer or
      // as a utility.
      ":where(html:has([data-sticky-bar]))": {
        "scroll-padding-top": "var(--size-bar)",
      },
    },
    // 004 decision 5: the native meter on the muted track with a primary fill.
    // Pseudo-elements cannot be classes, and an item may hold no <style>. No
    // radius: the meter has square ends (004 decision 14). All three WebKit
    // value states take primary so an app that sets low/high/optimum gets no
    // browser green or yellow.
    "@layer components": {
      '[data-slot="meter"]': {
        appearance: "none",
        background: "var(--muted)",
      },
      '[data-slot="meter"]::-webkit-meter-bar': {
        background: "var(--muted)",
      },
      '[data-slot="meter"]::-webkit-meter-optimum-value': {
        background: "var(--primary)",
      },
      '[data-slot="meter"]::-webkit-meter-suboptimum-value': {
        background: "var(--primary)",
      },
      '[data-slot="meter"]::-webkit-meter-even-less-good-value': {
        background: "var(--primary)",
      },
      '[data-slot="meter"]::-moz-meter-bar': {
        background: "var(--primary)",
      },
    },
  };
}

/** 011 decision 8: the glass's opaque fallback. */
function glassOpaque(): Record<string, string> {
  return {
    "background-color": "var(--glass-fallback)",
    "-webkit-backdrop-filter": "none",
    "backdrop-filter": "none",
  };
}

/** A font item's `font` object (001 decision 17). */
export function fontObject(family: Family): FontObject {
  const font: FontObject = {
    family: family.family,
    provider: "google",
    import: family.import,
    variable: family.variable,
    subsets: ["latin"],
    dependency: family.package,
  };
  if (family.selector) {
    const { dependency, ...rest } = font;
    return { ...rest, selector: family.selector, dependency };
  }
  return font;
}

/** The selector the mono family applies to: the code surfaces. */
function monoSelector(tokens: Tokens): string {
  const mono = Object.values(tokens.type.families).find(
    (family) => family.variable === "--font-mono",
  );
  return mono?.selector ?? "code, kbd, samp, pre";
}

/**
 * The `@layer base` rules the CLI writes for the font items (§4 of
 * `context/research/2026-10-27-the-foundation-run-kit-3-fonts-and-the-theme-item.md`).
 */
function fontBaseRules(tokens: Tokens): CssTree {
  const groups = new Map<string, string[]>();
  for (const family of Object.values(tokens.type.families)) {
    if (family.variable === "--font-heading") continue;
    const selector = family.selector ?? "html";
    groups.set(selector, [
      ...(groups.get(selector) ?? []),
      family.variable.replace(/^--/, ""),
    ]);
  }
  const out: CssTree = {};
  for (const [selector, classes] of groups)
    out[selector] = { [`@apply ${classes.join(" ")}`]: {} };
  return out;
}

function declarationsOf(vars: Vars): string[] {
  return Object.entries(vars).map(([name, value]) => `--${name}: ${value};`);
}

function printTree(tree: CssTree, indent: string): string[] {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === "string") {
      lines.push(`${indent}${key}: ${value};`);
    } else if (key.startsWith("@") && Object.keys(value).length === 0) {
      lines.push(`${indent}${key};`);
    } else {
      lines.push(
        `${indent}${key} {`,
        ...printTree(value, `${indent}  `),
        `${indent}}`,
      );
    }
  }
  return lines;
}

/** `src/app.css`: the CSS an app holds after `add kuiper-theme`, unformatted. */
export function appCss(tokens: Tokens): string {
  const vars = themeCssVars(tokens);
  const css = themeCss(tokens);
  const families = Object.values(tokens.type.families);
  const fontTheme: Vars = {};
  for (const family of families)
    fontTheme[family.variable.replace(/^--/, "")] = family.family;
  // Every colour's utility is in `vars.theme`, which the item carries (029
  // decision 7), so an app gets them from `add` and this file writes none
  // of its own.

  const { ":root": rootRules, ".dark": darkRules, ...rest } = css;
  // A font rule on a selector the theme already styles joins that rule.
  const base: CssTree = { ...(rest["@layer base"] as CssTree) };
  for (const [selector, rule] of Object.entries(fontBaseRules(tokens))) {
    const existing = base[selector];
    base[selector] = {
      ...(typeof existing === "object" ? existing : {}),
      ...(rule as CssTree),
    };
  }
  // The CLI places an item's @keyframes inside the app's @theme inline
  // (https://github.com/huntabyte/shadcn-svelte/blob/shadcn-svelte%401.7.1/packages/cli/src/utils/updaters/update-css.ts),
  // so the preview's CSS does too.
  const keyframes: CssTree = {};
  const others: CssTree = {};
  for (const [key, value] of Object.entries({ ...rest, "@layer base": base })) {
    if (key.startsWith("@keyframes ")) keyframes[key] = value;
    else others[key] = value;
  }

  const lines = [
    "/* Generated by scripts/build-tokens.ts from tokens/kuiper.tokens.json. Do not edit. */",
    '@import "tailwindcss";',
    ...families.map((f) => `@import "${f.package}";`),
    '@import "shadcn-svelte/tailwind.css";',
    "",
    "@custom-variant dark (&:is(.dark *));",
    "",
    ":root {",
    ...declarationsOf(vars.light),
    ...printTree(rootRules as CssTree, ""),
    "}",
    "",
    ".dark {",
    ...declarationsOf(vars.dark),
    ...printTree(darkRules as CssTree, ""),
    "}",
    "",
    "@theme inline {",
    ...declarationsOf(vars.theme),
    ...declarationsOf(fontTheme),
    ...printTree(keyframes, ""),
    "}",
    ...Object.entries(others).flatMap(([key, value]) => [
      "",
      ...printTree({ [key]: value }, ""),
    ]),
  ];
  return `${lines.join("\n")}\n`;
}

type RegistryItem = {
  name: string;
  cssVars?: unknown;
  css?: unknown;
  font?: unknown;
  [key: string]: unknown;
};

/** `registry.json` with its token-owned fields replaced, everything else as written. */
export function registryWithTokens(
  tokens: Tokens,
  registryText: string,
): string {
  const registry = JSON.parse(registryText) as { items: RegistryItem[] };
  const byName = new Map(registry.items.map((item) => [item.name, item]));
  const theme = byName.get("kuiper-theme");
  if (!theme) throw new Error("registry.json: no kuiper-theme item");
  theme.cssVars = themeCssVars(tokens);
  theme.css = themeCss(tokens);
  for (const family of Object.values(tokens.type.families)) {
    const item = byName.get(family.item);
    if (!item) throw new Error(`registry.json: no ${family.item} item`);
    item.font = fontObject(family);
  }
  return JSON.stringify(registry, null, 2);
}

async function format(text: string, file: string): Promise<string> {
  const config = (await prettier.resolveConfig(file)) ?? {};
  return prettier.format(text, { ...config, filepath: file });
}

/** 029 decision 14: the layer `kuiper.css`'s scope rule sits in, declared first. */
export const SCOPE_LAYER = "kuiper.scope";

/**
 * 021 decision 11, amended by 029 decision 14: `kuiper.css`, the tokens as
 * plain custom properties for any stack, and the scheme switch. Seven
 * blocks: the layer statement; `:root`, with the theme's own `:root` less
 * the ink ground, then the token-made values the theme keeps in `@theme
 * inline`; `.dark`, the alias; the two data-scheme rules; the scope rule in
 * its layer; the fallback, less the ink surface and the mode; and the
 * reduced-motion durations. No utility or Tailwind variable: those stay in
 * the theme item.
 */
export function kuiperCss(
  tokens: Tokens,
  version: string,
  source: string,
): string {
  const vars = themeCssVars(tokens);
  const css = themeCss(tokens);
  const {
    "color-scheme": lightScheme,
    "--ink-ground": _ink,
    ...rootRules
  } = css[":root"] as CssTree;
  const { "color-scheme": darkScheme, ...darkRules } = css[".dark"] as CssTree;
  const scope = scopeRule(SCOPES.filter((s) => s !== ".surface-ink"));
  const reduced = (css["@media (prefers-reduced-motion: reduce)"] as CssTree)[
    "html:root"
  ] as CssTree;
  // The token-made values of `@theme inline`; its radius steps, colours,
  // animations and transition default are Tailwind's.
  const made: Vars = {};
  for (const [name, value] of Object.entries(vars.theme))
    if (
      /^(spacing$|text-|tracking-|font-weight-|leading-|ease-entrance$|shadow-elevation$)/.test(
        name,
      )
    )
      made[name] = value;
  const families = Object.values(tokens.type.families);
  for (const family of families)
    made[family.variable.replace(/^--/, "")] = family.family;
  const packages = families.map((f) => f.package).join(", ");
  const lines = [
    "/*",
    ` * Kuiper Design System ${version}: the tokens as plain CSS custom properties,`,
    " * for any stack. Copy this file into your app; never link to it at run time.",
    ` * Generated by scripts/build-tokens.ts from tokens/${RESOLVER_FILE}. Do not edit.`,
    ` * Source: ${source}`,
    " * With Tailwind and the shadcn-svelte CLI, add the kuiper-theme item instead:",
    " * it holds these values and the theme's rules.",
    ' * Each colour holds both schemes in one light-dark(). data-scheme="light" or',
    ' * "dark" on <html> or on any element sets the scheme of its subtree; the',
    " * dark class is an alias of the dark one until 0.15.0. With neither, the",
    " * page follows the reader's system.",
    ' * Under prefers-contrast: more, or data-contrast="more" on <html>, every',
    " * colour takes its high-contrast pair.",
    " * Import this file before any stylesheet that declares layers, such as",
    ` * Tailwind's, or put @layer ${SCOPE_LAYER}; at the top of your first stylesheet.`,
    " * Imported after them, its scope rule wins over their utilities.",
    " * A build that lowers light-dark(), such as Vite 8's default CSS minifier,",
    " * removes the schemes' scoping: exclude that lowering (for Lightning CSS,",
    " * Features.LightDark).",
    ` * It loads no font: the theme item loads ${packages}.`,
    " * --sunken is the ground below the page, for a well. The theme item paints",
    " * it through its surface-sunken utility; without it, give a well these",
    " * declarations, in this order:",
    " *   .well {",
    ...Object.entries(surfaceSunken()).map(([p, v]) => ` *     ${p}: ${v};`),
    " *   }",
    " * In a well, set text in foreground, muted-foreground or primary. Set",
    " * status messages, controls, badges and charts on a card inside it that",
    " * restores the --surface-* copies, as the theme's surface-plain does.",
    " */",
    `@layer ${SCOPE_LAYER};`,
    "",
    ":root {",
    ...declarationsOf(vars.light),
    ...printTree(rootRules, ""),
    ...declarationsOf(made),
    `color-scheme: ${lightScheme};`,
    "}",
    "",
    // 029 decision 14: the alias restates the pairs; each derived value, the
    // elevation included, holds them already, so nothing else is repeated.
    ".dark {",
    ...declarationsOf(vars.dark),
    ...printTree(darkRules, ""),
    `color-scheme: ${darkScheme};`,
    "}",
    "",
    ...printTree(schemeRules(), ""),
    "",
    // 031 decision 14: the high-contrast block, values under a selector.
    ...printTree(contrastBlock(tokens), ""),
    "",
    ...printTree({ [`@layer ${SCOPE_LAYER}`]: scope }, ""),
    "",
    ...printTree(fallback(tokens, false), ""),
    "",
    "@media (prefers-reduced-motion: reduce) {",
    ...printTree({ "html:root": reduced }, ""),
    "}",
  ];
  return `${lines.join("\n")}\n`;
}

/** JSON with `$`-properties first and each object of no groups on one line, for prettier to fold or break. */
function tokenJson(value: unknown, indent = ""): string {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return JSON.stringify(value);
  const node = value as Record<string, unknown>;
  const keys = Object.keys(node);
  const ordered = [
    ...keys.filter((k) => k.startsWith("$")),
    ...keys.filter((k) => !k.startsWith("$")),
  ];
  const nested = (v: unknown) =>
    typeof v === "object" && v !== null && !Array.isArray(v);
  const deep = Object.values(node).some(
    (v) => nested(v) && Object.values(v as object).some(nested),
  );
  const holdsToken = Object.values(node).some(
    (v) => nested(v) && "$value" in (v as object),
  );
  if (!deep && !holdsToken && !("$value" in node)) return JSON.stringify(node);
  const inner = `${indent}  `;
  const members = ordered.map(
    (k) => `${inner}${JSON.stringify(k)}: ${tokenJson(node[k], inner)}`,
  );
  return `{\n${members.join(",\n")}\n${indent}}`;
}

/** 021 decision 13: the published token files, by name, each as its bytes. */
async function publishedFiles(
  root: string,
  tokens: Tokens,
  files: TokenFiles,
  version: string,
  source: string,
): Promise<Record<string, string>> {
  const dir = path.join(root, PUBLISHED_DIR);
  const out: Record<string, string> = {};
  out["kuiper.css"] = await format(
    kuiperCss(tokens, version, source),
    path.join(dir, "kuiper.css"),
  );
  // The DTCG source and the record, byte for byte.
  for (const file of [
    RESOLVER_FILE,
    ...Object.keys(files).filter((f) => f.endsWith(".tokens.json")),
    REMOVED_FILE,
  ])
    out[file] = readFileSync(path.join(root, TOKENS_DIR, file), "utf8");
  // Each scheme alone, for a tool that cannot read a resolver; 031 decision
  // 13: each at high contrast too.
  for (const theme of CONTEXTS) {
    const file = `kuiper.flat-${theme}.tokens.json`;
    out[file] = await format(
      `${tokenJson(flattenScheme(files, theme))}\n`,
      path.join(dir, file),
    );
  }
  return Object.fromEntries(
    Object.keys(out)
      .sort()
      .map((k) => [k, out[k]]),
  );
}

/** Every output, formatted by prettier, without writing anything. */
export async function generateTokenOutputs(
  root: string = process.cwd(),
): Promise<{
  registryJson: string;
  appCss: string;
  published: Record<string, string>;
}> {
  const files = readTokenFiles(root);
  const tokens = lowerTokens(files);
  const registryFile = path.join(root, REGISTRY_PATH);
  const cssFile = path.join(root, APP_CSS_PATH);
  const registryText = readFileSync(registryFile, "utf8");
  const source = (JSON.parse(registryText) as { homepage?: string }).homepage;
  return {
    registryJson: await format(
      registryWithTokens(tokens, registryText),
      registryFile,
    ),
    appCss: await format(appCss(tokens), cssFile),
    published: await publishedFiles(
      root,
      tokens,
      files,
      versionOf(root),
      source ?? "",
    ),
  };
}

function versionOf(root: string): string {
  return JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"))
    .version as string;
}

function writeIfChanged(file: string, content: string): boolean {
  let current: string | undefined;
  try {
    current = readFileSync(file, "utf8");
  } catch {
    current = undefined;
  }
  if (current === content) return false;
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
  return true;
}

/** Writes every output, each only when its content changes. Returns the files written. */
export async function buildTokens(
  root: string = process.cwd(),
): Promise<{ changed: string[] }> {
  const outputs = await generateTokenOutputs(root);
  const changed: string[] = [];
  if (writeIfChanged(path.join(root, REGISTRY_PATH), outputs.registryJson))
    changed.push(REGISTRY_PATH);
  if (writeIfChanged(path.join(root, APP_CSS_PATH), outputs.appCss))
    changed.push(APP_CSS_PATH);
  for (const dir of publishedDirs(versionOf(root)))
    for (const [file, content] of Object.entries(outputs.published)) {
      const at = path.join(dir, file);
      if (writeIfChanged(path.join(root, at), content)) changed.push(at);
    }
  return { changed };
}

if (import.meta.main) {
  const { changed } = await buildTokens();
  console.log(
    changed.length
      ? `build:tokens wrote ${changed.join(", ")}`
      : "build:tokens: no changes",
  );
}
