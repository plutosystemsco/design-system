/**
 * 020 tests 11 to 13: the upgrade from v0.11.0, as the guide says, against
 * this repository's `vite dev`, with the locked CLI under Bun. Test 11 proves
 * the guide's order (decision 6): an app that renames its own keyframe uses
 * first keeps its animation, and an app that skips that step loses it
 * silently. Test 12 is a guard: one control updated alone still finds an old
 * field. Test 13: the alias installs the theme.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { blocks, declarations } from "../helpers/css.ts";
import {
  bin,
  freePort,
  run,
  startDevServer,
  waitFor200,
  type Result,
} from "./process.ts";

const REPO = process.cwd();
const scratch = mkdtempSync(path.join(tmpdir(), "kuiper-smoke-upgrade-"));
const port = freePort();
let server: ReturnType<typeof startDevServer> | undefined;
const OLD_R = () => `http://localhost:${port}/v0.11.0/r`;
const NEW_R = () => `http://localhost:${port}/r`;
const SET = ["theme", "field", "input", "button", "four-dot"];
const OLD_FRAMES = [
  "pluto-enter",
  "pluto-exit",
  "pluto-mark-dock",
  "pluto-mark-fade",
];

beforeAll(async () => {
  server = startDevServer(REPO, port, path.join(scratch, "vite-dev.log"));
  await waitFor200(`${NEW_R()}/styles/maia/index.json`, 60_000, server);
}, 70_000);

afterAll(async () => {
  server?.kill();
  await server?.exited;
  rmSync(scratch, { recursive: true, force: true });
});

/** A fresh copy of the SvelteKit 3 scratch app, installed and synced. */
async function freshApp(name: string): Promise<string> {
  const app = path.join(scratch, name);
  cpSync(path.join(REPO, "tests", "smoke", "fixtures", "kit3"), app, {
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
  return app;
}

const add = (app: string, registry: string, names: string[]) =>
  run(bin(REPO, "shadcn-svelte", "add", ...names, "-y", "-o"), app, {
    REGISTRY_URL: registry,
  });

const appCss = (app: string) =>
  readFileSync(path.join(app, "src", "app.css"), "utf8");

/** Every CSS file the build wrote, joined. */
function builtCss(app: string): string {
  const out: string[] = [];
  const walk = (dir: string) => {
    if (!existsSync(dir)) return;
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".css")) out.push(readFileSync(p, "utf8"));
    }
  };
  walk(path.join(app, "build"));
  return out.join("\n");
}

/** Removes each `@keyframes <name> { … }` rule whose name starts with `prefix`. */
function deleteKeyframes(css: string, prefix: string): string {
  let out = css;
  for (;;) {
    const at = out.search(new RegExp(`[ \\t]*@keyframes ${prefix}[\\w-]* \\{`));
    if (at === -1) return out;
    let depth = 0;
    let end = out.indexOf("{", at);
    for (; end < out.length; end++) {
      if (out[end] === "{") depth++;
      else if (out[end] === "}" && --depth === 0) break;
    }
    out = out.slice(0, at) + out.slice(end + 1).replace(/^\n/, "");
  }
}

/** The custom property names of a top-level block. */
const varNames = (css: string, prelude: string) =>
  [
    ...declarations(
      blocks(css).find((b) => b.prelude === prelude)?.body ?? "",
    ).keys(),
  ].sort();

/** The scratch page: the theme's own animation and a component's own use of an old name. */
function writePage(app: string, frame: string) {
  writeFileSync(
    path.join(app, "src", "lib", "Fade.svelte"),
    `<div class="fade">Fades in.</div>\n\n<style>\n  .fade {\n    animation-name: ${frame};\n    animation-duration: 1s;\n  }\n</style>\n`,
  );
  writeFileSync(
    path.join(app, "src", "routes", "+page.svelte"),
    `<script lang="ts">
  import Fade from "#lib/Fade.svelte";
  import { Button } from "#lib/components/ui/button";
  import * as Field from "#lib/components/ui/field";
  import { Lockup } from "#lib/components/ui/four-dot";
  import { Input } from "#lib/components/ui/input";
</script>

<h1><Lockup /></h1>
<div class="animate-enter">Enters.</div>
<Fade />
<Field.Field>
  <Field.Label>Name</Field.Label>
  <Input />
</Field.Field>
<Button>Save</Button>
`,
  );
}

