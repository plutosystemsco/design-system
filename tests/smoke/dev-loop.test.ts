/**
 * The dev loop (001 decision 23), on a temporary copy of this repository, so a
 * crash never leaves this repository's files modified.
 */
import { afterAll, beforeAll, expect, test } from "bun:test";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { freePort, run, startDevServer, until, waitFor200 } from "./process.ts";

const REPO = process.cwd();
const scratch = mkdtempSync(path.join(tmpdir(), "kuiper-dev-loop-"));
const copy = path.join(scratch, "repo");
const port = freePort();
const built = (file: string) =>
  path.join(copy, "static", "r", "styles", "maia", file);
let server: ReturnType<typeof startDevServer> | undefined;

/**
 * 022bo: how long a watch waits for the rebuild to arrive. Each wait returns
 * as soon as its change is seen, so the bound costs time only when the dev
 * loop is broken. It proves the watcher rebuilds, not how fast: at load 100
 * to 125 on 10 cores a rebuild took 1.8 to 6.3 s, and at load 155 it ran past
 * 10 s. Each test's own limit is its watches plus 5 s.
 */
const WATCH_MS = 30_000;

beforeAll(async () => {
  // The files git does not ignore, committed or not.
  const listed = await run(
    ["git", "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    REPO,
  );
  if (listed.code !== 0) throw new Error(listed.output);
  for (const file of listed.output.split("\0").map((f) => f.trim())) {
    if (!file || !existsSync(path.join(REPO, file))) continue;
    mkdirSync(path.dirname(path.join(copy, file)), { recursive: true });
    copyFileSync(path.join(REPO, file), path.join(copy, file));
  }
  // node_modules links to this repository's packages, one link per entry, so
  // that what Kit generates there ($app) stays in the copy.
  mkdirSync(path.join(copy, "node_modules"));
  for (const entry of readdirSync(path.join(REPO, "node_modules"))) {
    if (entry === "$app" || entry === ".vite" || entry === ".cache") continue;
    symlinkSync(
      path.join(REPO, "node_modules", entry),
      path.join(copy, "node_modules", entry),
    );
  }
  server = startDevServer(copy, port, path.join(scratch, "vite-dev.log"));
  await waitFor200(
    `http://localhost:${port}/r/styles/maia/index.json`,
    60_000,
    server,
  );
}, 90_000);

afterAll(async () => {
  server?.kill();
  await server?.exited;
  rmSync(scratch, { recursive: true, force: true });
});

test("touching registry.json rewrites index.json within 30 s", async () => {
  const before = statSync(built("index.json")).mtimeMs;
  const file = path.join(copy, "registry.json");
  writeFileSync(file, readFileSync(file));
  expect(
    await until(() => statSync(built("index.json")).mtimeMs > before, WATCH_MS),
    "static/r/index.json was not rebuilt",
  ).toBe(true);
}, 35_000);

test("a token change rewrites src/app.css and kuiper-theme.json within 30 s", async () => {
  const css = () => readFileSync(path.join(copy, "src", "app.css"), "utf8");
  const theme = () => readFileSync(built("kuiper-theme.json"), "utf8");
  const cssBefore = css();
  const themeBefore = theme();
  expect(cssBefore).toContain("--motion-micro: 200ms");

  const tokensFile = path.join(copy, "tokens", "kuiper.tokens.json");
  const tokens = JSON.parse(readFileSync(tokensFile, "utf8"));
  // 021 decision 14: the DTCG source, a duration's value.
  tokens.motion.micro.$value.value = 250;
  writeFileSync(tokensFile, JSON.stringify(tokens, null, 2));

  // The whole write, not a half-written file (022bo's review, Low 1).
  expect(
    await until(() => css().includes("--motion-micro: 250ms"), WATCH_MS),
    "src/app.css was not rewritten with the new token",
  ).toBe(true);
  expect(
    await until(
      () => theme() !== themeBefore && theme().includes("250ms"),
      WATCH_MS,
    ),
    "kuiper-theme.json was not rewritten with the new token",
  ).toBe(true);
}, 65_000);
