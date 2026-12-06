/**
 * 031b decision 16: CSS read for translucency, statically. A declaration is
 * translucent when it holds a colour literal with an alpha strictly between
 * 0 and 1 (an eight- or four-digit hex, `rgba()` or `hsla()` below 1, any
 * `/ a` in a colour function that is not the literal 1, 100%, 0 or 0%,
 * relative colour syntax with a computed alpha included), a
 * `color-mix(… transparent)`, a mask with a fading stop, a `backdrop-filter`
 * other than `none`, or an `opacity` strictly between 0 and 1 outside
 * `@keyframes`. Used by `tests/unit/depth-css.test.ts` (the theme) and
 * `tests/e2e/build-output.spec.ts` (the built site CSS).
 */
import postcss, { type Container, type Declaration } from "postcss";

const COLOUR_FUNCTION = /\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/gi;

/** The argument text of a call that opens at `open` (the index of its `(`). */
function argsAt(value: string, open: number): string {
  let depth = 0;
  for (let i = open; i < value.length; i++) {
    if (value[i] === "(") depth++;
    else if (value[i] === ")" && --depth === 0) return value.slice(open + 1, i);
  }
  return value.slice(open + 1);
}

/** The argument split at its top level, by `sep`. */
function splitTop(args: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "(") depth++;
    else if (args[i] === ")") depth--;
    else if (args[i] === sep && depth === 0) {
      out.push(args.slice(start, i));
      start = i + 1;
    }
  }
  out.push(args.slice(start));
  return out.map((s) => s.trim());
}

const OPAQUE = /^(?:1|1\.0+|100%|none)$/;
const CLEAR = /^(?:0|0\.0+|0%)$/;

/** True when an alpha's text is neither opaque nor clear, as the static read allows. */
function partAlpha(text: string): boolean {
  const t = text.trim();
  if (OPAQUE.test(t) || CLEAR.test(t)) return false;
  const n = Number(t.replace(/%$/, ""));
  if (Number.isFinite(n)) {
    const a = t.endsWith("%") ? n / 100 : n;
    return a > 0 && a < 1;
  }
  // A computed alpha (calc(), var(), relative colour syntax): not the literal 1.
  return true;
}

/** Why a value holds a translucent colour, or null. */
export function translucentColour(value: string): string | null {
  for (const m of value.matchAll(/#([0-9a-f]{8}|[0-9a-f]{4})\b/gi)) {
    const hex = m[1]!;
    const a = hex.length === 8 ? hex.slice(6) : hex.slice(3);
    if (!/^(?:0+|f+)$/i.test(a)) return `hex ${m[0]}`;
  }
  for (const m of value.matchAll(COLOUR_FUNCTION)) {
    const open = (m.index ?? 0) + m[0].length - 1;
    const args = argsAt(value, open);
    const slash = splitTop(args, "/");
    if (slash.length > 1 && partAlpha(slash.at(-1)!))
      return `${m[1]}() at / ${slash.at(-1)}`;
    const commas = splitTop(args, ",");
    if (/^(?:rgba|hsla)$/i.test(m[1]!) && commas.length === 4) {
      if (partAlpha(commas[3]!)) return `${m[1]}() at ${commas[3]}`;
    }
  }
  for (const m of value.matchAll(/\bcolor-mix\(/gi)) {
    const args = argsAt(value, (m.index ?? 0) + m[0].length - 1);
    if (/\btransparent\b/i.test(args)) return "color-mix() with transparent";
  }
  return null;
}

/** Why a declaration is translucent, or null. `keyframes` is true inside `@keyframes`. */
export function translucentDeclaration(
  prop: string,
  value: string,
  keyframes = false,
): string | null {
  const p = prop.toLowerCase();
  if (p === "opacity") {
    if (keyframes) return null;
    return partAlpha(value) ? `opacity ${value}` : null;
  }
  if (p === "backdrop-filter" || p === "-webkit-backdrop-filter")
    return value.trim() === "none" ? null : `${p} ${value}`;
  if (/^(?:-webkit-)?mask(?:-image)?$/.test(p)) {
    if (/gradient\(/.test(value) && /\btransparent\b/i.test(value))
      return `${p} fades to transparent`;
  }
  const colour = translucentColour(value);
  return colour ? `${prop}: ${colour}` : null;
}

export type Finding = {
  /** The rule's selector, or the at-rule's name and params. */
  where: string;
  /** Every at-rule and selector above it, outermost first. */
  path: string[];
  prop: string;
  value: string;
  why: string;
};

function pathOf(decl: Declaration): string[] {
  const out: string[] = [];
  for (
    let n = decl.parent as Container | undefined;
    n;
    n = n.parent as Container | undefined
  ) {
    if (n.type === "rule")
      out.unshift((n as unknown as { selector: string }).selector);
    else if (n.type === "atrule") {
      const a = n as unknown as { name: string; params: string };
      out.unshift(`@${a.name} ${a.params}`.trim());
    }
  }
  return out;
}

/** Every translucent declaration of a stylesheet. */
export function translucentIn(css: string): Finding[] {
  const out: Finding[] = [];
  postcss.parse(css).walkDecls((decl) => {
    const path = pathOf(decl);
    const keyframes = path.some((p) => /^@(?:-\w+-)?keyframes\b/.test(p));
    const why = translucentDeclaration(decl.prop, decl.value, keyframes);
    if (why)
      out.push({
        where: path.at(-1) ?? "",
        path,
        prop: decl.prop,
        value: decl.value,
        why,
      });
  });
  return out;
}

/**
 * Decision 16's places where the theme may be translucent: the declarations
 * of `--scrim`, `--color-scrim` and the `--glass-*` custom properties; the
 * `glass` utility, its `::after` and its fallback blocks.
 */
export function inTheLayers(f: Finding): boolean {
  if (/^--(?:color-)?scrim$/.test(f.prop) || f.prop.startsWith("--glass-"))
    return true;
  if (f.path.includes("@utility glass")) return true;
  const selector = f.path.filter((p) => !p.startsWith("@")).at(-1) ?? "";
  return selector
    .split(",")
    .map((s) => s.trim())
    .every((s) => /^\.glass(?:::?after)?$/.test(s));
}
