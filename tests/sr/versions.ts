/**
 * 022af decision 9: the `versions` annotation every speech test carries,
 * `{ reader, browser, os }`, each value from one source:
 *
 * - `browser`: Playwright's `browser.version()`;
 * - `os`: on macOS (the VoiceOver runner), `sw_vers -productVersion`;
 *   elsewhere (the NVDA runner), Node's `os.release()`, the Windows build;
 * - `reader`, NVDA: the "Starting NVDA version" line of NVDA's own log,
 *   `%TEMP%\nvda.log`, read after NVDA starts. NVDA 2026.3 writes it at
 *   INFO, its default level (`nvda.pyw:292`), to `tempfile.gettempdir()`
 *   for a built copy (`logHandler.py:533–539`), and rewrites the file at
 *   each start (`:640–652`; nvaccess/nvda, tag `release-2026.3`, READ
 *   2026-12-06);
 * - `reader`, VoiceOver: "VoiceOver (macOS {os})". VoiceOver ships with
 *   macOS and has no version of its own.
 *
 * A value that cannot be read is "unknown"; a dry run, with no reader,
 * writes `reader` as "unknown". The release check counts "unknown" as a
 * moved pin, so a missing version fails safe.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Versions } from "../ledger.ts";

export const UNKNOWN = "unknown";

/** The version on the last "Starting NVDA version" line of an NVDA log, or null. */
export function nvdaVersion(log: string): string | null {
  const all = [...log.matchAll(/Starting NVDA version (\S+)/g)];
  return all.at(-1)?.[1] ?? null;
}

/** Where each value comes from; each source returns null or "" when it cannot read. */
export type VersionSources = {
  reader: string;
  dry: boolean;
  platform: NodeJS.Platform;
  browser: string | null;
  swVers: () => string | null;
  release: () => string;
  nvdaLog: () => string | null;
};

/** The test's versions, from its sources. Pure, so a unit test calls it. */
export function readVersions(s: VersionSources): Versions {
  const known = (v: string | null | undefined) => v?.trim() || UNKNOWN;
  const osVersion = known(s.platform === "darwin" ? s.swVers() : s.release());
  let reader = UNKNOWN;
  if (!s.dry && s.reader === "voiceover" && osVersion !== UNKNOWN)
    reader = `VoiceOver (macOS ${osVersion})`;
  if (!s.dry && s.reader === "nvda") {
    const log = s.nvdaLog();
    reader = known(log === null ? null : nvdaVersion(log));
  }
  return { reader, browser: known(s.browser), os: osVersion };
}

let swVersCache: string | null | undefined;

/** `sw_vers -productVersion`, once per worker; null if it cannot be read. */
export function swVers(): string | null {
  if (swVersCache !== undefined) return swVersCache;
  try {
    const r = spawnSync("sw_vers", ["-productVersion"], {
      encoding: "utf8",
      timeout: 5_000,
    });
    swVersCache = r.status === 0 ? r.stdout.trim() || null : null;
  } catch {
    swVersCache = null;
  }
  return swVersCache;
}

/** NVDA's own log, `%TEMP%\nvda.log`, or null if it cannot be read. */
export function nvdaLog(): string | null {
  try {
    return readFileSync(path.join(os.tmpdir(), "nvda.log"), "utf8");
  } catch {
    return null;
  }
}