type Upgraded = {
  before: { css: string; build: Result; built: string };
  add: Result;
  build: Result;
  check: Result;
  css: string;
  built: string;
};

/** A v0.11.0 app, built, then updated by `steps`, then built again. */
async function upgrade(
  name: string,
  steps: (app: string) => Promise<Result>,
): Promise<Upgraded> {
  const app = await freshApp(name);
  const old = await add(app, OLD_R(), ["pluto-theme", ...SET]);
  if (old.code !== 0) throw new Error(`v0.11.0 add failed:\n${old.output}`);
  writePage(app, "pluto-enter");
  const firstBuild = await run(bin(app, "vite", "build"), app);
  const before = {
    css: appCss(app),
    build: firstBuild,
    built: builtCss(app),
  };
  const updated = await steps(app);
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
  return {
    before,
    add: updated,
    build,
    check,
    css: appCss(app),
    built: builtCss(app),
  };
}

describe("020 test 11: the upgrade from v0.11.0, as the guide says", () => {
  let follows: Upgraded;
  let skips: Upgraded;

  beforeAll(async () => {
    [follows, skips] = await Promise.all([
      upgrade("follows", async (app) => {
        // Step 1: rename the app's own uses first.
        writePage(app, "kuiper-enter");
        // Step 2: update the theme and the parts.
        const r = await add(app, NEW_R(), ["kuiper-theme", ...SET]);
        // Step 4: delete the four dead rules.
        writeFileSync(
          path.join(app, "src", "app.css"),
          deleteKeyframes(appCss(app), "pluto-"),
        );
        return r;
      }),
      upgrade("skips", (app) => add(app, NEW_R(), ["kuiper-theme", ...SET])),
    ]);
  }, 290_000);

  test("both v0.11.0 apps build, and their built CSS holds @keyframes pluto-enter", () => {
    for (const r of [follows, skips]) {
      expect(r.before.build.code, r.before.build.output).toBe(0);
      expect(r.before.built).toMatch(/@keyframes\s*pluto-enter\b/);
    }
  });

  test("the app that follows the guide: the add exits 0, svelte-check reports 0 errors, and it builds", () => {
    expect(follows.add.code, follows.add.output).toBe(0);
    const completed = /COMPLETED \d+ FILES (\d+) ERRORS/.exec(
      follows.check.output,
    );
    expect(completed?.[1], follows.check.output).toBe("0");
    expect(follows.build.code, follows.build.output).toBe(0);
  });

  test("its built CSS holds kuiper-enter and kuiper-mark-dock, its component names kuiper-enter, and no pluto- keyframe is left", () => {
    expect(follows.built).toMatch(/@keyframes\s*kuiper-enter\b/);
    expect(follows.built).toMatch(/@keyframes\s*kuiper-mark-dock\b/);
    expect(follows.built).toMatch(/animation-name:\s*kuiper-enter\b/);
    expect(follows.built).not.toMatch(/@keyframes\s*pluto-/);
  });

  test("its app.css holds each @keyframes kuiper- once, names kuiper-enter in --animate-enter, and keeps every :root and .dark variable", () => {
    for (const frame of OLD_FRAMES.map((f) => f.replace("pluto-", "kuiper-")))
      expect(
        follows.css.match(new RegExp(`@keyframes ${frame} \\{`, "g")),
        frame,
      ).toHaveLength(1);
    expect(follows.css).not.toMatch(/@keyframes pluto-/);
    expect(follows.css).toMatch(/--animate-enter:\s*kuiper-enter\b/);
    for (const block of [":root", ".dark"]) {
      const after = new Set(varNames(follows.css, block));
      expect(
        varNames(follows.before.css, block).filter((n) => !after.has(n)),
        block,
      ).toEqual([]);
    }
  });

  test("the app that skips step 1: the add exits 0 and it builds, but its own pluto-enter has left the built CSS, silently", () => {
    expect(skips.add.code, skips.add.output).toBe(0);
    expect(skips.build.code, skips.build.output).toBe(0);
    for (const frame of OLD_FRAMES)
      expect(skips.css, frame).toContain(`@keyframes ${frame} {`);
    expect(skips.built).not.toMatch(/@keyframes\s*pluto-enter\b/);
    expect(skips.built).toMatch(/animation-name:\s*pluto-enter\b/);
  });
});

