/**
 * 031b test 4 (decision 16): the theme is translucent only in its layers.
 * `src/app.css`, `kuiper.css`, the `kuiper-theme` item's CSS in
 * `registry.json`, and the site's `site.css` hold no translucent
 * declaration outside the scrim's and the glass's own: a colour with an
 * alpha strictly between 0 and 1, a `color-mix(… transparent)`, a fading
 * mask, a backdrop filter, or an opacity between 0 and 1 outside
 * `@keyframes`. Read with postcss, which the unit tests already use.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import {
  inTheLayers,
  translucentDeclaration,
  translucentIn,
} from "../helpers/depth-css.ts";

type Tree = { [key: string]: string | Tree };

/** The item's CSS tree as CSS text, as the CLI writes it into an app. */
function print(tree: Tree, indent = ""): string {
  return Object.entries(tree)
    .map(([key, value]) =>
      typeof value === "string"
        ? `${indent}${key}: ${value};`
        : key.startsWith("@") && Object.keys(value).length === 0
          ? `${indent}${key};`
          : `${indent}${key} {\n${print(value, `${indent}  `)}\n${indent}}`,
    )
    .join("\n");
}

const theme = (
  JSON.parse(readFileSync("registry.json", "utf8")).items as {
    name: string;
    cssVars: Record<string, Record<string, string>>;
    css: Tree;
  }[]
).find((i) => i.name === "kuiper-theme")!;

const SOURCES: [string, string][] = [
  ["src/app.css", readFileSync("src/app.css", "utf8")],
  [
    "static/r/tokens/kuiper.css",
    readFileSync("static/r/tokens/kuiper.css", "utf8"),
  ],
  [
    "kuiper-theme's cssVars",
    [
      `:root {\n${Object.entries(theme.cssVars.light)
        .map(([k, v]) => `--${k}: ${v};`)
        .join("\n")}\n}`,
      `.dark {\n${Object.entries(theme.cssVars.dark)
        .map(([k, v]) => `--${k}: ${v};`)
        .join("\n")}\n}`,
    ].join("\n"),
  ],
  ["kuiper-theme's css", print(theme.css)],
  ["src/lib/site/site.css", readFileSync("src/lib/site/site.css", "utf8")],
];

describe("031b test 4: the theme is translucent only in its layers", () => {
  test.each(SOURCES)("%s", (_, css) => {
    const outside = translucentIn(css)
      .filter((f) => !inTheLayers(f))
      .map((f) => `${f.path.join(" > ")} { ${f.prop}: ${f.value} } (${f.why})`);
    expect(outside).toEqual([]);
  });

  test("the scrim and the glass are read, and allowed", () => {
    const app = translucentIn(SOURCES[0]![1]);
    expect(app.filter((f) => /^--scrim$/.test(f.prop)).length).toBeGreaterThan(
      0,
    );
    expect(
      app.filter((f) => f.path.includes("@utility glass")).length,
    ).toBeGreaterThan(0);
    expect(app.filter((f) => !inTheLayers(f))).toEqual([]);
  });

  // The reader, on decision 16's forms: each is found, and each opaque or
  // clear twin is not.
  test.each([
    ["background-color", "#0b0f171a"],
    ["border-color", "#0b08"],
    ["color", "rgba(0, 0, 0, 0.5)"],
    ["color", "hsla(0 0% 0% / 50%)"],
    ["color", "rgb(0 0 0 / 0.2)"],
    ["color", "oklch(0.5 0.1 200 / 0.3)"],
    ["color", "oklch(from currentColor l c h / calc(alpha * .2))"],
    [
      "--border",
      "color-mix(in srgb, var(--field-1-foreground) 24%, transparent)",
    ],
    ["mask-image", "linear-gradient(to bottom, black, transparent)"],
    ["backdrop-filter", "blur(2px)"],
    ["-webkit-backdrop-filter", "blur(2px)"],
    ["opacity", "0.5"],
    ["opacity", "50%"],
  ])("%s: %s is translucent", (prop, value) => {
    expect(translucentDeclaration(prop, value)).not.toBeNull();
  });

  test.each([
    ["background-color", "#0b0f17"],
    ["background-color", "#0b0f1700"],
    ["background-color", "#0b0f17ff"],
    ["color", "rgb(0 0 0 / 1)"],
    ["color", "rgba(0, 0, 0, 0)"],
    ["color", "transparent"],
    [
      "--border",
      "color-mix(in srgb, var(--field-1-foreground) 24%, var(--field-1))",
    ],
    [
      "mask",
      "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
    ],
    ["backdrop-filter", "none"],
    ["opacity", "0"],
    ["opacity", "1"],
    ["background", "var(--thumb-light) center / cover no-repeat"],
  ])("%s: %s is not", (prop, value) => {
    expect(translucentDeclaration(prop, value)).toBeNull();
  });

  test("an opacity inside @keyframes is motion, not depth", () => {
    expect(translucentIn("@keyframes x { from { opacity: 0.5 } }").length).toBe(
      0,
    );
  });
});

/**
 * The change review's finding 4: layerchart draws `.lc-brush-range` above the
 * marks (`z-index: 10`), so a fill there covers the data under the
 * selection. `chart-container` draws it unfilled, with the control edge.
 */
describe("031b: the chart's brush range is unfilled, with a solid edge", () => {
  const source = readFileSync(
    "src/lib/registry/ui/chart/chart-container.svelte",
    "utf8",
  );
  const brush = [...source.matchAll(/\[&_\.lc-brush-range\]:([^\s"]+)/g)].map(
    (m) => m[1]!,
  );

  test("no fill but transparent, and an edge in border-input", () => {
    expect(brush.filter((c) => /^bg-/.test(c))).toEqual(["bg-transparent"]);
    expect(brush).toContain("border");
    expect(brush).toContain("border-input");
  });
});

/**
 * The change review's finding 7: decision 3 lets a glass root paint its
 * tint, edge, rim, shadow, blur and `::after` light, not container opacity,
 * an `opacity()` filter or a blend mode.
 */
describe("031b: what a glass root may paint", () => {
  const glass = (property: string, value: string, pseudo = "") => ({
    element: "div.glass",
    pseudo,
    property,
    value,
    layer: { kind: "glass" as const, element: "div.glass", self: true },
    path: "body > div",
  });

  test("its tint, shadow, blur and ::after light pass", async () => {
    const { allowed } = await import("../e2e/depth.ts");
    expect(allowed(glass("background-color", "rgba(0, 0, 0, 0.4)"))).toBe(true);
    expect(allowed(glass("box-shadow", "rgba(0, 0, 0, 0.2) 0px 1px 2px"))).toBe(
      true,
    );
    expect(allowed(glass("backdrop-filter", "blur(12px)"))).toBe(true);
    expect(allowed(glass("opacity", "0.5", "::after"))).toBe(true);
  });

  test("container opacity, an opacity() filter and a blend mode fail", async () => {
    const { allowed } = await import("../e2e/depth.ts");
    expect(allowed(glass("opacity", "0.5"))).toBe(false);
    expect(allowed(glass("filter", "opacity(0.5)"))).toBe(false);
    expect(allowed(glass("mix-blend-mode", "multiply"))).toBe(false);
  });
});
