/**
 * 029d T1: the colours work inside a shadow root that loads the app's
 * stylesheet. The real `add kuiper-theme` into a copy of the kit3 app, built
 * for production as the fixture stands, with the install guide's Lightning
 * CSS line (029 decision 8; the fixtures hold it since 022bi), served, and
 * read in Chromium, Firefox and WebKit.
 *
 * Each case puts four twins in the page and the same four inside a host's
 * shadow root, which loads the page's own stylesheets by `<link>`. Inside a
 * shadow root `:root` matches nothing and `:host` matches the host, so a
 * colour the stylesheet declares under `:host` (as Tailwind prints the CLI's
 * derived `--<name>: var(--<name>)`) refers to itself and is unset. With the
 * item's `--<name>: initial` lines nothing declares it there, so it inherits
 * from the page around the host, and each shadow twin paints as its page
 * twin.
 *
 * 022bi: the same page proves the fixture's build keeps `light-dark()`. A
 * `data-scheme` part paints the other scheme's accent, in three engines.
 * Lowered by Vite's minifier, it would paint the page's.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, firefox, webkit, type BrowserType } from "@playwright/test";
import { readTokens, resolveColor } from "../../scripts/tokens.ts";
import { bin, freePort, run, startDevServer, waitFor200 } from "./process.ts";

const REPO = process.cwd();
const scratch = mkdtempSync(path.join(tmpdir(), "kuiper-smoke-shadow-"));
const port = freePort();
let server: ReturnType<typeof startDevServer> | undefined;
let site: ReturnType<typeof Bun.serve> | undefined;

const TWINS = [
  "bg-accent text-code-keyword",
  "bg-sunken border border-border",
  "surface-sunken",
  "bg-background text-foreground ring-1 ring-ring",
];
const CASES: [id: string, wrapper: string][] = [
  ["plain", "<div>"],
  ["dark-part", '<div data-scheme="dark">'],
  ["light-part", '<div data-scheme="light">'],
  ["ink", '<div class="surface-ink">'],
  ["sunken", '<div class="surface-sunken">'],
];
const twins = TWINS.map(
  (classes, i) => `<div data-twin="${i}" class="${classes}">x</div>`,
).join("");
const PAGE = CASES.map(
  ([id, open]) =>
    `${open.replace(">", ` data-case="${id}">`)}${twins}<div class="host"></div></div>`,
).join("\n");

type Paint = Record<string, string>;
type Reading = { case: string; twin: number; page: Paint; shadow: Paint };

beforeAll(async () => {
  server = startDevServer(REPO, port, path.join(scratch, "vite-dev.log"));
  await waitFor200(
    `http://localhost:${port}/r/styles/maia/index.json`,
    60_000,
    server,
  );
  const app = path.join(scratch, "kit3");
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
  const add = await run(
    bin(REPO, "shadcn-svelte", "add", "kuiper-theme", "-y", "-o"),
    app,
    { REGISTRY_URL: `http://localhost:${port}/r` },
  );
  if (add.code !== 0) throw new Error(`add failed:\n${add.output}`);
  writeFileSync(path.join(app, "src", "routes", "+page.svelte"), PAGE);
  const build = await run(bin(app, "vite", "build"), app);
  if (build.code !== 0) throw new Error(`vite build failed:\n${build.output}`);
  const root = path.join(app, "build");
  site = Bun.serve({
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      let file = path.join(root, decodeURIComponent(url.pathname));
      if (url.pathname.endsWith("/")) file = path.join(file, "index.html");
      const f = Bun.file(file);
      return (await f.exists())
        ? new Response(f)
        : new Response("not found", { status: 404 });
    },
  });
}, 280_000);

afterAll(async () => {
  site?.stop(true);
  server?.kill();
  await server?.exited;
  rmSync(scratch, { recursive: true, force: true });
});

/** Every twin's paint in the page and in its shadow root, in one engine. */
async function read(
  engine: BrowserType,
  scheme: "light" | "dark",
  forced = false,
): Promise<Reading[]> {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage();
    if (forced) await page.emulateMedia({ forcedColors: "active" });
    await page.goto(`http://localhost:${site!.port}/`);
    await page.locator('[data-case="plain"]').waitFor();
    return await page.evaluate(async (scheme) => {
      const html = document.documentElement;
      html.setAttribute("data-scheme", scheme);
      html.classList.toggle("dark", scheme === "dark");
      const sheets = [
        ...document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
      ].map((l) => l.href);
      const loads: Promise<unknown>[] = [];
      for (const host of document.querySelectorAll(".host")) {
        const root = host.attachShadow({ mode: "open" });
        for (const href of sheets) {
          const link = document.createElement("link");
          link.rel = "stylesheet";
          link.href = href;
          loads.push(
            new Promise((done) => {
              link.onload = done;
              link.onerror = done;
            }),
          );
          root.append(link);
        }
        for (const twin of host.parentElement!.querySelectorAll(
          ":scope > [data-twin]",
        ))
          root.append(twin.cloneNode(true));
      }
      await Promise.all(loads);
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );
      const paint = (el: Element) => {
        const s = getComputedStyle(el);
        return {
          background: s.backgroundColor,
          color: s.color,
          border: s.borderTopColor,
          shadow: s.boxShadow,
        };
      };
      const out = [];
      for (const part of document.querySelectorAll("[data-case]")) {
        const shadow = part.querySelector(".host")!.shadowRoot!;
        for (const twin of part.querySelectorAll(":scope > [data-twin]")) {
          const i = twin.getAttribute("data-twin")!;
          out.push({
            case: part.getAttribute("data-case")!,
            twin: Number(i),
            page: paint(twin),
            shadow: paint(shadow.querySelector(`[data-twin="${i}"]`)!),
          });
        }
      }
      return out;
    }, scheme);
  } finally {
    await browser.close();
  }
}

