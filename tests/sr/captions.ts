/**
 * 022bf decisions 3 to 5: VoiceOver's captions, read from a kept attempt's
 * clip at `recording.json`'s window times.
 *
 * For each window, one ffmpeg process gives the caption band, from 500 ms
 * before the window (the lead-in) to its end, at 30 fps, in grey, as raw
 * bytes. A caption is a band held still for 3 frames that differs from the
 * caption before it (`findCaptions`). Each caption's first held frame is
 * written as a grey PNG by a writer of our own, and one process of our own
 * Vision helper (`ocr.m`, built by `ocr-build.ts` in a workflow step before
 * the tests) reads every frame of the attempt. The result is the attempt's
 * `captions.json`. Nothing here changes a verdict: every failure is a
 * `notRead` reason (decision 10).
 *
 * This module imports Node's own modules and `captions-match.ts` only, so
 * the unit tests load it alone.
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";
import {
  joinLines,
  type CaptionRecord,
  type CaptionWindow,
} from "./captions-match.ts";

/**
 * The band: y 600 to 690 of the 1024x768 clip, the memo's, with its left
 * edge moved past the panel's close button. Measured once on the
 * specification's 17 crops (x 110 to 690): the button's glyph inks crop
 * columns 7 to 21, a stray pixel 24 to 26, and text starts at 28 or 29.
 * So the band starts at 110 + 25 = 135 and keeps the memo's right edge.
 */
export const BAND = { x: 135, y: 600, width: 555, height: 90 } as const;
/** The display the band is set for (the runner's, `022as`). */
export const DISPLAY = "1024x768";
/** The clip's rate, `record.ts`'s `FPS`. */
export const CAPTION_FPS = 30;
/** A caption: the band held still for 3 frames (100 ms). */
export const HOLD_FRAMES = 3;
/** Two bands differ when more than 150 pixels differ by more than 40 grey levels (`panel.py`). */
export const PIXEL_DELTA = 40;
export const PIXEL_COUNT = 150;
/** The lead-in read before each window, for its opening caption (decision 8). */
export const LEAD_IN_MS = 500;
/** Decision 9: an attempt's reading, its decodes and its helper, is bounded. */
export const CAPTIONS_MS = 20_000;
/** Decision 9: the shard's reading, in all; its last `CAPTIONS_MS` is kept for held windows. */
export const CAPTIONS_BUDGET_MS = 120_000;
/** Decision 9: once the test step has run this long, no attempt is read. */
export const CAPTIONS_DEADLINE_MS = 34 * 60_000;
/** The attempt's record, beside `recording.json`, and its frames' folder. */
export const CAPTIONS = "captions.json";
export const FRAMES_DIR = "captions";

/** Where `ocr-build.ts` leaves the helper and its record. */
export const HELPER_DIR = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "node_modules",
  ".cache",
  "sr-ocr",
);

/** Whether two bands differ: more than `PIXEL_COUNT` pixels apart by more than `PIXEL_DELTA`. */
export function differs(a: Uint8Array, b: Uint8Array): boolean {
  let n = 0;
  for (let i = 0; i < a.length; i++)
    if (Math.abs(a[i]! - (b[i] ?? 0)) > PIXEL_DELTA && ++n > PIXEL_COUNT)
      return true;
  return false;
}

/** Whether a band has ink: more than `PIXEL_COUNT` pixels off its median by more than `PIXEL_DELTA`. */
export function hasInk(f: Uint8Array): boolean {
  const hist = new Array<number>(256).fill(0);
  for (const v of f) hist[v]!++;
  let seen = 0;
  let median = 0;
  for (let v = 0; v < 256; v++) {
    seen += hist[v]!;
    if (seen * 2 >= f.length) {
      median = v;
      break;
    }
  }
  let n = 0;
  for (const v of f)
    if (Math.abs(v - median) > PIXEL_DELTA && ++n > PIXEL_COUNT) return true;
  return false;
}

/** A caption found in a window's frames, its pixels kept. */
export type Found = {
  atMs: number;
  holdMs: number;
  ink: boolean;
  frame: Uint8Array;
  sameAs: { window: string; atMs: number } | null;
};

/** An earlier caption of the attempt, for `sameAs`. */
export type Earlier = { window: string; atMs: number; frame: Uint8Array };

