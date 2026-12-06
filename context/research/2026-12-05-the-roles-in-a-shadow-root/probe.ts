// 029d research probe (not kept): the real CLI into kit3 copies, built for production, read in three engines.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium, firefox, webkit } from "@playwright/test";
import { bin, freePort, run, startDevServer, waitFor200 } from "./process.ts";

const REPO = process.cwd();
const scratch = mkdtempSync(path.join(tmpdir(), "probe029d-"));
const port = freePort();
const server = startDevServer(REPO, port, path.join(scratch, "dev.log"));
await waitFor200(
  `http://localhost:${port}/r/styles/maia/index.json`,
  90_000,
  server,
);

// A proxy that serves kuiper-theme.json as-is ("today") or with `initial` lines ("initial").
let mode: "today" | "initial" = "today";
const proxy = Bun.serve({
  port: 0,
  async fetch(req) {
    const url = new URL(req.url);
    const res = await fetch(`http://localhost:${port}${url.pathname}`);
    if (!url.pathname.endsWith("/kuiper-theme.json") || mode === "today")
      return res;
    const item = (await res.json()) as any;
    for (const key of Object.keys(item.cssVars.light))
      if (key !== "radius") item.cssVars.theme[key] = "initial";
    return Response.json(item);
  },
});
const REG = `http://localhost:${proxy.port}/r`;

const PAGE = `<div id="probe">
  <div id="doc" class="bg-accent text-code-keyword">doc</div>
  <div class="host" id="h-plain"></div>
  <div data-scheme="dark"><div id="doc-dark" class="bg-accent text-code-keyword">d</div><div class="host" id="h-darkscope"></div></div>
  <div data-scheme="light"><div id="doc-light" class="bg-accent text-code-keyword">l</div><div class="host" id="h-lightscope"></div></div>
  <div class="surface-ink"><div id="doc-ink" class="bg-background">i</div><div class="host" id="h-ink"></div></div>
</div>
`;

