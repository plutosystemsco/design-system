/**
 * 022bo: the smoke suite's `until()` takes a file that is missing while a
 * build replaces it as "not yet", and still returns false at its bound when
 * the change never arrives.
 */
import { afterAll, describe, expect, test } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { until } from "../smoke/process.ts";

const scratch = mkdtempSync(path.join(tmpdir(), "kuiper-until-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/**
 * A folder holding one file, and a rebuild that replaces it as
 * `build-registry.ts` does: the folder is removed, and a staged copy is
 * renamed into its place `gap` ms later. Between the two, the file is gone.
 */
function built(name: string, before: string) {
  const dir = path.join(scratch, name, "maia");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "kuiper-theme.json");
  writeFileSync(file, before);
  const read = () => readFileSync(file, "utf8");
  function rebuild(after: string | undefined, gap: number) {
    rmSync(dir, { recursive: true, force: true });
    if (after === undefined) return;
    setTimeout(() => {
      const staged = path.join(scratch, name, ".staging");
      mkdirSync(staged, { recursive: true });
      writeFileSync(path.join(staged, "kuiper-theme.json"), after);
      renameSync(staged, dir);
    }, gap);
  }
  return { read, rebuild };
}

describe("022bo: until() and a file a build replaces", () => {
  test("a read while the file is gone is 'not yet': it waits, then sees the new file", async () => {
    const theme = built("arrives", '{"micro":"200ms"}');
    const before = theme.read();
    theme.rebuild('{"micro":"250ms"}', 400);
    // The reader's first look is inside the gap: the file is missing.
    expect(() => theme.read()).toThrow(/ENOENT/);
    const seen = await until(
      () => theme.read() !== before && theme.read().includes("250ms"),
      5_000,
    );
    expect(seen).toBe(true);
  });

  test("a file that never comes back is false at the bound, not a pass", async () => {
    const theme = built("never", '{"micro":"200ms"}');
    theme.rebuild(undefined, 0);
    const started = Date.now();
    expect(await until(() => theme.read().includes("250ms"), 500)).toBe(false);
    expect(Date.now() - started).toBeGreaterThanOrEqual(500);
  });

  test("a file rewritten without the change is false at the bound", async () => {
    const theme = built("unchanged", '{"micro":"200ms"}');
    theme.rebuild('{"micro":"200ms"}', 100);
    expect(await until(() => theme.read().includes("250ms"), 500)).toBe(false);
  });

  test("any other error is the check's own, and still throws", async () => {
    const dir = path.join(scratch, "a-folder");
    mkdirSync(dir, { recursive: true });
    // Reading a folder as a file fails with EISDIR, not ENOENT.
    await expect(
      until(() => readFileSync(dir, "utf8") === "", 500),
    ).rejects.toThrow(/EISDIR/);
    await expect(
      until(() => {
        throw new Error("the check's own fault");
      }, 500),
    ).rejects.toThrow("the check's own fault");
  });
});
