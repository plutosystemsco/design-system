import { highlightCode } from "#lib/registry/lib/highlighter";
import { CONTRAST_KEY, THEME_KEY } from "#lib/registry/ui/theme";
import { readTokens } from "../../../../../scripts/tokens.ts";
import { addCommand } from "#lib/site/site";
import type { PageServerLoad } from "./$types";

const LAYOUT = `<script lang="ts">
  import { ThemeScript } from "#lib/components/ui/theme";
  let { children } = $props();
</script>

<ThemeScript />
{@render children()}`;

const TOGGLE = `<script lang="ts">
  import { ThemeToggle, theme } from "#lib/components/ui/theme";
</script>

<ThemeToggle />
<p>In force: {theme.resolved}. Chosen: {theme.preference}.</p>`;

const CONTRAST = `<script lang="ts">
  import { ContrastToggle, ThemeToggle, contrast } from "#lib/components/ui/theme";
</script>

<ThemeToggle />
<ContrastToggle />
<p>In force: {contrast.resolved}. Chosen: {contrast.preference}.</p>`;

/**
 * 031 decision 17: the roles high contrast changes, from the two override
 * files, each with its primitive at standard and at more in each scheme.
 */
function moreRows() {
  const tokens = readTokens();
  const names = [
    ...new Set([
      ...Object.keys(tokens.more.light),
      ...Object.keys(tokens.more.dark),
    ]),
  ];
  const order = Object.keys(tokens.themes.light);
  names.sort((a, b) => order.indexOf(a) - order.indexOf(b));
  const at = (theme: "light" | "dark", role: string) => ({
    standard: tokens.themes[theme][role],
    more: tokens.more[theme][role] ?? tokens.themes[theme][role],
  });
  return names.map((role) => ({
    role,
    light: at("light", role),
    dark: at("dark", role),
  }));
}

/**
 * 031 decision 6, the visual review's M2: the variables beyond the roles
 * that high contrast changes, from the override files: a field's fill, and
 * the glass's tint and edge. Each with its value at standard and at more,
 * in each scheme (a primitive's name, or a literal colour).
 */
function moreVariables() {
  const tokens = readTokens();
  const out: {
    name: string;
    light: { standard: string; more: string };
    dark: { standard: string; more: string };
  }[] = [];
  const fields = [
    ...new Set([
      ...Object.keys(tokens.more.field.light),
      ...Object.keys(tokens.more.field.dark),
    ]),
  ].sort();
  for (const f of fields) {
    const at = (t: "light" | "dark") => {
      const standard = tokens.expressive.field[t][f as "field-1"][0];
      return { standard, more: tokens.more.field[t][f] ?? standard };
    };
    out.push({ name: `--${f}`, light: at("light"), dark: at("dark") });
  }
  for (const part of ["tint", "edge"] as const) {
    const at = (t: "light" | "dark") => {
      const standard = tokens.expressive.glass[t][part];
      return { standard, more: tokens.more.glass[t][part] ?? standard };
    };
    out.push({ name: `--glass-${part}`, light: at("light"), dark: at("dark") });
  }
  return out;
}

/** The guide's code, highlighted at prerender. */
export const load: PageServerLoad = async () => {
  const add = addCommand("theme");
  return {
    key: THEME_KEY,
    contrastKey: CONTRAST_KEY,
    more: moreRows(),
    moreVariables: moreVariables(),
    contrast: {
      code: CONTRAST,
      lines: await highlightCode(CONTRAST, "svelte"),
    },
    add: { code: add, lines: await highlightCode(add, "bash") },
    layout: { code: LAYOUT, lines: await highlightCode(LAYOUT, "svelte") },
    toggle: { code: TOGGLE, lines: await highlightCode(TOGGLE, "svelte") },
  };
};