/** The readings whose shadow twin does not paint as its page twin. */
const unlike = (readings: Reading[]) =>
  readings
    .filter((r) => JSON.stringify(r.page) !== JSON.stringify(r.shadow))
    .map(
      (r) =>
        `${r.case} ${TWINS[r.twin]}: page ${JSON.stringify(r.page)}, shadow ${JSON.stringify(r.shadow)}`,
    );

const tokens = readTokens();
const rgb = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${r}, ${g}, ${b})`;
};

/** One engine's readings in one scheme, read once and shared by its tests. */
const readings = new Map<string, Promise<Reading[]>>();
const readOnce = (
  name: string,
  engine: BrowserType,
  scheme: "light" | "dark",
) => {
  const key = `${name} ${scheme}`;
  if (!readings.has(key)) readings.set(key, read(engine, scheme));
  return readings.get(key)!;
};

describe.each([
  ["Chromium", chromium],
  ["Firefox", firefox],
  ["WebKit", webkit],
] as const)("%s", (name, engine) => {
  for (const scheme of ["light", "dark"] as const)
    test(`${scheme}: every shadow twin paints as its page twin, in 5 cases`, async () => {
      const readings = await readOnce(name, engine, scheme);
      expect(readings).toHaveLength(CASES.length * TWINS.length);
      expect(unlike(readings)).toEqual([]);
      for (const r of readings)
        if (TWINS[r.twin]!.includes("bg-"))
          expect(r.shadow.background, `${r.case} ${TWINS[r.twin]}`).not.toBe(
            "rgba(0, 0, 0, 0)",
          );
      const plain = readings.find((r) => r.case === "plain" && r.twin === 0)!;
      expect(plain.shadow.background).toBe(
        rgb(resolveColor(tokens, scheme, "accent")),
      );
      expect(plain.shadow.color).toBe(
        rgb(resolveColor(tokens, scheme, tokens.code.keyword!)),
      );
    }, 60_000);

  // 022bi: the fixture's build keeps light-dark(), so a scope switches. In a
  // light page the dark part paints the dark accent; in a dark page the light
  // part paints the light one.
  test("a data-scheme part paints the other scheme's accent, in a light page and in a dark page", async () => {
    const accent = (readings: Reading[], part: string): [string, string] => {
      const r = readings.find((r) => r.case === part && r.twin === 0)!;
      return [r.page.background, r.shadow.background];
    };
    const [light, dark] = await Promise.all([
      readOnce(name, engine, "light"),
      readOnce(name, engine, "dark"),
    ]);
    const darkAccent = rgb(resolveColor(tokens, "dark", "accent"));
    const lightAccent = rgb(resolveColor(tokens, "light", "accent"));
    expect(darkAccent).not.toBe(lightAccent);
    expect(accent(light, "plain")).toEqual([lightAccent, lightAccent]);
    expect(accent(light, "dark-part")).toEqual([darkAccent, darkAccent]);
    expect(accent(dark, "plain")).toEqual([darkAccent, darkAccent]);
    expect(accent(dark, "light-part")).toEqual([lightAccent, lightAccent]);
  }, 120_000);
});

test("Chromium under forced colours: every shadow twin paints as its page twin", async () => {
  const readings = await read(chromium, "light", true);
  expect(readings).toHaveLength(CASES.length * TWINS.length);
  expect(unlike(readings)).toEqual([]);
}, 60_000);
