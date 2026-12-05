/**
 * WCAG 2.2 contrast arithmetic (001 decision 12). Pure: no file access.
 *
 * Each sRGB channel is linearised; L = 0.2126 R + 0.7152 G + 0.0722 B; the
 * ratio is (L1 + 0.05) / (L2 + 0.05), truncated to two decimals, never
 * rounded up. A colour with alpha is composited over its ground in sRGB, each
 * channel rounded to the nearest integer, halves up.
 */
import type { Theme, Tokens } from "./tokens.ts";
import { FIELDS, resolveColor, resolveExpressive } from "./tokens.ts";

export type Rgba = { r: number; g: number; b: number; a: number };

export function parseHex(hex: string): Rgba {
  const match = /^#([0-9A-Fa-f]{6})([0-9A-Fa-f]{2})?$/.exec(hex);
  if (!match) throw new Error(`not a #RRGGBB or #RRGGBBAA colour: ${hex}`);
  const n = parseInt(match[1], 16);
  return {
    r: (n >> 16) & 0xff,
    g: (n >> 8) & 0xff,
    b: n & 0xff,
    a: match[2] === undefined ? 255 : parseInt(match[2], 16),
  };
}

export function toHex({
  r,
  g,
  b,
}: {
  r: number;
  g: number;
  b: number;
}): string {
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function linear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** Truncates to two decimals. The epsilon keeps an exact value such as 4.5 from reading 4.49. */
export function truncate2(value: number): number {
  return Math.floor(value * 100 + 1e-9) / 100;
}

/** The contrast ratio of two opaque colours, truncated to two decimals. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la >= lb ? [la, lb] : [lb, la];
  return truncate2((hi + 0.05) / (lo + 0.05));
}

/** Composites an eight-digit colour over an opaque ground at its own alpha byte ÷ 255. */
export function compositeAlphaByte(colour: string, ground: string): string {
  const c = parseHex(colour);
  const g = parseHex(ground);
  const a = c.a / 255;
  const mix = (x: number, y: number) => Math.floor(x * a + y * (1 - a) + 0.5);
  return toHex({ r: mix(c.r, g.r), g: mix(c.g, g.g), b: mix(c.b, g.b) });
}

/**
 * Composites a colour over an opaque ground at a decimal alpha that is a whole
 * number of tenths (0.1, 0.2, …), in integers so that halves are exact:
 * k = alpha × 10, channel = floor((c × k + g × (10 − k)) / 10 + 0.5).
 */
export function compositeTenths(
  colour: string,
  ground: string,
  alpha: number,
): string {
  const k = Math.round(alpha * 10);
  if (Math.abs(alpha * 10 - k) > 1e-9 || k < 0 || k > 10) {
    throw new Error(`alpha must be a whole number of tenths: ${alpha}`);
  }
  const c = parseHex(colour);
  const g = parseHex(ground);
  // floor(x / 10 + 0.5) === floor((2x + 10) / 20), computed in integers.
  const mix = (x: number, y: number) =>
    Math.floor((2 * (x * k + y * (10 - k)) + 10) / 20);
  return toHex({ r: mix(c.r, g.r), g: mix(c.g, g.g), b: mix(c.b, g.b) });
}

/** The opaque hex of a semantic token in a theme, composited over `ground` if it has alpha. */
function opaque(
  tokens: Tokens,
  theme: Theme,
  name: string,
  ground?: string,
): string {
  const hex = resolveColor(tokens, theme, name);
  if (parseHex(hex).a === 255) return hex.toUpperCase();
  const under = ground ?? opaque(tokens, theme, "background");
  return compositeAlphaByte(hex, under);
}

export type ContrastRow = {
  theme: Theme;
  n: number;
  kind: "text" | "non-text";
  label: string;
  fg: string;
  bg: string;
  ratio: number;
  minimum: number;
  /** "restricted" only on `restrictedRows`' rows (031a decision 1a). */
  result: "pass" | "exception" | "fail" | "restricted";
};

/** Every pair of the token file's contrast list in one theme: text, then non-text. */
export function contrastTable(tokens: Tokens, theme: Theme): ContrastRow[] {
  const { text, nonText, exceptions } = tokens.contrast;
  const isException = (fg: string, bg: string) =>
    exceptions.some(
      (e) => e.theme === theme && e.pair[0] === fg && e.pair[1] === bg,
    );

  type Pending = Omit<ContrastRow, "n" | "ratio" | "result" | "theme"> & {
    names: [string, string];
  };
  const pending: Pending[] = [];

  for (const [fgName, bgName] of text) {
    const bg = opaque(tokens, theme, bgName);
    pending.push({
      kind: "text",
      label: `${fgName} on ${bgName}`,
      fg: opaque(tokens, theme, fgName, bg),
      bg,
      minimum: 4.5,
      names: [fgName, bgName],
    });
  }
  for (const [fgName, bgName] of nonText) {
    const bg = opaque(tokens, theme, bgName);
    pending.push({
      kind: "non-text",
      label: `${fgName} on ${bgName}`,
      fg: opaque(tokens, theme, fgName, bg),
      bg,
      minimum: 3,
      names: [fgName, bgName],
    });
  }

  return pending.map(({ names, ...row }, i) => {
    const ratio = contrastRatio(row.fg, row.bg);
    const result: ContrastRow["result"] =
      ratio >= row.minimum
        ? "pass"
        : isException(names[0], names[1])
          ? "exception"
          : "fail";
    return { theme, n: i + 1, ...row, ratio, result };
  });
}

/** 031a decision 1a: a restricted pair, measured in one context. */
export type RestrictedRow = ContrastRow & {
  pair: [string, string];
  /** The ratio the pair would need: its kind's floor, or the row's own. */
  floor: number;
  /** The file's reading for this context: the measured ratio, or "by rule". */
  reading: number | "by rule";
  why: string;
};

/**
 * 031a decision 1a: the contrast file's restricted block in one theme, each
 * pair measured as `contrastTable` measures its rows. A restricted pair is
 * never a row of that table: it is not allowed, in any context.
 */
export function restrictedRows(tokens: Tokens, theme: Theme): RestrictedRow[] {
  return tokens.contrast.restricted.map((row, i) => {
    const [fgName, bgName] = row.pair;
    const bg = opaque(tokens, theme, bgName);
    const fg = opaque(tokens, theme, fgName, bg);
    return {
      theme,
      n: i + 1,
      kind: row.kind === "text" ? ("text" as const) : ("non-text" as const),
      label: `${fgName} on ${bgName}`,
      fg,
      bg,
      ratio: contrastRatio(fg, bg),
      minimum: row.floor,
      result: "restricted" as const,
      pair: row.pair,
      floor: row.floor,
      reading: row.readings[theme],
      why: row.why,
    };
  });
}

export type ScrimContrastRow = {
  theme: Theme;
  edge: string;
  edgeHex: string;
  over: string;
  scrimmed: string;
  ratio: number;
  min: number;
};

/**
 * 002 decision 7: each elevated surface's edge against a ground with the
 * scrim composited over it, by the eight-digit rule (alpha byte ÷ 255).
 */
export function scrimRows(tokens: Tokens): ScrimContrastRow[] {
  return tokens.contrast.scrim.map((row) => {
    const over = opaque(tokens, row.theme, row.over);
    const scrimmed = compositeAlphaByte(
      resolveColor(tokens, row.theme, row.scrim),
      over,
    );
    const edgeHex = opaque(tokens, row.theme, row.edge, scrimmed);
    return {
      theme: row.theme,
      edge: row.edge,
      edgeHex,
      over: row.over,
      scrimmed,
      ratio: contrastRatio(edgeHex, scrimmed),
      min: row.min,
    };
  });
}

/** Numbers rows and marks each against its own minimum. */
function measured(
  rows: Omit<ContrastRow, "n" | "ratio" | "result">[],
): ContrastRow[] {
  return rows.map((row, i) => {
    const ratio = contrastRatio(row.fg, row.bg);
    return {
      n: i + 1,
      ...row,
      ratio,
      result: ratio >= row.minimum ? ("pass" as const) : ("fail" as const),
    };
  });
}

/** 011 decision 6: a field's fill and legend hexes in a theme. */
function fieldHexes(
  tokens: Tokens,
  theme: Theme,
  field: string,
): { fill: string; legend: string } {
  const [fill, legend] =
    tokens.expressive.field[theme][field as (typeof FIELDS)[number]];
  return {
    fill: tokens.primitives[fill].toUpperCase(),
    legend: tokens.primitives[legend].toUpperCase(),
  };
}

/**
 * 011 decision 11: each field's legend on its fill, as text (4.5) and as the
 * focus ring drawn on the field (3). The text row also measures a primary
 * fill on the field, which inverts the pair (the legend as fill, the field's
 * colour as text): the ratio is symmetric.
 */
export function fieldRows(tokens: Tokens): ContrastRow[] {
  return measured(
    tokens.contrast.field.flatMap(({ theme, field }) => {
      const { fill, legend } = fieldHexes(tokens, theme, field);
      return [
        {
          theme,
          kind: "text" as const,
          label: `${field}-foreground on ${field}`,
          fg: legend,
          bg: fill,
          minimum: 4.5,
        },
        {
          theme,
          kind: "non-text" as const,
          label: `${field}-foreground ring on ${field}`,
          fg: legend,
          bg: fill,
          minimum: 3,
        },
      ];
    }),
  );
}

/** The opaque ground a glass row names: the canvas, a field's fill, or the foreground. */
function glassGround(tokens: Tokens, theme: Theme, over: string): string {
  return (FIELDS as readonly string[]).includes(over)
    ? fieldHexes(tokens, theme, over).fill
    : resolveColor(tokens, theme, over).toUpperCase();
}

/** The glass's tint composited over a ground, by the eight-digit rule. */
function glassOver(tokens: Tokens, theme: Theme, over: string): string {
  return compositeAlphaByte(
    resolveExpressive(tokens, tokens.expressive.glass[theme].tint),
    glassGround(tokens, theme, over),
  );
}

/**
 * 011 decision 11: text in the theme's own roles (the `--surface-*` copies
 * that `glass` restores) on the glass's tint over each ground it may lie on.
 */
export function glassRows(tokens: Tokens): ContrastRow[] {
  return measured(
    tokens.contrast.glass.map(({ theme, text, over }) => ({
      theme,
      kind: "text" as const,
      label: `${text} on glass over ${over}`,
      fg: resolveColor(tokens, theme, text).toUpperCase(),
      bg: glassOver(tokens, theme, over),
      minimum: 4.5,
    })),
  );
}

/**
 * 012 decision 4: the sticky bar's text, `foreground` and `primary`, on its
 * glass passing over the hero's glass, which lies on the canvas or a field:
 * the theme's tint composited over the ground, then again over that.
 */
export function glassOverGlassRows(tokens: Tokens): ContrastRow[] {
  return measured(
    tokens.contrast.glassOverGlass.map(({ theme, text, over }) => {
      const tint = resolveExpressive(
        tokens,
        tokens.expressive.glass[theme].tint,
      );
      return {
        theme,
        kind: "text" as const,
        label: `${text} on glass over glass over ${over}`,
        fg: resolveColor(tokens, theme, text).toUpperCase(),
        bg: compositeAlphaByte(tint, glassOver(tokens, theme, over)),
        minimum: 4.5,
      };
    }),
  );
}

/** 011 decision 11: the three glass roles on the opaque fallback, in each theme. */
export function glassFallbackRows(tokens: Tokens): ContrastRow[] {
  return measured(
    (["light", "dark"] as const).flatMap((theme) =>
      ["foreground", "muted-foreground", "primary"].map((text) => ({
        theme,
        kind: "text" as const,
        label: `${text} on glass-fallback`,
        fg: resolveColor(tokens, theme, text).toUpperCase(),
        bg: resolveExpressive(
          tokens,
          tokens.expressive.glass[theme].fallback,
        ).toUpperCase(),
        minimum: 4.5,
      })),
    ),
  );
}

/** 011 decision 11: the theme's ring on the glass over each ground the glass set names. */
export function glassRingRows(tokens: Tokens): ContrastRow[] {
  const grounds = [
    ...new Set(tokens.contrast.glass.map((r) => `${r.theme} ${r.over}`)),
  ].map((key) => key.split(" ") as [Theme, string]);
  return measured(
    grounds.map(([theme, over]) => ({
      theme,
      kind: "non-text" as const,
      label: `ring on glass over ${over}`,
      fg: resolveColor(tokens, theme, "ring").toUpperCase(),
      bg: glassOver(tokens, theme, over),
      minimum: 3,
    })),
  );
}

/**
 * A colour in OKLab (Björn Ottosson, "A perceptual color space for image
 * processing", 2020): linear sRGB to LMS, the cube root, then to L, a, b.
 */
function oklab(hex: string): [number, number, number] {
  const { r, g, b } = parseHex(hex);
  const [lr, lg, lb] = [linear(r), linear(g), linear(b)];
  const l = Math.cbrt(
    0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb,
  );
  const m = Math.cbrt(
    0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb,
  );
  const s = Math.cbrt(
    0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb,
  );
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** 014 decision 8: ΔE, the OKLab distance of two opaque colours × 100. */
export function deltaE(a: string, b: string): number {
  const [l1, a1, b1] = oklab(a);
  const [l2, a2, b2] = oklab(b);
  return Math.hypot(l1 - l2, a1 - a2, b1 - b2) * 100;
}

/** A colour in CIELAB: L*, a*, b*. */
export type Lab = readonly [number, number, number];

/**
 * An opaque sRGB colour in CIELAB under D65 (031a, Terms): linear sRGB to
 * XYZ by IEC 61966-2-1's matrix, then CIE 15's formula with the exact
 * constants, ε = 216/24389 and κ = 24389/27.
 */
export function lab(hex: string): Lab {
  const { r, g, b } = parseHex(hex);
  const [lr, lg, lb] = [linear(r), linear(g), linear(b)];
  const x = 0.4124564 * lr + 0.3575761 * lg + 0.1804375 * lb;
  const y = 0.2126729 * lr + 0.7151522 * lg + 0.072175 * lb;
  const z = 0.0193339 * lr + 0.119192 * lg + 0.9503041 * lb;
  const [xn, yn, zn] = [0.95047, 1, 1.08883];
  const epsilon = 216 / 24389;
  const kappa = 24389 / 27;
  const f = (t: number) =>
    t > epsilon ? Math.cbrt(t) : (kappa * t + 16) / 116;
  const [fx, fy, fz] = [f(x / xn), f(y / yn), f(z / zn)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const radians = (deg: number) => (deg * Math.PI) / 180;
const degrees = (rad: number) => (rad * 180) / Math.PI;

/**
 * 031a decision 2: CIEDE2000, the colour difference ΔE00 of two colours, as
 * hex or as CIELAB, with kL = kC = kH = 1. Written from Sharma, Wu and Dalal
 * (2005), whose 34 test pairs `contrast.test.ts` reproduces to 4 places.
 */
export function deltaE2000(a: string | Lab, b: string | Lab): number {
  const [l1, a1, b1] = typeof a === "string" ? lab(a) : a;
  const [l2, a2, b2] = typeof b === "string" ? lab(b) : b;
  const c1 = Math.hypot(a1, b1);
  const c2 = Math.hypot(a2, b2);
  const cMean7 = ((c1 + c2) / 2) ** 7;
  const g = 0.5 * (1 - Math.sqrt(cMean7 / (cMean7 + 25 ** 7)));
  const a1p = (1 + g) * a1;
  const a2p = (1 + g) * a2;
  const c1p = Math.hypot(a1p, b1);
  const c2p = Math.hypot(a2p, b2);
  const hue = (bb: number, ap: number) =>
    bb === 0 && ap === 0 ? 0 : (degrees(Math.atan2(bb, ap)) + 360) % 360;
  const h1p = hue(b1, a1p);
  const h2p = hue(b2, a2p);

  const dLp = l2 - l1;
  const dCp = c2p - c1p;
  let dhp = 0;
  if (c1p * c2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(c1p * c2p) * Math.sin(radians(dhp / 2));

  const lMean = (l1 + l2) / 2;
  const cMeanP = (c1p + c2p) / 2;
  let hMean = h1p + h2p;
  if (c1p * c2p !== 0) {
    if (Math.abs(h1p - h2p) <= 180) hMean = (h1p + h2p) / 2;
    else if (h1p + h2p < 360) hMean = (h1p + h2p + 360) / 2;
    else hMean = (h1p + h2p - 360) / 2;
  }
  const t =
    1 -
    0.17 * Math.cos(radians(hMean - 30)) +
    0.24 * Math.cos(radians(2 * hMean)) +
    0.32 * Math.cos(radians(3 * hMean + 6)) -
    0.2 * Math.cos(radians(4 * hMean - 63));
  const dTheta = 30 * Math.exp(-(((hMean - 275) / 25) ** 2));
  const cMeanP7 = cMeanP ** 7;
  const rc = 2 * Math.sqrt(cMeanP7 / (cMeanP7 + 25 ** 7));
  const sl =
    1 + (0.015 * (lMean - 50) ** 2) / Math.sqrt(20 + (lMean - 50) ** 2);
  const sc = 1 + 0.045 * cMeanP;
  const sh = 1 + 0.015 * cMeanP * t;
  const rt = -Math.sin(radians(2 * dTheta)) * rc;
  const [dl, dc, dh] = [dLp / sl, dCp / sc, dHp / sh];
  return Math.sqrt(dl * dl + dc * dc + dh * dh + rt * dc * dh);
}

/** 014 decision 8: `t` of the way from `a` to `b`, in sRGB, each channel rounded. */
export function mix(a: string, b: string, t: number): string {
  const ca = parseHex(a);
  const cb = parseHex(b);
  const at = (x: number, y: number) => Math.round(x + (y - x) * t);
  return toHex({ r: at(ca.r, cb.r), g: at(ca.g, cb.g), b: at(ca.b, cb.b) });
}