describe("020 test 12: one control at a time", () => {
  let r: { add: Result; build: Result; html: string };

  beforeAll(async () => {
    const app = await freshApp("one-control");
    const old = await add(app, OLD_R(), ["pluto-theme", ...SET]);
    if (old.code !== 0) throw new Error(`v0.11.0 add failed:\n${old.output}`);
    writePage(app, "pluto-enter");
    const updated = await add(app, NEW_R(), ["input"]);
    const build = await run(bin(app, "vite", "build"), app);
    const index = path.join(app, "build", "index.html");
    r = {
      add: updated,
      build,
      html: existsSync(index) ? readFileSync(index, "utf8") : "",
    };
  }, 200_000);

  test("only add input from /r: the app builds, and the old field's label names the new input", () => {
    expect(r.add.code, r.add.output).toBe(0);
    expect(r.build.code, r.build.output).toBe(0);
    // An attribute's value may hold ">" (a class such as has-[>…]), and the
    // server render puts hydration markers inside the label.
    const attrs = `(?:[^>"]|"[^"]*")*`;
    const label = new RegExp(
      `<label${attrs}\\sfor="([^"]+)"${attrs}>(?:\\s|<!--[^>]*-->)*Name`,
    ).exec(r.html)?.[1];
    expect(label, r.html.slice(0, 4000)).toBeTruthy();
    expect(r.html).toMatch(new RegExp(`<input${attrs}\\sid="${label}"`));
  });
});

describe("020 test 13: the alias installs the theme", () => {
  let viaAlias: { add: Result; css: string };
  let direct: { add: Result; css: string };

  beforeAll(async () => {
    const [a, b] = await Promise.all([freshApp("alias"), freshApp("direct")]);
    const [ra, rb] = await Promise.all([
      add(a, NEW_R(), ["pluto-theme"]),
      add(b, NEW_R(), ["kuiper-theme"]),
    ]);
    viaAlias = { add: ra, css: appCss(a) };
    direct = { add: rb, css: appCss(b) };
  }, 200_000);

  test("add pluto-theme exits 0, and app.css is byte-identical to add kuiper-theme's", () => {
    expect(viaAlias.add.code, viaAlias.add.output).toBe(0);
    expect(direct.add.code, direct.add.output).toBe(0);
    expect(viaAlias.css).toBe(direct.css);
    expect(viaAlias.css).toContain("@keyframes kuiper-enter");
  });

  // 031 T12: a fresh install holds the high-contrast block as nested
  // at-rules: the positive @supports, its attribute rule, and its @media.
  test("031 T12: a fresh app.css holds the @supports block with its nested @media", () => {
    expectContrastBlock(direct.css);
  });
});

