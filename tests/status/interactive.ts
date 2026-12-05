/**
 * 028 decision 13a: what `030` imports from `028`, as data. `028` creates
 * this module and `030` imports from it; it does not move.
 *
 * - `interactiveItems(registry)`: the items that render a focusable or
 *   operable element, derived from their source (decision 13).
 * - `FORCED_CHECKED`: those, plus `meter` and `progress`, whose meaning is a
 *   fill (decision 1). `030` reads it as its forced-colours set.
 * - `FORCED_PROJECTS`: where the forced-colours check's two tests run
 *   (decision 15).
 * - `FORCED_WEBKIT_GAP`: the mark every WebKit skip of a forced-colours test
 *   carries in `ENGINE_ONLY` (`tests/e2e/engine-only.ts`).
 *
 * It reads files with `node:fs` and imports nothing from Playwright, so the
 * unit suite and `030`'s report code can load it.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { isListed } from "../../src/lib/site/listed.ts";

export type RegistryItem = {
  name: string;
  type: string;
  files?: { path: string }[];
  registryDependencies?: string[];
};

/** Only components and blocks render; a library, hook, font or theme does not. */
const RENDERED = new Set(["registry:ui", "registry:block"]);

/**
 * bits-ui's operable primitives: a `Trigger`, `Item` or `Root` of one renders
 * a control. `Avatar`, `Label`, `Separator` and the like render none.
 */
const OPERABLE = [
  "Accordion",
  "AlertDialog",
  "Button",
  "Checkbox",
  "Collapsible",
  "Combobox",
  "Command",
  "ContextMenu",
  "Dialog",
  "DropdownMenu",
  "LinkPreview",
  "Menubar",
  "NavigationMenu",
  "Pagination",
  "PinInput",
  "Popover",
  "RadioGroup",
  "Select",
  "Slider",
  "Switch",
  "Tabs",
  "Toggle",
  "ToggleGroup",
  "Tooltip",
];

/** Comments name elements too (`<a>`, `<button>`); only markup renders them. */
function code(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
}

/** Why a file renders a control, or null when it renders none. */
export function rendersControl(text: string): string | null {
  const src = code(text);
  if (/<(?:button|input|select|textarea|summary)\b/.test(src))
    return "a native control";
  if (/<a\b/.test(src)) return "a link";
  // tabindex 0, as an attribute, a prop's default or a ternary's branch.
  if (/\btabindex\s*[=:]\s*[^\n]*?(?<![-\d])0\b/i.test(src))
    return "tabindex 0";
  if (/<[\w.]+\b[^>]*\scontenteditable\b/i.test(src)) return "contenteditable";
  // The root styled as a link (`[a]:hover:…`): the item renders the app's
  // own `<a>` through its `child` snippet.
  if (/(?:^|[\s"'`])\[a\]:/.test(src)) return "a link, through its child";
  for (const m of src.matchAll(
    /import\s*\{([^}]*)\}\s*from\s*["']bits-ui["']/g,
  ))
    for (const part of m[1]!.split(",")) {
      const [name, alias] = part.trim().split(/\s+as\s+/);
      if (!name || !OPERABLE.includes(name)) continue;
      const local = alias ?? name;
      if (new RegExp(`<${local}\\.(?:Trigger|Item|Root)\\b`).test(src))
        return `bits-ui's ${name}`;
    }
  return null;
}

/**
 * 028 decision 13: an item is interactive if a file it lists renders a
 * native control, a link, tabindex 0 or more, contenteditable or a bits-ui
 * `Trigger`, `Item` or `Root` of an operable primitive, or if one of its
 * `registryDependencies` is interactive. Only components and blocks count.
 * Returns each interactive item with its reason, in registry order.
 */
export function interactiveReasons(
  items: RegistryItem[],
  root: string = process.cwd(),
): Map<string, string> {
  const byName = new Map(items.map((i) => [i.name, i]));
  const own = new Map<string, string>();
  for (const item of items) {
    if (!RENDERED.has(item.type)) continue;
    for (const f of item.files ?? []) {
      const why = rendersControl(readFileSync(path.join(root, f.path), "utf8"));
      if (why) {
        own.set(item.name, `${why} (${f.path})`);
        break;
      }
    }
  }
  const out = new Map<string, string>();
  const visit = (name: string, seen: Set<string>): string | null => {
    if (out.has(name)) return out.get(name)!;
    const item = byName.get(name);
    if (!item || !RENDERED.has(item.type) || seen.has(name)) return null;
    seen.add(name);
    const why =
      own.get(name) ??
      (item.registryDependencies ?? [])
        .map((d) => (visit(d, seen) ? `through ${d}` : null))
        .find(Boolean) ??
      null;
    if (why) out.set(name, why);
    return why;
  };
  for (const item of items) visit(item.name, new Set());
  return new Map(
    items.filter((i) => out.has(i.name)).map((i) => [i.name, out.get(i.name)!]),
  );
}

/** The interactive items' names, in registry order. */
export function interactiveItems(
  items: RegistryItem[],
  root: string = process.cwd(),
): string[] {
  return [...interactiveReasons(items, root).keys()];
}

/** The listed items of `registry.json`: none deprecated (`020` decision 3). */
export function listedItems(root: string = process.cwd()): RegistryItem[] {
  const registry = JSON.parse(
    readFileSync(path.join(root, "registry.json"), "utf8"),
  ) as { items: RegistryItem[] };
  return registry.items.filter(isListed);
}

/** 028 decision 1: the two display items whose meaning is a fill. */
export const FILL_GRAPHICS = ["meter", "progress"] as const;

/** 028 decision 1: the items the forced-colours check covers, 54 at landing. */
export const FORCED_CHECKED: string[] = [
  ...interactiveItems(listedItems()),
  ...FILL_GRAPHICS,
];

/** 028 decisions 13a and 15: where each of the check's two tests runs. */
export const FORCED_PROJECTS = {
  draw: ["chromium-light", "chromium-dark", "firefox-light"],
  compute: ["chromium-light", "chromium-dark", "firefox-light", "webkit-light"],
} as const;

/** 028 decision 13a: the mark on every WebKit skip of a forced-colours test. */
export const FORCED_WEBKIT_GAP = {
  gap: "no-user",
  reason:
    "no Safari platform has a forced-colours mode; Kuiper's rules are checked to compute there",
  shown:
    "Forced colours are not drawn in WebKit: no Safari platform has a forced-colours mode. Kuiper's rules are checked to compute there.",
} as const;

/** 028 decision 15: the reasons for the two dark projects the check skips. */
export const FORCED_SKIPS = {
  "firefox-dark":
    "Firefox: its forced palette ignores the scheme; firefox-light covers it",
  "webkit-dark":
    "WebKit: its system colours do not follow the scheme; webkit-light covers it",
} as const;
