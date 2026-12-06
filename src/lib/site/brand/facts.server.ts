/**
 * What the Brand pages draw, read from the token file at prerender: the
 * mark's geometry, the lockup laid out, the display steps and the four
 * fields with their legends' measured ratios.
 */
import {
  contrastRatio,
  fieldRows,
  swatchRows,
} from "../../../../scripts/contrast.ts";
import {
  readTokens,
  FIELDS,
  type Theme,
  type Tokens,
} from "../../../../scripts/tokens.ts";
import { DOWNLOADS, lockupDrawing } from "./downloads.ts";

export const FIELD_NAMES = ["Blue", "Red", "Yellow", "Green"] as const;

export async function brandFacts() {
  const tokens = readTokens();
  const rows = fieldRows(tokens).filter((r) => r.kind === "text");
  const ratio = (theme: string, field: string) =>
    rows.find(
      (r) => r.theme === theme && r.label === `${field}-foreground on ${field}`,
    )!.ratio;
  return {
    mark: tokens.mark,
    tracking: tokens.type.tracking.mark,
    lockup: await lockupDrawing(tokens),
    steps: Object.entries(tokens.expressive.display.steps),
    families: tokens.type.families,
    radius: tokens.radius.case,
    micro: tokens.motion.microMs,
    entrance: tokens.motion.entranceMs,
    fields: FIELDS.map((field, i) => {
      const [lf, ll] = tokens.expressive.field.light[field];
      const [df, dl] = tokens.expressive.field.dark[field];
      return {
        n: i + 1,
        field,
        name: FIELD_NAMES[i],
        light: {
          fill: tokens.primitives[lf],
          legend: tokens.primitives[ll],
          ratio: ratio("light", field),
        },
        dark: {
          fill: tokens.primitives[df],
          legend: tokens.primitives[dl],
          ratio: ratio("dark", field),
        },
        // 031 decision 12, the visual review's M1: a field whose fill
        // changes under more contrast, with what it paints there.
        more: (["light", "dark"] as const)
          .filter((t) => tokens.more.field[t][field])
          .map((t) => {
            const fill = tokens.primitives[tokens.more.field[t][field]!];
            const legend =
              tokens.primitives[tokens.expressive.field[t][field][1]];
            return {
              theme: t,
              name: tokens.more.field[t][field]!,
              fill,
              legend,
              ratio: contrastRatio(legend, fill),
            };
          }),
      };
    }),
    canvas: tokens.primitives.paper,
    graphite: tokens.primitives.graphite,
    white: tokens.primitives.raised,
    downloads: DOWNLOADS,
    more: moreSwatches(tokens),
  };
}

/**
 * 031 decision 17: the brand's and the neutrals' high-contrast swatches,
 * the 15 of decision 5's table that are not code, each with its source and
 * the row closest to its target, measured with the source in its place and
 * then itself (`swatchRows`, `contrastRatio`).
 */
function moreSwatches(tokens: Tokens) {
  const named = (theme: Theme) =>
    new Set([
      ...Object.values(tokens.more[theme]),
      ...Object.values(tokens.more.field[theme]),
      ...Object.values(tokens.more.glass[theme]),
    ]);
  const out = [];
  // In the base file's order, decision 5's table's.
  for (const name of Object.keys(tokens.primitives)) {
    const recipe = tokens.more.recipes[name];
    if (!recipe || name.startsWith("code-")) continue;
    const theme: Theme = named("light").has(name) ? "light" : "dark";
    const source =
      "derived" in recipe
        ? {
            name: recipe.derived.from,
            hex: tokens.primitives[recipe.derived.from],
          }
        : {
            name: `${recipe.composite.of} at ${recipe.composite.alpha * 100}% over ${recipe.composite.over}`,
            hex: null,
          };
    const hex = tokens.primitives[name];
    const rows = swatchRows(tokens, theme, name).map((row) => ({
      label: row.label,
      min: row.min,
      ratio: contrastRatio(hex, row.against(hex)),
      before: source.hex
        ? contrastRatio(source.hex, row.against(source.hex))
        : null,
    }));
    const binding = rows.reduce((a, b) =>
      b.ratio - b.min < a.ratio - a.min ? b : a,
    );
    out.push({ name, theme, hex, source, binding });
  }
  return out;
}
