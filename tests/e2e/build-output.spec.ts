/**
 * 015 decision 24: every check that reads `build/`. Playwright's webServer
 * has run `bun run build` before any e2e file, so the output exists here; no
 * unit test reads it. This file opens no page, and runs in the light project
 * only (`playwright.config.ts`).
 */
import { expect, test } from "../test.ts";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { withListedItems } from "../../src/lib/site/items.ts";
import path from "node:path";
import { apiTables } from "../../src/lib/site/api.server.ts";
import { CITATION_PATTERNS } from "../../src/lib/site/citations.ts";
import { DOORS } from "../../src/lib/site/doors.ts";
import { filesYouOwn } from "../../src/lib/site/files.ts";
import { isPairFile, shownSource } from "../../src/lib/site/shown-source.ts";
import { SITE_ORIGIN } from "../../src/lib/site/site.ts";
import { SITEMAP } from "../../src/lib/site/sitemap.ts";
import {
  CODE_FACE,
  facesFor,
  TEXT_FACE,
} from "../../src/lib/site/page/text-face.ts";

const BUILD = path.resolve("build");

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

/** A built HTML file's page path: `components/button/index.html` is `/components/button/`. */
function pagePath(file: string): string {
  const rel = path.relative(BUILD, file).split(path.sep).join("/");
  return "/" + rel.replace(/index\.html$/, "");
}

test.describe("015: the pages in build/", () => {
  const html = walkFiles(BUILD).filter((f) => f.endsWith(".html"));
  const pages = html
    .map(pagePath)
    .filter(
      (p) => !/^\/(view|example|r|v\d[^/]*)\//.test(p) && p !== "/404.html",
    );

  test("criterion 2: every built page outside the machine paths is an entry of the page list", () => {
    const listed = new Set(SITEMAP.map((p) => p.path));
    expect(pages.filter((p) => !listed.has(p))).toEqual([]);
  });

  test("criterion 2: every entry of the page list has a built page", () => {
    const built = new Set(pages);
    expect(SITEMAP.map((p) => p.path).filter((p) => !built.has(p))).toEqual([]);
  });

  // 020 decision 10: the one _redirects is static/_redirects, copied whole.
  test("criterion 3: 82 of 82 components/<name>/index.html; nothing under items/, identity/ or workbench/; _redirects is static/_redirects", () => {
    const registry = withListedItems(
      JSON.parse(readFileSync("registry.json", "utf8")),
    ) as {
      items: { name: string }[];
    };
    expect(
      registry.items.filter((i) =>
        existsSync(path.join(BUILD, "components", i.name, "index.html")),
      ),
    ).toHaveLength(82);
    for (const gone of ["items", "identity", "workbench"])
      expect(existsSync(path.join(BUILD, gone)), gone).toBe(false);
    expect(readFileSync(path.join(BUILD, "_redirects"), "utf8")).toBe(
      readFileSync("static/_redirects", "utf8"),
    );
  });
});

