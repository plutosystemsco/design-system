/**
 * The literal lint (001 decision 25). It flags, in a registry item's files, any
 * colour or size that does not come from a token:
 *   - a hex colour, or a colour function;
 *   - a Tailwind palette colour class (`bg-red-500`, `text-white`), with the
 *     palette read from the pinned `tailwindcss/theme.css`;
 *   - an arbitrary value or an arbitrary property holding a length or a
 *     colour (`p-[13px]`, `bg-[red]`, `[margin:13px]`), named colours included;
 *   - a `<style>` block, a `style` attribute, or style set another way
 *     (`{ style: … }` spread as props, `.style.` access, `setAttribute("style")`);
 *   - a literal duration or delay (`duration-300`); the token form is allowed;
 *   - a spacing utility off the ladder (001 decision 10);
 *   - a `font-<name>` or `leading-<name>` the token file does not hold.
 * 002 decision 21 adds fourteen class rules, L1 to L14: translucent tints,
 * `dark:`, rings, outlines, shadows, backdrops, sizes off the ladder, type
 * steps and tracking off the token scale, animations, `rounded-full` and
 * `focus-ring-none` outside their allowlists, `cn-` markers, and numeric
 * border widths. 002 adds four more, L15 to L18: a `focus-ring` allowlist,
 * offsets off the ladder, palette colours through the variable form, and
 * `scale`. 007 decision 3 adds L19, a text rule: a
 * `syntax-<hue>` name anywhere in an item file. The five syntax colours exist
 * for the code slots alone; Tailwind also emits `text-(--syntax-orange)` and
 * `text-(--color-syntax-orange)`, and a `.ts` theme string may write
 * `var(--syntax-navy)`, so a class rule would miss them. 004 decision 15 adds
 * L20 and L21: an injected stylesheet (`<svelte:element this="style">`), and a
 * CSS length or named colour inside a quoted string of a `.ts` or `.svelte.ts`
 * item file, such as a CodeMirror theme object.
 * 009 decision 9 adds L22, expressive volume: the utilities that make a
 * surface loud, and the attribute `data-mode="expressive"`, fail in any file
 * of an item whose `meta.modes` is not exactly ["expressive"]. Every other
 * rule binds every profile. A utility read as a class object's key
 * (`class={{ glass: lit }}`) counts, and so does the attribute in any form:
 * unquoted, braced, a spread object's key, a `setAttribute("data-mode", …)`
 * call, or any assignment to `dataset.mode`.
 * 011 decisions 6, 8 and 9 add seven names to L22's list: `type-poster`,
 * `field-1` to `field-4`, `surface-plain` and `glass`. 011 decision 10 adds
 * L23, a text rule: `ease-spring` in any file of an item other than
 * `four-dot` and `kuiper-theme`, since springs are for the mark's dots. 011
 * decision 8 adds L24, one counted allowance: `.style.setProperty("--glass-`
 * in `liquid-glass`'s `pointer-light.ts` passes the style rule; every other
 * `.style` still fails. Each allowance is reported, so it stays counted.
 * 012 decision 1 takes the stage and its light off L22's list; decision 5
 * adds `busy-edge`.
 * 028 decision 12 adds L25 and L26, read over whole class tokens (an
 * arbitrary variant's `=` kept): L25, a system colour (any keyword of CSS
 * Color 4's list, the deprecated ones included) fails unless the class sits
 * under `forced-colors:` and names one of `028` decision 2's six; L26, the
 * class that opts an element out of the forced palette fails unless it sits
 * under `forced-colors:` and a state variant (`028` decision 12, as amended:
 * option A's inverted state fill). A breakpoint, a pseudo-element or hover
 * is not a state.
 * 029 decision 9 empties L1's sanctioned tints, so every translucent tint
 * and every `dark:` fails, and decision 11 adds L27, one counted allowance:
 * `readToken`'s probe, its `cssText` set to the token it reads and
 * `forced-color-adjust: none`, in `read-token`'s `read-token.ts`; its
 * colour is a token.
 * 031a decisions 1a and 1b add L28. An item paints the public `sunken`
 * ground only through `surface-sunken`: any other form of it (`bg-sunken`
 * under any variant, a gradient stop, any other paint, the variable forms,
 * an arbitrary property, `var(--sunken)` in a `.ts` string, or anywhere in
 * a `.svelte` file: a style, a `style:` directive, a script) fails outside
 * the theme's own files. Inside an element that carries `surface-sunken`,
 * outside any card within it (an element carrying `surface-plain`, or a
 * `Card`), a class or a `var()` that paints a role of the contrast file's
 * `restricted` block fails, and so does the component of a restricted
 * item: one whose own files, or whose registry dependencies' files, paint
 * a restricted role.
 * 031b decision 15 adds the depth rules, L29 to L33 (the specification's D1
 * to D5): "transparency always signifies depth" (the owner). L29, a
 * translucent colour: a colour utility on a colour with an alpha modifier
 * other than `/0` and `/100` (a line height such as `text-sm/6` is not
 * one). L30, an opacity between 0 and 100, in any form, and the fading
 * utilities (`scroll-fade*`, Tailwind's `mask-*` gradients). L31, a
 * backdrop, and L33, a shadow other than `shadow-elevation`: L6 and L5, on
 * the site. L32, a layer's paint off its layer: `bg-scrim` only in a file
 * whose markup carries `data-layer="scrim"`, `shadow-elevation` only in one
 * that carries `data-layer="surface"`, and no other `data-layer` value. An
 * item file gets every rule; a site file (`src/lib/site`,
 * `src/routes/(site)`, `src/routes/(example)`) gets L29 to L33 only, read
 * from its markup's tags and its scripts, never its prose. In an item, L31
 * and L33 are L6 and L5. 031b decision 11 also takes `surface-plain` off
 * L22's list: it restores roles and paints nothing.
 * The CSS-variable form `-(--token)` is always allowed: its value is a token.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { isListed } from "../src/lib/site/items.ts";
import { readTokens } from "./tokens.ts";

export type Violation = {
  file: string;
  line: number;
  rule: string;
  text: string;
};

/** 009 decision 9: the modes an item supports, its lint profile. */
export type Mode = "productive" | "expressive";

export type Rules = {
  palettes: string[];
  spacingSteps: Set<string>;
  families: Set<string>;
  weights: Set<string>;
  leadings: Set<string>;
  /** The semantic colour names, for L1. */
  colours: Set<string>;
  /** The type scale's keys, for L8. */
  textSteps: Set<string>;
  /** The tracking names, for L9. */
  tracking: Set<string>;
  /** 031a decision 1a, L28: what may not sit in a well. */
  sunken: SunkenRules;
};

/**
 * 031a, L28: the roles the contrast file's `restricted` block names, in its
 * order; the items whose own files, or whose registry dependencies' files,
 * paint one of them; and each registry directory's items, so an import
 * names the item it brings.
 */
export type SunkenRules = {
  restrictedRoles: string[];
  restrictedItems: string[];
  dirs: Map<string, string[]>;
};

/** L11 and L13: the files, by name, in which one otherwise forbidden class is allowed. */
export const ALLOWLISTS = {
  "rounded-full": ["four-dot.svelte", "radio-group-item.svelte"],
  // 004 decision 8: the code block's root draws the ring for its `pre`.
  "focus-ring-none": [
    "input-group-input.svelte",
    "input-group-textarea.svelte",
    "code-block-content.svelte",
  ],
  // 002 decision 8: containers that draw the ring for a child.
  "focus-ring": ["input-group.svelte", "input-otp.svelte", "code-block.svelte"],
} as const;

/**
 * 009 decision 9, L22: the class tokens of expressive volume. `rounded-action`
 * is not one: it is the mode's variable, which any profile may use.
 */
const EXPRESSIVE_CLASSES = new Set([
  "type-display",
  "type-section",
  "type-proof",
  "action-press",
  // 011: the brand's expressive tools. 012 decision 1 removes the stage and
  // its light (`bloom`, `rim`, `energized`, `veil`, `surface-stage`): they
  // are no longer utilities.
  "type-poster",
  "field-1",
  "field-2",
  "field-3",
  "field-4",
  // 031b decision 11: `surface-plain` paints nothing, so a productive item
  // such as `card` may carry it.
  "glass",
  // 012 decision 5: the busy edge of a flat card.
  "busy-edge",
]);

