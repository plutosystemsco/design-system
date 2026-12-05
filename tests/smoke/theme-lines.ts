/**
 * The lines shadcn-svelte's CLI derives into an app's `@theme inline` from a
 * theme item's `cssVars` (022bg).
 *
 * The CLI (1.7.1, `dist/index.mjs`) takes every key of `cssVars` but `radius`.
 * If it reads the key's value as a colour (it starts with `#`, `rgb`, `hsl` or
 * `oklch`, or names a `--color-` variable), it writes
 * `--color-<key>: var(--<key>)`; otherwise it writes `--<key>: var(--<key>)`.
 * It skips a property the block already holds. Since `029` (`3a00980`) every
 * paired role's value is `light-dark(…)` and every code slot's is `var(…)`, so
 * each gets the self-referencing form: 76 lines at 0.13.0, where the test
 * once allowed the 16 code slots alone.
 *
 * They are right, if redundant. Tailwind writes them into
 * `@layer theme { :root, :host { … } }`, where each loses the cascade to the
 * role's unlayered `:root` declaration, so no cycle takes effect. None is a
 * Tailwind theme key, so no utility changes: compiled over every class in the
 * registry's items and the site's routes, the CSS is byte-identical outside
 * `@layer theme` with and without them (022bg's probe).
 *
 * A wrong line is a problem: one the item does not imply (or one it implies
 * that is missing), one that points at another variable, one whose role has
 * no unlayered `:root` declaration or one that refers to itself there (a true
 * cycle), and one in a Tailwind theme namespace (it would make or change
 * utilities).
 */
import { blocks, declarations } from "../helpers/css.ts";

export type CssVars = Record<string, Record<string, string> | undefined>;

function topLevel(css: string, prelude: string): Map<string, string> {
  const block = blocks(css).find((b) => b.prelude === prelude);
  return block ? declarations(block.body) : new Map();
}

/** The first segment of every variable Tailwind's own theme declares: `color`, `text`, `radius`… */
export function tailwindNamespaces(themeCss: string): Set<string> {
  const names = declarations(
    blocks(themeCss).find((b) => b.prelude.startsWith("@theme"))?.body ?? "",
  ).keys();
  return new Set([...names].map((name) => name.slice(2).split("-")[0]!));
}

/**
 * The derived lines in `app` (the app's `src/app.css` after `add`) beside
 * `ours` (this repository's `src/app.css`), and every problem with them.
 */
export function derivedThemeLines(
  app: string,
  ours: string,
  cssVars: CssVars,
  namespaces: Set<string>,
): { derived: string[]; problems: string[] } {
  const theirs = topLevel(app, "@theme inline");
  const own = topLevel(ours, "@theme inline");
  const root = topLevel(app, ":root");
  const derived = [...theirs.keys()].filter((name) => !own.has(name));

  const values = { ...cssVars.dark, ...cssVars.light };
  const expected = Object.entries(values)
    .filter(([key, value]) => key !== "radius" && !value.trim().startsWith("#"))
    .map(([key]) => `--${key}`)
    .filter((name) => !own.has(name));

  const problems: string[] = [];
  for (const name of expected)
    if (!theirs.has(name)) problems.push(`${name}: missing`);
  for (const name of derived) {
    const value = theirs.get(name)!;
    if (!expected.includes(name))
      problems.push(`${name}: not implied by the item (${value})`);
    if (value !== `var(${name})`)
      problems.push(`${name}: not self-referencing (${value})`);
    const declared = root.get(name);
    if (declared === undefined)
      problems.push(`${name}: no unlayered :root declaration, a true cycle`);
    else if (declared.includes(`var(${name})`))
      problems.push(`${name}: refers to itself on :root, a true cycle`);
    const namespace = name.slice(2).split("-")[0]!;
    if (namespaces.has(namespace))
      problems.push(`${name}: in Tailwind's --${namespace}- namespace`);
  }
  return { derived, problems };
}