test.describe("015: the 404 page", () => {
  test("criterion 23: build/404.html loads every asset from /_app/, holds the four door links and no field, and says noindex", () => {
    const file = path.join(BUILD, "404.html");
    expect(existsSync(file)).toBe(true);
    const text = readFileSync(file, "utf8");
    const refs = [...text.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(
      (m) => m[1],
    );
    const assets = refs.filter((r) => r.includes("_app/"));
    expect(assets.length).toBeGreaterThan(0);
    expect(assets.filter((r) => !r.startsWith("/_app/"))).toEqual([]);
    const main = /<main[\s\S]*?<\/main>/.exec(text)?.[0] ?? "";
    for (const d of DOORS) expect(main).toContain(`href="${d.path}"`);
    expect(text).not.toMatch(/\bfield-[1-4]\b/);
    expect(text).toContain('<meta name="robots" content="noindex"');
  });
});

test.describe("015: the worker's files", () => {
  test("criterion 24: build/_headers equals static/_headers", () => {
    expect(readFileSync(path.join(BUILD, "_headers"), "utf8")).toBe(
      readFileSync("static/_headers", "utf8"),
    );
  });
});

/** A built page's `<main>`, and the part a reader of the twin reads. */
function mainOf(html: string): string {
  return /<main[\s\S]*<\/main>/.exec(html)?.[0] ?? "";
}

/** Removes every element marked data-md="skip" from HTML, nesting counted. */
function withoutSkipped(html: string): string {
  let out = html;
  for (;;) {
    const at = out.search(/<([a-z0-9]+)\b[^>]*\bdata-md="skip"/i);
    if (at < 0) return out;
    const tag = /^<([a-z0-9]+)/i.exec(out.slice(at))![1];
    const re = new RegExp(`<${tag}\\b|</${tag}>`, "gi");
    re.lastIndex = at;
    let depth = 0;
    let end = out.length;
    for (let m = re.exec(out); m; m = re.exec(out)) {
      depth += m[0].startsWith("</") ? -1 : 1;
      if (depth === 0) {
        end = m.index + m[0].length;
        break;
      }
    }
    out = out.slice(0, at) + out.slice(end);
  }
}

function text(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const twinOf = (p: string) => path.join(BUILD, p, "index.md");
const pageOf = (p: string) => path.join(BUILD, p, "index.html");
/** A link at the site's address, or a root path, as a file in build/. */
function builtFile(href: string): string | null {
  const local = href.startsWith(SITE_ORIGIN)
    ? href.slice(SITE_ORIGIN.length)
    : href;
  if (!local.startsWith("/")) return null;
  const clean = local.split("#")[0];
  return path.join(BUILD, clean.endsWith("/") ? `${clean}index.html` : clean);
}

test.describe("015: the Markdown twins", () => {
  test("criterion 19: every page has index.md", () => {
    expect(
      SITEMAP.filter((p) => !existsSync(twinOf(p.path))).map((p) => p.path),
    ).toEqual([]);
  });

  test("criterion 19: each twin holds its page's headings outside data-md=skip, with the same text", () => {
    const wrong: string[] = [];
    for (const p of SITEMAP) {
      const main = withoutSkipped(mainOf(readFileSync(pageOf(p.path), "utf8")));
      const headings = [...main.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/g)]
        .map((m) =>
          text(
            withoutSkipped(
              m[2].replace(/<span[^>]*aria-hidden="true"[\s\S]*?<\/span>/g, ""),
            ),
          ),
        )
        .filter(Boolean);
      const twin = readFileSync(twinOf(p.path), "utf8");
      const outside = twin.replace(/^(`{3,})[\s\S]*?^\1/gm, "");
      const md = [...outside.matchAll(/^#{1,6} (.+)$/gm)].map((m) =>
        m[1]
          .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
          .replace(/`/g, "")
          .replace(/\*\*/g, ""),
      );
      const plain = headings.map((h) => h.replace(/`/g, ""));
      if (JSON.stringify(plain) !== JSON.stringify(md))
        wrong.push(
          `${p.path}: ${JSON.stringify(plain)} != ${JSON.stringify(md)}`,
        );
    }
    expect(wrong).toEqual([]);
  });

  test("criterion 19: each twin holds 0 HTML tags outside code spans and fences", () => {
    const wrong: string[] = [];
    for (const p of SITEMAP) {
      // The site's address is a known string: once it held the
      // `<account>` placeholder, which read as a tag.
      const twin = readFileSync(twinOf(p.path), "utf8")
        .split(SITE_ORIGIN)
        .join("")
        .replace(/^(`{3,})[\s\S]*?^\1/gm, "")
        .replace(/(`+)[\s\S]*?\1/g, "");
      const tags = twin.match(/<\/?[a-z][a-z0-9-]*\b[^>]*>/gi);
      if (tags) wrong.push(`${p.path}: ${tags.slice(0, 3).join(" ")}`);
    }
    expect(wrong).toEqual([]);
  });

  // A pair file (`do-*`, `dont-*`) renders in the Usage lists, not as a
  // page example with its code (026 decision 22; 027 decision 12).
  test("criterion 19: 82 of 82 component twins hold the shown source of each of their examples, fenced as svelte", () => {
    const registry = withListedItems(
      JSON.parse(readFileSync("registry.json", "utf8")),
    ) as {
      items: { name: string; type: string; meta: { group: string } }[];
    };
    let checked = 0;
    const wrong: string[] = [];
    for (const item of registry.items) {
      const twin = readFileSync(twinOf(`/components/${item.name}/`), "utf8");
      const dir = path.join("src/lib/site/examples", item.name);
      if (existsSync(dir))
        for (const f of readdirSync(dir).filter(
          (f) => f.endsWith(".svelte") && !isPairFile(f),
        )) {
          const shown = shownSource(
            readFileSync(path.join(dir, f), "utf8"),
          ).replace(/\n+$/, "");
          if (!twin.includes("```svelte\n" + shown + "\n```"))
            wrong.push(`${item.name}/${f}`);
        }
      checked++;
    }
    expect(checked).toBe(82);
    expect(wrong).toEqual([]);
  });

  test("criterion 19: every page links its twin and llms.txt, and both resolve", () => {
    const wrong: string[] = [];
    for (const p of SITEMAP) {
      const head = readFileSync(pageOf(p.path), "utf8").split("</head>")[0];
      const alt =
        /<link rel="alternate" type="text\/markdown" href="([^"]+)"/.exec(
          head,
        )?.[1];
      const by = /<link rel="describedby" href="([^"]+)"/.exec(head)?.[1];
      if (!alt || !existsSync(builtFile(alt)!))
        wrong.push(`${p.path}: alternate ${alt}`);
      if (!by || !existsSync(builtFile(by)!))
        wrong.push(`${p.path}: describedby ${by}`);
    }
    expect(wrong).toEqual([]);
  });
});

test.describe("015: llms.txt", () => {
  const llms = () => readFileSync(path.join(BUILD, "llms.txt"), "utf8");

  test("criterion 20: an H1, a blockquote, 4 door sections, Registry and Optional", () => {
    const t = llms();
    expect(t.startsWith("# Kuiper Design System\n\n> ")).toBe(true);
    const h2 = [...t.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    expect(h2).toEqual([...DOORS.map((d) => d.name), "Registry", "Optional"]);
  });

  test("criterion 20: it links every page's twin exactly once, and every link resolves", () => {
    const links = [...llms().matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
    for (const p of SITEMAP)
      expect(
        links.filter((l) => l === `${SITE_ORIGIN}${p.path}index.md`),
        p.path,
      ).toHaveLength(1);
    const broken = links.filter((l) => {
      const f = builtFile(l);
      return !f || !existsSync(f);
    });
    expect(broken).toEqual([]);
  });
});

test.describe("015: the search index", () => {
  const index = () =>
    JSON.parse(readFileSync(path.join(BUILD, "search.json"), "utf8")) as {
      path: string;
    }[];

  test("criterion 21: its page entries equal the page list, each path once", () => {
    const pages = index()
      .filter((e) => !e.path.includes("#"))
      .map((e) => e.path);
    expect(pages).toEqual(SITEMAP.map((p) => p.path));
    expect(new Set(index().map((e) => e.path)).size).toBe(index().length);
  });

  test("criterion 21: every anchor entry points at an element with its id on its built page", () => {
    const wrong = index()
      .filter((e) => e.path.includes("#"))
      .filter((e) => {
        const [p, id] = e.path.split("#");
        return !readFileSync(pageOf(p), "utf8").includes(`id="${id}"`);
      })
      .map((e) => e.path);
    expect(wrong).toEqual([]);
  });

  test("criterion 21: at most 30 kB gzipped", () => {
    const gz = Bun.gzipSync(
      new Uint8Array(readFileSync(path.join(BUILD, "search.json"))),
    );
    console.log(`search.json: ${(gz.length / 1024).toFixed(1)} kB gzipped`);
    expect(gz.length).toBeLessThanOrEqual(30 * 1024);
  });
});

test.describe("015: crawlers", () => {
  test("criterion 24: sitemap.xml lists every page at SITE_ORIGIN, none under /view/ or /example/; robots.txt names it", () => {
    const xml = readFileSync(path.join(BUILD, "sitemap.xml"), "utf8");
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) =>
      m[1].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"),
    );
    expect(locs).toEqual(SITEMAP.map((p) => `${SITE_ORIGIN}${p.path}`));
    expect(locs.filter((l) => /\/(view|example)\//.test(l))).toEqual([]);
    expect(readFileSync(path.join(BUILD, "robots.txt"), "utf8")).toContain(
      `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
    );
  });
});

/**
 * 015 criterion 29: the site's own words cite no internal document. Read:
 * every built page's <main> text (code removed), every twin (fences
 * removed), every API row and every file list. On /changelog/ and its twin,
 * the bare R/L rule pattern and the literal `context/` are not read.
 */
test.describe("015: public", () => {
  const WORDS = [
    "decisions.md",
    "context/",
    "reviews/",
    "spec review",
    "change review",
    "specification",
  ];
  const authors = [
    ...new Set(
      execFileSync("git", ["log", "--format=%an"], { encoding: "utf8" })
        .split("\n")
        .map((a) => a.trim())
        .filter(Boolean),
    ),
  ];

  function hits(text: string, changelog: boolean): string[] {
    const out: string[] = [];
    for (const w of WORDS) {
      if (changelog && w === "context/") continue;
      if (text.toLowerCase().includes(w.toLowerCase())) out.push(w);
    }
    for (const p of CITATION_PATTERNS) {
      if (changelog && p.name === "bare rule") continue;
      if (p.re.test(text)) out.push(p.name);
    }
    for (const a of authors) if (text.includes(a)) out.push(`author ${a}`);
    return out;
  }

  test("criterion 29: 0 matches in every page's main text, twin, API row and file list", () => {
    const wrong: string[] = [];
    for (const p of SITEMAP) {
      const changelog = p.path === "/changelog/";
      const main = mainOf(readFileSync(pageOf(p.path), "utf8"))
        .replace(/<pre[\s\S]*?<\/pre>/g, " ")
        .replace(
          /<div[^>]*data-slot="code-block"[\s\S]*?<\/pre>\s*<\/div>/g,
          " ",
        );
      for (const h of hits(text(main), changelog))
        wrong.push(`${p.path} page: ${h}`);
      const twin = readFileSync(twinOf(p.path), "utf8").replace(
        /^(`{3,})[\s\S]*?^\1/gm,
        " ",
      );
      for (const h of hits(twin, changelog)) wrong.push(`${p.path} twin: ${h}`);
    }
    const registry = withListedItems(
      JSON.parse(readFileSync("registry.json", "utf8")),
    ) as {
      items: { name: string; files: { path: string; type: string }[] }[];
    };
    for (const item of registry.items) {
      for (const t of apiTables(item))
        for (const r of t.rows)
          for (const h of hits(
            [r.name, r.type, r.default, r.doc].join(" "),
            false,
          ))
            wrong.push(`${item.name} API ${t.part}.${r.name}: ${h}`);
      for (const f of filesYouOwn(item))
        for (const h of hits(f, false))
          wrong.push(`${item.name} file ${f}: ${h}`);
    }
    expect(wrong).toEqual([]);
  });
});

test.describe("017: the Foundations pages in build/", () => {
  const built = (p: string) =>
    readFileSync(path.join(BUILD, p, "index.html"), "utf8");

  test("criterion 10: /foundations/tokens/, /colour/ and /code/ each hold every row of their table", async () => {
    const { readTokens } = await import("../../scripts/tokens.ts");
    const { tokenRows, codeRows } =
      await import("../../src/lib/site/foundations/tables.ts");
    const { colourRows } =
      await import("../../src/lib/site/foundations/contrast-rows.server.ts");
    const tokens = readTokens();
    const attrs = (html: string, name: string) =>
      [...html.matchAll(new RegExp(`${name}="([^"]+)"`, "g"))].map((m) => m[1]);

    expect(attrs(built("foundations/tokens"), "data-token-row")).toEqual(
      [
        ...tokenRows(tokens).filter((r) => r.kind === "role"),
        ...tokenRows(tokens).filter((r) => r.kind === "primitive"),
      ].map((r) => r.id),
    );
    // 031 decision 17: and the two high-contrast tables after them.
    expect(attrs(built("foundations/colour"), "data-contrast-row")).toEqual([
      ...colourRows(tokens).map((r) => `${r.theme}:${r.label}`),
      ...colourRows(tokens, "more").map((r) => `${r.theme}-more:${r.label}`),
    ]);
    expect(attrs(built("foundations/code"), "data-code-row")).toEqual(
      codeRows(tokens).map((r) => r.role),
    );
  });

  test("criterion 3: each token anchor resolves on the built /foundations/tokens/, and search.json is at most 30 kB gzipped", () => {
    const index = JSON.parse(
      readFileSync(path.join(BUILD, "search.json"), "utf8"),
    ) as { path: string }[];
    const anchors = index.filter((e) =>
      e.path.startsWith("/foundations/tokens/#"),
    );
    expect(anchors.length).toBeGreaterThan(100);
    const html = built("foundations/tokens");
    for (const a of anchors)
      expect(html).toContain(`id="${a.path.split("#")[1]}"`);
    const gz = Bun.gzipSync(readFileSync(path.join(BUILD, "search.json")));
    expect(gz.length).toBeLessThanOrEqual(30 * 1024);
  });
});

test.describe("017: the Brand pages and downloads in build/", () => {
  const BRAND = SITEMAP.filter((p) => p.spec === "017" && p.door === "brand");
  const main = (p: string) => {
    const html = readFileSync(path.join(BUILD, p, "index.html"), "utf8");
    return html.slice(html.indexOf("<main"), html.indexOf("</main>"));
  };

  test("criterion 5: the 6 files are in build/brand/downloads/, each equal to downloadSvg's output", async () => {
    const { readTokens } = await import("../../scripts/tokens.ts");
    const { DOWNLOADS, downloadSvg } =
      await import("../../src/lib/site/brand/downloads.ts");
    const tokens = readTokens();
    expect(
      readdirSync(path.join(BUILD, "brand/downloads"))
        .filter((f) => f.endsWith(".svg"))
        .sort(),
    ).toEqual(DOWNLOADS.map((d) => d.file).sort());
    for (const d of DOWNLOADS)
      expect(
        readFileSync(path.join(BUILD, "brand/downloads", d.file), "utf8"),
      ).toBe(await downloadSvg(tokens, d.file));
  });

  test("criterion 11: in the 9 Brand pages' main, 0 p, li, td or figcaption lack data-claim, outside the breadcrumb's nav", () => {
    expect(BRAND).toHaveLength(9);
    const missing = BRAND.flatMap((p) =>
      [
        ...main(p.path)
          .replace(/<nav\b[\s\S]*?<\/nav>/g, "")
          .matchAll(/<(p|li|td|figcaption)\b([^>]*)>/g),
      ]
        .filter((m) => !/\bdata-claim=/.test(m[2]))
        .map((m) => `${p.path}: <${m[1]}${m[2]}>`),
    );
    expect(missing).toEqual([]);
  });

  test("criterion 11: the products page says the icons are not drawn; 0 pages mention a signature device", () => {
    expect(main("/brand/products/")).toContain(
      "The icons themselves are not drawn yet.",
    );
    for (const p of BRAND) expect(main(p.path)).not.toMatch(/signature/i);
  });
});

test.describe("018: the footer link and the twins", () => {
  const html = (p: string) =>
    readFileSync(path.join(BUILD, p, "index.html"), "utf8");

  test("criterion 8: every built page holds exactly one Suggest a change on GitHub link, prefilled", () => {
    const wrong: string[] = [];
    const pages = [
      ...SITEMAP.map((p) => [p.path, p.title] as const),
      ["/404.html", ""] as const,
    ];
    for (const [p, title] of pages) {
      const text =
        p === "/404.html"
          ? readFileSync(path.join(BUILD, "404.html"), "utf8")
          : html(p);
      const links = [
        ...text.matchAll(
          /<a[^>]*href="(https:\/\/github\.com\/plutosystemsco\/design-system\/issues\/new[^"]*)"[^>]*>([\s\S]*?)<\/a>/g,
        ),
      ].filter((m) =>
        m[2].replace(/<[^>]*>/g, "").includes("Suggest a change on GitHub"),
      );
      if (links.length !== 1) {
        wrong.push(`${p}: ${links.length} links`);
        continue;
      }
      if (p === "/404.html") continue;
      const url = new URL(links[0][1].replaceAll("&amp;", "&"));
      const want =
        p === "/" ? "Suggestion: Kuiper Design System" : `Suggestion: ${title}`;
      if (url.searchParams.get("title") !== want)
        wrong.push(`${p}: title ${url.searchParams.get("title")}`);
      if (!url.searchParams.get("body")?.startsWith(`Page: ${SITE_ORIGIN}${p}`))
        wrong.push(`${p}: body ${url.searchParams.get("body")}`);
    }
    expect(wrong).toEqual([]);
  });

  test("criterion 10: 0 twins hold the nav, the page tools, or previous and next", () => {
    const wrong: string[] = [];
    for (const p of SITEMAP) {
      const md = readFileSync(path.join(BUILD, p.path, "index.md"), "utf8");
      for (const s of [
        "Copy page",
        "View as Markdown",
        "Previous:",
        "Next:",
        "Filter components",
        "Suggest a change",
      ])
        if (md.includes(s)) wrong.push(`${p.path}: ${s}`);
    }
    expect(wrong).toEqual([]);
  });
});

test.describe("018 criterion 18: the first stage is exampleOrder's first", () => {
  test("on 82 of 82 pages, the first frame's data-example (or the viewer's first view) is the one exampleOrder names", async () => {
    const { firstStage } = await import("../../src/lib/site/example-order.ts");
    const registry = withListedItems(
      JSON.parse(readFileSync("registry.json", "utf8")),
    ) as {
      items: { name: string }[];
    };
    const wrong: string[] = [];
    for (const { name } of registry.items) {
      const html = readFileSync(
        path.join(BUILD, "components", name, "index.html"),
        "utf8",
      );
      const stage = firstStage(name)!;
      if (stage.kind === "example") {
        const first = html.match(
          /data-slot="frame"[^>]*data-example="([^"]+)"/,
        )?.[1];
        if (first !== stage.id) wrong.push(`${name}: ${first} vs ${stage.id}`);
      } else if (!html.includes('data-testid="viewer"'))
        wrong.push(`${name}: no viewer`);
    }
    expect(wrong).toEqual([]);
  });
});

