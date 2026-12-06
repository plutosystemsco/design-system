/**
 * 028 decision 2, test 8: the specificity rule, read from source. The media
 * query adds nothing to specificity, so a forced-colours class carries the
 * same state variant as the class it overrides. Used by
 * `forced-twins.test.ts`.
 */
import {
  INTERACTION,
  isStateVariant,
  splitClass,
} from "../../scripts/lint-literals.ts";

/** The properties test 8 reads (028 test 8). */
export type Prop =
  | "background"
  | "color"
  | "border-color"
  | "border-width"
  | "opacity"
  | "font-weight"
  | "translate";

const TEXT_NOT_COLOUR =
  /^text-(?:xs|sm|base|lg|xl|\d+xl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip|\(length:.*\)|\[\d.*\])$/;
const BG_NOT_COLOUR =
  /^bg-(?:clip-.*|origin-.*|repeat.*|no-repeat|fixed|local|scroll|cover|contain|auto|center|top|bottom|left|right|none|linear-.*|radial.*|conic.*|blend-.*|position-.*|size-.*)$/;
const BORDER_STYLE =
  /^border-(?:solid|dashed|dotted|double|hidden|none|collapse|separate|spacing.*)$/;

/** The property a utility sets, among test 8's, or null. */
export function propOf(utility: string): Prop | null {
  if (/^bg-/.test(utility))
    return BG_NOT_COLOUR.test(utility) ? null : "background";
  if (/^text-/.test(utility))
    return TEXT_NOT_COLOUR.test(utility) ? null : "color";
  if (/^opacity-/.test(utility)) return "opacity";
  if (
    /^font-(?:thin|extralight|light|normal|medium|semibold|bold|extrabold|black)$/.test(
      utility,
    )
  )
    return "font-weight";
  if (/^translate-[xy]-/.test(utility)) return "translate";
  if (/^border(?:-[xytrblse])?$/.test(utility)) return "border-width";
  const border = /^border(?:-[xytrblse])?-(.+)$/.exec(utility);
  if (border) {
    if (BORDER_STYLE.test(utility)) return null;
    const v = border[1]!;
    if (/^\d+$/.test(v) || /^\(length:/.test(v) || /^\[\d/.test(v))
      return "border-width";
    return "border-color";
  }
  return null;
}

export type Token = {
  text: string;
  variants: string[];
  utility: string;
  forced: boolean;
};

/** Every quoted string in a source file that holds class tokens. */
export function classStrings(source: string): string[] {
  const out: string[] = [];
  for (const m of source.matchAll(
    /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\$]|\\.)*)`/g,
  )) {
    const s = m[1] ?? m[2] ?? m[3] ?? "";
    if (/[a-z]-|:/.test(s) && /\s|^[\w[-]/.test(s)) out.push(s);
  }
  // A class attribute's value: class="…" is a quoted string above.
  return out;
}

export function tokens(text: string): Token[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => {
      const { variants, utility } = splitClass(t);
      return {
        text: t,
        variants,
        utility,
        forced: variants.includes("forced-colors"),
      };
    });
}

const key = (variants: string[]) =>
  [...variants]
    .filter((v) => v !== "forced-colors")
    .sort()
    .join(":");

// Hover, focus and the like are not read (028's ruling at its checkpoint):
// the mode forces their colours on any element it does not opt out.
const underState = (variants: string[]) =>
  !variants.some((v) => INTERACTION.test(v)) &&
  variants.some((v) => isStateVariant(v));

/**
 * Test 8's two rules over one source file, as `<string>: <fault>` lines.
 * 1. For each property a forced class in a string sets, every other class in
 *    that string setting it under a state variant has a forced twin on the
 *    same variants (in any order).
 * 2. 031b test 16 replaces 028's second rule ("every `<variant>:opacity-50`
 *    has `forced-colors:<variant>:opacity-100`"): no item holds an opacity
 *    between 0 and 100, and no `forced-colors:<variant>:opacity-100` remains
 *    without an opacity on that variant to undo. A disabled control is drawn
 *    in the disabled roles at full opacity (031b decision 9).
 */
export function twinFaults(source: string): string[] {
  const faults: string[] = [];
  for (const s of classStrings(source)) {
    const all = tokens(s);
    const forced = all.filter((t) => t.forced);
    const forcedProps = new Set(
      forced.map((t) => propOf(t.utility)).filter(Boolean),
    );
    for (const t of all) {
      if (t.forced) continue;
      const prop = propOf(t.utility);
      if (!prop || !forcedProps.has(prop) || !underState(t.variants)) continue;
      const twin = forced.some(
        (f) =>
          propOf(f.utility) === prop && key(f.variants) === key(t.variants),
      );
      if (!twin)
        faults.push(
          `${t.text}: no forced-colors twin setting ${prop} on ${key(t.variants)}`,
        );
    }
  }
  const all = classStrings(source).flatMap(tokens);
  const part = (u: string) => {
    const m = /^opacity-(\d+)$/.exec(u);
    return !!m && Number(m[1]) > 0 && Number(m[1]) < 100;
  };
  for (const t of all) {
    if (t.forced || !part(t.utility)) continue;
    faults.push(`${t.text}: an opacity between 0 and 100 (031b decision 9)`);
  }
  for (const f of all) {
    if (!f.forced || f.utility !== "opacity-100") continue;
    const undoes = all.some(
      (t) =>
        !t.forced &&
        /^opacity-/.test(t.utility) &&
        t.utility !== "opacity-100" &&
        key(t.variants) === key(f.variants),
    );
    if (!undoes) faults.push(`${f.text}: no opacity to undo`);
  }
  return [...new Set(faults)];
}
