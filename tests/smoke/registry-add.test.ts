/**
 * The real `add` into two scratch apps (001 decision 25): app A on SvelteKit 3
 * with `#lib`, app B on SvelteKit 2 with `$lib`. The CLI is this repository's
 * locked install, run under Bun, against this repository's `vite dev`.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  childPreludes,
  blocks,
  declarations,
  topLevelMap,
} from "../helpers/css.ts";
import { readTokens } from "../../scripts/tokens.ts";
import {
  bin,
  freePort,
  run,
  startDevServer,
  waitFor200,
  type Result,
} from "./process.ts";
import {
  classesGained,
  classesLost,
  derivedThemeLines,
  initialLines,
  selfReferences,
  type CssVars,
} from "./theme-lines.ts";

const REPO = process.cwd();
const scratch = mkdtempSync(path.join(tmpdir(), "kuiper-smoke-"));
const port = freePort();
let server: ReturnType<typeof startDevServer> | undefined;

beforeAll(async () => {
  server = startDevServer(REPO, port, path.join(scratch, "vite-dev.log"));
  await waitFor200(
    `http://localhost:${port}/r/styles/maia/index.json`,
    60_000,
    server,
  );
}, 70_000);

afterAll(async () => {
  server?.kill();
  await server?.exited;
  rmSync(scratch, { recursive: true, force: true });
});

const PLACEHOLDERS = ["$UTILS$", "$UI$", "$LIB$", "$HOOKS$", "$COMPONENTS$"];
const FILES = [
  "src/lib/components/ui/four-dot/four-dot.svelte",
  "src/lib/components/ui/four-dot/lockup.svelte",
  "src/lib/components/ui/four-dot/index.ts",
  "src/lib/utils.ts",
];
const FONT_PACKAGES = [
  "@fontsource-variable/geist",
  "@fontsource-variable/ibm-plex-sans",
  "@fontsource-variable/jetbrains-mono",
];
// 022bg's review, finding 2: role names whose derived line would make
// Tailwind classes, each of a theme key Tailwind reads.
const GHOSTS = [
  "text-ghost",
  "fill-ghost",
  "stroke-ghost",
  "opacity-ghost",
  "size-ghost",
  "ring-color-ghost",
  "border-color-ghost",
  "background-color-ghost",
  "accent-color-ghost",
  "gap-ghost",
  "z-index-ghost",
];
const COLOURS = Object.keys(readTokens().themes.light).map(
  (name) => `--${name}`,
);

type Run = {
  app: string;
  first: Result;
  cssAfterFirst: string;
  second: Result;
  cssAfterSecond: string;
  build: Result;
  check: Result;
  themeVars: CssVars;
};

describe.each([
  ["A, SvelteKit 3 with #lib", "kit3", "#lib"],
  ["B, SvelteKit 2 with $lib", "kit2", "$lib"],
])("app %s", (_label, fixture, alias) => {
  let r: Run;

  beforeAll(async () => {
    const app = path.join(scratch, fixture);
    cpSync(path.join(REPO, "tests", "smoke", "fixtures", fixture), app, {
      recursive: true,
      filter: (src) =>
        !/[\\/](node_modules|\.svelte-kit|build)([\\/]|$)/.test(src),
    });
    const install = await run(
      [process.execPath, "install", "--frozen-lockfile"],
      app,
    );
    if (install.code !== 0)
      throw new Error(`bun install failed:\n${install.output}`);
    const sync = await run(bin(app, "svelte-kit", "sync"), app);
    if (sync.code !== 0)
      throw new Error(`svelte-kit sync failed:\n${sync.output}`);

    const add = () =>
      run(bin(REPO, "shadcn-svelte", "add", "four-dot", "-y", "-o"), app, {
        REGISTRY_URL: `http://localhost:${port}/r`,
      });
    const css = () => readFileSync(path.join(app, "src", "app.css"), "utf8");

    const first = await add();
    const cssAfterFirst = css();
    const second = await add();
    const cssAfterSecond = css();

    writeFileSync(
      path.join(app, "src", "routes", "+page.svelte"),
      `<script lang="ts">\n  import { FourDot, Lockup } from "${alias}/components/ui/four-dot";\n</script>\n\n<h1><Lockup /></h1>\n<FourDot label="Pluto Systems" />\n`,
    );
    const build = await run(bin(app, "vite", "build"), app);
    const check = await run(
      bin(
        app,
        "svelte-check",
        "--tsconfig",
        "./tsconfig.json",
        "--output",
        "machine",
      ),
      app,
    );
    const item = await fetch(
      `http://localhost:${port}/r/styles/maia/kuiper-theme.json`,
    ).then((res) => res.json() as Promise<{ cssVars: CssVars }>);
    r = {
      app,
      first,
      cssAfterFirst,
      second,
      cssAfterSecond,
      build,
      check,
      themeVars: item.cssVars,
    };
  }, 280_000);

  test("1. the first add exits 0 under Bun", () => {
    expect(r.first.code).toBe(0);
    expect(r.first.output).toContain(
      "You are currently using an unsupported runtime",
    );
  });

  test("2. 4 files land", () => {
    for (const file of FILES)
      expect(existsSync(path.join(r.app, file))).toBe(true);
  });

  test("3. no placeholder is left, and imports use the app's alias", () => {
    for (const file of FILES) {
      const text = readFileSync(path.join(r.app, file), "utf8");
      for (const placeholder of PLACEHOLDERS)
        expect(text).not.toContain(placeholder);
    }
    for (const file of FILES.slice(0, 2)) {
      const text = readFileSync(path.join(r.app, file), "utf8");
      expect(text).toMatch(new RegExp(`from ["']\\${alias}/utils["']`));
    }
  });

  // 004 decision 5's by-product, grown by 029: the CLI's theme updater
  // derives a line `--<key>: var(--<key>)` into the app's @theme inline for
  // every cssVars key whose value it does not read as a colour and whose name
  // the block does not already hold. In a document such a line takes no
  // effect (Tailwind puts it in @layer theme, where the unlayered :root
  // wins), but in a shadow root that loads the stylesheet it leaves the role
  // invalid (022bg's review). Since 029d the item holds `--<name>: initial`
  // for every colour, which Tailwind drops, so the CLI derives none. The
  // allowance is still computed from the item, and the mutations below,
  // rebased on a role the item does not cover, keep every way a derived line
  // could be wrong refused (`theme-lines.ts`).
  test("4. :root, .dark and @theme inline equal our src/app.css, with no derived line and no self-reference", async () => {
    const ours = readFileSync(path.join(REPO, "src", "app.css"), "utf8");
    const lines = derivedThemeLines(r.cssAfterFirst, ours, r.themeVars);
    expect(lines.problems).toEqual([]);
    expect(lines.derived).toEqual([]);
    expect(selfReferences(r.cssAfterFirst)).toEqual([]);
    const initial = initialLines(r.cssAfterFirst);
    expect(initial).toContain("--accent");
    expect(initial).toContain("--code-keyword");
    expect(await classesGained(r.app, r.cssAfterFirst, initial)).toEqual([]);
    expect(await classesLost(r.app, r.cssAfterFirst, initial)).toEqual([]);
    /** The blocks of `css` that differ from ours, less its derived lines. */
    const unequal = (css: string, derived: string[]) =>
      [":root", ".dark", "@theme inline"].filter((prelude) => {
        const theirs = Object.fromEntries(topLevelMap(css, prelude));
        if (prelude === "@theme inline")
          for (const name of derived) delete theirs[name];
        return !Bun.deepEquals(
          theirs,
          Object.fromEntries(topLevelMap(ours, prelude)),
        );
      });
    expect(unequal(r.cssAfterFirst, lines.derived)).toEqual([]);
    // 029d: a colour's self-reference put back is refused by the comparison.
    const held = "--accent: initial;";
    expect(r.cssAfterFirst).toContain(held);
    expect(
      unequal(r.cssAfterFirst.replace(held, "--accent: var(--accent);"), []),
    ).toEqual(["@theme inline"]);

    // The check refuses a wrong line: each of these breaks one role. The
    // role is `--ghost`, which the item does not cover, so the CLI would
    // derive its line.
    const ghost = "light-dark(#000, #fff)";
    const pair = /--accent: (light-dark\([^;]*\));/;
    const ringPair = /([\s;{])--ring: light-dark\([^;]*\);/;
    expect(r.cssAfterFirst).toMatch(pair);
    expect(r.cssAfterFirst).toMatch(ringPair);
    /** The app's CSS with role `name` on :root and its derived line. */
    const withRole = (name: string) =>
      r.cssAfterFirst
        .replace(held, `${held} --${name}: var(--${name});`)
        .replace(pair, `--accent: $1; --${name}: ${ghost};`);
    const varsWith = (name: string) => ({
      ...r.themeVars,
      light: { ...r.themeVars.light, [name]: ghost },
    });
    const base = withRole("ghost");
    const line = "--ghost: var(--ghost);";
    const rootPair = `--ghost: ${ghost};`;
    const problems = (css: string) =>
      derivedThemeLines(css, ours, varsWith("ghost")).problems.join("\n");
    const right = derivedThemeLines(base, ours, varsWith("ghost"));
    expect(right.problems).toEqual([]);
    expect(right.derived).toEqual(["--ghost"]);
    expect(problems(base.replace(line, ""))).toContain("--ghost: missing");
    expect(problems(base.replace(line, "--ghost: var(--ring);"))).toContain(
      "--ghost: not var(--ghost)",
    );
    expect(
      problems(base.replace(rootPair, "--ghost: var(--ghost);")),
    ).toContain("--ghost: a true cycle on :root");
    expect(
      problems(
        base
          .replace(rootPair, "--ghost: var(--ring, #000);")
          .replace(ringPair, "$1--ring: var(--ghost);"),
      ),
    ).toContain("--ghost: a true cycle on :root (--ghost → --ring → --ghost)");
    expect(problems(base.replace(rootPair, ""))).toContain(
      "--ghost: no unlayered :root declaration",
    );
    expect(
      problems(base.replace(line, `${line} --ghost2: var(--ghost2);`)),
    ).toContain("--ghost2: not implied by the item");
    // A role named like a Tailwind theme key: its line is right in form, and
    // the class list refuses it.
    for (const name of GHOSTS) {
      const css = withRole(name);
      const mutated = derivedThemeLines(css, ours, varsWith(name));
      expect(mutated.problems).toEqual([]);
      const gained = await classesGained(r.app, css, mutated.derived);
      expect(gained, name).not.toEqual([]);
      if (name === "border-color-ghost")
        expect(gained).toContain("border-ghost");
    }
  });

  test("5. the font imports and base rules", () => {
    for (const pkg of FONT_PACKAGES)
      expect(r.cssAfterFirst).toContain(`@import "${pkg}"`);
    const base = blocks(r.cssAfterFirst).find(
      (b) => b.prelude === "@layer base",
    );
    expect(base).toBeDefined();
    const rule = (selector: string) =>
      base!.children.find((c) => c.prelude === selector)?.body ?? "";
    expect(rule("html")).toMatch(/@apply font-sans;?/);
    expect(rule("code, kbd, samp, pre")).toMatch(/@apply font-mono;?/);
  });

  test("6. package.json now names shadcn-svelte, cn and the 3 fonts", () => {
    const pkg = JSON.parse(
      readFileSync(path.join(r.app, "package.json"), "utf8"),
    );
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    expect(deps["shadcn-svelte"]).toBe("^1.7.1");
    expect(deps.cn).toBe("^0.5.0");
    for (const font of FONT_PACKAGES) expect(deps[font]).toMatch(/^\^\d/);
  });

  test("7. a second add exits 0 and leaves the CSS byte-identical", () => {
    expect(r.second.code).toBe(0);
    expect(r.cssAfterSecond).toBe(r.cssAfterFirst);
  });

  // 006 decision 4 adds the third selector: the entrance's dots carry no
  // animation under reduce.
  test("8. the reduced-motion block holds only html:root, *, ::before, ::after, and the entrance's rule", () => {
    const prelude = "@media (prefers-reduced-motion: reduce)";
    expect(childPreludes(r.cssAfterSecond, prelude)).toEqual([
      "html:root",
      "*, ::before, ::after",
      '.mark-entrance [data-slot="four-dot-dot"]',
    ]);
    const block = blocks(r.cssAfterSecond).find((b) => b.prelude === prelude)!;
    for (const child of block.children) {
      for (const name of declarations(child.body).keys())
        expect(COLOURS).not.toContain(name);
    }
  });

  test("9. the app's vite build passes with FourDot and Lockup on a page", () => {
    if (r.build.code !== 0) console.error(r.build.output);
    expect(r.build.code).toBe(0);
  });

  test("10. the app's svelte-check reports 0 errors", () => {
    const completed = /COMPLETED \d+ FILES (\d+) ERRORS (\d+) WARNINGS/.exec(
      r.check.output,
    );
    if (!completed) console.error(r.check.output);
    expect(completed).not.toBeNull();
    expect(Number(completed![1])).toBe(0);
  });
});