/**
 * Decision 5: a window's captions, from its frames. `firstMs` is the first
 * frame's time from the window's start (negative in the lead-in), `endMs`
 * the window's length. A caption holds still for `HOLD_FRAMES` (no two
 * adjacent frames differ) and differs from the last caption kept, so a
 * fade is never one and a redraw of the same words is not a new one. Its
 * `holdMs` runs to the next caption or the window's end. `sameAs` names the
 * first earlier caption, in `earlier` or this window, whose band its band
 * does not differ from. The lead-in's last caption is the opening caption.
 */
export function findCaptions(
  frames: Uint8Array[],
  o: {
    firstMs: number;
    endMs: number;
    window: string;
    fps?: number;
    earlier?: Earlier[];
  },
): { leadIn: Found[]; opening: Found | null; captions: Found[] } {
  const fps = o.fps ?? CAPTION_FPS;
  const seen: Earlier[] = [...(o.earlier ?? [])];
  const all: Found[] = [];
  let kept: Uint8Array | null = null;
  for (let i = 0; i + HOLD_FRAMES <= frames.length; i++) {
    let still = true;
    for (let k = 0; k + 1 < HOLD_FRAMES && still; k++)
      still = !differs(frames[i + k]!, frames[i + k + 1]!);
    if (!still) continue;
    const frame = frames[i]!;
    if (kept && !differs(frame, kept)) continue;
    kept = frame;
    const atMs = Math.round(o.firstMs + (i * 1000) / fps);
    const same = seen.find((e) => !differs(frame, e.frame));
    all.push({
      atMs,
      holdMs: 0,
      ink: hasInk(frame),
      frame,
      sameAs: same ? { window: same.window, atMs: same.atMs } : null,
    });
    seen.push({ window: o.window, atMs, frame });
  }
  all.forEach((c, i) => {
    c.holdMs = (all[i + 1]?.atMs ?? o.endMs) - c.atMs;
  });
  const lead = all.filter((c) => c.atMs < 0);
  return {
    leadIn: lead.slice(0, -1),
    opening: lead.at(-1) ?? null,
    captions: all.filter((c) => c.atMs >= 0),
  };
}

/** The CRC-32 table PNG's chunks use. */
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(b: Buffer): number {
  let c = 0xffffffff;
  for (const v of b) c = CRC[(c ^ v) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, body: Buffer): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, "latin1");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, crc]);
}

/** A grey 8-bit PNG of `frame`, each row unfiltered, deflated by `node:zlib`. */
export function pngBytes(
  frame: Uint8Array,
  width: number,
  height: number,
): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bits a pixel
  ihdr[9] = 0; // grey
  const raw = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y++)
    raw.set(frame.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** Write `frame` as a grey PNG, so no process is spawned a frame. */
export function writePng(
  frame: Uint8Array,
  width: number,
  height: number,
  file: string,
): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, pngBytes(frame, width, height));
}

/** A window's band frames, and the first frame's time from the window's start. */
export type Decode = (
  clip: string,
  startMs: number,
  endMs: number,
  timeoutMs: number,
) => Promise<{ frames: Uint8Array[]; firstMs: number }>;

/** A bound that ran out. */
class Late extends Error {}

/** `p`, or a `Late` once `ms` has passed. */
function bounded<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Late()), Math.max(0, ms));
    }),
  ]).finally(() => clearTimeout(timer));
}

/** Run `bin` with `args`, bounded by `ms`: its output, its error text and its exit code. */
function run(
  bin: string,
  args: string[],
  ms: number,
  env?: NodeJS.ProcessEnv,
): Promise<{ out: Buffer; err: string; code: number | null }> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"], env });
    const out: Buffer[] = [];
    let err = "";
    child.stdout.on("data", (c: Buffer) => out.push(c));
    child.stderr.setEncoding("utf8").on("data", (c: string) => {
      if (err.length < 4000) err += c;
    });
    const timer = setTimeout(
      () => {
        child.kill("SIGKILL");
        reject(new Late());
      },
      Math.max(0, ms),
    );
    child.once("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.once("close", (code) => {
      clearTimeout(timer);
      resolve({ out: Buffer.concat(out), err, code });
    });
  });
}

