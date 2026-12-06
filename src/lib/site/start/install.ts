/**
 * The install guide's steps (017 decision 13): the code blocks the page
 * shows, in order, and the files each `add` writes. The page renders them;
 * the smoke test runs the commands among them and writes the files, with
 * named substitutions (`BLOCKS`).
 */
import registry from "../../../../registry.json";
import { appPath, type ItemFile } from "../files.ts";
import { listedItems } from "../items.ts";
import { addCommand, CLI, SITE_REGISTRY } from "../site.ts";

type Item = {
  name: string;
  files: ItemFile[];
  registryDependencies?: string[];
};
const items = listedItems(registry.items as Item[]);

/** An empty SvelteKit 3 app with Tailwind. */
export const CREATE = `bunx sv create my-app --template minimal --types ts --add tailwindcss --install bun
cd my-app`;

/** The imports block of package.json that gives the app its #lib alias. */
export const IMPORTS = `"imports": {
  "#lib": "./src/lib",
  "#lib/*": ["./src/lib/*", "./src/lib/*.ts", "./src/lib/*/index.ts"]
}`;

/** components.json, with #lib aliases and this release's registry. */
export const COMPONENTS = `{
  "$schema": "https://shadcn-svelte.com/schema.json",
  "tailwind": { "css": "src/app.css", "baseColor": "neutral" },
  "aliases": {
    "components": "#lib/components",
    "ui": "#lib/components/ui",
    "hooks": "#lib/hooks",
    "utils": "#lib/utils",
    "lib": "#lib"
  },
  "typescript": true,
  "registry": "${SITE_REGISTRY}",
  "style": "maia"
}`;

/** The alternative to writing components.json by hand. */
export const INIT = `${CLI} init`;

/**
 * The two adds, in order. `-o` lets the command update `src/app.css`
 * without stopping to ask, so each runs unattended, as a script would.
 */
export const ADD_THEME = `${addCommand("kuiper-theme")} -o`;
export const ADD_BUTTON = `${addCommand("button")} -o`;

/**
 * 029 decision 8: Vite 8's CSS minifier lowers light-dark(), which removes
 * the schemes' scoping in a production build. The version is the one Vite
 * 8.3.5 resolves. The config is written one key a line (029c), so every
 * line fits the guide's panel at 390 wide.
 */
export const LIGHTNINGCSS = `bun add -d lightningcss@1.33.0
# or: npm i -D lightningcss@1.33.0
# or: pnpm add -D lightningcss@1.33.0`;
export const VITE_LINE = `import { Features } from "lightningcss";

export default defineConfig({
  css: {
    // Keep light-dark() as written, so
    // data-scheme works in production.
    lightningcss: {
      exclude: Features.LightDark,
    },
  },
  plugins: [tailwindcss(), sveltekit()],
});`;

/**
 * 022bi: the page's blocks, in its order, each marked by what it is. A block
 * with `file` is text the reader writes into that file; any other is a
 * command, typed into a shell. The smoke test runs only the commands.
 */
export const BLOCKS: readonly { code: string; file?: string }[] = [
  { code: CREATE },
  { code: IMPORTS, file: "package.json" },
  { code: COMPONENTS, file: "components.json" },
  { code: INIT },
  { code: ADD_THEME },
  { code: LIGHTNINGCSS },
  { code: VITE_LINE, file: "vite.config.ts" },
  { code: ADD_BUTTON },
];

/** Every item an item brings, depth first, each once. */
function chain(name: string, seen: string[] = []): string[] {
  for (const d of items.find((i) => i.name === name)?.registryDependencies ??
    []) {
    if (seen.includes(d)) continue;
    seen.push(d);
    chain(d, seen);
  }
  return seen;
}

/** The files `add <name>` writes into an app that already has `after`'s. */
export function filesWritten(name: string, after: string[] = []): string[] {
  const before = new Set(after.flatMap((a) => [a, ...chain(a)]));
  return [name, ...chain(name)]
    .filter((n) => !before.has(n))
    .flatMap((n) => items.find((i) => i.name === n)?.files ?? [])
    .map(appPath);
}