test.describe("018 review, finding 7: the index without scripts", () => {
  test("each of the 79 lazy tiles holds its light picture in a <noscript>, with a src", () => {
    const html = readFileSync(
      path.join(BUILD, "components", "index.html"),
      "utf8",
    );
    const pics = [...html.matchAll(/<noscript>\s*<img[^>]*src="([^"]+)"/g)].map(
      (m) => m[1],
    );
    expect(pics).toHaveLength(79);
    for (const src of pics) expect(src).toMatch(/-light\.[\w-]+\.webp$/);
  });
});

test.describe("020a: the site's CSS reads only code", () => {
  // The five classes of 020a's two fixtures live only in context/ and
  // tests/, so they are canaries: present in the built CSS (1, 1, 1, 2 and
  // 2 times before 020a), they mean Tailwind read a folder it must not. This
  // ties the unit test's model of the scan to the real build.
  test("the built CSS holds none of the fixtures' five classes", () => {
    const assets = path.join(BUILD, "_app", "immutable", "assets");
    const css = readdirSync(assets)
      .filter((f) => f.endsWith(".css"))
      .map((f) => readFileSync(path.join(assets, f), "utf8"))
      .join("\n");
    const found = [
      "bg-fuchsia-950",
      "row-8",
      "row-15",
      "inset-shadow-red-500",
      "text-shadow-black",
      // 020e: two classes named only under scripts/.
      "bg-red-500",
      "text-white",
    ].filter((c) => new RegExp(`\\.${c}(?![\\w-])`).test(css));
    expect(found).toEqual([]);
  });
});

