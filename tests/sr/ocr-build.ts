/**
 * 022bf decisions 3 and 4: build VoiceOver's caption reader, `ocr.m`, with
 * the system's `clang`, into `node_modules/.cache/sr-ocr/ocr`, and record
 * what built it in `ocr.json` beside it.
 *
 * The `voiceover` job runs it in a step of its own before the tests,
 * bounded at 2 minutes and `continue-on-error`: the fixture never compiles,
 * so no compile sits in a test's slot (decision 9). A failed compile leaves
 * no binary, and each attempt's `captions.json` then says "no helper". A
 * helper whose Vision lacks revision 3 is kept, so each attempt says
 * "Vision revision 3 missing", and this script exits 1: the step fails, and
 * the job does not. Locally a builder runs it once:
 *
 *   bun tests/sr/ocr-build.ts [--out <dir>]
 *
 * Nothing is downloaded. Vision, `clang` and the macOS SDK come with the
 * runner image and cannot be pinned by `bun.lock`, so the bar is a record:
 * the image (`ImageOS`, `ImageVersion`), macOS, `clang --version`, the SDK
 * (`xcrun --show-sdk-version`), the SHA-256 of `ocr.m` and of the binary,
 * and Vision's revisions here.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { HELPER_DIR, sha256 } from "./captions.ts";

const SOURCE = path.join(import.meta.dirname, "ocr.m");
/** The compile's bound and each tool's, inside the step's 2 minutes. */
const COMPILE_MS = 90_000;
const TOOL_MS = 10_000;

/** A command's first line of output, or null. */
function first(cmd: string, args: string[]): string | null {
  const r = spawnSync(cmd, args, { encoding: "utf8", timeout: TOOL_MS });
  return r.status === 0 ? (r.stdout.trim().split("\n")[0] ?? null) : null;
}

/** Build the helper into `out`, and write its record. Returns the record and whether all is well. */
export function buildHelper(out = HELPER_DIR): {
  ok: boolean;
  record: Record<string, unknown>;
  why: string | null;
} {
  mkdirSync(out, { recursive: true });
  const bin = path.join(out, "ocr");
  const tmp = `${bin}.building`;
  // A failed build leaves no binary, old or new.
  rmSync(bin, { force: true });
  rmSync(tmp, { force: true });
  const record: Record<string, unknown> = {
    image:
      [process.env.ImageOS, process.env.ImageVersion]
        .filter(Boolean)
        .join(" ") || null,
    macos: first("sw_vers", ["-productVersion"]),
    clang: first("clang", ["--version"]),
    sdk: first("xcrun", ["--show-sdk-version"]),
    source: sha256(SOURCE),
    binary: null,
    revisions: null,
    revision3: false,
    builtAt: new Date().toISOString(),
  };
  const write = () =>
    writeFileSync(
      path.join(out, "ocr.json"),
      JSON.stringify(record, null, 2) + "\n",
    );
  const cc = spawnSync(
    "clang",
    [
      "-fobjc-arc",
      "-O2",
      "-framework",
      "Foundation",
      "-framework",
      "Vision",
      "-framework",
      "ImageIO",
      "-framework",
      "CoreGraphics",
      SOURCE,
      "-o",
      tmp,
    ],
    { encoding: "utf8", timeout: COMPILE_MS },
  );
  if (cc.status !== 0) {
    rmSync(tmp, { force: true });
    write();
    return {
      ok: false,
      record,
      why: `clang ${cc.error ? `did not finish: ${cc.error.message}` : `exited ${cc.status}: ${cc.stderr.trim()}`}`,
    };
  }
  renameSync(tmp, bin);
  record.binary = sha256(bin);
  const check = spawnSync(bin, ["--check"], {
    encoding: "utf8",
    timeout: TOOL_MS,
  });
  const m = /supported ([\d,]*) default (\d+) current (\d+)/.exec(
    check.stdout ?? "",
  );
  if (m)
    record.revisions = {
      supported: m[1]!.split(",").filter(Boolean).map(Number),
      default: Number(m[2]),
      current: Number(m[3]),
    };
  record.revision3 = check.status === 0;
  write();
  if (check.status !== 0)
    return {
      ok: false,
      record,
      why: `Vision's revision 3 is missing: ${(check.stderr ?? "").trim() || `--check exited ${check.status}`}`,
    };
  return { ok: true, record, why: null };
}

if (import.meta.main) {
  const at = process.argv.indexOf("--out");
  const out = at > 0 ? path.resolve(process.argv[at + 1]!) : HELPER_DIR;
  const { ok, record, why } = buildHelper(out);
  console.log(
    `[sr:captions] the helper's record (${path.join(out, "ocr.json")}):`,
  );
  console.log(JSON.stringify(record, null, 2));
  if (!ok) {
    console.error(`[sr:captions] ${why}`);
    process.exit(1);
  }
}
