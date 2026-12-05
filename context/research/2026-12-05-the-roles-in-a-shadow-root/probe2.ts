// 029d research probe 2 (not kept): the class list with and without the `initial` lines, and a second add.
import { readFileSync } from "node:fs";
import path from "node:path";
import { classesGained } from "./theme-lines.ts";
import { bin, freePort, run, startDevServer, waitFor200 } from "./process.ts";

const scratch = process.argv[2]!;
const REPO = process.cwd();
for (const name of ["initial", "upgraded"]) {
  const dir = path.join(scratch, name);
  const css = readFileSync(path.join(dir, "src/app.css"), "utf8");
  const names = [...css.matchAll(/(--[\w-]+):\s*initial;/g)].map((m) => m[1]!);
  // Gained: classes the lines add. Lost: classes the app has without them that it lacks with them.
  const gained = await classesGained(dir, css, names);
  const { __unstable__loadDesignSystem: load } = await import(
    path.join(dir, "node_modules/@tailwindcss/node/dist/index.mjs")
  );
  const without = css.replace(/\s--[\w-]+:\s*initial;/g, "");
  const list = async (s: string) =>
    new Set(
      (await load(s, { base: path.join(dir, "src") }))
        .getClassList()
        .map(([n]: [string]) => n),
    );
  const a = await list(css);
  const b = await list(without);
  console.log(
    name,
    "initial lines:",
    names.length,
    "classes:",
    a.size,
    "gained:",
    gained.length,
    "lost:",
    [...b].filter((n) => !a.has(n)).length,
  );
}

// A second add of today's item over the "initial" app: what it changes.
const port = freePort();
const server = startDevServer(REPO, port, path.join(scratch, "dev2.log"));
await waitFor200(`http://localhost:${port}/r/styles/maia/index.json`, 90_000, server);
const dir = path.join(scratch, "initial");
const proxy = Bun.serve({
  port: 0,
  async fetch(req) {
    const url = new URL(req.url);
    const res = await fetch(`http://localhost:${port}${url.pathname}`);
    if (!url.pathname.endsWith("/kuiper-theme.json")) return res;
    const item = (await res.json()) as any;
    for (const key of Object.keys(item.cssVars.light))
      if (key !== "radius") item.cssVars.theme[key] = "initial";
    return Response.json(item);
  },
});
for (const name of ["initial", "upgraded"]) {
  const d = path.join(scratch, name);
  const first = readFileSync(path.join(d, "src/app.css"), "utf8");
  const again = await run(
    bin(REPO, "shadcn-svelte", "add", "kuiper-theme", "-y", "-o"),
    d,
    { REGISTRY_URL: `http://localhost:${proxy.port}/r` },
  );
  console.log(
    name,
    "second add of the fixed item: exit",
    again.code,
    "byte-identical:",
    first === readFileSync(path.join(d, "src/app.css"), "utf8"),
  );
}
proxy.stop(true);
const before = readFileSync(path.join(dir, "src/app.css"), "utf8");
const r = await run(
  bin(REPO, "shadcn-svelte", "add", "kuiper-theme", "-y", "-o"),
  dir,
  { REGISTRY_URL: `http://localhost:${port}/r` },
);
const after = readFileSync(path.join(dir, "src/app.css"), "utf8");
console.log(
  "today's item re-added over the fixed app: exit",
  r.code,
  "identical:",
  before === after,
  "self-refs now:",
  [...after.matchAll(/(--[\w-]+):\s*var\(\1\)/g)].length,
);
server.kill();
await server.exited;
process.exit(0);
