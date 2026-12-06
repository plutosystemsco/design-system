/**
 * WCAG 2.2 contrast arithmetic (001 decision 12). Pure: no file access.
 *
 * Each sRGB channel is linearised; L = 0.2126 R + 0.7152 G + 0.0722 B; the
 * ratio is (L1 + 0.05) / (L2 + 0.05), truncated to two decimals, never
 * rounded up. A colour with alpha is composited over its ground in sRGB, each
 * channel rounded to the nearest integer, halves up.
 */
import type { Contrast, Theme, Tokens } from "./tokens.ts";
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
  contrast: Contrast = "standard",
): string {
  const hex = resolveColor(tokens, theme, name, contrast);
  if (parseHex(hex).a === 255) return hex.toUpperCase();
  const under =
    ground ?? opaque(tokens, theme, "background", undefined, contrast);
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

/**
 * Every pair of the token file's contrast list in one theme: text, then
 * non-text. 031 decision 13: under `more`, the high-contrast maps and
 * targets, no exceptions, and the `more` section's line rows after the
 * non-text ones. A restricted pair is never a row, in any context.
 */
export function contrastTable(
  tokens: Tokens,
  theme: Theme,
  contrast: Contrast = "standard",
): ContrastRow[] {
  const { text, nonText, exceptions, more } = tokens.contrast;
  const high = contrast === "more";
  const isException = (fg: string, bg: string) =>
    !high &&
    exceptions.some(
      (e) => e.theme === theme && e.pair[0] === fg && e.pair[1] === bg,
    );

  type Pending = Omit<ContrastRow, "n" | "ratio" | "result" | "theme"> & {
    names: [string, string];
  };
  const pending: Pending[] = [];

  for (const [fgName, bgName] of text) {
    const bg = opaque(tokens, theme, bgName, undefined, contrast);
    pending.push({
      kind: "text",
      label: `${fgName} on ${bgName}`,
      fg: opaque(tokens, theme, fgName, bg, contrast),
      bg,
      minimum: high ? more.text : 4.5,
      names: [fgName, bgName],
    });
  }
  for (const [fgName, bgName] of high
    ? [...nonText, ...more.nonTextAdded]
    : nonText) {
    const bg = opaque(tokens, theme, bgName, undefined, contrast);
    pending.push({
      kind: "non-text",
      label: `${fgName} on ${bgName}`,
      fg: opaque(tokens, theme, fgName, bg, contrast),
      bg,
      minimum: high ? more.nonText : 3,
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
export function restrictedRows(
  tokens: Tokens,
  theme: Theme,
  contrast: Contrast = "standard",
): RestrictedRow[] {
  // 031 decision 6: restricted in every context, so measured in each.
  return tokens.contrast.restricted.map((row, i) => {
    const [fgName, bgName] = row.pair;
    const bg = opaque(tokens, theme, bgName, undefined, contrast);
    const fg = opaque(tokens, theme, fgName, bg, contrast);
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
export function scrimRows(
  tokens: Tokens,
  contrast: Contrast = "standard",
): ScrimContrastRow[] {
  return tokens.contrast.scrim.map((row) => {
    const over = opaque(tokens, row.theme, row.over, undefined, contrast);
    const scrimmed = compositeAlphaByte(
      resolveColor(tokens, row.theme, row.scrim, contrast),
      over,
    );
    const edgeHex = opaque(tokens, row.theme, row.edge, scrimmed, contrast);
    return {
      theme: row.theme,
      edge: row.edge,
      edgeHex,
      over: row.over,
      scrimmed,
      ratio: contrastRatio(edgeHex, scrimmed),
      // 031 decision 7: an overlay's edge under the scrim at 4.5 under more.
      min: contrast === "more" ? tokens.contrast.more.scrim : row.min,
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
  contrast: Contrast = "standard",
): { fill: string; legend: string } {
  const [standard, legend] =
    tokens.expressive.field[theme][field as (typeof FIELDS)[number]];
  // 031 decision 12: under more, a field may take its hue's swatch.
  const fill =
    (contrast === "more" ? tokens.more.field[theme][field] : undefined) ??
    standard;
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
export function fieldRows(
  tokens: Tokens,
  contrast: Contrast = "standard",
): ContrastRow[] {
  const high = contrast === "more";
  return measured(
    tokens.contrast.field.flatMap(({ theme, field }) => {
      const { fill, legend } = fieldHexes(tokens, theme, field, contrast);
      return [
        {
          theme,
          kind: "text" as const,
          label: `${field}-foreground on ${field}`,
          fg: legend,
          bg: fill,
          minimum: high ? tokens.contrast.more.text : 4.5,
        },
        {
          theme,
          kind: "non-text" as const,
          label: `${field}-foreground ring on ${field}`,
          fg: legend,
          bg: fill,
          minimum: high ? tokens.contrast.more.nonText : 3,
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

// ---------- 031: OKLCH, the high-contrast rows, and the derivation ----------

/** OKLab to linear sRGB, unclamped (Björn Ottosson's published matrices). */
function linearFromOklab(
  L: number,
  a: number,
  b: number,
): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Linear sRGB, clamped to [0, 1], gamma-encoded and rounded half up to bytes. */
function fromLinear([r, g, b]: [number, number, number]): string {
  const byte = (v: number) => {
    const c = Math.min(1, Math.max(0, v));
    const e = c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, e)) * 255);
  };
  return toHex({ r: byte(r), g: byte(g), b: byte(b) });
}

const inGamut = (rgb: [number, number, number]) =>
  rgb.every((v) => v >= -1e-6 && v <= 1 + 1e-6);

export type Oklch = { l: number; c: number; h: number };

/**
 * A colour's OKLCH: lightness 0 to 1, chroma from 0, hue in degrees (0 for
 * a grey). Moved here from `tests/helpers/colour.ts` for the derivation
 * (031 decision 5); the helper imports it.
 */
export function oklch(hex: string): Oklch {
  const [L, a, b] = oklab(hex);
  const c = Math.hypot(a, b);
  const h = c < 1e-4 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { l: L, c, h };
}

/** An OKLCH colour as `#RRGGBB`; outside sRGB, chroma gives way until it fits. */
export function fromOklch(l: number, c: number, h: number): string {
  const L = Math.min(1, Math.max(0, l));
  const rad = (h * Math.PI) / 180;
  const at = (chroma: number) =>
    linearFromOklab(L, chroma * Math.cos(rad), chroma * Math.sin(rad));
  let chroma = Math.max(0, c);
  if (!inGamut(at(chroma))) {
    let lo = 0;
    let hi = chroma;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(at(mid))) lo = mid;
      else hi = mid;
    }
    chroma = lo;
  }
  return fromLinear(at(chroma));
}

/**
 * 031 decision 5's hue rule for an 8-bit hex at chroma `c`: 1°, or the angle
 * 0.0025 subtends in OKLab's a–b plane, which clears the 0.0021 that
 * rounding to bytes can move a colour (the re-check's R2).
 */
export function hueTolerance(c: number): number {
  return Math.max(1, (Math.atan(0.0025 / Math.max(c, 1e-9)) * 180) / Math.PI);
}

/** Whether `hex` keeps `source`'s hue within its own chroma's tolerance. */
export function hueWithin(source: string, hex: string): boolean {
  const a = oklch(source).h;
  const b = oklch(hex);
  const off = Math.abs(((b.h - a + 540) % 360) - 180);
  return off <= hueTolerance(b.c);
}

/**
 * One row a swatch must pass: the colour it is read against, as a function
 * of the swatch, since a tint moves with its text, and its target.
 */
export type DeriveRow = {
  label: string;
  against: (hex: string) => string;
  min: number;
};

/**
 * 031 decision 5: the least change to `source` that meets every row. Its
 * rules, numbered as the decision numbers them: (1) it starts at the
 * source; (2) it moves in OKLCH lightness alone, in steps of exactly 0.001,
 * darker or lighter; (3) at each L, chroma starts at the source's and falls
 * by 0.001 until every linear channel is within [−1e-6, 1 + 1e-6], the hue
 * exactly the source's; (4) channels are gamma-encoded, clamped and
 * rounded half up to bytes; (5) the first L whose hex meets every row is
 * the swatch. A row without its own `min` takes `target`.
 */
export function deriveForContrast(
  source: string,
  rows: { against: (hex: string) => string; min?: number }[],
  target: number,
  direction: "darker" | "lighter",
): string {
  const [L0, a0, b0] = oklab(source);
  const C0 = Math.hypot(a0, b0);
  const h = Math.atan2(b0, a0);
  const passes = (hex: string) =>
    rows.every(
      (row) => contrastRatio(hex, row.against(hex)) >= (row.min ?? target),
    );
  for (let step = 0; step <= 1000; step++) {
    let hex = source.toUpperCase();
    if (step > 0) {
      const L = direction === "darker" ? L0 - step * 0.001 : L0 + step * 0.001;
      let c = C0;
      let rgb = linearFromOklab(L, c * Math.cos(h), c * Math.sin(h));
      while (!inGamut(rgb) && c > 0) {
        c = Math.max(0, c - 0.001);
        rgb = linearFromOklab(L, c * Math.cos(h), c * Math.sin(h));
      }
      hex = fromLinear(rgb);
    }
    if (passes(hex)) return hex;
  }
  throw new Error(`no colour ${direction} than ${source} meets its rows`);
}

/** One high-contrast row, by name: `fg` read on `bg`, under the scrim if named. */
type Spec = {
  kind: "text" | "non-text";
  label: string;
  fg: string;
  bg: string;
  scrim?: string;
  minimum: number;
};

/**
 * Every row high contrast measures in one scheme, by name, read from the
 * contrast file (031 decisions 5 to 13): its text and non-text rows and the
 * `more` section's line rows, each field's legend on its fill, the text on
 * the solid glass, the glass's edge on its grounds, an overlay's edge under
 * the scrim, and the code on its grounds. No restricted pair is a row.
 * A name is a role, `field-N` (a fill), `field-N-foreground` (its legend),
 * `glass` (the solid glass) or `glass-edge`.
 */
function moreSpecs(tokens: Tokens, theme: Theme): Spec[] {
  const { text, nonText, more, field, glass, glassOverGlass, scrim } =
    tokens.contrast;
  const out: Spec[] = [];
  const row = (
    kind: Spec["kind"],
    fg: string,
    bg: string,
    minimum: number,
    label = `${fg} on ${bg}`,
    over?: string,
  ) => out.push({ kind, label, fg, bg, minimum, scrim: over });
  for (const [fg, bg] of text) row("text", fg, bg, more.text);
  for (const [fg, bg] of [...nonText, ...more.nonTextAdded])
    row("non-text", fg, bg, more.nonText);
  for (const f of field.filter((f) => f.theme === theme))
    row("text", `${f.field}-foreground`, f.field, more.text);
  // Decision 9: the glass is solid under more, so its rows over every ground
  // are one row per text role, on the glass's own colour.
  const glassText = [
    ...new Set(
      [...glass, ...glassOverGlass]
        .filter((g) => g.theme === theme)
        .map((g) => g.text),
    ),
  ];
  for (const t of glassText) row("text", t, "glass", more.text);
  for (const g of more.glassEdge)
    row("non-text", "glass-edge", g, more.nonText);
  for (const s of scrim.filter((s) => s.theme === theme))
    row(
      "non-text",
      s.edge,
      s.over,
      more.scrim,
      `${s.edge} on ${s.over} under the scrim`,
      s.scrim,
    );
  for (const r of more.code.roles)
    for (const g of more.code.grounds[theme]) row("text", r, g, more.text);
  return out;
}

/** A name's primitive at a contrast, or its literal hex where it has none. */
function primitiveAt(
  tokens: Tokens,
  theme: Theme,
  name: string,
  contrast: Contrast,
): string {
  const high = contrast === "more";
  const glassPart = (part: "tint" | "edge") =>
    (high ? tokens.more.glass[theme][part] : undefined) ??
    tokens.expressive.glass[theme][part];
  if (name === "glass") return glassPart("tint");
  if (name === "glass-edge") return glassPart("edge");
  const legend = /^(field-\d)-foreground$/.exec(name)?.[1];
  if (legend) return tokens.expressive.field[theme][legend as "field-1"][1];
  if ((FIELDS as readonly string[]).includes(name))
    return (
      (high ? tokens.more.field[theme][name] : undefined) ??
      tokens.expressive.field[theme][name as "field-1"][0]
    );
  return (
    (high ? tokens.more[theme][name] : undefined) ?? tokens.themes[theme][name]
  );
}

/**
 * A primitive's hex with `swap` in place of one primitive: the one, or any
 * composite made of it (a tint moves with its text, 029 decision 10).
 */
function hexWith(
  tokens: Tokens,
  primitive: string,
  swap?: [name: string, hex: string],
): string {
  if (swap && primitive === swap[0]) return swap[1];
  const recipe = tokens.more.recipes[primitive];
  if (
    swap &&
    recipe &&
    "composite" in recipe &&
    recipe.composite.of === swap[0]
  )
    return compositeTenths(
      swap[1],
      tokens.primitives[recipe.composite.over],
      recipe.composite.alpha,
    );
  return resolveExpressive(tokens, primitive).toUpperCase();
}

/** A spec measured at a contrast, with `swap` in place of one primitive. */
function measureSpec(
  tokens: Tokens,
  theme: Theme,
  spec: Spec,
  contrast: Contrast,
  swap?: [string, string],
): { fg: string; bg: string } {
  const at = (name: string) =>
    hexWith(tokens, primitiveAt(tokens, theme, name, contrast), swap);
  let bg = at(spec.bg);
  if (parseHex(bg).a !== 255) bg = compositeAlphaByte(bg, at("background"));
  if (spec.scrim) bg = compositeAlphaByte(at(spec.scrim), bg);
  let fg = at(spec.fg);
  if (parseHex(fg).a !== 255) fg = compositeAlphaByte(fg, bg);
  return { fg: fg.toUpperCase(), bg: bg.toUpperCase() };
}

/**
 * 031 T3: every row high contrast measures in one scheme, each against its
 * target: 105 in light and 115 in dark on the landing tree.
 */
export function highContrastRows(tokens: Tokens, theme: Theme): ContrastRow[] {
  return moreSpecs(tokens, theme).map((spec, i) => {
    const { fg, bg } = measureSpec(tokens, theme, spec, "more");
    const ratio = contrastRatio(fg, bg);
    return {
      theme,
      n: i + 1,
      kind: spec.kind,
      label: spec.label,
      fg,
      bg,
      ratio,
      minimum: spec.minimum,
      result: ratio >= spec.minimum ? "pass" : "fail",
    };
  });
}

/**
 * 031 decision 5: the rows a high-contrast primitive is derived against,
 * read from the contrast file: every row in which a name resolves to it,
 * or to a composite of it, under `more`. Each row's `against` is the other
 * side, measured with the candidate in the swatch's place.
 */
export function swatchRows(
  tokens: Tokens,
  theme: Theme,
  primitive: string,
): DeriveRow[] {
  const touches = (name: string) => {
    const p = primitiveAt(tokens, theme, name, "more");
    const r = tokens.more.recipes[p];
    return (
      p === primitive ||
      (!!r && "composite" in r && r.composite.of === primitive)
    );
  };
  return moreSpecs(tokens, theme)
    .filter((spec) => touches(spec.fg) || touches(spec.bg))
    .map((spec) => {
      const other = touches(spec.fg) ? "bg" : "fg";
      return {
        label: spec.label,
        min: spec.minimum,
        against: (hex: string) =>
          measureSpec(tokens, theme, spec, "more", [primitive, hex])[other],
      };
    });
}

/**
 * 031 T16: the roles of both schemes in no row of the contrast file,
 * standard or `more`, as foreground, ground or scrim, and not exempt.
 */
export function unclassifiedRoles(tokens: Tokens): string[] {
  const c = tokens.contrast;
  const named = new Set<string>([
    // The standard `line` rows are a 1.1:1 floor, not a target under more:
    // a line role is classified by the `more` section's line rows.
    ...[...c.text, ...c.nonText, ...c.more.nonTextAdded].flat(),
    ...c.scrim.flatMap((s) => [s.edge, s.over, s.scrim]),
    ...[...c.glass, ...c.glassOverGlass].flatMap((g) => [g.text, g.over]),
    ...c.more.glassEdge,
    ...c.more.code.roles,
    ...Object.values(c.more.code.grounds).flat(),
  ]);
  const roles = [
    ...new Set([
      ...Object.keys(tokens.themes.light),
      ...Object.keys(tokens.themes.dark),
    ]),
  ];
  return roles.filter((r) => !named.has(r) && !(r in c.more.exempt)).sort();
}
