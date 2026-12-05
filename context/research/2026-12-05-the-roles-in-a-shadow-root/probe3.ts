// 029d research probe 3 (not kept): the upgrade from today's item, add by add.
import { cpSync, readFileSync } from "node:fs";
import path from "node:path";
import { topLevelMap } from "../helpers/css.ts";
import { bin, freePort, run, startDevServer, waitFor200 } from "./process.ts";

const scratch = process.argv[2]!;
const REPO = process.cwd();
const port = freePort();
const server = startDevServer(REPO, port, path.join(scratch, "dev3.log"));
await waitFor200(`http://localhost:${port}/r/styles/maia/index.json`, 90_000, server);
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
const src = path.join(scratch, "today");
const dir = path.join(scratch, "today-up");
cpSync(src, dir, { recursive: true });
const css = () => readFileSync(path.join(dir, "src/app.css"), "utf8");
const fresh = readFileSync(path.join(scratch, "initial/src/app.css"), "utf8");
const map = (s: string, p: string) => JSON.stringify(Object.fromEntries([...topLevelMap(s, p)].sort()));
const snaps = [css()];
for (let i = 0; i < 3; i++) {
  const r = await run(bin(REPO, "shadcn-svelte", "add", "kuiper-theme", "-y", "-o"), dir, {
    REGISTRY_URL: `http://localhost:${proxy.port}/r`,
  });
  snaps.push(css());
  const s = css();
  console.log(
    `add ${i + 1}: exit ${r.code}; bytes same as before: ${snaps[i] === s};`,
    [":root", ".dark", "@theme inline"].map((p) => `${p} = fresh: ${map(s, p) === map(fresh, p)}`).join("; "),
    "; self-refs:",
    [...s.matchAll(/(--[\w-]+):\s*var\(\1\)/g)].length,
  );
}
await Bun.write(path.join(scratch, "today-up-1.css"), snaps[1]!);
await Bun.write(path.join(scratch, "today-up-2.css"), snaps[2]!);
proxy.stop(true);
server.kill();
await server.exited;
process.exit(0);