test.describe("024b: the site stops shipping the whole registry", () => {
  // registry.json holds file paths, not file contents. Item sources reach
  // the browser legitimately, because the site renders its own components;
  // a file list, a stock hash, an author line and a dependency key never
  // do. The keys are bare names, so they match however the bundler writes
  // an object (`key:`, `"key"` or `\"key\"` inside a JSON.parse string;
  // 024b's change review, finding 3). The key `dependencies` is no
  // sentinel, because SvelteKit's runtime uses it. `devDependencies` also
  // catches a whole package.json.
  //
  // The scan reads only `_app/immutable/**/*.js`. Data a server load sends
  // in the HTML or `__data.json` is outside it (the components index's
  // `meta.stock`: the spec's "For later").
  test("024b: no browser chunk holds a registry-only value (a file path, a stock hash, an author or a dependency key)", () => {
    const registry = JSON.parse(readFileSync("registry.json", "utf8")) as {
      items: {
        author?: string;
        files?: { path: string }[];
        meta?: { stock?: { sha256?: string } };
      }[];
    };
    const sentinels = new Set<string>();
    for (const item of registry.items) {
      for (const file of item.files ?? []) sentinels.add(file.path);
      const hash = item.meta?.stock?.sha256;
      if (hash) sentinels.add(hash);
      if (item.author) sentinels.add(item.author);
    }
    for (const key of ["registryDependencies", "devDependencies", "cssVars"])
      sentinels.add(key);
    const scripts = walkFiles(path.join(BUILD, "_app", "immutable")).filter(
      (f) => f.endsWith(".js"),
    );
    expect(scripts.length).toBeGreaterThan(0);
    const held: Record<string, string[]> = {};
    for (const file of scripts) {
      const text = readFileSync(file, "utf8");
      const found = [...sentinels].filter((s) => text.includes(s));
      if (found.length) held[path.relative(BUILD, file)] = found;
    }
    const summary = Object.entries(held).map(
      ([file, found]) => `${file}: ${found.length} of ${sentinels.size}`,
    );
    expect(
      held,
      `${scripts.length} files read; ${summary.join("; ") || "none held"}. ` +
        "A browser module imports registry.json (or a copy of it), or a page's " +
        "client source spells out a registry file path: either trips this check.",
    ).toEqual({});
  });
});

