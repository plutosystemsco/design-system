/**
 * 022as: VoiceOver's tests recorded, per attempt (`tests/sr/record.ts`).
 * The mode, ffmpeg's arguments, the keep rule, `recording.json`, the
 * caption panel, and the bounds, the last with fake ffmpegs: small shell
 * scripts that print what ffmpeg prints, or never do, or ignore `q`. One
 * case runs the real binary on ffmpeg's own test pattern, where `022i`'s
 * step has fetched it; elsewhere it is skipped.
 */
import { afterAll, describe, expect, test } from "bun:test";
import type { ScreenReaderPlaywright } from "@guidepup/playwright";
import type { Page, TestInfo } from "@playwright/test";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  ATTEMPT_MS,
  breakerShared,
  captionPanel,
  CLIP,
  KEEP_MS,
  OVERHEAD_BUDGET_MS,
  pidRecord,
  PS_MS,
  STRIKES,
  finishAttempt,
  QUIT_UNFRAMED_MS,
  shardBreaker,
  startAttempt,
  TIMES,
  type AttemptInfo,
  type AttemptOptions,
  FFMPEG,
  ffmpegArgs,
  FIRST_FRAME_MS,
  FPS,
  keepReason,
  MAX_SECONDS,
  recordingJson,
  recordMode,
  recordSource,
  startRecording,
  STOP_MS,
  panelText,
  PANEL_MAX,
  PANEL_MS,
  PANEL_SCRIPT,
  readPanel,
  type Attempt,
} from "../sr/record.ts";
import {
  BAND,
  CAPTIONS,
  CAPTIONS_BUDGET_MS,
  CAPTIONS_DEADLINE_MS,
  CAPTIONS_MS,
  LEAD_IN_MS,
  type Decode,
  type Helper,
} from "../sr/captions.ts";
import { Sr } from "../sr/sr.ts";