async function app(
  name: string,
  adds: ("today" | "initial")[],
  hostBlock = false,
) {
  const dir = path.join(scratch, name);
  cpSync(path.join(REPO, "tests/smoke/fixtures/kit3"), dir, {
    recursive: true,
    filter: (s) => !/node_modules|\.svelte-kit|build/.test(s),
  });
  await run([process.execPath, "install", "--frozen-lockfile"], dir);
  await run(bin(dir, "svelte-kit", "sync"), dir);
  for (const m of adds) {
    mode = m;
    const r = await run(
      bin(REPO, "shadcn-svelte", "add", "kuiper-theme", "-y", "-o"),
      dir,
      { REGISTRY_URL: REG },
    );
    if (r.code !== 0) throw new Error(r.output);
  }
  let css = readFileSync(path.join(dir, "src/app.css"), "utf8");
  if (hostBlock) {
    // Option C: an unlayered :host restating :root's colour variables.
    const root = css.match(/\n:root \{([^}]*)\}/)![1]!;
    const decls = root
      .split(";")
      .filter((d) => /--[\w-]+:\s*(light-dark|var\(--syntax|#)/.test(d))
      .join(";");
    css += `\n:host {${decls};\n}\n`;
    writeFileSync(path.join(dir, "src/app.css"), css);
  }
  const cfg = path.join(dir, "vite.config.ts");
  writeFileSync(
    cfg,
    readFileSync(cfg, "utf8").replace(
      "plugins:",
      "css: { lightningcss: { exclude: 1048576 } },\n  plugins:",
    ),
  );
  writeFileSync(path.join(dir, "src/routes/+page.svelte"), PAGE);
  const b = await run(bin(dir, "vite", "build"), dir);
  if (b.code !== 0) throw new Error(b.output);
  const theme = css.match(/@theme inline \{([^}]*)\}/)![1]!;
  const selfRefs = [...theme.matchAll(/(--[\w-]+):\s*var\(\1\)/g)].length;
  const initials = [...theme.matchAll(/--[\w-]+:\s*initial/g)].length;
  return { dir, css, selfRefs, initials };
}

function serve(dir: string) {
  return Bun.serve({
    port: 0,
    async fetch(req) {
      const u = new URL(req.url);
      let f = path.join(dir, decodeURIComponent(u.pathname));
      if (u.pathname.endsWith("/")) f = path.join(f, "index.html");
      const file = Bun.file(f);
      return (await file.exists())
        ? new Response(file)
        : new Response("nf", { status: 404 });
    },
  });
}

const variants = {
  today: await app("today", ["today"]),
  initial: await app("initial", ["initial"]),
  upgraded: await app("upgraded", ["today", "initial"]),
  hostBlock: await app("hostBlock", ["today"], true),
};
for (const [k, v] of Object.entries(variants))
  console.log(
    k,
    "self-refs in @theme inline:",
    v.selfRefs,
    "initial lines:",
    v.initials,
  );
console.log(
  "upgraded CSS === fresh initial CSS:",
  variants.initial.css === variants.upgraded.css,
);
for (const [k, v] of Object.entries(variants)) {
  const builtCss = new Bun.Glob("build/_app/immutable/assets/*.css");
  for (const f of builtCss.scanSync(v.dir)) {
    const text = readFileSync(path.join(v.dir, f), "utf8");
    console.log(
      k,
      f,
      "accent self-ref in build:",
      /--accent:var\(--accent\)/.test(text),
      "has initial:",
      /--accent:initial/.test(text),
    );
  }
}

for (const [k, v] of Object.entries(variants)) {
  const site = serve(path.join(v.dir, "build"));
  for (const [ename, engine] of [
    ["chromium", chromium],
    ["firefox", firefox],
    ["webkit", webkit],
  ] as const) {
    const browser = await engine.launch();
    for (const scheme of ["light", "dark"]) {
      const page = await browser.newPage();
      await page.goto(`http://localhost:${site.port}/`);
      await page.waitForSelector("#probe");
      const out = await page.evaluate(async (scheme) => {
        document.documentElement.setAttribute("data-scheme", scheme);
        if (scheme === "dark") document.documentElement.classList.add("dark");
        const href = [
          ...document.querySelectorAll('link[rel="stylesheet"]'),
        ].map((l) => (l as HTMLLinkElement).href);
        const loads: Promise<unknown>[] = [];
        for (const host of document.querySelectorAll(".host")) {
          const root = host.attachShadow({ mode: "open" });
          const ink = host.id === "h-ink";
          const div = document.createElement("div");
          div.id = "in";
          div.className = ink ? "bg-background" : "bg-accent text-code-keyword";
          div.textContent = "x";
          root.append(div);
          for (const h of href) {
            const l = document.createElement("link");
            l.rel = "stylesheet";
            l.href = h;
            loads.push(new Promise((r) => (l.onload = r)));
            root.prepend(l);
          }
        }
        await Promise.all(loads);
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const cs = (el: Element) => {
          const s = getComputedStyle(el);
          return `${s.backgroundColor} / ${s.color}`;
        };
        const shadow = (id: string) =>
          cs(document.getElementById(id)!.shadowRoot!.getElementById("in")!);
        const d = (id: string) => cs(document.getElementById(id)!);
        return {
          plain: [d("doc"), shadow("h-plain")],
          darkScope: [d("doc-dark"), shadow("h-darkscope")],
          lightScope: [d("doc-light"), shadow("h-lightscope")],
          ink: [d("doc-ink"), shadow("h-ink")],
        };
      }, scheme);
      const verdict = Object.entries(out)
        .map(
          ([n, [doc, sh]]) =>
            `${n}:${doc === sh ? `same(${doc})` : `DIFF doc=${doc} shadow=${sh}`}`,
        )
        .join("  ");
      console.log(k.padEnd(9), ename.padEnd(8), scheme.padEnd(5), verdict);
      await page.close();
    }
    await browser.close();
  }
  site.stop(true);
}
proxy.stop(true);
server.kill();
await server.exited;
console.log("scratch:", scratch);
process.exit(0);