test.describe("024c: component headers hold still", () => {
  // Text shows in the fallback until Geist arrives. Preloaded after the 70
  // module preloads, it came at about 2.9 s under the perf profile, and the
  // `label` and `native-select` headers re-wrapped then (CLS 0.09, 0.087).
  // The font's name has one source, `TEXT_FACE` (the change review's
  // finding 2). `024j` widened the preload to every site page and added the
  // code face; its test is below.
  test("the text face's source file is on disk", () => {
    expect(
      existsSync(TEXT_FACE),
      `the text face's source file is gone: ${TEXT_FACE}`,
    ).toBe(true);
  });
});

test.describe("024j: three pages hold still as they load", () => {
  // On Linux, where the perf job runs, the fallbacks are DejaVu Sans and
  // DejaVu Sans Mono, wider than macOS's. Geist re-wrapped `/start/` and
  // `/changelog/`, which did not preload it, and JetBrains Mono re-wrapped
  // `native-select`'s facts line: CLS 0.048, 0.078 to 0.1 and 0.089.
  test("the code face's source file is on disk", () => {
    expect(
      existsSync(CODE_FACE),
      `the code face's source file is gone: ${CODE_FACE}`,
    ).toBe(true);
  });

  // Each preload delays the first paint, so a page preloads only the faces
  // whose swap moved it. Written out here, not read from `FACES_BY_ROUTE`,
  // so the test holds the table to the pages it was measured on.
  const CODE_PAGES = [
    "/components/native-select/",
    "/components/dropdown-menu/",
    "/changelog/",
  ];
  const expected = (p: string): string[] => [
    ...(/^\/components\/[^/]+\/$/.test(p) ||
    p === "/start/" ||
    p === "/changelog/"
      ? [TEXT_FACE]
      : []),
    ...(CODE_PAGES.includes(p) ? [CODE_FACE] : []),
  ];

  test("every component page, /start/ and /changelog/ preload Geist's latin file, and native-select, dropdown-menu and /changelog/ JetBrains Mono's, each once before the first script; no other page preloads either", () => {
    const wrong: string[] = [];
    let component = 0;
    for (const p of SITEMAP.map((s) => s.path)) {
      const page = readFileSync(path.join(BUILD, p, "index.html"), "utf8");
      const script = page.indexOf('rel="modulepreload"');
      if (/^\/components\/[^/]+\/$/.test(p)) component++;
      for (const face of [TEXT_FACE, CODE_FACE]) {
        const name = path.basename(face, ".woff2").replace(/[.-]/g, "\\$&");
        const link = new RegExp(
          `<link[^>]*/${name}\\.[\\w-]+\\.woff2[^>]*>`,
          "g",
        );
        const preloads = [...page.matchAll(link)].filter((m) =>
          /rel="preload"/.test(m[0]),
        );
        const at = `${p}: ${path.basename(face)}`;
        if (!expected(p).includes(face)) {
          if (preloads.length) wrong.push(`${at}: preloaded`);
        } else if (preloads.length !== 1)
          wrong.push(`${at}: ${preloads.length} preloads`);
        else if (script === -1 || preloads[0].index! > script)
          wrong.push(`${at}: after a script`);
        else if (!/as="font"[^>]*crossorigin/.test(preloads[0][0]))
          wrong.push(`${at}: not a CORS font preload`);
      }
    }
    expect(wrong).toEqual([]);
    expect(component).toBeGreaterThan(70);
  });

  // The change review's finding 2: the test above walks `SITEMAP`, so a
  // renamed page would drop out of it and lose its preload unseen.
  test("each page named above is still in the sitemap, and FACES_BY_ROUTE gives it those faces", () => {
    const paths = SITEMAP.map((s) => s.path);
    for (const p of [...CODE_PAGES, "/start/"]) {
      expect(
        paths,
        `024j: ${p} left the sitemap; move its row in FACES_BY_ROUTE`,
      ).toContain(p);
      expect(facesFor(`/(site)${p.replace(/\/$/, "")}`), p).toEqual(
        expected(p),
      );
    }
  });
});

