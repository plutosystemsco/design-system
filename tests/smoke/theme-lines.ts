/**
 * The lines shadcn-svelte's CLI derives into an app's `@theme inline` from a
 * theme item's `cssVars` (022bg).
 *
 * The CLI (1.7.1, `dist/index.mjs`, `vs()`) walks every key of every `cssVars`
 * group (`theme`, `light`, `dark`, in the item's order) but `radius`, taking
 * the value of the first group that holds the key. If it reads that value as
 * a colour (`bs()` or `xs()`: it starts with `#`, `rgb`, `hsl` or `oklch`,
 * names a `--color-` variable, or is a bare HSL triple), it writes
 * `--color-<key>: var(--<key>)`; otherwise `--<key>: var(--<key>)`. It skips a
 * property the block already holds. `cliLines()` mirrors that rule.
 *
 * Since `029` (`3a00980`) every paired role's value is `light-dark(…)` and
 * every code slot's is `var(…)`, so each would get the self-referencing form.
 * In a document such a line takes no effect: Tailwind writes it into
 * `@layer theme { :root, :host { … } }`, where it loses the cascade to the
 * role's unlayered `:root` declaration. In a shadow root that loads the app's
 * stylesheet `:host` matches it and `:root` does not, so the role is invalid
 * there. So since `029d` the item's own `@theme inline` holds
 * `--<name>: initial` for every colour, which Tailwind drops: the CLI finds
 * each name held and derives no line for it, and the expected set is empty.
 * This check follows whatever the item makes the CLI write; a role the item
 * did not cover would show here as a derived line.
 *
 * A wrong line is a problem: one the item does not imply, or one it implies
 * that is missing; one that points at another variable; a self-referencing
 * line whose role has no unlayered `:root` declaration, or whose declaration
 * on `:root` or `.dark` leads back to itself through `var()` (a true cycle,
 * direct or not, fallbacks included); and any line that makes a Tailwind
 * class.
 */
import path from "node:path";
import { blocks, declarations } from "../helpers/css.ts";

export type CssVars = Record<string, Record<string, string> | undefined>;

function topLevel(css: string, prelude: string): Map<string, string> {
  const block = blocks(css).find((b) => b.prelude === prelude);
  return block ? declarations(block.body) : new Map();
}

