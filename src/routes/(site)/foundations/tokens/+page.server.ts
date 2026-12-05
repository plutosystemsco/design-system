import registry from "../../../../../registry.json";
import { readTokens } from "../../../../../scripts/tokens.ts";
import { highlightCode } from "#lib/registry/lib/highlighter";
import { tokenRows } from "#lib/site/foundations/tables";
import type { PageServerLoad } from "./$types";

/**
 * 031a decision 1b: `surface-sunken`'s declarations, as `kuiper-theme`
 * writes them, for an app without Tailwind to copy onto a well.
 */
function well(): string {
  const item = registry.items.find((i) => i.name === "kuiper-theme") as
    { css?: Record<string, unknown> } | undefined;
  const list = (item?.css?.["@utility surface-sunken"] ?? {}) as Record<
    string,
    string
  >;
  const lines = Object.entries(list).map(([p, v]) => `  ${p}: ${v};`);
  return `.well {\n${lines.join("\n")}\n}`;
}

/** Every primitive and theme role, generated from the token file at prerender. */
export const load: PageServerLoad = async () => {
  const code = well();
  return {
    rows: tokenRows(readTokens()),
    well: { code, lines: await highlightCode(code, "css") },
  };
};