/**
 * 029 T23, decision 8: the site's production build keeps every pair. Vite 8
 * minifies CSS with Lightning CSS, which lowers `light-dark()` for its
 * default targets into a form fixed where it is declared; the site excludes
 * that one lowering. Mutation: without the exclusion this fails.
 */
test.describe("029 T23: the site's build keeps the pairs", () => {
  const themeSheet = () => {
    const dir = path.join(BUILD, "_app", "immutable", "assets");
    const sheets = readdirSync(dir)
      .filter((f) => f.endsWith(".css"))
      .map((f) => readFileSync(path.join(dir, f), "utf8"))
      .filter((css) => /--surface-background:/.test(css));
    expect(sheets).toHaveLength(1);
    return sheets[0]!;
  };

  test("the theme's :root colour declarations hold light-dark(, and none holds --lightningcss-light", () => {
    const css = themeSheet();
    const root = /:root\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(root).toMatch(/--background:light-dark\(/);
    expect(root).toMatch(/--foreground:light-dark\(/);
    expect(css).not.toContain("--lightningcss-light");
    expect(css).not.toContain("--lightningcss-dark");
    expect(css).toMatch(
      /@supports not \(color:\s*light-dark\(#000,\s*#fff\)\)/,
    );
  });

  // 031 T13: the high-contrast block survives the build: the positive
  // @supports once, its nested @media, and every pair unlowered.
  test("031 T13: the built CSS holds the high-contrast block, its media rule and its pairs, with light-dark( intact", () => {
    const css = themeSheet();
    const supports = css.match(
      /@supports \(color:\s*light-dark\(#000,\s*#fff\)\)\{/g,
    );
    expect(supports).toHaveLength(1);
    const at = css.indexOf(supports![0]);
    const block = css.slice(at, at + 6000);
    expect(block).toMatch(/html\[data-contrast=["]?more["]?\]/);
    expect(block).toMatch(/@media \(prefers-contrast:\s*more\)\{/);
    expect(block).toMatch(/--primary:light-dark\(#1d2ab8,\s*#95b2ff\)/);
    expect(block).toMatch(/--border:light-dark\(#645d50,\s*#958e80\)/);
    expect(block).not.toContain("--lightningcss");
    expect(css).toMatch(
      /html\[data-contrast=["]?more["]?\] \.glass\{[^}]*backdrop-filter:none/,
    );
  });

  test("vite.config.ts excludes Features.LightDark, and lightningcss is a pinned devDependency", () => {
    const config = readFileSync("vite.config.ts", "utf8");
    expect(config).toMatch(/import \{ Features \} from "lightningcss"/);
    expect(config).toMatch(
      /^\s*css: \{ lightningcss: \{ exclude: Features\.LightDark \} \},$/m,
    );
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    expect(pkg.devDependencies.lightningcss).toBe("1.33.0");
    expect(readFileSync("bun.lock", "utf8")).toContain(
      '"lightningcss": ["lightningcss@1.33.0"',
    );
  });
});

/**
 * 031b test 14 (decision 16): the built site CSS is translucent only in its
 * layers. Every rule with a translucent declaration is the scrim's or the
 * glass's (the theme's allowlist), or one of three counted exceptions, each
 * reported: LayerChart's own `lc-*` rules, which `chart` overrides where it
 * draws; preflight's `::placeholder`, which every item overrides; and
 * `.shimmer`, which no element uses.
 */
test.describe("031b test 14: the built CSS is translucent only in its layers", () => {
  const assets = path.join(BUILD, "_app", "immutable", "assets");
  const css = () =>
    readdirSync(assets)
      .filter((f) => f.endsWith(".css"))
      .map((f) => readFileSync(path.join(assets, f), "utf8"))
      .join("\n");

  test("every translucent rule is a layer's, LayerChart's, preflight's placeholder or .shimmer", async () => {
    const { inTheLayers, translucentIn } =
      await import("../helpers/depth-css.ts");
    const found = translucentIn(css()).filter((f) => !inTheLayers(f));
    const selector = (p: string[]) =>
      p.filter((s) => !s.startsWith("@")).at(-1) ?? "";
    const kinds = {
      layerchart: found.filter((f) => /\.lc-/.test(selector(f.path))),
      placeholder: found.filter((f) => /::placeholder/.test(selector(f.path))),
      shimmer: found.filter((f) => /\.shimmer\b/.test(selector(f.path))),
    };
    const counted = new Set(Object.values(kinds).flat());
    test.info().annotations.push({
      type: "031b: counted exceptions",
      description: Object.entries(kinds)
        .map(([k, v]) => `${k} ${new Set(v.map((f) => selector(f.path))).size}`)
        .join(", "),
    });
    expect(
      found
        .filter((f) => !counted.has(f))
        .map((f) => `${f.path.join(" > ")} { ${f.prop}: ${f.value} }`),
    ).toEqual([]);
  });

  test("the reader fails relative colour syntax and a mask that fades", async () => {
    const { translucentIn } = await import("../helpers/depth-css.ts");
    expect(
      translucentIn(".x { color: oklch(from red l c h / calc(alpha * .5)); }"),
    ).toHaveLength(1);
    expect(
      translucentIn(
        ".y { mask-image: linear-gradient(to bottom, #000, transparent); }",
      ),
    ).toHaveLength(1);
  });
});
