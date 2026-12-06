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

/** The guide's code, highlighted at prerender. */
export const load: PageServerLoad = async () => {
  const add = addCommand("theme");
  return {
    key: THEME_KEY,
    contrastKey: CONTRAST_KEY,
    more: moreRows(),
    contrast: {
      code: CONTRAST,
      lines: await highlightCode(CONTRAST, "svelte"),
    },
    add: { code: add, lines: await highlightCode(add, "bash") },
    layout: { code: LAYOUT, lines: await highlightCode(LAYOUT, "svelte") },
    toggle: { code: TOGGLE, lines: await highlightCode(TOGGLE, "svelte") },
  };
};