/** 031 T12: the high-contrast block, once, written as nested at-rules. */
function expectContrastBlock(css: string): void {
  const top = blocks(css);
  const supports = top.filter(
    (b) => b.prelude === "@supports (color: light-dark(#000, #fff))",
  );
  expect(supports).toHaveLength(1);
  const inner = blocks(supports[0]!.body).map((b) => b.prelude);
  expect(inner).toEqual([
    'html[data-contrast="more"], html[data-contrast="more"] .dark',
    "@media (prefers-contrast: more)",
  ]);
  expect(supports[0]!.body.toLowerCase()).toContain(
    "--primary: light-dark(#1d2ab8, #95b2ff)",
  );
  expect(css).toMatch(/html\[data-contrast="more"\] \.glass\s*\{/);
}

/**
 * 029 T17: an app installed at v0.11.0 (the last release published before 0.13.0,
 * `020d`), set up per the guide's step 2, then `add kuiper-theme theme alert
 * read-token` from /r. Its source keeps no stale hex, the three legacy rules
 * hold pairs, a second add changes nothing, and its production build keeps
 * the pairs. Mutation: the same app built without step 2's line lowers them.
 */
describe("029 T17: an upgraded app, built for production", () => {
  const PARTS = ["theme", "alert", "read-token"];
  const VITE_LINE = `css: { lightningcss: { exclude: Features.LightDark } },`;
  const FALLBACK = "@supports not (color: light-dark(#000, #fff))";
  const LEGACY = [
    ".dark .surface-ink",
    '.dark [data-mode="expressive"], [data-mode="expressive"].dark',
    '.dark [data-mode="productive"], [data-mode="productive"].dark',
  ];
  let r: {
    add: Result;
    second: Result;
    third: Result;
    css: string;
    again: string;
    thrice: string;
    build: Result;
    built: string;
    lowered: string;
    loweredBuild: Result;
    flag: string;
  };

  /**
   * An app from before 0.13.0: the kit3 fixture's vite.config.ts follows the
   * install guide since 022bi, so the copy's is set back to the fixture's
   * from before, without the guide's import and line.
   */
  function beforeTheGuide(app: string): void {
    writeFileSync(
      path.join(app, "vite.config.ts"),
      `import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tailwindcss(), sveltekit({ adapter: adapter() })],
});
`,
    );
  }

  /** Guide step 2: lightningcss as a devDependency, and the one line. */
  async function stepTwo(app: string, exclude: boolean): Promise<void> {
    const added = await run(
      [process.execPath, "add", "-d", "lightningcss@1.33.0"],
      app,
    );
    if (added.code !== 0) throw new Error(`bun add failed:\n${added.output}`);
    const file = path.join(app, "vite.config.ts");
    let config = readFileSync(file, "utf8");
    config = `import { Features } from "lightningcss";\n${config}`;
    if (exclude)
      config = config.replace(
        "export default defineConfig({",
        `export default defineConfig({\n  ${VITE_LINE}`,
      );
    writeFileSync(file, config);
  }

  async function upgraded(name: string, exclude: boolean) {
    const app = await freshApp(name);
    beforeTheGuide(app);
    const old = await add(app, OLD_R(), ["pluto-theme", ...PARTS]);
    if (old.code !== 0) throw new Error(`v0.11.0 add failed:\n${old.output}`);
    await stepTwo(app, exclude);
    const updated = await add(app, NEW_R(), ["kuiper-theme", ...PARTS]);
    return { app, updated };
  }

  beforeAll(async () => {
    const [kept, lowered] = await Promise.all([
      upgraded("scheme-kept", true),
      upgraded("scheme-lowered", false),
    ]);
    const css = appCss(kept.app);
    const second = await add(kept.app, NEW_R(), ["kuiper-theme", ...PARTS]);
    const again = appCss(kept.app);
    const third = await add(kept.app, NEW_R(), ["kuiper-theme", ...PARTS]);
    const thrice = appCss(kept.app);
    const [build, loweredBuild] = await Promise.all([
      run(bin(kept.app, "vite", "build"), kept.app),
      run(bin(lowered.app, "vite", "build"), lowered.app),
    ]);
    const flag = await run(
      [
        process.execPath,
        "-e",
        'import { Features } from "lightningcss"; console.log(Features.LightDark);',
      ],
      kept.app,
    );
    r = {
      add: kept.updated,
      second,
      third,
      css,
      again,
      thrice,
      build,
      built: builtCss(kept.app),
      lowered: builtCss(lowered.app),
      loweredBuild,
      flag: flag.output.trim(),
    };
  }, 290_000);

  test("the add and the second add exit 0, and the second leaves app.css byte-identical", () => {
    expect(r.add.code, r.add.output).toBe(0);
    expect(r.second.code, r.second.output).toBe(0);
    // 031b: in an app upgraded from v0.11.0, the CLI appends `glass`'s
    // three new lines after its `&::after` rule, so the rule ends in a
    // custom property with no semicolon. postcss reads the newline before
    // `}` as part of that property's value, and the second add's in-place
    // replacement drops it. Only that newline may go; anything else fails.
    // The change review's finding 8: the pattern matches exactly once, and
    // a third add changes nothing, so the CLI has settled.
    const ending = /(\n\t--[\w-]+: [^;{}\n]+)\n}/g;
    expect([...r.css.matchAll(ending)]).toHaveLength(1);
    expect(r.again).toBe(r.css.replace(ending, "$1}"));
    expect(r.third.code, r.third.output).toBe(0);
    expect(r.thrice).toBe(r.again);
  });

  test("outside the fallback, no variable the 0.13.0 item declares holds a bare hex that differs from :root's", () => {
    const top = blocks(r.css);
    const root = declarations(top.find((b) => b.prelude === ":root")!.body);
    // The names the 0.13.0 item declares; v0.11.0's four dead --syntax-*
    // names stay in an upgraded app, and nothing reads them (guide step 5).
    const theme = (
      JSON.parse(readFileSync(path.join(REPO, "registry.json"), "utf8"))
        .items as { name: string; cssVars: { light: object }; css: object }[]
    ).find((i) => i.name === "kuiper-theme")!;
    const declared = new Set([
      ...Object.keys(theme.cssVars.light).map((k) => `--${k}`),
      ...Object.keys((theme.css as Record<string, object>)[":root"]),
    ]);
    const wrong: string[] = [];
    for (const block of top) {
      if (block.prelude.startsWith("@")) continue;
      for (const [name, value] of declarations(block.body)) {
        if (!declared.has(name) || name === "--ink-ground") continue;
        const v = value.trim().toLowerCase();
        if (
          /^#[0-9a-f]{3,8}$/.test(v) &&
          v !== root.get(name)!.trim().toLowerCase()
        )
          wrong.push(`${block.prelude} ${name}: ${value}`);
      }
    }
    expect(wrong).toEqual([]);
    expect(top.filter((b) => b.prelude === FALLBACK)).toHaveLength(1);
  });

  test("the three legacy rules hold pairs; @theme inline holds --color-<name> for every colour, the tints included; no @property", () => {
    const top = blocks(r.css);
    for (const selector of LEGACY) {
      const block = top.find((b) => b.prelude === selector);
      expect(block, selector).toBeDefined();
      for (const value of declarations(block!.body).values())
        expect(value).toContain("light-dark(");
    }
    const theme = top.find((b) => b.prelude === "@theme inline")!;
    const themed = declarations(theme.body);
    const root = declarations(top.find((b) => b.prelude === ":root")!.body);
    const colours = [...root.keys()].filter((n) =>
      /^light-dark\(|^#/.test(root.get(n)!.trim()),
    );
    expect(colours.length).toBeGreaterThan(60);
    const missing = colours
      .filter((n) => !/^--(field|glass|surface|ink-ground|_)/.test(n))
      .filter((n) => themed.get(`--color-${n.slice(2)}`) !== `var(${n})`);
    expect(missing).toEqual([]);
    for (const name of ["destructive-tint", "success-tint"])
      expect(themed.get(`--color-${name}`)).toBe(`var(--${name})`);
    expect(r.css).not.toContain("@property");
  });

  test("the app builds, its :root keeps light-dark(, no declaration holds --lightningcss-light, and the fallback is there", () => {
    expect(r.build.code, r.build.output).toBe(0);
    expect(r.built).toMatch(/--background:\s*light-dark\(/);
    expect(r.built).not.toContain("--lightningcss-light");
    expect(r.built).toMatch(
      /@supports not \(color:\s*light-dark\(#000,\s*#fff\)\)/,
    );
  });

  // 031 T12: the upgraded app holds the block, and its production build
  // keeps it, its media query and its pairs unlowered.
  test("031 T12: app.css holds the high-contrast block; the build keeps @supports, prefers-contrast: more and the pairs", () => {
    expectContrastBlock(r.css);
    expect(r.built).toMatch(
      /@supports \(color:\s*light-dark\(#000,\s*#fff\)\)/,
    );
    expect(r.built).toMatch(/prefers-contrast:\s*more/);
    expect(r.built).toMatch(/--primary:\s*light-dark\(#1d2ab8,\s*#95b2ff\)/);
  });

  test("the built CSS holds .bg-destructive-tint, which alert paints", () => {
    expect(r.built).toContain(".bg-destructive-tint");
  });

  test("the app's own Features.LightDark is 1048576, the value Vite's copy reads", () => {
    expect(r.flag).toBe("1048576");
  });

  test("mutation: the same app without step 2's line holds --lightningcss-light in --background", () => {
    expect(r.loweredBuild.code, r.loweredBuild.output).toBe(0);
    expect(r.lowered).toMatch(/--background:\s*var\(--lightningcss-light/);
  });
});