/** Decision 5: the band of one window, by ffmpeg, from its lead-in to its end. */
export function bandFrames(ffmpeg: string): Decode {
  return async (clip, startMs, endMs, timeoutMs) => {
    const from = Math.max(startMs - LEAD_IN_MS, 0);
    const { x, y, width, height } = BAND;
    const r = await run(
      ffmpeg,
      [
        "-v",
        "error",
        "-ss",
        (from / 1000).toFixed(3),
        "-to",
        (endMs / 1000).toFixed(3),
        "-i",
        clip,
        "-vf",
        `crop=${width}:${height}:${x}:${y},fps=${CAPTION_FPS},format=gray`,
        "-f",
        "rawvideo",
        "-",
      ],
      timeoutMs,
    );
    if (r.code !== 0)
      throw new Error(
        `ffmpeg exited ${r.code}: ${r.err.trim().split("\n")[0]}`,
      );
    const size = width * height;
    const frames: Uint8Array[] = [];
    for (let at = 0; at + size <= r.out.length; at += size)
      frames.push(new Uint8Array(r.out.subarray(at, at + size)));
    return { frames, firstMs: from - startMs };
  };
}

/** The helper `ocr-build.ts` built, and its record (`ocr.json`). */
export type Helper = { bin: string; record: Record<string, unknown> };

/** The helper, if the workflow step built it; the fixture never compiles. */
export function findHelper(dir = HELPER_DIR): Helper | null {
  const bin = path.join(dir, "ocr");
  if (!existsSync(bin)) return null;
  let record: Record<string, unknown> = {};
  try {
    record = JSON.parse(readFileSync(path.join(dir, "ocr.json"), "utf8"));
  } catch {
    // A helper with no record still reads; its captions.json says less.
  }
  return { bin, record };
}

/** The line separator the helper prints between a frame's recognised lines. */
const LINE = "\u001f";

/** Revision 3's name, which the helper prints when it is missing. */
export const REVISION_3 = "VNRecognizeTextRequestRevision3";

/**
 * Decision 3: every frame of an attempt read by one helper process,
 * bounded. Each frame's text is its lines joined by decision 5 (`joinLines`),
 * with the revision its request ran with. A helper that exits naming
 * revision 3 is "Vision revision 3 missing"; it never falls back. The
 * change review's Low 8: a frame the helper could not read ("-") is text
 * null, not read, and the others keep theirs; the helper fails the read
 * only when every frame is unreadable.
 */
export async function readOcr(
  helper: Helper,
  pngs: string[],
  timeoutMs: number,
): Promise<
  | {
      texts: Map<string, { revision: number | null; text: string | null }>;
    }
  | { error: string; late?: true }
> {
  let r: Awaited<ReturnType<typeof run>>;
  try {
    r = await run(helper.bin, pngs, timeoutMs);
  } catch (e) {
    if (e instanceof Late) return { error: "late", late: true };
    return { error: `the helper did not run: ${(e as Error).message}` };
  }
  if (r.code !== 0)
    return r.err.includes(REVISION_3)
      ? { error: "Vision revision 3 missing" }
      : {
          error: `the helper exited ${r.code}: ${r.err.trim().split("\n")[0] ?? ""}`,
        };
  const texts = new Map<
    string,
    { revision: number | null; text: string | null }
  >();
  for (const line of r.out.toString("utf8").split("\n")) {
    const [file, revision, text] = line.split("\t");
    if (file === undefined || revision === undefined) continue;
    texts.set(
      file,
      revision === "-"
        ? { revision: null, text: null }
        : {
            revision: Number(revision),
            text: joinLines((text ?? "").split(LINE)),
          },
    );
  }
  return { texts };
}

/** A window to read: its times in the clip and its focus names. */
export type WindowIn = {
  name: string;
  startMs: number;
  endMs: number;
  focusNames: string[] | null;
};

/** Vision's settings, as decision 3 sets them, and the helper's record. */
export function engine(
  helper: Helper | null,
  revisions: number[] = [],
): Record<string, unknown> {
  const r = helper?.record ?? {};
  const seen = [...new Set(revisions)].sort();
  return {
    name: "Vision",
    revision: seen.length === 1 ? seen[0] : seen.length ? seen : null,
    level: "accurate",
    languages: ["en-US"],
    correction: false,
    image: r.image ?? null,
    macos: r.macos ?? null,
    clang: r.clang ?? null,
    sdk: r.sdk ?? null,
    source: r.source ?? null,
    binary: r.binary ?? null,
  };
}