/** The CLI's `bs()` and `xs()`: does it read `value` as a colour? */
function readAsColour(value: string): boolean {
  if (/^(#|rgb|hsl|oklch)/.test(value) || value.includes("--color-"))
    return true;
  const parts = value.split(" ");
  return parts.length === 3 && parts.slice(1).every((p) => p.includes("%"));
}

/** The line the CLI derives for each `cssVars` key: property → value. */
export function cliLines(cssVars: CssVars): Map<string, string> {
  const groups = Object.values(cssVars);
  const keys = new Set(groups.flatMap((g) => Object.keys(g ?? {})));
  const lines = new Map<string, string>();
  for (const key of keys) {
    if (key === "radius") continue;
    const value = groups.find((g) => g?.[key])?.[key];
    if (!value) continue;
    let prop = readAsColour(value) ? `--color-${key}` : `--${key}`;
    let target = `var(--${key})`;
    if (prop === "--color-sidebar-background") {
      prop = "--color-sidebar";
      target = "var(--sidebar)";
    }
    lines.set(prop, target);
  }
  return lines;
}

/** The chain of `var()` names from `name` back to itself in `scope`, if any. */
function cycle(name: string, scope: Map<string, string>): string[] | null {
  const seen = new Set<string>();
  const walk = (at: string, chain: string[]): string[] | null => {
    for (const [, next] of (scope.get(at) ?? "").matchAll(
      /var\(\s*(--[\w-]+)/g,
    )) {
      if (next === name) return [...chain, next!];
      if (seen.has(next!)) continue;
      seen.add(next!);
      const found = walk(next!, [...chain, next!]);
      if (found) return found;
    }
    return null;
  };
  return walk(name, [name]);
}

/**
 * The derived lines in `app` (the app's `src/app.css` after `add`) beside
 * `ours` (this repository's `src/app.css`), and every problem with them that
 * reading the CSS can find.
 */
export function derivedThemeLines(
  app: string,
  ours: string,
  cssVars: CssVars,
): { derived: string[]; problems: string[] } {
  const theirs = topLevel(app, "@theme inline");
  const own = topLevel(ours, "@theme inline");
  const root = topLevel(app, ":root");
  const dark = new Map([...root, ...topLevel(app, ".dark")]);
  const derived = [...theirs.keys()].filter((name) => !own.has(name));
  const expected = new Map(
    [...cliLines(cssVars)].filter(([prop]) => !own.has(prop)),
  );

  const problems: string[] = [];
  for (const prop of expected.keys())
    if (!theirs.has(prop)) problems.push(`${prop}: missing`);
  for (const name of derived) {
    const value = theirs.get(name)!;
    const target = expected.get(name);
    if (target === undefined) {
      problems.push(`${name}: not implied by the item (${value})`);
      continue;
    }
    if (value !== target) problems.push(`${name}: not ${target} (${value})`);
    if (target !== `var(${name})`) continue;
    if (!root.has(name)) {
      problems.push(`${name}: no unlayered :root declaration, a true cycle`);
      continue;
    }
    for (const [selector, scope] of [
      [":root", root],
      [".dark", dark],
    ] as const) {
      const chain = cycle(name, scope);
      if (chain)
        problems.push(
          `${name}: a true cycle on ${selector} (${chain.join(" → ")})`,
        );
    }
  }
  return { derived, problems };
}

/** `css` with the declarations of `names` taken out of its `@theme inline` block. */
function withoutLines(css: string, names: string[]): string {
  const start = css.indexOf("@theme inline {");
  if (start === -1) return css;
  let depth = 0;
  let end = start;
  for (let i = css.indexOf("{", start); i < css.length; i++) {
    if (css[i] === "{") depth++;
    else if (css[i] === "}" && --depth === 0) {
      end = i;
      break;
    }
  }
  let block = css.slice(start, end);
  for (const name of names)
    block = block.replace(
      new RegExp(`(^|[\\s;{])${name}\\s*:[^;{}]*;`, "g"),
      "$1",
    );
  return css.slice(0, start) + block + css.slice(end);
}

/**
 * The Tailwind classes the `derived` lines add to the app's design system:
 * Tailwind's own class list, loaded by the app's own `@tailwindcss/node`, with
 * and without them. A role named like a theme key (`--fill-…`,
 * `--border-color-…`, `--text-…`) makes classes; none should.
 */
export async function classesGained(
  appDir: string,
  css: string,
  derived: string[],
): Promise<string[]> {
  return (await classDelta(appDir, css, derived)).gained;
}

/**
 * The Tailwind classes the `names` lines take away (029d): an `initial` line
 * removes a theme key of the same name, so a colour named like one of
 * Tailwind's (`--spacing`) would lose its classes.
 */
export async function classesLost(
  appDir: string,
  css: string,
  names: string[],
): Promise<string[]> {
  return (await classDelta(appDir, css, names)).lost;
}

async function classDelta(
  appDir: string,
  css: string,
  derived: string[],
): Promise<{ gained: string[]; lost: string[] }> {
  const { __unstable__loadDesignSystem: load } = (await import(
    path.join(
      appDir,
      "node_modules",
      "@tailwindcss",
      "node",
      "dist",
      "index.mjs",
    )
  )) as {
    __unstable__loadDesignSystem: (
      css: string,
      options: { base: string },
    ) => Promise<{ getClassList(): [string, unknown][] }>;
  };
  const base = path.join(appDir, "src");
  const names = async (source: string) =>
    new Set(
      (await load(source, { base })).getClassList().map(([name]) => name),
    );
  const without = await names(withoutLines(css, derived));
  const withThem = await names(css);
  return {
    gained: [...withThem].filter((name) => !without.has(name)),
    lost: [...without].filter((name) => !withThem.has(name)),
  };
}

/** The names `@theme inline` declares as `initial` (029d). */
export function initialLines(app: string): string[] {
  return [...topLevel(app, "@theme inline")]
    .filter(([, value]) => value === "initial")
    .map(([name]) => name);
}

/** Every `@theme inline` line of `app` whose value is `var()` of itself. */
export function selfReferences(app: string): string[] {
  return [...topLevel(app, "@theme inline")]
    .filter(([name, value]) => value === `var(${name})`)
    .map(([name]) => name);
}
