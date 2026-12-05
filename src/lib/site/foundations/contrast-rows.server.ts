/**
 * The colour page's contrast rows: `contrastTable` in both themes (017
 * decision 6), each theme's followed by the contrast file's restricted
 * pairs, marked as such (031a decision 1a). Server-only:
 * `scripts/contrast.ts` stays out of the browser.
 */
import {
  contrastTable,
  restrictedRows,
  type ContrastRow,
} from "../../../../scripts/contrast.ts";
import type { Theme, Tokens } from "../../../../scripts/tokens.ts";

/** One theme's pairs, then its restricted pairs, numbered on from them. */
export function themeRows(tokens: Tokens, theme: Theme): ContrastRow[] {
  const rows = contrastTable(tokens, theme);
  const restricted = restrictedRows(tokens, theme).map(
    ({ pair: _p, floor: _f, reading: _r, why: _w, ...row }, i) => ({
      ...row,
      n: rows.length + i + 1,
    }),
  );
  return [...rows, ...restricted];
}

export function colourRows(tokens: Tokens): ContrastRow[] {
  return [...themeRows(tokens, "light"), ...themeRows(tokens, "dark")];
}