const dir = mkdtempSync(path.join(tmpdir(), "sr-record-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** A fake ffmpeg: a shell script with `body` after the shebang. */
function fake(name: string, body: string): string {
  const file = path.join(dir, name);
  writeFileSync(file, `#!/bin/sh\n${body}\n`);
  chmodSync(file, 0o755);
  return file;
}

/** What ffmpeg prints on stderr before its first frame, as run 10's runner would. */
const HEADER = String.raw`printf 'Input #0, avfoundation, from '"'"'Capture screen 0:default'"'"':\n  Duration: N/A, start: 1.0, bitrate: N/A\n  Stream #0:0: Video: rawvideo (UYVY / 0x59565955), uyvy422, 1024x768, 1000k tbr, 1000k tbn\n  Stream #0:1: Audio: pcm_f32le, 48000 Hz, stereo, flt, 3072 kb/s\n' >&2`;

/** Prints the header, then frame 0, then frame 1, then waits for stdin to close (`q`). */
const FRAMES = fake(
  "frames.sh",
  `${HEADER}\nprintf 'frame=    0 fps=0.0 q=0.0 size=       0kB time=00:00:00.00\\r' >&2\nsleep 0.1\nprintf 'frame=    1 fps=0.0 q=2.0 size=       1kB time=00:00:00.03\\r' >&2\ncat > /dev/null\nexit 0`,
);
/** Prints the header and never a frame; quits on `q`. */
const NO_FRAME = fake("no-frame.sh", `${HEADER}\ncat > /dev/null\nexit 0`);
/** Exits before a frame, as ffmpeg does on a Mac that refuses the screen. */
const EXITS = fake(
  "exits.sh",
  `printf '[AVFoundation indev @ 0x1] Video device not found\\nCapture screen 0:none: Input/output error\\n' >&2\nexit 1`,
);
/** Prints a frame, ignores `q` (never reads stdin), dies on SIGTERM. */
const DEAF = fake(
  "deaf.sh",
  `${HEADER}\nprintf 'frame=    1 fps=0.0\\r' >&2\nwhile :; do sleep 0.05; done`,
);
/** Prints no frame, ignores `q` (never reads stdin), dies on SIGTERM. */
const DEAF_NO_FRAME = fake(
  "deaf-no-frame.sh",
  `${HEADER}\nwhile :; do sleep 0.05; done`,
);
/** Prints a frame, ignores `q` and SIGTERM; only SIGKILL ends it. */
const STUBBORN = fake(
  "stubborn.sh",
  `trap '' TERM\n${HEADER}\nprintf 'frame=    1 fps=0.0\\r' >&2\nwhile :; do sleep 0.05; done`,
);

const quiet = () => undefined;

describe("022as: SR_RECORD's modes", () => {
  const vo = (env: Record<string, string | undefined>, platform = "darwin") =>
    recordMode(env, "voiceover", platform);

  test("unset and off record nothing; failed and all under VoiceOver on macOS", () => {
    expect(vo({})).toBe("off");
    expect(vo({ SR_RECORD: "" })).toBe("off");
    expect(vo({ SR_RECORD: "off" })).toBe("off");
    expect(vo({ SR_RECORD: "failed" })).toBe("failed");
    expect(vo({ SR_RECORD: "all" })).toBe("all");
  });

  test("NVDA, Orca and Linux record nothing, whatever the flag", () => {
    for (const reader of ["nvda", "orca"])
      expect(recordMode({ SR_RECORD: "all" }, reader, "darwin")).toBe("off");
    expect(recordMode({ SR_RECORD: "all" }, "nvda", "win32")).toBe("off");
    expect(vo({ SR_RECORD: "all" }, "linux")).toBe("off");
  });

  test("a dry run records only when the flag asks, on macOS", () => {
    expect(recordMode({}, "dry", "darwin")).toBe("off");
    expect(recordMode({ SR_RECORD: "all" }, "dry", "darwin")).toBe("all");
    expect(recordMode({ SR_RECORD: "failed" }, "dry", "darwin")).toBe("failed");
    expect(recordMode({ SR_RECORD: "all" }, "dry", "linux")).toBe("off");
  });

  test("an unknown value throws, so a typo fails the job", () => {
    expect(() => vo({ SR_RECORD: "failures" })).toThrow(/SR_RECORD/);
    expect(() => recordMode({ SR_RECORD: "yes" }, "nvda", "win32")).toThrow(
      /SR_RECORD/,
    );
  });

  test("SR_RECORD_SOURCE: the screen by default; the pattern only locally", () => {
    expect(recordSource({})).toBe("screen");
    expect(recordSource({ SR_RECORD_SOURCE: "" })).toBe("screen");
    expect(recordSource({ SR_RECORD_SOURCE: "pattern" })).toBe("pattern");
    expect(() =>
      recordSource({ CI: "true", SR_RECORD_SOURCE: "pattern" }),
    ).toThrow(/local only/);
    expect(() => recordSource({ SR_RECORD_SOURCE: "camera" })).toThrow(
      /SR_RECORD_SOURCE/,
    );
  });
});

describe("022as: ffmpeg's arguments", () => {
  const pair = (args: string[], flag: string) => args[args.indexOf(flag) + 1];

  test("screen 0 at 30 fps, a fragmented MP4, capped at 900 s, the clip last", () => {
    const out = "/x/test-results/a-webkit-retry1/voiceover.mp4";
    const args = ffmpegArgs(out, { audio: true, source: "screen" });
    expect(FPS).toBe(30);
    expect(pair(args, "-f")).toBe("avfoundation");
    expect(pair(args, "-framerate")).toBe("30");
    expect(pair(args, "-i")).toBe("Capture screen 0:default");
    expect(pair(args, "-movflags")).toBe("+frag_keyframe+empty_moov");
    expect(pair(args, "-t")).toBe(String(MAX_SECONDS));
    expect(MAX_SECONDS).toBe(900);
    expect(pair(args, "-vcodec")).toBe("mpeg4");
    expect(pair(args, "-stats_period")).toBe("0.1");
    expect(args.at(-1)).toBe(out);
    // The input's options come before its -i, the output's after.
    expect(args.indexOf("-framerate")).toBeLessThan(args.indexOf("-i"));
    expect(args.indexOf("-movflags")).toBeGreaterThan(args.indexOf("-i"));
  });

  test("audio only when asked: a local run takes no input device", () => {
    const args = ffmpegArgs("/x/v.mp4", { audio: false, source: "screen" });
    expect(pair(args, "-i")).toBe("Capture screen 0:none");
  });

  test("the pattern replaces the screen, and nothing else changes", () => {
    const args = ffmpegArgs("/x/v.mp4", { audio: false, source: "pattern" });
    expect(pair(args, "-f")).toBe("lavfi");
    // At the wall clock's pace, so a clip lasts as long as its attempt.
    expect(args.indexOf("-re")).toBe(args.indexOf("-f") - 1);
    expect(pair(args, "-i")).toMatch(/^testsrc=size=\d+x\d+:rate=30$/);
    expect(args).not.toContain("avfoundation");
    expect(pair(args, "-movflags")).toBe("+frag_keyframe+empty_moov");
    expect(args.at(-1)).toBe("/x/v.mp4");
  });

  test("the binary is 022i's, under node_modules, and the clip's name is fixed", () => {
    expect(
      FFMPEG.endsWith(path.join("node_modules", "ffmpeg-static", "ffmpeg")),
    ).toBe(true);
    expect(CLIP).toBe("voiceover.mp4");
  });
});

describe("022as: the keep rule", () => {
  test("a failed, timed-out or interrupted attempt is kept", () => {
    for (const status of ["failed", "timedOut", "interrupted"] as const)
      expect(keepReason("failed", status, "passed", 0)).toBe("failed");
  });
  test("a ledgered test's expected failure is kept: its clip is its line's evidence", () => {
    expect(keepReason("failed", "failed", "failed", 0)).toBe("failed");
  });
  test("the review's finding 3: a ledgered test that passes on its first try is kept", () => {
    expect(keepReason("failed", "passed", "failed", 0)).toBe("unexpected");
  });
  test("a retry is kept, passing or not", () => {
    expect(keepReason("failed", "passed", "passed", 1)).toBe("retry");
    expect(keepReason("failed", "passed", "passed", 2)).toBe("retry");
    expect(keepReason("failed", "failed", "passed", 2)).toBe("failed");
  });
  test("a probe run (all) keeps every attempt", () => {
    expect(keepReason("all", "passed", "passed", 0)).toBe("all");
    expect(keepReason("all", "skipped", "skipped", 0)).toBe("all");
  });
  test("a first-try pass on a push run, and a skip, are deleted", () => {
    expect(keepReason("failed", "passed", "passed", 0)).toBeNull();
    expect(keepReason("failed", "skipped", "skipped", 0)).toBeNull();
  });
});

describe("022as: start, the first frame, stop", () => {
  const out = (name: string) => path.join(dir, name, CLIP);

  test("the first frame: its time, and the display size from the input's stream line", async () => {
    const t0 = Date.now();
    const r = await startRecording({
      ffmpeg: FRAMES,
      args: [],
      out: out("frames"),
      log: quiet,
    });
    expect(r.started).toBe(true);
    expect(r.firstFrameAt).not.toBeNull();
    // frame=0 is not a frame: the wait ends at frame 1, 0.1 s later.
    expect(r.firstFrameAt! - t0).toBeGreaterThanOrEqual(90);
    expect(r.display).toEqual({ width: 1024, height: 768 });
    expect(r.notes).toEqual([]);
    const stopped = await r.stop();
    expect(stopped.by).toBe("q");
    expect(stopped.code).toBe(0);
  });

  test("no frame: the wait ends at its bound with a note, and the recording goes on", async () => {
    const lines: string[] = [];
    const t0 = Date.now();
    const r = await startRecording({
      ffmpeg: NO_FRAME,
      args: [],
      out: out("no-frame"),
      firstFrameMs: 300,
      log: (l) => lines.push(l),
    });
    const took = Date.now() - t0;
    expect(took).toBeGreaterThanOrEqual(280);
    expect(took).toBeLessThan(2000);
    expect(r.firstFrameAt).toBeNull();
    expect(r.notes).toEqual(["no frame within 0.3 s"]);
    expect(lines).toEqual([expect.stringContaining("no frame within 0.3 s")]);
    // Still running: the stop is the ordinary one.
    expect((await r.stop()).by).toBe("q");
    expect(FIRST_FRAME_MS).toBe(10_000);
  });

  test("an ffmpeg that exits first ends the wait at once, its last line noted", async () => {
    const t0 = Date.now();
    const r = await startRecording({
      ffmpeg: EXITS,
      args: [],
      out: out("exits"),
      firstFrameMs: 5000,
      log: quiet,
    });
    expect(Date.now() - t0).toBeLessThan(2000);
    expect(r.firstFrameAt).toBeNull();
    expect(r.notes).toEqual([
      "ffmpeg exited (code 1) before its first frame: Capture screen 0:none: Input/output error",
    ]);
    const stopped = await r.stop();
    expect(stopped.by).toBe("exited");
    expect(stopped.code).toBe(1);
  });

  test("a missing binary spawns nothing, and says so", async () => {
    const r = await startRecording({
      ffmpeg: path.join(dir, "no-such-ffmpeg"),
      args: [],
      out: out("missing"),
      log: quiet,
    });
    expect(r.started).toBe(false);
    expect(r.notes).toEqual([
      expect.stringMatching(/^ffmpeg not found at .*no-such-ffmpeg$/),
    ]);
    expect((await r.stop()).by).toBe("never started");
  });

  test("an ffmpeg that ignores q is stopped by SIGTERM, inside its bound", async () => {
    const r = await startRecording({
      ffmpeg: DEAF,
      args: [],
      out: out("deaf"),
      log: quiet,
    });
    const t0 = Date.now();
    const stopped = await r.stop({ quit: 300, term: 1000, kill: 1000 });
    expect(stopped.by).toBe("SIGTERM");
    expect(Date.now() - t0).toBeLessThan(1500);
    expect(r.notes).toContain("ffmpeg ignored q for 0.3 s; sent SIGTERM");
  });

  test("one that ignores q and SIGTERM is killed, inside its bound", async () => {
    const r = await startRecording({
      ffmpeg: STUBBORN,
      args: [],
      out: out("stubborn"),
      log: quiet,
    });
    const t0 = Date.now();
    const stopped = await r.stop({ quit: 300, term: 300, kill: 1000 });
    expect(stopped.by).toBe("SIGKILL");
    expect(Date.now() - t0).toBeLessThan(2000);
  });

  test("the stop's bounds total 30 s: q 20, SIGTERM 5, SIGKILL 5", () => {
    expect(STOP_MS).toEqual({ quit: 20_000, term: 5_000, kill: 5_000 });
  });

  test("the review's finding 1: with no frame, q gets 1 s, not 20, before SIGTERM", async () => {
    const r = await startRecording({
      ffmpeg: DEAF_NO_FRAME,
      args: [],
      out: out("deaf-no-frame"),
      firstFrameMs: 200,
      log: quiet,
    });
    expect(r.firstFrameAt).toBeNull();
    const t0 = Date.now();
    const stopped = await r.stop();
    expect(stopped.by).toBe("SIGTERM");
    expect(Date.now() - t0).toBeLessThan(2500);
    expect(QUIT_UNFRAMED_MS).toBe(1_000);
    expect(r.notes).toContain("ffmpeg ignored q for 1 s; sent SIGTERM");
  });
});

/** A fake `TestInfo`, as the fixture reads it, with its folders under `root`. */
function attemptInfo(
  root: string,
  more: Partial<AttemptInfo> & { attached?: string[] } = {},
): AttemptInfo & { attached: string[] } {
  const attached: string[] = more.attached ?? [];
  return {
    outputPath: (...parts: string[]) => {
      const folder = path.join(root, "attempt");
      mkdirSync(folder, { recursive: true });
      return path.join(folder, ...parts);
    },
    attach: async (name: string) => {
      attached.push(name);
    },
    status: "passed",
    expectedStatus: "passed",
    retry: 0,
    titlePath: ["", "status.sr.ts", "a test"],
    project: {
      outputDir: path.join(root, "test-results"),
      use: { viewport: { width: 1440, height: 900 } },
    },
    ...more,
    attached,
  };
}

describe("022as: the fixture's body (startAttempt, finishAttempt)", () => {
  const opts = (
    ffmpeg: string,
    lines: string[],
    more: Partial<AttemptOptions> = {},
  ): AttemptOptions => ({
    mode: "failed",
    source: "screen",
    audio: false,
    ffmpeg,
    firstFrameMs: 300,
    stopMs: { quit: 300, term: 500, kill: 500 },
    log: (l) => lines.push(l),
    ...more,
  });

  test("off records nothing, and never touches the attempt's folder", async () => {
    const root = mkdtempSync(path.join(dir, "off-"));
    const info = attemptInfo(root, {
      outputPath: () => {
        throw new Error("outputPath was called");
      },
    });
    expect(
      await startAttempt(info, opts(FRAMES, [], { mode: "off" })),
    ).toBeNull();
  });

  test("the review's finding 5: an outputPath that throws prints one line, and the test goes on", async () => {
    const root = mkdtempSync(path.join(dir, "throws-"));
    const lines: string[] = [];
    const info = attemptInfo(root, {
      outputPath: () => {
        throw new Error("EACCES: permission denied, mkdir 'test-results/x'");
      },
    });
    const a = await startAttempt(info, opts(FRAMES, lines));
    expect(a).toBeNull();
    expect(lines).toEqual([
      "[sr:record] EACCES: permission denied, mkdir 'test-results/x' (status.sr.ts › a test, attempt 1)",
    ]);
  });

  test("an attach that throws at the keep prints one line, and does not throw", async () => {
    const root = mkdtempSync(path.join(dir, "attach-"));
    const lines: string[] = [];
    const info = attemptInfo(root, {
      status: "failed",
      attach: async () => {
        throw new Error("ENOSPC: no space left on device");
      },
    });
    const a = (await startAttempt(info, opts(FRAMES, lines)))!;
    expect(a).not.toBeNull();
    await finishAttempt(a, info, opts(FRAMES, lines));
    expect(lines.at(-1)).toBe(
      "[sr:record] ENOSPC: no space left on device (status.sr.ts › a test, attempt 1)",
    );
  });

  test("a first-try pass deletes its clip; a failure keeps it, with recording.json", async () => {
    const root = mkdtempSync(path.join(dir, "keep-"));
    const pass = attemptInfo(root);
    const a = (await startAttempt(pass, opts(FRAMES, [])))!;
    await finishAttempt(a, pass, opts(FRAMES, []));
    expect(existsSync(a.out)).toBe(false);
    expect(existsSync(path.join(path.dirname(a.out), TIMES))).toBe(false);

    const failed = attemptInfo(root, { status: "failed" });
    const lines: string[] = [];
    const b = (await startAttempt(failed, opts(FRAMES, lines)))!;
    await finishAttempt(b, failed, opts(FRAMES, lines));
    const json = JSON.parse(
      readFileSync(path.join(path.dirname(b.out), TIMES), "utf8"),
    );
    expect(json.kept).toBe("failed");
    expect(json.viewport).toEqual({ width: 1440, height: 900 });
    // 022bf: and its captions.json, which says why none were read.
    expect(failed.attached).toEqual([TIMES, CAPTIONS]);
    // The fake writes no file, so the clip is named as missing.
    expect(json.clip).toBeNull();
  });

  // 022av R2: one slow start is a strike, not the end of the shard's
  // recording; the second degraded attempt trips the breaker.
  test("022av R2: an attempt with no first frame is a strike; the second trips the breaker, which holds across a worker restart", async () => {
    const root = mkdtempSync(path.join(dir, "breaker-"));
    const ran = path.join(root, "ran");
    const counting = fake(
      `counting-${path.basename(root)}.sh`,
      `echo run >> '${ran}'\n${HEADER}\ncat > /dev/null\nexit 0`,
    );
    const lines: string[] = [];
    const info = attemptInfo(root, { status: "failed" });
    const a = (await startAttempt(info, opts(counting, lines)))!;
    expect(a).not.toBeNull();
    await finishAttempt(a, info, opts(counting, lines));
    const strike =
      "recording degraded: attempt 1 of status.sr.ts › a test had no first frame within 0.3 s (1 of 2; the shard stops recording at 2, or past 180 s of recording)";
    expect(lines).toContain(
      `[sr:record] ${strike} (status.sr.ts › a test, attempt 1)`,
    );
    expect(lines.filter((l) => l.includes("for this shard"))).toEqual([]);
    expect(shardBreaker(info.project.outputDir).tripped()).toBeNull();
    const first = JSON.parse(
      readFileSync(path.join(path.dirname(a.out), TIMES), "utf8"),
    );
    expect(first.notes).toContain(strike);

    // The next attempt still records, and is the second strike.
    const retry = attemptInfo(mkdtempSync(path.join(root, "r-")), {
      status: "failed",
      retry: 1,
      project: info.project,
    });
    const b = (await startAttempt(retry, opts(counting, lines)))!;
    expect(b).not.toBeNull();
    await finishAttempt(b, retry, opts(counting, lines));
    const stops =
      "recording stops for this shard: 2 degraded attempts (attempt 1 of status.sr.ts › a test had no first frame within 0.3 s; attempt 2 of status.sr.ts › a test had no first frame within 0.3 s); no later attempt is recorded";
    expect(lines.filter((l) => l.includes("for this shard"))).toEqual([
      `[sr:record] ${stops} (status.sr.ts › a test, attempt 2)`,
    ]);
    const json = JSON.parse(
      readFileSync(path.join(path.dirname(b.out), TIMES), "utf8"),
    );
    expect(json.notes).toContain(stops);
    expect(shardBreaker(info.project.outputDir).tripped()).toContain(
      "no first frame",
    );

    // A new worker: a fresh process, as Playwright starts after a failure.
    const child = Bun.spawnSync(
      [
        process.execPath,
        "-e",
        `import { startAttempt } from ${JSON.stringify(path.resolve("tests/sr/record.ts"))};
         const root = ${JSON.stringify(root)};
         const lines = [];
         const a = await startAttempt({
           outputPath: (n) => root + "/attempt2/" + n,
           attach: async () => {},
           status: "failed", expectedStatus: "passed", retry: 1,
           titlePath: ["", "status.sr.ts", "a test"],
           project: { outputDir: root + "/test-results", use: {} },
         }, { mode: "failed", source: "screen", audio: false,
              ffmpeg: ${JSON.stringify(counting)}, firstFrameMs: 300,
              log: (l) => lines.push(l) });
         console.log(JSON.stringify({ attempt: a, lines }));`,
      ],
      { stdout: "pipe", stderr: "pipe" },
    );
    expect(child.stderr.toString()).toBe("");
    expect(JSON.parse(child.stdout.toString())).toEqual({
      attempt: null,
      lines: [],
    });
    // The fake ran twice: the third attempt spawned nothing.
    expect(readFileSync(ran, "utf8")).toBe("run\nrun\n");
  });

  test("022av R2: a stop that needed a signal is a strike too; a pass keeps its recording.json to say why", async () => {
    const root = mkdtempSync(path.join(dir, "signal-"));
    const lines: string[] = [];
    const info = attemptInfo(root);
    const a = (await startAttempt(info, opts(DEAF, lines)))!;
    expect(a.recording.firstFrameAt).not.toBeNull();
    await finishAttempt(a, info, opts(DEAF, lines));
    expect(shardBreaker(info.project.outputDir).tripped()).toBeNull();
    // Its recording.json is kept, a first-try pass or not, to say why.
    const json = JSON.parse(
      readFileSync(path.join(path.dirname(a.out), TIMES), "utf8"),
    );
    expect(json.kept).toBe("degraded");
    expect(json.notes.at(-1)).toContain("'s stop needed SIGTERM (1 of 2;");
    const b = (await startAttempt(info, opts(DEAF, lines)))!;
    expect(b).not.toBeNull();
    await finishAttempt(b, info, opts(DEAF, lines));
    expect(shardBreaker(info.project.outputDir).tripped()).toContain(
      "needed SIGTERM",
    );
    const kept = JSON.parse(
      readFileSync(path.join(path.dirname(b.out), TIMES), "utf8"),
    );
    expect(kept.kept).toBe("breaker");
    expect(await startAttempt(info, opts(DEAF, lines))).toBeNull();
  });

  test("022av R2: the shard's recording time past its budget trips the breaker, with no strike", async () => {
    const root = mkdtempSync(path.join(dir, "budget-"));
    const lines: string[] = [];
    const info = attemptInfo(root);
    const o = opts(FRAMES, lines, { budgetMs: 100 });
    const a = (await startAttempt(info, o))!;
    expect(a.recording.firstFrameAt).not.toBeNull();
    await finishAttempt(a, info, o);
    const tripped = shardBreaker(info.project.outputDir).tripped();
    expect(tripped).toMatch(
      /^its recording has cost \d+(\.\d+)? s, past its 0\.1 s budget$/,
    );
    expect(lines.some((l) => l.includes("recording degraded"))).toBe(false);
    expect(await startAttempt(info, o)).toBeNull();
  });

  // 022ba, from the change review of 022at to 022az, finding 4: the
  // budget counts the keep (writing recording.json, attaching it), which
  // was done after the shard's time was written.
  test("022ba: the shard's recording time counts the keep", async () => {
    const root = mkdtempSync(path.join(dir, "keep-time-"));
    const info = attemptInfo(root, {
      status: "failed",
      attach: async () => {
        await new Promise((r) => setTimeout(r, 600));
      },
    });
    const o = opts(FRAMES, []);
    const a = (await startAttempt(info, o))!;
    await finishAttempt(a, info, o);
    expect(shardBreaker(info.project.outputDir).spent()).toBeGreaterThanOrEqual(
      600,
    );
  });

  test("022av R2: the default budget and strikes fit the shard's headroom", () => {
    expect(STRIKES).toBe(2);
    expect(OVERHEAD_BUDGET_MS).toBe(180_000);
    // The worst a shard can spend recording: the budget, then the attempt
    // that crosses it at its worst (no frame, then the whole stop). Run 10's
    // slowest shard took 28.3 of its 40 minutes (022as's review).
    // 022ba, from the review's finding 4: with the start's `ps` reads (one
    // leftover and its own) and the keep, which the budget now counts.
    const attempt =
      PS_MS * 2 +
      FIRST_FRAME_MS +
      STOP_MS.quit +
      STOP_MS.term +
      STOP_MS.kill +
      KEEP_MS;
    expect(attempt).toBe(60_000);
    expect(OVERHEAD_BUDGET_MS + attempt).toBeLessThan((40 - 28.3) * 60_000);
  });

  test("022av R3: the fixture's one time slot holds its set-up and its teardown together", () => {
    // Playwright gives a fixture's set-up and teardown one slot, not one
    // each (022as's re-check, R3): the leftover check, the first frame, the
    // stop at its slowest, and the keep must fit in it together. 022ba,
    // from the review's finding 4: the start reads `ps` once for each
    // leftover pid file and once for its own ffmpeg (R1), so one leftover
    // costs two reads: 60 s. 022bf, the change review's Low 4: a kept
    // attempt's captions add `CAPTIONS_MS`, so one leftover costs 80 s;
    // one further leftover fits (85 s), and a second reaches the slot's end.
    const rest =
      FIRST_FRAME_MS +
      STOP_MS.quit +
      STOP_MS.term +
      STOP_MS.kill +
      KEEP_MS +
      CAPTIONS_MS;
    expect(PS_MS * 2 + rest).toBe(80_000);
    expect(PS_MS * (2 + 1) + rest).toBeLessThan(ATTEMPT_MS);
    expect(PS_MS * (2 + 2) + rest).toBeGreaterThanOrEqual(ATTEMPT_MS);
  });

  test("022av R5: a breaker held by the worker leaves no file, and a new worker records afresh", async () => {
    const root = mkdtempSync(path.join(dir, "local-"));
    const lines: string[] = [];
    const info = attemptInfo(root);
    const o = opts(DEAF, lines, { shared: false });
    for (let i = 0; i < 2; i++) {
      const a = (await startAttempt(info, o))!;
      expect(a).not.toBeNull();
      await finishAttempt(a, info, o);
    }
    expect(await startAttempt(info, o)).toBeNull();
    expect(shardBreaker(info.project.outputDir, false).tripped()).toContain(
      "needed SIGTERM",
    );
    expect(shardBreaker(info.project.outputDir).tripped()).toBeNull();
    expect(
      existsSync(path.join(info.project.outputDir, ".sr-record", "shard.json")),
    ).toBe(false);
    // A new worker (a fresh process, as the next run's is) records again.
    const child = Bun.spawnSync(
      [
        process.execPath,
        "-e",
        `import { startAttempt } from ${JSON.stringify(path.resolve("tests/sr/record.ts"))};
         const root = ${JSON.stringify(root)};
         const a = await startAttempt({
           outputPath: (n) => root + "/attempt3/" + n,
           attach: async () => {},
           status: "passed", expectedStatus: "passed", retry: 0,
           titlePath: ["", "status.sr.ts", "a test"],
           project: { outputDir: root + "/test-results", use: {} },
         }, { mode: "failed", source: "screen", audio: false, shared: false,
              ffmpeg: ${JSON.stringify(FRAMES)}, firstFrameMs: 300, log: () => {} });
         console.log(JSON.stringify(a !== null));
         await a?.recording.stop({ quit: 300, term: 300, kill: 300 });`,
      ],
      { stdout: "pipe", stderr: "pipe" },
    );
    expect(child.stderr.toString()).toBe("");
    expect(child.stdout.toString().trim()).toBe("true");
  });

  test("022av R5: the breaker is shared by files in CI only; a local run's lasts its worker", () => {
    expect(breakerShared({ CI: "true" })).toBe(true);
    expect(breakerShared({})).toBe(false);
    expect(breakerShared({ CI: "" })).toBe(false);
  });

  test("the review's finding 4: an ffmpeg a dead worker left running is killed at the next start", async () => {
    const root = mkdtempSync(path.join(dir, "orphan-"));
    // A worker that starts a recording and is then killed outright.
    const worker = Bun.spawn(
      [
        process.execPath,
        "-e",
        `import { startAttempt } from ${JSON.stringify(path.resolve("tests/sr/record.ts"))};
         const root = ${JSON.stringify(root)};
         const { mkdirSync } = await import("node:fs");
         const a = await startAttempt({
           outputPath: (n) => { mkdirSync(root + "/attempt1", { recursive: true }); return root + "/attempt1/" + n; },
           attach: async () => {},
           status: "passed", expectedStatus: "passed", retry: 0,
           titlePath: ["", "status.sr.ts", "a test"],
           project: { outputDir: root + "/test-results", use: {} },
         }, { mode: "failed", source: "screen", audio: false,
              ffmpeg: ${JSON.stringify(DEAF)}, log: () => {} });
         console.log(a.recording.pid);
         await new Promise(() => {});`,
      ],
      { stdout: "pipe", stderr: "inherit" },
    );
    const reader = worker.stdout.getReader();
    const { value } = await reader.read();
    const orphan = Number(new TextDecoder().decode(value).trim());
    expect(orphan).toBeGreaterThan(0);
    worker.kill("SIGKILL");
    await worker.exited;
    expect(alive(orphan)).toBe(true); // ffmpeg outlived its worker

    const lines: string[] = [];
    const info = attemptInfo(root, { status: "failed" });
    const b = (await startAttempt(info, opts(FRAMES, lines)))!;
    expect(b.recording.notes).toContain(
      `killed an ffmpeg an earlier attempt left running (pid ${orphan})`,
    );
    await new Promise((r) => setTimeout(r, 200));
    expect(alive(orphan)).toBe(false);
    await finishAttempt(b, info, opts(FRAMES, lines));
  });

  // 022as's re-check, R1: a pid file is matched by the process's whole
  // command line, as it was when its ffmpeg started, not by the clip's path.
  test("022av R1: a live process whose command line holds the clip's path, but is not its ffmpeg, is left alone", async () => {
    const root = mkdtempSync(path.join(dir, "r1-"));
    const out = path.join(root, "attempt-old", CLIP);
    // Not ffmpeg, but it names the clip, as an ffprobe of it would.
    const other = Bun.spawn(["/bin/sh", "-c", "sleep 5; true", "probe", out]);
    await new Promise((r) => setTimeout(r, 100));
    const pids = path.join(root, "test-results", ".sr-record", "pids");
    mkdirSync(pids, { recursive: true });
    writeFileSync(
      path.join(pids, `${other.pid}.json`),
      JSON.stringify({
        pid: other.pid,
        out,
        command: `${FFMPEG} -hide_banner -y ${out}`,
      }),
    );
    const lines: string[] = [];
    const info = attemptInfo(root, { status: "failed" });
    const b = (await startAttempt(info, opts(FRAMES, lines)))!;
    expect(alive(other.pid)).toBe(true);
    expect(b.recording.notes.some((n) => n.startsWith("killed"))).toBe(false);
    other.kill();
    await finishAttempt(b, info, opts(FRAMES, lines));
  });

  test("022av R1: the pid file holds ffmpeg's command line as ps gave it at the start", async () => {
    const root = mkdtempSync(path.join(dir, "r1-file-"));
    const info = attemptInfo(root, { status: "failed" });
    const a = (await startAttempt(info, opts(FRAMES, [])))!;
    const file = path.join(
      info.project.outputDir,
      ".sr-record",
      "pids",
      `${a.recording.pid}.json`,
    );
    const saved = JSON.parse(readFileSync(file, "utf8"));
    const ps = Bun.spawnSync([
      "ps",
      "-ww",
      "-p",
      String(a.recording.pid),
      "-o",
      "command=",
    ]);
    expect(saved.command).toBe(ps.stdout.toString().trim());
    expect(saved.command).toContain(a.out);
    await finishAttempt(a, info, opts(FRAMES, []));
    expect(existsSync(file)).toBe(false);
  });

  // 022ba, from the change review of 022at to 022az, finding 3: an ffmpeg
  // that exits before its first frame still has its pid, and Node has
  // reaped it, so `ps` may give a new process's line under that pid.
  test("022ba: a pid file is written only while ffmpeg runs, and only for a command line that names its clip", () => {
    const out = "/r/attempt-1/voiceover.mp4";
    const line = `${FFMPEG} -hide_banner -y ${out}`;
    const rec = (exited: boolean) => ({ pid: 4242, exited: () => exited });
    expect(pidRecord(rec(false), out, line)).toEqual({
      pid: 4242,
      out,
      command: line,
    });
    // Exited: the pid may be another process's by now.
    expect(pidRecord(rec(true), out, line)).toBeNull();
    // Running, but the line is not this attempt's ffmpeg.
    expect(pidRecord(rec(false), out, "/bin/sleep 5")).toBeNull();
    expect(pidRecord(rec(false), out, null)).toBeNull();
    expect(pidRecord({ pid: null, exited: () => false }, out, line)).toBeNull();
  });

  test("022ba: an ffmpeg that exits at once leaves no pid file", async () => {
    const root = mkdtempSync(path.join(dir, "r1-exits-"));
    const info = attemptInfo(root, { status: "failed" });
    const a = (await startAttempt(info, opts(EXITS, [])))!;
    expect(a.recording.firstFrameAt).toBeNull();
    expect(a.recording.exited()).toBe(true);
    const pids = path.join(info.project.outputDir, ".sr-record", "pids");
    expect(existsSync(pids) ? readdirSync(pids) : []).toEqual([]);
    await finishAttempt(a, info, opts(EXITS, []));
  });

  test("the review's finding 4: a pid file naming another process kills nothing", async () => {
    const root = mkdtempSync(path.join(dir, "reused-"));
    const other = Bun.spawn(["sleep", "5"]);
    const pids = path.join(root, "test-results", ".sr-record", "pids");
    mkdirSync(pids, { recursive: true });
    writeFileSync(
      path.join(pids, `${other.pid}.json`),
      JSON.stringify({ pid: other.pid, out: "/x/voiceover.mp4" }),
    );
    const info = attemptInfo(root, { status: "failed" });
    const b = (await startAttempt(info, opts(FRAMES, [])))!;
    expect(alive(other.pid)).toBe(true);
    expect(existsSync(path.join(pids, `${other.pid}.json`))).toBe(false);
    other.kill();
    await finishAttempt(b, info, opts(FRAMES, []));
  });
});

/** Whether a process is running. */
function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

describe("022as: recording.json", () => {
  test("window times from the first frame; why kept; the sizes; the notes", () => {
    const j = recordingJson({
      kept: "retry",
      recording: {
        spawnedAt: 1000,
        firstFrameAt: 2500,
        display: { width: 1024, height: 768 },
        notes: ["ffmpeg ignored q for 20 s; sent SIGTERM"],
      },
      stopped: { by: "SIGTERM", code: null, signal: "SIGTERM" },
      viewport: { width: 1440, height: 900 },
      captionPanel: { enabled: true, set: false },
      windows: [
        { name: "before", start: 3000, end: 5000 },
        { name: "after", start: 5100, end: 11200 },
      ],
    });
    expect(j).toEqual({
      clip: "voiceover.mp4",
      kept: "retry",
      fps: 30,
      firstFrameAt: new Date(2500).toISOString(),
      timesFrom: "first frame",
      display: { width: 1024, height: 768 },
      viewport: { width: 1440, height: 900 },
      captionPanel: { enabled: true, set: false },
      stopped: { by: "SIGTERM", code: null, signal: "SIGTERM" },
      notes: ["ffmpeg ignored q for 20 s; sent SIGTERM"],
      windows: [
        { name: "before", startMs: 500, endMs: 2500 },
        { name: "after", startMs: 2600, endMs: 8700 },
      ],
    });
  });

  test("with no first frame, times count from ffmpeg's spawn, and say so", () => {
    const j = recordingJson({
      kept: "failed",
      recording: {
        spawnedAt: 1000,
        firstFrameAt: null,
        display: null,
        notes: ["no frame within 10 s"],
      },
      stopped: { by: "q", code: 0, signal: null },
      viewport: { width: 1440, height: 900 },
      captionPanel: null,
      windows: [{ name: "after", start: 4000, end: 10000 }],
    }) as Record<string, unknown>;
    expect(j.firstFrameAt).toBeNull();
    expect(j.clip).toBe("voiceover.mp4");
    expect(j.timesFrom).toBe("ffmpeg's spawn");
    expect(j.windows).toEqual([{ name: "after", startMs: 3000, endMs: 9000 }]);
  });
});

test("022as: recording.json names no clip when ffmpeg wrote none", () => {
  const j = recordingJson({
    clip: null,
    kept: "all",
    recording: {
      spawnedAt: 1000,
      firstFrameAt: null,
      display: null,
      notes: ["ffmpeg not found at /x/ffmpeg"],
    },
    stopped: { by: "never started", code: null, signal: null },
    viewport: null,
    captionPanel: null,
    windows: [],
  }) as Record<string, unknown>;
  expect(j.clip).toBeNull();
  expect(j.notes).toEqual(["ffmpeg not found at /x/ffmpeg"]);
});

describe("022as: the caption panel", () => {
  test("on: read, not set", async () => {
    const scripts: string[] = [];
    const got = await captionPanel(async (s) => {
      scripts.push(s);
      return "true";
    });
    expect(got).toEqual({ enabled: true, set: false });
    expect(scripts).toEqual([
      'tell application "VoiceOver" to return enabled of caption window',
    ]);
  });
  test("off: set to true, and what was found recorded", async () => {
    const scripts: string[] = [];
    const got = await captionPanel(async (s) => {
      scripts.push(s);
      return scripts.length === 1 ? "false" : "";
    });
    expect(got).toEqual({ enabled: false, set: true });
    expect(scripts[1]).toBe(
      'tell application "VoiceOver" to set enabled of caption window to true',
    );
  });
  test("an error is recorded, never thrown", async () => {
    const got = await captionPanel(async () => {
      throw new Error("VoiceOver got an error: AppleEvent timed out. (-1712)");
    });
    expect(got).toEqual({
      error: "VoiceOver got an error: AppleEvent timed out. (-1712)",
    });
  });
});

describe("022as: Sr times each window", () => {
  /** A reader that says nothing, and a page that waits for nothing. */
  const reader = {
    clearSpokenPhraseLog: async () => undefined,
    clearItemTextLog: async () => undefined,
    spokenPhraseLog: async () => [],
    itemTextLog: async () => [],
    next: async () => undefined,
    previous: async () => undefined,
    capture: async (action: () => Promise<unknown>) => ({
      result: await action(),
      spokenPhrase: "",
      itemText: "",
    }),
  } as unknown as ScreenReaderPlaywright;
  const page = {
    waitForTimeout: (ms: number) => new Promise((r) => setTimeout(r, ms)),
    evaluate: async () => ({
      open: true,
      title: "",
      descriptions: [],
      texts: [],
      focused: "",
    }),
  } as unknown as Page;
  const info = { attach: async () => undefined } as unknown as TestInfo;

  test("before, after and steps, in order, each start before its end", async () => {
    const sr = new Sr(page, reader, info, { reader: "voiceover", dry: true });
    const t0 = Date.now();
    await sr.before();
    await sr.after(async () => undefined);
    await sr.steps(2);
    expect(sr.times.map((t) => t.name)).toEqual(["before", "after", "steps"]);
    let last = t0;
    for (const t of sr.times) {
      expect(t.start).toBeGreaterThanOrEqual(last);
      expect(t.end).toBeGreaterThanOrEqual(t.start);
      last = t.end;
    }
    // A dry window lasts 200 ms, a dry walk 100.
    expect(sr.times[0]!.end - sr.times[0]!.start).toBeGreaterThanOrEqual(190);
  });

  test("a window whose action throws is still timed", async () => {
    const sr = new Sr(page, reader, info, { reader: "voiceover", dry: true });
    await expect(
      sr.after(async () => {
        throw new Error("click: Timeout 10000ms exceeded");
      }, "submit"),
    ).rejects.toThrow("click");
    expect(sr.times.map((t) => t.name)).toEqual(["submit"]);
  });
});

const REAL = existsSync(FFMPEG);

describe("022as: the real binary, on ffmpeg's test pattern", () => {
  test.skipIf(!REAL)(
    "a clip whose first frame is waited for, stopped by q, and readable",
    async () => {
      const clip = path.join(dir, "real", CLIP);
      const r = await startRecording({
        ffmpeg: FFMPEG,
        args: ffmpegArgs(clip, { audio: false, source: "pattern" }),
        out: clip,
        log: quiet,
      });
      expect(r.notes).toEqual([]);
      expect(r.firstFrameAt).not.toBeNull();
      expect(r.display).toEqual({ width: 1024, height: 768 });
      await new Promise((res) => setTimeout(res, 1500));
      const lasted = (Date.now() - r.firstFrameAt!) / 1000;
      const stopped = await r.stop();
      expect(stopped.by).toBe("q");
      expect(stopped.code).toBe(0);
      expect(statSync(clip).size).toBeGreaterThan(1000);
      // ffmpeg reads it back whole: its frames decode with no error.
      const read = Bun.spawnSync([
        FFMPEG,
        "-v",
        "error",
        "-i",
        clip,
        "-f",
        "null",
        "-",
      ]);
      expect(read.exitCode).toBe(0);
      expect(read.stderr.toString()).toBe("");
      // The clip lasts as long as the recording did, not as long as it took to encode.
      const head = Bun.spawnSync([FFMPEG, "-hide_banner", "-i", clip]);
      const [, h, m, s] =
        /Duration: (\d+):(\d+):([\d.]+)/.exec(head.stderr.toString()) ?? [];
      const duration = Number(h) * 3600 + Number(m) * 60 + Number(s);
      expect(Math.abs(duration - lasted)).toBeLessThan(0.75);
    },
    15_000,
  );
});

describe("022bf 1.6: the captions of a kept attempt", () => {
  const { width, height } = BAND;
  /** A band with `n` pixels lit from `from`: a caption. */
  const lit = (from: number, n = 400) => {
    const f = new Uint8Array(width * height);
    for (let i = 0; i < n; i++) f[(from + i * 3) % f.length] = 255;
    return f;
  };
  /** A decode that gives the lead-in's caption, then two in the window. */
  const decode =
    (calls: string[] = [], waitMs = 0): Decode =>
    async (_clip, startMs, endMs, timeoutMs) => {
      calls.push(`${startMs}-${endMs} within ${timeoutMs}`);
      if (waitMs) await new Promise((r) => setTimeout(r, waitMs));
      const firstMs = Math.max(startMs - LEAD_IN_MS, 0) - startMs;
      return {
        firstMs,
        frames: [
          ...Array(15).fill(lit(0)),
          ...Array(10).fill(lit(1000)),
          ...Array(10).fill(lit(5000)),
        ],
      };
    };
  /** A fake helper: every frame reads "Page 12", by revision 3. */
  const helper = (body = `printf '%s\\t3\\tPage 12\\n' "$p"`): Helper => ({
    bin: fake(
      `helper-${Math.random().toString(16).slice(2)}.sh`,
      `for p in "$@"; do ${body}; done`,
    ),
    record: { image: "macos-26 test", binary: "f".repeat(64) },
  });
  const opts = (
    lines: string[],
    captions: AttemptOptions["captions"],
    more: Partial<AttemptOptions> = {},
  ): AttemptOptions => ({
    mode: "failed",
    source: "screen",
    audio: false,
    ffmpeg: FRAMES,
    firstFrameMs: 300,
    stopMs: { quit: 300, term: 500, kill: 500 },
    log: (l) => lines.push(l),
    captions,
    ...more,
  });
  /** Start an attempt, give it one window and a clip, and finish it. */
  const run = async (
    root: string,
    o: AttemptOptions,
    more: Partial<AttemptInfo> = {},
    before: (a: Attempt) => void = () => undefined,
  ) => {
    const info = attemptInfo(root, { status: "failed", ...more });
    const a = (await startAttempt(info, o))!;
    const zero = a.recording.firstFrameAt ?? a.recording.spawnedAt;
    a.times.push({
      name: "after",
      start: zero + 1000,
      end: zero + 7000,
      focusNames: ["Next page", "Invoice pages"],
    });
    writeFileSync(a.out, "a clip");
    before(a);
    await finishAttempt(a, info, o);
    const file = path.join(path.dirname(a.out), CAPTIONS);
    return {
      info,
      a,
      file,
      json: existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : null,
    };
  };
  const state = (root: string) =>
    JSON.parse(
      readFileSync(
        path.join(root, "test-results", ".sr-record", "shard.json"),
        "utf8",
      ),
    );

  test("a kept attempt writes captions.json and its frames, and attaches the JSON", async () => {
    const root = mkdtempSync(path.join(dir, "cap-kept-"));
    const lines: string[] = [];
    const calls: string[] = [];
    const { info, a, json } = await run(
      root,
      opts(lines, { helper: helper(), decode: decode(calls) }),
    );
    expect(info.attached).toEqual([TIMES, CAPTIONS]);
    expect(calls).toEqual([
      expect.stringMatching(/^1000-7000 within (19\d{3}|20000)$/),
    ]);
    expect(json.notRead).toBeNull();
    expect(json.engine).toMatchObject({
      name: "Vision",
      revision: 3,
      level: "accurate",
      languages: ["en-US"],
      correction: false,
      image: "macos-26 test",
      binary: "f".repeat(64),
    });
    expect(json.band).toEqual({ ...BAND, display: "1024x768" });
    expect(json).toMatchObject({
      fps: 30,
      holdFrames: 3,
      pixelDelta: 40,
      pixelCount: 150,
      leadInMs: 500,
    });
    const [w] = json.windows;
    expect(w).toMatchObject({
      name: "after",
      startMs: 1000,
      endMs: 7000,
      focusNames: ["Next page", "Invoice pages"],
    });
    expect(w.opening).toMatchObject({
      atMs: -500,
      text: "Page 12",
      ink: true,
      sameAs: null,
      frame: "captions/after-opening.png",
    });
    expect(w.captions.map((c: { atMs: number }) => c.atMs)).toEqual([0, 333]);
    expect(w.captions[1].frame).toBe("captions/after-00333.png");
    for (const f of [
      w.opening.frame,
      ...w.captions.map((c: { frame: string }) => c.frame),
    ])
      expect(existsSync(path.join(path.dirname(a.out), f))).toBe(true);
    expect(lines.filter((l) => l.startsWith("[sr:captions]"))).toEqual([
      expect.stringMatching(
        /^\[sr:captions\] status\.sr\.ts › a test, attempt 1: 1 window, 3 captions, [\d.]+ s; the shard's reading [\d.]+ of 120 s, the step at [\d.]+ minutes$/,
      ),
    ]);
  });

  test("a deleted attempt reads nothing", async () => {
    const root = mkdtempSync(path.join(dir, "cap-deleted-"));
    const calls: string[] = [];
    const { info, json } = await run(
      root,
      opts([], { helper: helper(), decode: decode(calls) }),
      { status: "passed" },
    );
    expect(json).toBeNull();
    expect(calls).toEqual([]);
    expect(info.attached).toEqual([]);
  });

  test("each failure writes notRead with its reason, prints one line, and throws nothing", async () => {
    const cases: [
      string,
      AttemptOptions["captions"],
      (a: Attempt) => void,
      string,
    ][] = [
      [
        "no clip",
        { helper: helper(), decode: decode() },
        (a) => rmSync(a.out),
        "no clip",
      ],
      [
        "display",
        { helper: helper(), decode: decode() },
        (a) => {
          a.recording.display = { width: 1280, height: 800 };
        },
        "another display (1280x800)",
      ],
      [
        "no helper",
        { helper: null, decode: decode() },
        () => undefined,
        "no helper",
      ],
      [
        "revision",
        {
          helper: helper(
            `echo "Vision's VNRecognizeTextRequestRevision3 is not supported" >&2; exit 3`,
          ),
          decode: decode(),
        },
        () => undefined,
        "Vision revision 3 missing",
      ],
      [
        "bound",
        { helper: helper(), decode: decode([], 600), attemptMs: 300 },
        () => undefined,
        "the attempt's bound (0.3 s)",
      ],
      [
        "budget",
        { helper: helper(), decode: decode(), budgetMs: 20_000 },
        () => undefined,
        "the shard's budget (20 s)",
      ],
      [
        "deadline",
        { helper: helper(), decode: decode(), deadlineMs: 1 },
        () => undefined,
        "the shard's deadline (0 minutes)",
      ],
    ];
    for (const [name, captions, before, reason] of cases) {
      const root = mkdtempSync(
        path.join(dir, `cap-${name.replace(" ", "-")}-`),
      );
      const lines: string[] = [];
      const { json, info } = await run(root, opts(lines, captions), {}, before);
      expect({ name, notRead: json?.notRead }).toEqual({
        name,
        notRead: reason,
      });
      expect(info.attached).toContain(CAPTIONS);
      const said = lines.filter((l) => l.startsWith("[sr:captions]"));
      expect({ name, said }).toEqual({
        name,
        said: [expect.stringContaining(reason)],
      });
    }
  }, 20_000);

  test("the budget and the step's start hold across a worker restart in CI's shared state", async () => {
    const root = mkdtempSync(path.join(dir, "cap-shared-"));
    const first = await run(
      root,
      opts([], {
        helper: helper(),
        decode: decode([], 200),
        budgetMs: 40_000,
      }),
    );
    expect(first.json.notRead).toBeNull();
    const s = state(root);
    expect(s.captionsMs).toBeGreaterThanOrEqual(200);
    expect(typeof s.stepStart).toBe("number");
    // A new worker: the state is the file, not the module.
    const child = Bun.spawnSync(
      [
        process.execPath,
        "-e",
        `import { shardCaptions } from ${JSON.stringify(path.resolve("tests/sr/record.ts"))};
         console.log(JSON.stringify(shardCaptions(${JSON.stringify(path.join(root, "test-results"))})));`,
      ],
      { stdout: "pipe", stderr: "pipe" },
    );
    expect(child.stderr.toString()).toBe("");
    expect(JSON.parse(child.stdout.toString())).toEqual({
      captionsMs: s.captionsMs,
      stepStart: s.stepStart,
      panelReads: 0,
    });
    // Spent past all but the reserve, the next attempt is refused.
    writeFileSync(
      path.join(root, "test-results", ".sr-record", "shard.json"),
      JSON.stringify({ ...s, captionsMs: 20_001 }),
    );
    const second = await run(
      mkdtempSync(path.join(root, "r-")),
      opts([], { helper: helper(), decode: decode(), budgetMs: 40_000 }),
      { project: first.info.project, retry: 1 },
    );
    expect(second.json.notRead).toBe("the shard's budget (40 s)");
    expect(state(root).stepStart).toBe(s.stepStart);
  });

  test("the last CAPTIONS_MS of the budget is refused to unheld windows", async () => {
    for (const [spent, refused] of [
      [90_000, false],
      [100_000, true],
    ] as const) {
      const root = mkdtempSync(path.join(dir, `cap-reserve-${spent}-`));
      mkdirSync(path.join(root, "test-results", ".sr-record"), {
        recursive: true,
      });
      writeFileSync(
        path.join(root, "test-results", ".sr-record", "shard.json"),
        JSON.stringify({ captionsMs: spent }),
      );
      const calls: string[] = [];
      const { json } = await run(
        root,
        opts([], { helper: helper(), decode: decode(calls) }),
      );
      expect({ spent, notRead: json.notRead }).toEqual({
        spent,
        notRead: refused ? "the shard's budget (120 s)" : null,
      });
      // What is left of the budget past its reserve bounds the reading.
      if (!refused)
        expect(calls).toEqual([
          expect.stringMatching(/^1000-7000 within (9\d{3}|10000)$/),
        ]);
    }
    expect(CAPTIONS_BUDGET_MS).toBe(120_000);
    expect(CAPTIONS_MS).toBe(20_000);
    expect(CAPTIONS_DEADLINE_MS).toBe(34 * 60_000);
  });

  test("reading time adds to captionsMs, not overheadMs; a 0.6 s keep still adds to overheadMs", async () => {
    const root = mkdtempSync(path.join(dir, "cap-time-"));
    await run(root, opts([], { helper: helper(), decode: decode([], 700) }), {
      attach: async () => {
        await new Promise((r) => setTimeout(r, 600));
      },
    });
    const s = state(root);
    expect(s.captionsMs).toBeGreaterThanOrEqual(700);
    expect(s.overheadMs).toBeGreaterThanOrEqual(600);
    // The keep's 0.6 s (and the attach of captions.json), not the reading's 0.7 s.
    expect(s.overheadMs).toBeLessThan(600 + 700);
  });

  test("the slot's sum: two ps reads, the first frame, the stop, the keep and CAPTIONS_MS make 80 s, under ATTEMPT_MS, with no compile", () => {
    const sum =
      PS_MS * 2 +
      FIRST_FRAME_MS +
      STOP_MS.quit +
      STOP_MS.term +
      STOP_MS.kill +
      KEEP_MS +
      CAPTIONS_MS;
    expect(sum).toBe(80_000);
    expect(sum).toBeLessThan(ATTEMPT_MS);
    // No compile: the fixture only finds the helper ocr-build.ts left.
    for (const f of [
      "tests/sr/record.ts",
      "tests/sr/captions.ts",
      "tests/sr/fixtures.ts",
    ])
      expect(readFileSync(f, "utf8")).not.toMatch(
        /from "\.\/ocr-build|["'`]clang["'`]/,
      );
  });
});

describe("022bf 1.13: the panel's text, through System Events, on a probe run", () => {
  test("text is returned, cut at 4,000 characters; an error is recorded; never thrown", async () => {
    expect(PANEL_MAX).toBe(4000);
    expect(await panelText(async () => "Page 12, current page")).toEqual({
      text: "Page 12, current page",
    });
    const long = await panelText(async () => "x".repeat(5000));
    expect("text" in long && long.text.length).toBe(4000);
    expect(
      await panelText(async () => {
        throw new Error("System Events got an error: Not authorized");
      }),
    ).toEqual({ error: "System Events got an error: Not authorized" });
  });

  test("a runner that never answers ends at 5 s", async () => {
    expect(PANEL_MS).toBe(5000);
    const t0 = Date.now();
    const r = await panelText(() => new Promise<string>(() => undefined));
    expect(Date.now() - t0).toBeGreaterThanOrEqual(4950);
    expect(Date.now() - t0).toBeLessThan(6000);
    expect(r).toEqual({ error: "no answer within 5 s" });
  }, 10_000);

  test("the script asks System Events for VoiceOver's windows: names, values and descriptions", () => {
    expect(PANEL_SCRIPT).toContain('tell application "System Events"');
    expect(PANEL_SCRIPT).toContain('process "VoiceOver"');
    expect(PANEL_SCRIPT).toContain("entire contents");
    expect(PANEL_SCRIPT).toContain("value of");
    expect(PANEL_SCRIPT).toContain("description of");
  });

  const attemptAt = (root: string) => ({
    a: {
      recording: {
        firstFrameAt: Date.now() - 2000,
        spawnedAt: Date.now() - 2500,
      },
      panelText: undefined,
    } as unknown as Attempt,
    dir: path.join(root, "test-results"),
  });
  const ask = (
    a: Attempt | null,
    outputDir: string,
    o: Partial<Parameters<typeof readPanel>[2]> = {},
  ) =>
    readPanel(a, outputDir, {
      probe: true,
      reader: "voiceover",
      dry: false,
      shared: true,
      run: async () => "Page 12, current page",
      ...o,
    });

  test("only on a probe run, under VoiceOver, not dry, with a recording", async () => {
    for (const o of [
      { probe: false },
      { reader: "nvda" },
      { dry: true },
    ] as const) {
      const root = mkdtempSync(path.join(dir, "panel-no-"));
      const { a, dir: out } = attemptAt(root);
      await ask(a, out, o);
      expect(a.panelText).toBeUndefined();
    }
    const root = mkdtempSync(path.join(dir, "panel-none-"));
    expect(await ask(null, path.join(root, "test-results"))).toBeUndefined();
  });

  test("on the shard's first three recorded attempts, across a worker restart; recording.json carries panelText with atMs", async () => {
    const root = mkdtempSync(path.join(dir, "panel-three-"));
    const out = path.join(root, "test-results");
    const got: (object | undefined)[] = [];
    for (let i = 0; i < 2; i++) {
      const { a } = attemptAt(root);
      await ask(a, out);
      got.push(a.panelText);
    }
    // A new worker reads the count from the shard's file.
    const child = Bun.spawnSync(
      [
        process.execPath,
        "-e",
        `import { readPanel } from ${JSON.stringify(path.resolve("tests/sr/record.ts"))};
         const out = [];
         for (let i = 0; i < 2; i++) {
           const a = { recording: { firstFrameAt: Date.now(), spawnedAt: Date.now() } };
           await readPanel(a, ${JSON.stringify(out)}, { probe: true, reader: "voiceover", dry: false, shared: true, run: async () => "text" });
           out.push(a.panelText ?? null);
         }
         console.log(JSON.stringify(out));`,
      ],
      { stdout: "pipe", stderr: "pipe" },
    );
    expect(child.stderr.toString()).toBe("");
    const later = JSON.parse(child.stdout.toString());
    expect(got.every((g) => g !== undefined)).toBe(true);
    expect(later[0]).not.toBeNull();
    expect(later[1]).toBeNull();
    const p = got[0] as { atMs: number; text: string };
    expect(p.text).toBe("Page 12, current page");
    expect(p.atMs).toBeGreaterThanOrEqual(2000);
    expect(p.atMs).toBeLessThan(3000);
    const json = recordingJson({
      kept: "all",
      recording: {
        spawnedAt: 0,
        firstFrameAt: 100,
        display: { width: 1024, height: 768 },
        notes: [],
      },
      stopped: { by: "q", code: 0, signal: null },
      viewport: null,
      captionPanel: null,
      windows: [],
      panelText: { atMs: 2100, text: "Page 12" },
    }) as { panelText?: unknown };
    expect(json.panelText).toEqual({ atMs: 2100, text: "Page 12" });
  });

  test("a push run's recording.json has no panelText", () => {
    const json = recordingJson({
      kept: "failed",
      recording: { spawnedAt: 0, firstFrameAt: 100, display: null, notes: [] },
      stopped: { by: "q", code: 0, signal: null },
      viewport: null,
      captionPanel: null,
      windows: [],
    });
    expect("panelText" in json).toBe(false);
  });
});
