/**
 * 022bp: the apps this repository builds as an installed app would be built
 * follow the install guide's Lightning CSS step (029 decision 8). The three
 * smoke fixtures and the cost app import `lightningcss`, so each declares it
 * at the version the guide pins, and its lock resolves that version. The
 * guide's vite.config.ts lines are held word for word: kit3's and kit2's by
 * `site-add`'s equality, kit3-node's and the cost app's here.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { lockVersions } from "../../scripts/cost/items.ts";
import { LIGHTNINGCSS, VITE_LINE } from "../../src/lib/site/start/install.ts";

const FIXTURES = path.join("tests", "smoke", "fixtures");
const APPS = {
  kit3: path.join(FIXTURES, "kit3"),
  kit2: path.join(FIXTURES, "kit2"),
  "kit3-node": path.join(FIXTURES, "kit3-node"),
  "the cost app": path.join("scripts", "cost", "app"),
};
const read = (dir: string, file: string) =>
  readFileSync(path.join(dir, file), "utf8");

/** The version the guide's `bun add -d` line pins. */
const pinned = /^bun add -d lightningcss@(\S+)$/m.exec(LIGHTNINGCSS)?.[1];

/** The guide's Lightning CSS step: its import, then its whole `css:` block. */
const guide = VITE_LINE.split("\n");
const step = [
  guide.find((l) => l.startsWith("import ") && l.includes("lightningcss"))!,
  ...guide.slice(
    guide.indexOf("  css: {"),
    guide.indexOf("  },", guide.indexOf("  css: {")) + 1,
  ),
];

/** `lines`, each found whole in `text`, in order. */
function inOrder(text: string, lines: string[]) {
  const own = text.split("\n");
  let at = -1;
  for (const line of lines) {
    const next = own.indexOf(line, at + 1);
    expect(next, line).toBeGreaterThan(at);
    at = next;
  }
}

describe("022bp: the fixtures and the cost app take the guide's lightningcss line", () => {
  test("the guide pins one version, and its step is the import and the css block", () => {
    expect(pinned).toMatch(/^\d+\.\d+\.\d+$/);
    expect(step).toEqual([
      'import { Features } from "lightningcss";',
      "  css: {",
      "    // Keep light-dark() as written, so",
      "    // data-scheme works in production.",
      "    lightningcss: {",
      "      exclude: Features.LightDark,",
      "    },",
      "  },",
    ]);
  });

  for (const [name, dir] of Object.entries(APPS))
    test(`${name} imports lightningcss, declares it at the guide's version, and its lock agrees`, () => {
      expect(read(dir, "vite.config.ts")).toContain(step[0]!);
      const pkg = JSON.parse(read(dir, "package.json"));
      expect(pkg.devDependencies?.lightningcss).toBe(pinned);
      expect(pkg.dependencies?.lightningcss).toBeUndefined();
      expect(
        lockVersions(path.resolve(dir, "bun.lock")).get("lightningcss"),
      ).toBe(pinned);
      // The lock's own workspace declaration, not only a resolved package
      // (022bp's review, Low 4).
      expect(read(dir, "bun.lock")).toContain(`"lightningcss": "${pinned}"`);
    });

  test("kit3-node's vite.config.ts holds every line of the guide's block, in order, with its adapter", () => {
    const block = VITE_LINE.replace(
      "sveltekit()",
      "sveltekit({ adapter: adapter() })",
    )
      .split("\n")
      .filter((l) => l.trim() !== "");
    expect(block.length).toBeGreaterThan(step.length);
    inOrder(read(APPS["kit3-node"], "vite.config.ts"), block);
  });

  test("the cost app's vite.config.ts holds the guide's step, word for word, in order", () => {
    inOrder(read(APPS["the cost app"], "vite.config.ts"), step);
  });
});