/** Decision 5: `captions.json`. */
export function captionsJson({
  helper,
  revisions = [],
  readMs,
  windows,
  notRead,
}: {
  helper: Helper | null;
  revisions?: number[];
  readMs: number;
  windows: CaptionWindow[];
  notRead: string | null;
}): object {
  return {
    engine: engine(helper, revisions),
    band: { ...BAND, display: DISPLAY },
    fps: CAPTION_FPS,
    holdFrames: HOLD_FRAMES,
    pixelDelta: PIXEL_DELTA,
    pixelCount: PIXEL_COUNT,
    leadInMs: LEAD_IN_MS,
    readMs,
    windows,
    notRead,
  };
}

/** A frame's file name: the window, made safe, and the caption's time. */
const safe = (name: string) => name.replace(/[^A-Za-z0-9-]+/g, "_");
const pad = (ms: number) => String(Math.abs(ms)).padStart(5, "0");

/**
 * Decision 5: read an attempt's captions within `limitMs`. Each window is
 * decoded, its captions found and their frames written under `dir`; then
 * one helper process reads every frame. When the bound runs out, the rest
 * is not read and `notRead` is `limitWhy`; what was read is kept. Never
 * throws for a bound, a decode or the helper: each is a `notRead`.
 */
export async function readCaptions({
  clip,
  dir,
  windows,
  helper,
  decode,
  limitMs,
  limitWhy,
}: {
  clip: string;
  dir: string;
  windows: WindowIn[];
  helper: Helper;
  decode: Decode;
  limitMs: number;
  limitWhy: string;
}): Promise<{ json: object; captions: number; windows: number }> {
  const began = Date.now();
  const left = () => limitMs - (Date.now() - began);
  let notRead: string | null = null;
  const earlier: Earlier[] = [];
  const out: CaptionWindow[] = [];
  const toRead: { file: string; record: CaptionRecord }[] = [];
  const used = new Map<string, number>();
  for (const w of windows) {
    if (left() <= 0) {
      notRead = limitWhy;
      break;
    }
    let decoded: Awaited<ReturnType<Decode>>;
    try {
      decoded = await bounded(decode(clip, w.startMs, w.endMs, left()), left());
    } catch (e) {
      notRead =
        e instanceof Late
          ? limitWhy
          : `the band of ${JSON.stringify(w.name)} could not be decoded: ${(e as Error).message}`;
      break;
    }
    const found = findCaptions(decoded.frames, {
      firstMs: decoded.firstMs,
      endMs: w.endMs - w.startMs,
      window: w.name,
      earlier,
    });
    const n = (used.get(safe(w.name)) ?? 0) + 1;
    used.set(safe(w.name), n);
    const base = n > 1 ? `${safe(w.name)}-${n}` : safe(w.name);
    const record = (c: Found, file: string): CaptionRecord => {
      const r: CaptionRecord = {
        atMs: c.atMs,
        holdMs: c.holdMs,
        text: null,
        ink: c.ink,
        sameAs: c.sameAs,
        frame: `${FRAMES_DIR}/${file}`,
      };
      const at = path.join(dir, FRAMES_DIR, file);
      writePng(c.frame, BAND.width, BAND.height, at);
      toRead.push({ file: at, record: r });
      earlier.push({ window: w.name, atMs: c.atMs, frame: c.frame });
      return r;
    };
    out.push({
      name: w.name,
      startMs: w.startMs,
      endMs: w.endMs,
      focusNames: w.focusNames,
      leadIn: found.leadIn.map((c) =>
        record(c, `${base}-lead-${pad(c.atMs)}.png`),
      ),
      opening: found.opening
        ? record(found.opening, `${base}-opening.png`)
        : null,
      captions: found.captions.map((c) =>
        record(c, `${base}-${pad(c.atMs)}.png`),
      ),
    });
  }
  const revisions: number[] = [];
  if (toRead.length) {
    if (left() <= 0) notRead ??= limitWhy;
    else {
      const read = await readOcr(
        helper,
        toRead.map((t) => t.file),
        left(),
      );
      if ("error" in read) notRead = read.late ? limitWhy : read.error;
      else
        for (const t of toRead) {
          const got = read.texts.get(t.file);
          if (!got) continue;
          t.record.text = got.text;
          if (got.revision !== null) revisions.push(got.revision);
        }
    }
  }
  return {
    json: captionsJson({
      helper,
      revisions,
      readMs: Date.now() - began,
      windows: out,
      notRead,
    }),
    captions: toRead.length,
    windows: out.length,
  };
}

/** The SHA-256 of a file, hex. */
export function sha256(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}