/** 011 decision 10, L23: the spring, in any form. */
const SPRING = /ease-spring\b/g;
/** L23: the items whose files may name the spring: the mark's dots and the theme. */
const SPRING_ITEMS = new Set(["four-dot", "kuiper-theme"]);
/**
 * 011 decision 8, L24: the one style write, the pointer light's custom
 * properties on the glass. Matched where STYLE_PROPERTY matched `.style`.
 */
const GLASS_WRITE = /^\.style\.setProperty\(\s*["'`]--glass-/;
const GLASS_WRITE_FILE = "pointer-light.ts";
const GLASS_WRITE_ITEM = "liquid-glass";
/**
 * 029 decision 11, L27: the one style write `readToken` makes, its probe's
 * colour set to the token it reads. Matched where STYLE_PROPERTY matched
 * `.style`.
 */
const PROBE_WRITE =
  /^\.style\.cssText\s*=\s*`color: var\(--\$\{name\}\); forced-color-adjust: none`;/;
const PROBE_WRITE_FILE = "read-token.ts";
const PROBE_WRITE_ITEM = "read-token";
/**
 * L22's attribute: a subtree set to expressive, in markup (quoted or not), a
 * Svelte expression or an object's key (`{ "data-mode": "expressive" }`); or
 * the mode set from script, whatever the value, since a variable can hold it.
 */
const EXPRESSIVE_ATTRIBUTE = new RegExp(
  [
    /data-mode["'`]?\]?\s*[=:]\s*(?:\{\s*)?["'`]?expressive\b/.source,
    /\bsetAttribute\(\s*["'`]data-mode["'`]/.source,
    /\bdataset(?:\.mode|\[\s*["'`]mode["'`]\s*\])\s*(?:\?\?|\|\||&&)?=(?!=)/
      .source,
  ].join("|"),
  "g",
);

/**
 * L1: the sanctioned state tints, and the one variant each may carry. None
 * since 029 decision 9: alert's tints are solid tokens.
 */
const SANCTIONED_TINTS: Record<string, string> = {};

/** L7: the size keywords allowed besides ladder steps, fractions and the token form. */
const SIZE_KEYWORDS = new Set([
  "auto",
  "full",
  "screen",
  "svh",
  "lvh",
  "dvh",
  "min",
  "max",
  "fit",
  "lh",
  "prose",
  "3xs",
  "2xs",
  "xs",
  "sm",
  "md",
  "lg",
  "xl",
  "2xl",
  "3xl",
  "4xl",
  "5xl",
  "6xl",
  "7xl",
]);

const COLOUR_UTILITIES = [
  "bg",
  "text",
  "border",
  "border-x",
  "border-y",
  "border-t",
  "border-r",
  "border-b",
  "border-l",
  "border-s",
  "border-e",
  "outline",
  "ring",
  "ring-offset",
  "divide",
  "fill",
  "stroke",
  "accent",
  "caret",
  "decoration",
  "shadow",
  "inset-shadow",
  "inset-ring",
  "text-shadow",
  "drop-shadow",
  "from",
  "via",
  "to",
  "placeholder",
];

const SPACING_UTILITIES = [
  "px",
  "py",
  "pt",
  "pr",
  "pb",
  "pl",
  "ps",
  "pe",
  "p",
  "mx",
  "my",
  "mt",
  "mr",
  "mb",
  "ml",
  "ms",
  "me",
  "m",
  "gap-x",
  "gap-y",
  "gap",
  "space-x",
  "space-y",
];

const HEX =
  /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g;
const COLOUR_FUNCTION =
  /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|device-cmyk)\(/g;
const STYLE_BLOCK = /<style[\s>]/g;
const STYLE_ATTRIBUTE = /(?:^|\s)style(?::[\w-]+)?\s*=/g;
/** `{ style: … }` as an object key, which a spread turns into the attribute. */
const STYLE_KEY = /[{,]\s*["']?style["']?\s*:/g;
/** A named colour in an SVG paint attribute, such as `fill="red"`. */
const PAINT_ATTRIBUTE =
  /\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*=\s*["']([a-zA-Z]+)["']/g;
/** `el.style.margin = …`, `el.style.cssText`, `setAttribute("style", …)`. */
const STYLE_PROPERTY = /\.style\b|setAttribute\(\s*["'`]style["'`]/g;
/**
 * 004 decision 15, L20: a `<style>` element written past the STYLE_BLOCK
 * pattern as `<svelte:element this="style">` or `this={"style"}`, the way
 * stock's `chart-style.svelte` injected a stylesheet.
 */
const INJECTED_STYLE =
  /<svelte:element\b[^>]*\bthis\s*=\s*(?:["']style["']|\{\s*["']style["']\s*\})/g;
/**
 * 004 decision 15, L21: inside a quoted string of a `.ts` item file, a number
 * followed by a length unit. `0`, `var(--…)`, `calc(…)` with unitless numbers
 * and keywords such as `solid` or `wavy` carry no unit and pass.
 */
const TS_LENGTH = /\d(?:px|rem|em|%|vh|vw|ch|pt)(?![a-zA-Z])/i;
/** A quoted string in a `.ts` file: double, single or a backtick with no `${`. */
const TS_STRING =
  /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\$]|\\.)*)`/g;

/**
 * The CSS Color 4 named colours. `transparent` and `currentcolor` are not
 * listed: they carry no colour of their own and stay allowed.
 */
const NAMED_COLOURS = new Set(
  (
    "aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue " +
    "blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk " +
    "crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki " +
    "darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen " +
    "darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue " +
    "dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite " +
    "gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki " +
    "lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan " +
    "lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen " +
    "lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen " +
    "magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen " +
    "mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream " +
    "mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid " +
    "palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum " +
    "powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown " +
    "seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen " +
    "steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen"
  ).split(" "),
);
/**
 * 007 decision 3, L19: a syntax colour, in any form. 014 decision 9 gives one
 * pattern for 0.13.0: `v0.11.0`'s five colours, `013`'s nine and `014`'s two
 * code grounds. A name absent from the token file is wrong in an item either
 * way; an item reaches the code ground through `--code-*` alone.
 */
export const SYNTAX_COLOUR =
  /syntax-(?:orange|amber|purple|teal|cyan|violet|blue|navy|green|yellow|plum|red|grey|ink|ground|active-line)\b/g;
const LENGTH =
  /\d(?:px|rem|em|ex|ch|vh|vw|vmin|vmax|svh|lvh|dvh|cm|mm|in|pt|pc|q|%)(?![a-z])/i;
const VAR_FORM = /^\(--[\w-]+\)$/;

/** True when an arbitrary value or property holds a length, a hex, a colour function or a named colour. */
function holdsLiteral(value: string): boolean {
  HEX.lastIndex = 0;
  COLOUR_FUNCTION.lastIndex = 0;
  if (LENGTH.test(value) || HEX.test(value) || COLOUR_FUNCTION.test(value))
    return true;
  return (value.toLowerCase().match(/[a-z]+/g) ?? []).some((word) =>
    NAMED_COLOURS.has(word),
  );
}

/** Reads the rules from the token file and the pinned Tailwind theme. */
export function loadRules(root: string = process.cwd()): Rules {
  const tokens = readTokens(root);
  const theme = readFileSync(
    path.join(root, "node_modules", "tailwindcss", "theme.css"),
    "utf8",
  );
  const palettes = new Set<string>();
  for (const match of theme.matchAll(/--color-([a-z]+)-\d+\s*:/g))
    palettes.add(match[1]);
  const steps = new Set<string>(["0"]);
  for (const px of tokens.spacing.ladder)
    steps.add(String(px / tokens.spacing.atom));
  return {
    palettes: [...palettes].sort(),
    spacingSteps: steps,
    families: new Set(Object.keys(tokens.type.families)),
    weights: new Set(Object.keys(tokens.type.weight)),
    leadings: new Set(Object.keys(tokens.type.leading)),
    colours: new Set(Object.keys(tokens.themes.light)),
    textSteps: new Set(Object.keys(tokens.type.scale)),
    tracking: new Set(Object.keys(tokens.type.tracking)),
    sunken: sunkenRules(
      root,
      tokens.contrast.restricted
        .filter((r) => r.pair[1] === "sunken")
        .map((r) => r.pair[0]),
    ),
  };
}

/**
 * 031a, L28: the utilities that paint with a colour, the prefix of a class
 * that names one. A border's sides are borders too.
 */
const PAINTS =
  "(?:bg|from|via|to|fill|stroke|border(?:-[xytrblse])?|text|ring|ring-offset|outline|shadow|inset-shadow|inset-ring|divide|decoration|accent|caret|placeholder)";
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A class that paints with one of `roles`, in any form: bare, `-(--x)`, `-[var(--x)]`, with an alpha. */
const paintsWith = (roles: string[]) => {
  const names = roles.map(escape).join("|");
  return new RegExp(
    `^${PAINTS}-(?:(?:${names})|\\(--(?:color-)?(?:${names})\\)|\\[(?:color:)?var\\(--(?:color-)?(?:${names})\\)\\])(?:/\\S*)?$`,
  );
};
/** L28: `sunken` as any paint. `surface-sunken` is not a paint class, so it passes. */
const SUNKEN_PAINT = paintsWith(["sunken"]);
/** L28: `var(--sunken)` in a quoted string of a `.ts` file. */
const SUNKEN_STRING =
  /(["'`])(?:(?!\1)[^\n])*?var\(\s*--(?:color-)?sunken\s*[,)](?:(?!\1)[^\n])*?\1/g;
/** L28: the items whose files may paint `sunken` bare: the theme's own. */
const SUNKEN_ITEMS = new Set(["kuiper-theme"]);
/** L28: a restricted role through `var()`, as a chart's config writes it. */
const varOf = (roles: string[]) =>
  new RegExp(
    `var\\(\\s*--(?:color-)?(?:${roles.map(escape).join("|")})\\s*[,)]`,
  );

/** True when a text holds a class or a `var()` that paints with a restricted role. */
function paintsRestricted(text: string, roles: string[]): boolean {
  if (!roles.length) return false;
  const cls = paintsWith(roles);
  for (const match of text.matchAll(WHOLE_TOKEN))
    if (cls.test(splitClass(match[0].replace(/:$/, "")).utility)) return true;
  return varOf(roles).test(text);
}

/**
 * 031a, L28: the restricted items, from the registry. An item is restricted
 * if its own files paint a restricted role, or if any item it depends on is
 * restricted. The theme's own files never make an item restricted. An
 * installed app has no registry: no item is restricted by name there, and
 * the class rule still holds.
 */
function sunkenRules(root: string, restrictedRoles: string[]): SunkenRules {
  const file = path.join(root, "registry.json");
  const dirs = new Map<string, string[]>();
  if (!existsSync(file)) return { restrictedRoles, restrictedItems: [], dirs };
  const registry = JSON.parse(readFileSync(file, "utf8")) as {
    items: {
      name: string;
      files?: { path: string }[];
      registryDependencies?: string[];
    }[];
  };
  const items = registry.items.filter(isListed);
  const own = new Map<string, boolean>();
  for (const item of items) {
    for (const { path: f } of item.files ?? []) {
      const dir = path.posix.dirname(f);
      for (const key of [dir, f.replace(/\.(svelte\.ts|svelte|ts|js)$/, "")])
        dirs.set(key, [...new Set([...(dirs.get(key) ?? []), item.name])]);
    }
    own.set(
      item.name,
      !SUNKEN_ITEMS.has(item.name) &&
        (item.files ?? []).some(({ path: f }) =>
          paintsRestricted(
            readFileSync(path.join(root, f), "utf8"),
            restrictedRoles,
          ),
        ),
    );
  }
  const deps = new Map(
    items.map((i) => [i.name, i.registryDependencies ?? []]),
  );
  const memo = new Map<string, boolean>();
  const restricted = (name: string, seen = new Set<string>()): boolean => {
    if (memo.has(name)) return memo.get(name)!;
    if (SUNKEN_ITEMS.has(name) || seen.has(name)) return false;
    seen.add(name);
    const out =
      own.get(name) === true ||
      (deps.get(name) ?? []).some((d) => restricted(d, seen));
    memo.set(name, out);
    return out;
  };
  return {
    restrictedRoles,
    restrictedItems: items.map((i) => i.name).filter((n) => restricted(n)),
    dirs,
  };
}

/** The registry directory or file an import specifier names, from `file`. */
function importTarget(specifier: string, file: string): string {
  let p = specifier.replace(/^[#$]lib\//, "src/lib/");
  if (p.startsWith(".")) p = path.posix.join(path.posix.dirname(file), p);
  return p
    .replace(/\/index(?:\.(?:js|ts))?$/, "")
    .replace(/\.(svelte\.ts|svelte|ts|js)$/, "");
}

/**
 * The names a file imports from registry items, each with the item it
 * comes from: a component's tag names.
 */
function itemImports(
  text: string,
  file: string,
  sunken: SunkenRules,
): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const IMPORT = /import\s+([^;]*?)\s+from\s+["']([^"']+)["']/g;
  for (const [, clause, specifier] of text.matchAll(IMPORT)) {
    const items = sunken.dirs.get(importTarget(specifier, file)) ?? [];
    if (!items.length) continue;
    const names = [
      ...(/\*\s+as\s+([\w$]+)/.exec(clause)?.slice(1) ?? []),
      ...(/^\s*([\w$]+)\s*(?:,|$)/.exec(clause)?.slice(1) ?? []),
      ...[...(/\{([^}]*)\}/.exec(clause)?.[1] ?? "").split(",")]
        .map((s) =>
          s
            .trim()
            .split(/\s+as\s+/)
            .at(-1)!,
        )
        .filter((s) => /^[\w$]+$/.test(s) && s !== "type"),
    ];
    for (const name of names) out.set(name, items);
  }
  return out;
}

/** A tag in a Svelte file's markup: its name, its span, and its attributes' text. */
type MarkupTag = {
  name: string;
  start: number;
  end: number;
  close: boolean;
  self: boolean;
  attrs: string;
};

/**
 * 031a, L28 (the change review, Low 4): the tags of a Svelte file's markup.
 * A tag ends at the first `>` outside quotes and outside `{…}`, so an
 * attribute's arrow function (`onclick={() => …}`) does not end it. The
 * contents of `<script>` and `<style>` are blanked first, so their code is
 * never read as markup.
 */
function markupTags(text: string): MarkupTag[] {
  const masked = text.replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/g, (m) =>
    " ".repeat(m.length),
  );
  const out: MarkupTag[] = [];
  const NAME = /<(\/?)([A-Za-z][\w.:-]*)/y;
  for (let i = masked.indexOf("<"); i >= 0; i = masked.indexOf("<", i + 1)) {
    NAME.lastIndex = i;
    const m = NAME.exec(masked);
    if (!m) continue;
    let j = i + m[0].length;
    let depth = 0;
    let quote = "";
    for (; j < masked.length; j++) {
      const c = masked[j];
      if (quote) {
        if (c === quote) quote = "";
      } else if (depth === 0 && (c === '"' || c === "'")) quote = c;
      else if (c === "{") depth++;
      else if (c === "}") depth = Math.max(0, depth - 1);
      else if (c === ">" && depth === 0) break;
    }
    const attrs = masked.slice(i + m[0].length, j);
    out.push({
      name: m[2]!,
      start: i,
      end: Math.min(j + 1, masked.length),
      close: m[1] === "/",
      self: attrs.trimEnd().endsWith("/"),
      attrs,
    });
    i = j;
  }
  return out;
}

/** The span from an opening tag to the end of its closing tag (its own span if it closes itself). */
function elementSpan(tags: MarkupTag[], at: number): [number, number] {
  const open = tags[at]!;
  if (open.self) return [open.start, open.end];
  let depth = 1;
  for (let k = at + 1; k < tags.length; k++) {
    const t = tags[k]!;
    if (t.name !== open.name || t.self) continue;
    depth += t.close ? -1 : 1;
    if (depth === 0) return [open.start, t.end];
  }
  return [open.start, Number.MAX_SAFE_INTEGER];
}

/** True when a tag's attributes carry the class token `name`. */
/** A tag's `class` attribute, quoted or braced; the empty string if it has none. */
const classOf = (attrs: string) =>
  /(?:^|\s)class\s*=\s*(?:"([^"]*)"|'([^']*)'|\{([^}]*)\})/
    .exec(attrs)
    ?.slice(1)
    .find((v) => v !== undefined) ?? "";
/** True when a tag's `class` carries the class token `name` (no variant). */
const carries = (attrs: string, name: string) =>
  new RegExp(`(?:^|[\\s"'\`])${escape(name)}(?=[\\s"'\`]|$)`).test(
    classOf(attrs),
  );
/**
 * The change review's re-check, R1: `surface-plain` restores the theme's
 * roles but paints no ground, so it makes a card only with an opaque
 * ground of its own beside it in the same `class`.
 */
const CARD_GROUNDS = ["bg-card", "bg-background", "bg-popover"];
const isCard = (attrs: string) =>
  carries(attrs, "surface-plain") &&
  CARD_GROUNDS.some((g) => carries(attrs, g));

/**
 * 031a decision 1a, L28 (the change review, Medium 2): the items whose
 * component ends a well's region, as a `surface-plain` element does. A
 * `Card` is drawn on `card`, where every restricted pair passes, and the
 * role's words send status messages, controls, badges and charts there.
 */
const WELL_STOPS = new Set(["card"]);

/**
 * 031a, L28: each well, an element carrying `surface-sunken`, as its span
 * less the spans of the cards inside it: an element whose `class` carries
 * `surface-plain` and an opaque card ground, or a `WELL_STOPS` item's
 * component. What sits on such a
 * card sits on the card, not on the well.
 */
function wells(
  tags: MarkupTag[],
  imported: Map<string, string[]>,
): { start: number; end: number; holes: [number, number][] }[] {
  const out: { start: number; end: number; holes: [number, number][] }[] = [];
  const isStop = (t: MarkupTag) =>
    isCard(t.attrs) ||
    (imported.get(t.name.split(".")[0]!) ?? []).some((i) => WELL_STOPS.has(i));
  tags.forEach((t, k) => {
    if (t.close || !carries(t.attrs, "surface-sunken")) return;
    const [start, end] = elementSpan(tags, k);
    const holes: [number, number][] = [];
    for (let n = k + 1; n < tags.length && tags[n]!.start < end; n++) {
      const inner = tags[n]!;
      if (inner.close || !isStop(inner)) continue;
      const hole = elementSpan(tags, n);
      holes.push(hole);
      while (n + 1 < tags.length && tags[n + 1]!.start < hole[1]) n++;
    }
    out.push({ start, end, holes });
  });
  return out;
}

/** L28: `var(--sunken)` anywhere in a `.svelte` file: a style, a directive, a script. */
const SUNKEN_VAR = /var\(\s*--(?:color-)?sunken\s*[,)]/g;

/**
 * 031a decision 1a, L28: `sunken` painted outside `surface-sunken`, and a
 * restricted class, a restricted role through `var()`, or a restricted
 * item's component inside a well, outside any card within it. Reported in
 * the order they stand in the file.
 */
function sunkenViolations(
  text: string,
  file: string,
  rules: Rules,
  items: readonly string[],
  add: (rule: string, index: number, match: string) => void,
): void {
  const hits: [rule: string, index: number, match: string][] = [];
  const theme = items.length > 0 && items.every((i) => SUNKEN_ITEMS.has(i));
  if (!theme) {
    const taken: [number, number][] = [];
    for (const match of text.matchAll(WHOLE_TOKEN)) {
      const { utility } = splitClass(match[0].replace(/:$/, ""));
      const index = match.index ?? 0;
      if (
        SUNKEN_PAINT.test(utility) ||
        /^\[[\w-]+:[^\]]*var\(--(?:color-)?sunken\b[^\]]*\]$/.test(utility)
      ) {
        hits.push([SUNKEN_OUTSIDE, index, match[0]]);
        taken.push([index, index + match[0].length]);
      }
    }
    if (/\.ts$/.test(file)) {
      SUNKEN_STRING.lastIndex = 0;
      for (const match of text.matchAll(SUNKEN_STRING))
        hits.push([SUNKEN_OUTSIDE, match.index ?? 0, match[0]]);
    } else
      for (const match of text.matchAll(SUNKEN_VAR)) {
        const index = match.index ?? 0;
        if (!taken.some(([a, b]) => index >= a && index < b))
          hits.push([SUNKEN_OUTSIDE, index, match[0].replace(/[,\s]+$/, ")")]);
      }
  }
  const { restrictedRoles } = rules.sunken;
  if (restrictedRoles.length && text.includes("surface-sunken")) {
    const cls = paintsWith(restrictedRoles);
    const restrictedVar = new RegExp(varOf(restrictedRoles).source, "g");
    const restricted = new Set(rules.sunken.restrictedItems);
    const imported = itemImports(text, file, rules.sunken);
    const tags = markupTags(text);
    for (const { start, end, holes } of wells(tags, imported)) {
      const inWell = (index: number) =>
        index >= start &&
        index < end &&
        !holes.some(([a, b]) => index >= a && index < b);
      const region = text.slice(start, Math.min(end, text.length));
      for (const match of region.matchAll(WHOLE_TOKEN)) {
        const index = start + (match.index ?? 0);
        if (
          inWell(index) &&
          cls.test(splitClass(match[0].replace(/:$/, "")).utility)
        )
          hits.push([SUNKEN_INSIDE, index, match[0]]);
      }
      for (const match of region.matchAll(restrictedVar)) {
        const index = start + (match.index ?? 0);
        if (inWell(index)) hits.push([SUNKEN_INSIDE, index, match[0]]);
      }
      for (const t of tags) {
        if (t.close || !inWell(t.start)) continue;
        const [base, ...rest] = t.name.split(".");
        const item = (imported.get(base!) ?? []).find((i) => restricted.has(i));
        if (item)
          hits.push([
            SUNKEN_INSIDE,
            t.start,
            `<${[base, ...rest].join(".")}> (${item})`,
          ]);
      }
    }
  }
  hits.sort((a, b) => a[1] - b[1]);
  for (const [rule, index, match] of hits) add(rule, index, match);
}
const SUNKEN_OUTSIDE = "L28 sunken outside surface-sunken";
const SUNKEN_INSIDE = "L28 restricted in a well";

/** The files registry items carry, from `registry.json`. */
export function itemFiles(root: string = process.cwd()): string[] {
  const registry = JSON.parse(
    readFileSync(path.join(root, "registry.json"), "utf8"),
  );
  return registry.items
    .filter(isListed)
    .flatMap((item: { files?: { path: string }[] }) =>
      (item.files ?? []).map((f) => f.path),
    );
}

/** 011 decision 10: the items that list each file, for L23 and L24. */
export function itemOwners(
  root: string = process.cwd(),
): Map<string, readonly string[]> {
  const file = path.join(root, "registry.json");
  if (!existsSync(file)) return new Map();
  const registry = JSON.parse(readFileSync(file, "utf8")) as {
    items: { name: string; files?: { path: string }[] }[];
  };
  const owners = new Map<string, string[]>();
  for (const item of registry.items.filter(isListed))
    for (const { path: f } of item.files ?? [])
      owners.set(f, [...(owners.get(f) ?? []), item.name]);
  return owners;
}

/**
 * 009 decision 9: each item file's lint profile, from its item's
 * `meta.modes`. A file two items list takes the strictest: it is
 * expressive-only only if every item that lists it is.
 */
export function itemProfiles(
  root: string = process.cwd(),
): Map<string, readonly Mode[]> {
  const file = path.join(root, "registry.json");
  // An installed app has no registry: each of its files takes the
  // productive profile, the strictest.
  if (!existsSync(file)) return new Map();
  const registry = JSON.parse(readFileSync(file, "utf8")) as {
    items: { files?: { path: string }[]; meta?: { modes?: Mode[] } }[];
  };
  const profiles = new Map<string, readonly Mode[]>();
  for (const item of registry.items.filter(isListed)) {
    const modes = item.meta?.modes ?? ["productive"];
    for (const { path: file } of item.files ?? []) {
      const known = profiles.get(file);
      profiles.set(
        file,
        known && expressiveOnly(known) && !expressiveOnly(modes)
          ? modes
          : (known ?? modes),
      );
    }
  }
  return profiles;
}

/** True when a profile is exactly ["expressive"], the one that L22 does not bind. */
function expressiveOnly(modes: readonly Mode[]): boolean {
  return modes.length === 1 && modes[0] === "expressive";
}

/**
 * Splits a class token into its variant prefixes (`hover:`, `dark:`, `md:`)
 * and its utility, without the important and negative marks. A bracket that
 * closes with none open (the token began inside an arbitrary variant that the
 * tokeniser split at `=`) resets the depth, so the utility is still found.
 */
export function splitClass(token: string): {
  variants: string[];
  utility: string;
} {
  let depth = 0;
  const colons: number[] = [];
  for (let i = 0; i < token.length; i++) {
    const ch = token[i];
    if (ch === "[" || ch === "(") depth++;
    else if (ch === "]" || ch === ")") depth = Math.max(0, depth - 1);
    else if (ch === ":" && depth === 0) colons.push(i);
  }
  const variants: string[] = [];
  let start = 0;
  for (const colon of colons) {
    variants.push(token.slice(start, colon));
    start = colon + 1;
  }
  const utility = token
    .slice(start)
    .replace(/^!/, "")
    .replace(/!$/, "")
    .replace(/^-/, "");
  return { variants, utility };
}

/** 002's class rules, L1 to L18. */
function classRule002(
  variants: string[],
  utility: string,
  file: string,
  rules: Rules,
): string | undefined {
  const base = path.basename(file);

  // L1, translucent tint: a colour utility on a token colour with an opacity modifier.
  const tint = new RegExp(
    `^(?:${COLOUR_UTILITIES.join("|")})-([a-z][a-z0-9-]*)/(.+)$`,
  ).exec(utility);
  if (tint && rules.colours.has(tint[1]) && !/^(?:0|100)$/.test(tint[2])) {
    const allowed = SANCTIONED_TINTS[utility];
    if (allowed === undefined || variants.join(":") !== allowed)
      return "translucent tint";
    return undefined;
  }

  // L2, a dark: variant (029 decision 9: none sanctioned).
  if (variants.includes("dark")) return "dark variant";

  // L3, ring.
  if (/^(?:ring|inset-ring)(?:-|$)/.test(utility)) return "ring";

  // L4, outline.
  if (/^outline(?:-|$)/.test(utility)) return "outline";

  // L5, shadow: only shadow-elevation.
  if (
    /^(?:shadow|inset-shadow|drop-shadow|text-shadow)(?:-|$)/.test(utility) &&
    utility !== "shadow-elevation"
  )
    return "shadow";

  // L6, backdrop.
  if (/^backdrop-/.test(utility)) return "backdrop";

  // L7, size off the ladder.
  const size = /^(?:min-h|min-w|max-h|max-w|size|h|w)-(.+)$/.exec(utility);
  if (size) {
    const value = size[1];
    const allowed =
      rules.spacingSteps.has(value) ||
      SIZE_KEYWORDS.has(value) ||
      /^\d+\/\d+$/.test(value) ||
      VAR_FORM.test(value) ||
      value.startsWith("[");
    if (!allowed) return "size off the ladder";
  }

  // L8, type step.
  const text = /^text-(xs|sm|base|lg|xl|\d+xl)$/.exec(utility);
  if (text && !rules.textSteps.has(text[1])) return "type step";

  // L9, tracking.
  const tracking = /^tracking-(.+)$/.exec(utility);
  if (
    tracking &&
    !rules.tracking.has(tracking[1]) &&
    !VAR_FORM.test(tracking[1])
  )
    return "tracking";

  // L10, animation. 002 decision 9's motion list (R14): animate-enter,
  // animate-exit, the spinner's animate-spin, and (006 decision 4) the mark's
  // `mark-entrance`, a @utility of its own name that this rule does not see:
  // four delays and four offsets fit no single animate-* utility. 008 decision
  // 5 adds `mark-reveal`, the hover reveal, a @utility for the same reason.
  const animate = /^animate-(.+)$/.exec(utility);
  if (animate && !["enter", "exit", "spin"].includes(animate[1]))
    return "animation";
  if (/^(?:fade|zoom|slide|spin)-(?:in|out)(?:-|$)/.test(utility))
    return "animation";

  // L11, rounded-full outside its allowlist.
  if (
    /^rounded(?:-[trblsexy]{1,2})?-full$/.test(utility) &&
    !(ALLOWLISTS["rounded-full"] as readonly string[]).includes(base)
  )
    return "rounded-full";

  // L12, a maia cn- marker.
  if (/^cn-/.test(utility)) return "cn- marker";

  // L13, focus-ring-none outside its allowlist.
  if (
    utility === "focus-ring-none" &&
    !(ALLOWLISTS["focus-ring-none"] as readonly string[]).includes(base)
  )
    return "focus-ring-none";

  // L14, a numeric border width.
  const border = /^border(?:-[xytrblse])?-(\d+)$/.exec(utility);
  if (border && border[1] !== "0") return "border width";

  // L15, focus-ring outside its allowlist.
  if (
    utility === "focus-ring" &&
    !(ALLOWLISTS["focus-ring"] as readonly string[]).includes(base)
  )
    return "focus-ring";

  // L16, a position or translate offset off the ladder (px, the hairline, is allowed).
  const offset =
    /^(?:inset-x|inset-y|inset|top|right|bottom|left|start|end|translate-x|translate-y)-(.+)$/.exec(
      utility,
    );
  // Only a number can be off the ladder; a word such as "left" in prose is not a value.
  if (
    offset &&
    /^[\d.]+$/.test(offset[1]) &&
    !rules.spacingSteps.has(offset[1])
  )
    return "offset off the ladder";

  // L17, a palette colour through the variable form.
  if (new RegExp(`\\(--color-(?:${rules.palettes.join("|")})-`).test(utility))
    return "palette colour";

  // L18, scale: the zoom "fake depth" 002 decision 3 removed.
  if (/^scale(?:-[xyz])?-/.test(utility)) return "scale";

  return undefined;
}

function classViolation(
  token: string,
  rules: Rules,
  file: string,
): string | undefined {
  const { variants, utility } = splitClass(token);

  // A whole-token arbitrary property, such as `[margin:13px]`.
  const property = /^\[([\w-]+):(.+)\]$/.exec(utility);
  if (property)
    return holdsLiteral(property[2]) ? "arbitrary property" : undefined;
  if (!/^[a-z]/.test(utility)) return undefined;

  for (const arbitrary of utility.matchAll(/\[([^\]]*)\]/g)) {
    if (holdsLiteral(arbitrary[1])) return "arbitrary value";
  }

  const palettes = rules.palettes.join("|");
  const colour = new RegExp(
    `^(?:${COLOUR_UTILITIES.join("|")})-(?:(?:${palettes})-\\d{2,3}|black|white)(?:/(?:\\d+|\\[[^\\]]*\\]|\\([^)]*\\)))?$`,
  );
  if (colour.test(utility)) return "palette colour";

  const spacing = new RegExp(`^(${SPACING_UTILITIES.join("|")})-(.+)$`).exec(
    utility,
  );
  if (spacing) {
    const [, name, value] = spacing;
    const margin = name.startsWith("m");
    const allowed =
      rules.spacingSteps.has(value) ||
      VAR_FORM.test(value) ||
      (margin && value === "auto") ||
      (name.startsWith("space-") && value === "reverse");
    if (!allowed) return "spacing off the ladder";
  }

  const motion = /^(?:duration|delay)-(.+)$/.exec(utility);
  if (motion && !VAR_FORM.test(motion[1])) return "literal duration";

  const font = /^font-(.+)$/.exec(utility);
  if (font && !rules.families.has(font[1]) && !rules.weights.has(font[1]))
    return "font";

  const leading = /^leading-(.+)$/.exec(utility);
  if (leading && !rules.leadings.has(leading[1])) return "line height";

  return classRule002(variants, utility, file, rules);
}

function lineOf(text: string, index: number): number {
  return text.slice(0, index).split("\n").length;
}

/**
 * Lints one file's text. `modes` is the file's lint profile (009 decision
 * 9); a file outside the registry is held to the productive one. `items` are
 * the items that list the file (L23, L24); a file outside every item has
 * none. An allowance L24 grants is pushed onto `allowances`, when given.
 */
export function lintText(
  text: string,
  file = "<text>",
  rules: Rules = loadRules(),
  modes: readonly Mode[] = ["productive"],
  items: readonly string[] = [],
  allowances?: Violation[],
): Violation[] {
  const found: Violation[] = [];
  const at = (rule: string, index: number, match: string): Violation => ({
    file,
    line: lineOf(text, index),
    rule,
    text: match.trim(),
  });
  const add = (rule: string, index: number, match: string) =>
    found.push(at(rule, index, match));
  // L24: only the one file of the one item, every item that lists it being it.
  const glassWriter =
    path.basename(file) === GLASS_WRITE_FILE &&
    items.length > 0 &&
    items.every((item) => item === GLASS_WRITE_ITEM);
  // L27: likewise, the one file of `read-token`.
  const probeWriter =
    path.basename(file) === PROBE_WRITE_FILE &&
    items.length > 0 &&
    items.every((item) => item === PROBE_WRITE_ITEM);

  for (const [pattern, rule] of [
    [HEX, "hex colour"],
    [COLOUR_FUNCTION, "colour function"],
    [STYLE_BLOCK, "style block"],
    [STYLE_ATTRIBUTE, "style attribute"],
    [STYLE_KEY, "style object key"],
    [STYLE_PROPERTY, "style property"],
  ] as const) {
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) {
      const index = match.index ?? 0;
      if (
        pattern === STYLE_PROPERTY &&
        glassWriter &&
        GLASS_WRITE.test(text.slice(index))
      ) {
        allowances?.push(at("L24", index, match[0]));
        continue;
      }
      if (
        pattern === STYLE_PROPERTY &&
        probeWriter &&
        PROBE_WRITE.test(text.slice(index))
      ) {
        allowances?.push(at("L27", index, match[0]));
        continue;
      }
      add(rule, index, match[0]);
    }
  }

  // L23 (011): the spring outside the mark's dots and the theme.
  if (!(items.length > 0 && items.every((item) => SPRING_ITEMS.has(item)))) {
    SPRING.lastIndex = 0;
    for (const match of text.matchAll(SPRING))
      add("spring outside the dots", match.index ?? 0, match[0]);
  }

  PAINT_ATTRIBUTE.lastIndex = 0;
  for (const match of text.matchAll(PAINT_ATTRIBUTE))
    if (NAMED_COLOURS.has(match[1].toLowerCase()))
      add("named colour attribute", match.index ?? 0, match[0]);

  // L20 (004): an injected stylesheet.
  INJECTED_STYLE.lastIndex = 0;
  for (const match of text.matchAll(INJECTED_STYLE))
    add("injected stylesheet", match.index ?? 0, match[0]);

  // L19 (007): a syntax colour named outside the code slots.
  SYNTAX_COLOUR.lastIndex = 0;
  for (const match of text.matchAll(SYNTAX_COLOUR))
    add("syntax colour", match.index ?? 0, match[0]);

  // L21 (004): CSS values in a theme file. Only a `.ts` or `.svelte.ts` file;
  // a `.svelte` file's classes are read by the class rules below.
  if (/\.ts$/.test(file)) {
    TS_STRING.lastIndex = 0;
    for (const match of text.matchAll(TS_STRING)) {
      const value = match[1] ?? match[2] ?? match[3] ?? "";
      if (TS_LENGTH.test(value))
        add("css length in a theme file", match.index ?? 0, match[0]);
      else if (
        (value.toLowerCase().match(/[a-z]+/g) ?? []).some((word) =>
          NAMED_COLOURS.has(word),
        )
      )
        add("css named colour in a theme file", match.index ?? 0, match[0]);
    }
  }

  // L22 (009): expressive volume outside an expressive-only item.
  const loud = !expressiveOnly(modes);
  if (loud) {
    EXPRESSIVE_ATTRIBUTE.lastIndex = 0;
    for (const match of text.matchAll(EXPRESSIVE_ATTRIBUTE))
      add("expressive volume", match.index ?? 0, match[0]);
  }

  // 031b decision 15, L32: the layers this file declares; any other value.
  const { spans, bad } = declaredLayers(text);
  for (const [index, match] of bad) add(DEPTH.layer, index, match);

  // Class-like tokens: split on whitespace, quotes and markup punctuation.
  for (const match of text.matchAll(TOKEN_PATTERN)) {
    const rule =
      classViolation(match[0], rules, file) ??
      depthRule(
        match[0].replace(/:$/, ""),
        rules,
        layersAt(spans, match.index ?? 0),
        false,
      );
    if (rule) add(rule, match.index ?? 0, match[0]);
    // A class object's key (`{ glass: lit }`) ends in one colon: read it
    // without, so `glass:` is the utility, not an empty variant.
    else if (
      loud &&
      EXPRESSIVE_CLASSES.has(splitClass(match[0].replace(/:$/, "")).utility)
    )
      add("expressive volume", match.index ?? 0, match[0]);
  }

  // L25 and L26 (028): whole class tokens, so `forced-colors:data-[state=on]:`
  // stays one token.
  for (const match of text.matchAll(WHOLE_TOKEN)) {
    const rule = forcedRule(match[0]);
    if (rule) add(rule, match.index ?? 0, match[0]);
  }

  // L28 (031a): sunken only through surface-sunken; nothing restricted in a well.
  sunkenViolations(text, file, rules, items, add);
  return found;
}

/**
 * 028 decision 12: CSS Color 4's system colours, lower-cased, the deprecated
 * ones included.
 */
const SYSTEM_COLOURS = new Set(
  (
    "accentcolor accentcolortext activetext buttonborder buttonface buttontext canvas canvastext " +
    "field fieldtext graytext highlight highlighttext linktext mark marktext selecteditem " +
    "selecteditemtext visitedtext activeborder activecaption appworkspace background " +
    "buttonhighlight buttonshadow captiontext inactiveborder inactivecaption inactivecaptiontext " +
    "infobackground infotext menu menutext scrollbar threeddarkshadow threedface threedhighlight " +
    "threedlightshadow threedshadow window windowframe windowtext"
  ).split(" "),
);
/** 028 decision 2: the six an item may name, under forced colours only. */
export const ROLE_COLOURS = new Set([
  "highlight",
  "highlighttext",
  "canvastext",
  "buttontext",
  "graytext",
  "canvas",
]);
/**
 * 028: hover, focus and the like, which hold no state an item draws: the
 * mode forces their colours on any element it does not opt out.
 */
export const INTERACTION =
  /^(?:group-|peer-)?(?:hover|active|focus|focus-visible|focus-within|visited)(?:\/[\w-]+)?$/;
/** 028: variants that hold no state: breakpoints, pseudo-elements, structure (a part named by its slot, an ancestor), media. */
export const NOT_STATE =
  /^(?:sm|md|lg|xl|2xl|max-.+|min-.+|@.+|before|after|placeholder|file|marker|selection|first-line|first-letter|backdrop|\*|\*\*|\[&.+\]|first|last|only|odd|even|not-first|not-last|motion-safe|motion-reduce|print|supports-.+|starting|rtl|ltr|in-data-numbered|in-\[.+\]|(?:group-|peer-)?data-\[slot=[^\]]+\](?:\/[\w-]+)?|forced-colors|dark)$/;
/** 028: a variant that names a state, such as `data-[state=on]` or `disabled`. */
export function isStateVariant(variant: string): boolean {
  return !INTERACTION.test(variant) && !NOT_STATE.test(variant);
}
/** A class token whole: an arbitrary variant's `=` and `,` kept. */
const WHOLE_TOKEN = /[^\s"'`{}<>;]+/g;

/**
 * The system colours a class names, lower-cased: in its arbitrary value or
 * its arbitrary property. A word is whole with its hyphens, so a transition
 * listing background-color names none. (Written without class syntax:
 * Tailwind reads this file, and would add the rules a comment names to the
 * site's stylesheet.)
 */
export function systemColoursIn(token: string): string[] {
  const { utility } = splitClass(token.replace(/:$/, ""));
  if (!/^(?:[a-z][a-z0-9-]*-\[|\[[\w-]+:)/.test(utility)) return [];
  return [...utility.matchAll(/\[([^\]]*)\]/g)]
    .flatMap((m) => m[1]!.toLowerCase().match(/[a-z]+(?:-[a-z]+)*/g) ?? [])
    .filter((w) => SYSTEM_COLOURS.has(w));
}

/**
 * L26's class, and its rule's name. Joined, so Tailwind, which reads this
 * file, finds no class here to add to the site's stylesheet.
 */
const ADJUST_NONE = ["forced-color-adjust", "none"].join("-");

/**
 * L25 and L26 for one whole class token, or undefined. L26 passes the
 * opt-out only under the mode and a state (028 decision 12, as amended).
 */
function forcedRule(token: string): string | undefined {
  const { variants, utility } = splitClass(token.replace(/:$/, ""));
  const forced = variants.includes("forced-colors");
  if (
    utility === ADJUST_NONE ||
    /^\[forced-color-adjust:\s*none\]$/.test(utility)
  )
    return forced && variants.some(isStateVariant) ? undefined : ADJUST_NONE;
  const system = systemColoursIn(token);
  if (!system.length) return undefined;
  return forced && system.every((w) => ROLE_COLOURS.has(w))
    ? undefined
    : "system colour";
}

/** Class-like tokens: split on whitespace, quotes and markup punctuation. */
const TOKEN_PATTERN = /[^\s"'`{}<>=,;]+/g;

/** 031b decision 15: the depth rules' names. */
export const DEPTH = {
  colour: "L29 translucent colour",
  opacity: "L30 opacity or fade",
  backdrop: "L31 backdrop",
  layer: "L32 layer paint off its layer",
  shadow: "L33 shadow",
} as const;

/** The colour utilities, longest first, so `border-x` is not read as `border`. */
const COLOUR_PREFIX = [...COLOUR_UTILITIES].sort((a, b) => b.length - a.length);

/** L29: true when a colour utility's value (before its `/`) is a colour. */
function isColourValue(value: string, rules: Rules): boolean {
  if (rules.colours.has(value)) return true;
  if (
    new RegExp(
      `^(?:(?:${rules.palettes.join("|")})-\\d{2,3}|black|white|current)$`,
    ).test(value)
  )
    return true;
  const variable = /^\((?:color:)?--[\w-]+\)$/.exec(value);
  if (variable) return true;
  const arbitrary = /^\[(.*)\]$/.exec(value);
  if (arbitrary) {
    const v = arbitrary[1]!;
    if (/^(?:color:|#|var\()/.test(v)) return true;
    COLOUR_FUNCTION.lastIndex = 0;
    if (COLOUR_FUNCTION.test(v)) return true;
    return NAMED_COLOURS.has(v.toLowerCase());
  }
  return false;
}

/** The values one `data-layer=` names, read from just after its `=`. */
function layerValues(
  text: string,
  at: number,
): { values: string[]; shown: string } {
  if (text[at] === "{") {
    const end = text.indexOf("}", at);
    const body = text.slice(at, end < 0 ? undefined : end + 1);
    return {
      values: [...body.matchAll(/["'`]([^"'`]*)["'`]/g)].map((v) => v[1]!),
      shown: body,
    };
  }
  const v = /^["'`]?([\w-]*)/.exec(text.slice(at))![1]!;
  return { values: [v], shown: v };
}

const LAYERS = ["scrim", "surface"];

/** Where a file declares a layer: an element's span and the layers it names. */
type LayerSpan = { start: number; end: number; layers: Set<string> };

/**
 * The layers a file declares, and the `data-layer` values that are none. A
 * layer is declared by a markup tag's `data-layer` attribute, for that tag
 * and what it holds (the change review's finding 5): a comment, a script or
 * a sibling declares nothing. A braced value (`data-layer={drawn ?
 * "surface" : undefined}`) declares the layers its string literals name,
 * when each names one. A value that names none fails wherever it is written.
 */
function declaredLayers(text: string): {
  spans: LayerSpan[];
  bad: [number, string][];
} {
  const bad: [number, string][] = [];
  for (const m of text.matchAll(/\bdata-layer["'`]?\s*[=:]\s*/g)) {
    const at = (m.index ?? 0) + m[0].length;
    const { values, shown } = layerValues(text, at);
    if (!(values.length > 0 && values.every((v) => LAYERS.includes(v))))
      bad.push([m.index ?? 0, m[0] + shown]);
  }
  const spans: LayerSpan[] = [];
  const tags = markupTags(text);
  tags.forEach((t, k) => {
    if (t.close) return;
    for (const m of t.attrs.matchAll(/(?:^|\s)data-layer\s*=\s*/g)) {
      const { values } = layerValues(t.attrs, (m.index ?? 0) + m[0].length);
      if (!(values.length > 0 && values.every((v) => LAYERS.includes(v))))
        continue;
      const [start, end] = elementSpan(tags, k);
      spans.push({ start, end, layers: new Set(values) });
    }
  });
  return { spans, bad };
}

/** The layers declared around a position: every span that holds it. */
function layersAt(spans: LayerSpan[], at: number): Set<string> {
  const out = new Set<string>();
  for (const sp of spans)
    if (at >= sp.start && at < sp.end) for (const l of sp.layers) out.add(l);
  return out;
}

/** A colour function's name, as it opens. */
const COLOUR_OPEN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi;

/** The text from an open paren's position to its matching close. */
function parenBody(v: string, open: number): string {
  let depth = 0;
  for (let i = open; i < v.length; i++) {
    if (v[i] === "(") depth++;
    else if (v[i] === ")" && --depth === 0) return v.slice(open + 1, i);
  }
  return v.slice(open + 1);
}

/** True when an alpha reads as neither opaque nor clear. */
const partial = (a: string) =>
  !/^(?:1|1\.0*|100%|0|0\.0*|0%|none)$/.test(a.trim());

/**
 * The change review's finding 3: true when an arbitrary value (Tailwind's
 * `_` read as a space) holds a translucent colour: a `color-mix()` with
 * `transparent`, a colour function with an alpha that is not 1 or 0, or a
 * hex with such an alpha.
 */
function translucentValue(raw: string): boolean {
  const v = raw.replace(/_/g, " ");
  if (/color-mix\(/i.test(v) && /\btransparent\b/i.test(v)) return true;
  for (const m of v.matchAll(COLOUR_OPEN)) {
    const body = parenBody(v, (m.index ?? 0) + m[0].length - 1);
    const slash = body.lastIndexOf("/");
    if (slash >= 0 && partial(body.slice(slash + 1))) return true;
    const args = body.split(",");
    if (args.length === 4 && partial(args[3]!)) return true;
  }
  for (const m of v.matchAll(/#([0-9a-f]{4}|[0-9a-f]{8})\b/gi)) {
    const a = m[1]!.length === 4 ? m[1]!.slice(3) : m[1]!.slice(6);
    if (!/^(?:f|ff|0|00)$/i.test(a)) return true;
  }
  return false;
}

/**
 * 031b decision 15: the depth rule a class token breaks, or undefined.
 * `site` adds L31 and L33, which an item reads as L6 and L5.
 */
function depthRule(
  token: string,
  rules: Rules,
  layers: Set<string>,
  site: boolean,
): string | undefined {
  const { variants: _variants, utility } = splitClass(token);
  // L30: an opacity between 0 and 100, in any form, and the fades.
  const opacity = /^opacity-(\d+(?:\.\d+)?)$/.exec(utility);
  if (opacity && Number(opacity[1]) > 0 && Number(opacity[1]) < 100)
    return DEPTH.opacity;
  if (/^opacity-[[(]/.test(utility) || /^\[opacity:/.test(utility))
    return DEPTH.opacity;
  if (/^scroll-fade(?:-|$)/.test(utility)) return DEPTH.opacity;
  if (/^mask-(?:[trblxy]-|linear-|radial-|conic-|\[|\(|image-)/.test(utility))
    return DEPTH.opacity;
  // L32: a layer's paint off its layer.
  if (paintsWith(["scrim"]).test(utility) && !layers.has("scrim"))
    return DEPTH.layer;
  if (utility === "shadow-elevation" && !layers.has("surface"))
    return DEPTH.layer;
  // L29: a colour with an alpha.
  const tint = new RegExp(`^(?:${COLOUR_PREFIX.join("|")})-(.+)/([^/]+)$`).exec(
    utility,
  );
  if (tint && !/^(?:0|100)$/.test(tint[2]!) && isColourValue(tint[1]!, rules))
    return DEPTH.colour;
  if (site) {
    if (/^backdrop-/.test(utility)) return DEPTH.backdrop;
    // The change review's finding 3: arbitrary properties and values.
    const property = /^\[(-?[\w-]+):(.*)\]$/.exec(utility);
    if (property) {
      const [, name, value] = property as unknown as [string, string, string];
      if (/^(?:-webkit-)?backdrop-filter$/.test(name)) return DEPTH.backdrop;
      if (
        /^(?:box-shadow|text-shadow)$/.test(name) ||
        (/^(?:-webkit-)?filter$/.test(name) && /drop-shadow/.test(value))
      )
        return DEPTH.shadow;
      if (/^(?:-webkit-)?mask(?:-image)?$/.test(name)) return DEPTH.opacity;
      if (translucentValue(value)) return DEPTH.colour;
    }
    const arbitrary = new RegExp(
      `^(?:${COLOUR_PREFIX.join("|")})-\\[(.*)\\]$`,
    ).exec(utility);
    if (arbitrary && translucentValue(arbitrary[1]!)) return DEPTH.colour;
    if (
      /^(?:shadow|inset-shadow|drop-shadow|text-shadow)(?:-|$)/.test(utility) &&
      utility !== "shadow-elevation"
    )
      return DEPTH.shadow;
  }
  return undefined;
}

/** 031b decision 15: the folders whose files the depth rules read on the site. */
export const SITE_DIRS = [
  "src/lib/site",
  "src/routes/(site)",
  "src/routes/(example)",
];

/** The site's `.svelte` and `.ts` files, by path relative to `root`. */
export function siteFiles(root: string = process.cwd()): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    const full = path.join(root, dir);
    if (!existsSync(full)) return;
    for (const entry of readdirSync(full, { withFileTypes: true })) {
      const rel = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (/\.(svelte|ts)$/.test(entry.name))
        out.push(rel.split(path.sep).join("/"));
    }
  };
  for (const dir of SITE_DIRS) walk(dir);
  return out.sort();
}

/**
 * The text a site file's classes can live in, blanked elsewhere so the
 * lines keep their numbers: a `.svelte` file's tags and scripts, not its
 * prose between tags; a `.ts` file's quoted strings. Inside those, a quoted
 * string that reads as prose (a capital, or a sentence's end) is blanked
 * too: an intro, a title or a label holds words, not classes.
 */
function siteClassText(text: string, file: string): string {
  const keep = new Uint8Array(text.length);
  const mark = (a: number, b: number, v = 1) =>
    keep.fill(v, a, Math.min(b, text.length));
  TS_STRING.lastIndex = 0;
  const strings = [...text.matchAll(TS_STRING)];
  if (file.endsWith(".svelte")) {
    for (const m of text.matchAll(/<script\b[\s\S]*?<\/script\s*>/g))
      mark(m.index ?? 0, (m.index ?? 0) + m[0].length);
    for (const t of markupTags(text)) if (!t.close) mark(t.start, t.end);
  } else
    for (const m of strings) mark(m.index ?? 0, (m.index ?? 0) + m[0].length);
  // The change review's finding 2: a class string is read whatever its
  // case (a forced colour such as `text-[CanvasText]` holds capitals): a
  // `class` attribute's or key's value, and the strings inside `cn(…)`,
  // `tv(…)` or `clsx(…)`. Only other strings are skipped as prose.
  const calls: [number, number][] = [];
  for (const c of text.matchAll(/\b(?:cn|tv|clsx)\(/g)) {
    const open = (c.index ?? 0) + c[0].length - 1;
    calls.push([open, open + parenBody(text, open).length + 2]);
  }
  for (const m of strings) {
    const at = m.index ?? 0;
    const v = m[1] ?? m[2] ?? m[3] ?? "";
    const classy =
      /\b(?:class|className|base)\s*[=:]\s*\{?\s*$/.test(
        text.slice(Math.max(0, at - 40), at),
      ) || calls.some(([a, b]) => at > a && at < b);
    if (!classy && /[A-Z]|[.!?](?:\s|$)/.test(v)) mark(at, at + m[0].length, 0);
  }
  let out = "";
  for (let i = 0; i < text.length; i++)
    out += keep[i] || text[i] === "\n" ? text[i] : " ";
  return out;
}

/**
 * A class token in a site file: as `TOKEN_PATTERN`, but a bracket group is
 * read whole, so an arbitrary value's commas (`color-mix(a,b)`) do not split
 * it (the change review's finding 3).
 */
const SITE_TOKEN = /(?:[^\s"'`{}<>=,;[]|\[[^\]\s"'`]*\])+/g;

/** 031b decision 15: a site file, linted for L29 to L33 only. */
export function lintSiteText(
  text: string,
  file = "<site>",
  rules: Rules = loadRules(),
): Violation[] {
  const found: Violation[] = [];
  const read =
    file.endsWith(".svelte") || file.endsWith(".ts")
      ? siteClassText(text, file)
      : "";
  // Layers come from the file's own tags (the blanked text has no closing
  // tags, so a span would run to the end); bad values from what is read.
  const { bad } = declaredLayers(read);
  const { spans } = declaredLayers(text);
  for (const [index, match] of bad)
    found.push({
      file,
      line: lineOf(text, index),
      rule: DEPTH.layer,
      text: match,
    });
  for (const match of read.matchAll(SITE_TOKEN)) {
    const rule = depthRule(
      match[0].replace(/:$/, ""),
      rules,
      layersAt(spans, match.index ?? 0),
      true,
    );
    if (rule)
      found.push({
        file,
        line: lineOf(text, match.index ?? 0),
        rule,
        text: match[0],
      });
  }
  return found.sort((a, b) => a.line - b.line);
}

/**
 * The utility of every class-like token in a text, read as the lint reads
 * it: variants and `!` dropped, and a class object's key (`{ glass: lit }`)
 * read without its colon. 012 criterion 1 reads removed class names with it.
 */
export function classTokens(text: string): string[] {
  return [...text.matchAll(TOKEN_PATTERN)].map(
    (match) => splitClass(match[0].replace(/:$/, "")).utility,
  );
}

/**
 * Lints files, by path relative to `root`, each with its item's profile and
 * owners. L24's allowances are pushed onto `allowances`, when given. An
 * installed app has no registry, so a caller that knows where each item
 * landed passes the profiles and the owners itself (012: `liquid-glass`
 * lands with the compositions).
 */
export function lintFiles(
  files: string[],
  rules: Rules = loadRules(),
  root: string = process.cwd(),
  profiles: Map<string, readonly Mode[]> = itemProfiles(root),
  allowances?: Violation[],
  owners: Map<string, readonly string[]> = itemOwners(root),
): Violation[] {
  return files.flatMap((file) =>
    lintText(
      readFileSync(path.join(root, file), "utf8"),
      file,
      rules,
      profiles.get(file),
      owners.get(file),
      allowances,
    ),
  );
}

if (import.meta.main) {
  const allowances: Violation[] = [];
  const violations = lintFiles(
    itemFiles(),
    undefined,
    undefined,
    undefined,
    allowances,
  );
  // 031b decision 15: the site's files, for the depth rules alone.
  const rules = loadRules();
  const site = siteFiles().flatMap((f) =>
    lintSiteText(readFileSync(f, "utf8"), f, rules),
  );
  for (const v of [...violations, ...site])
    console.log(`${v.file}:${v.line}  ${v.rule}  ${v.text}`);
  for (const a of allowances)
    console.log(`${a.file}:${a.line}  allowed by ${a.rule}  ${a.text}`);
  console.log(
    `${violations.length} literal(s) in registry item files; ${site.length} in site files (L29 to L33); ${allowances.length} allowance(s)`,
  );
  process.exit(violations.length + site.length ? 1 : 0);
}
