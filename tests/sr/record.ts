/**
 * 022as: VoiceOver's tests recorded, one clip per test attempt.
 *
 * `@guidepup/setup`'s `--macos-record` stops when its `setup()` returns, so
 * no test was ever recorded (the memo, `context/research/
 * 2026-12-04-voiceovers-tests-recorded.md`, §1). Here the suite's own
 * fixture (`fixtures.ts`) spawns the ffmpeg binary `022i` fetches and checks
 * by hash, `node_modules/ffmpeg-static/ffmpeg`, around each attempt: before
 * guidepup starts VoiceOver, until after it stops. It imports neither
 * `ffmpeg-static` nor `@guidepup/record`, so no package is added.
 *
 * A recording is evidence and never a verdict. A missing binary, an ffmpeg
 * that exits, a first frame that never comes, a stop that needs a signal:
 * each prints one `[sr:record]` line and a note in `recording.json`, and
 * the test goes on as before.
 *
 * The review's finding 1, as 022av R2 changed it: a shard stops recording
 * at its second attempt with no first frame, or whose stop needed a
 * signal, or once its recording has cost `OVERHEAD_BUDGET_MS`, so a
 * recording that degrades on every attempt cannot add up past the shard's
 * deadline, and one slow start does not end it. In CI the breaker, and
 * always each running ffmpeg's process id, are files under the project's
 * output folder, which Playwright empties at each run's start: Playwright
 * replaces the worker after every failure, so module state would not last.
 * Locally the breaker is the worker's own (022av R5, `breakerShared`).
 *
 * 022bf: a kept attempt's captions are read after its keep
 * (`captions.ts`), and on a probe run the caption panel's text is asked of
 * System Events once (`panelText()`). Neither changes a verdict.
 *
 * This module imports only Node's `child_process`, `fs` and `path`, and
 * `captions.ts`, which imports only Node's own modules and the rules, so
 * the unit tests load it alone.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  bandFrames,
  CAPTIONS,
  CAPTIONS_BUDGET_MS,
  CAPTIONS_DEADLINE_MS,
  CAPTIONS_MS,
  captionsJson,
  DISPLAY,
  findHelper,
  readCaptions,
  type Decode,
  type Helper,
} from "./captions.ts";

/** `SR_RECORD`: nothing, failed attempts and retries, or every attempt. */
export const RECORD_MODES = ["off", "failed", "all"] as const;
export type RecordMode = (typeof RECORD_MODES)[number];

/** The clip's name in the attempt's output folder. */
export const CLIP = "voiceover.mp4";
/** Its times, beside it. */
export const TIMES = "recording.json";

/** The binary `022i`'s step fetches, and checks by SHA-256. */
export const FFMPEG = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "node_modules",
  "ffmpeg-static",
  "ffmpeg",
);

/** The memo's §2.2: a frame every 33 ms shows any phrase the panel holds longer. */
export const FPS = 30;
/** 022aa: the wait for ffmpeg's first frame. */
export const FIRST_FRAME_MS = 10_000;
/** `q`, then SIGTERM, then SIGKILL: 30 s in all, as `@guidepup/record`'s stages. */
export const STOP_MS = { quit: 20_000, term: 5_000, kill: 5_000 };
/** How long `q` is given when no frame ever came (the review's finding 1). */
export const QUIT_UNFRAMED_MS = 1_000;
/**
 * The recording fixture's own time slot, outside the test's (the review's
 * finding 4): a guidepup `stop()` that uses up the test's time cannot skip
 * the clip's stop. 022av R3: Playwright gives a fixture's set-up and its
 * teardown one slot between them, not one each, so this holds them
 * together: the `ps` reads (`PS_MS` each: one a leftover pid file, and
 * one for the start's own ffmpeg, 022ba), the first-frame wait (10 s), the
 * stop (30 s at most) and the keep (`KEEP_MS`). With one leftover that is
 * 60 s. 022bf adds a kept attempt's captions (`CAPTIONS_MS`, 20 s): 80 s.
 * Each further leftover adds 5 s, so one more fits (85 s), and a second
 * reaches the slot's end, only if every bound runs out at once. A unit
 * test holds the sum under it.
 */
export const ATTEMPT_MS = 90_000;
/** 022av R3: each `ps` read of a leftover's command line is bounded. */
export const PS_MS = 5_000;
/** 022av R3: what the slot keeps for the keep: `recording.json` and its attachment. */
export const KEEP_MS = 10_000;
/**
 * 022av R2: the shard stops recording at its second degraded attempt (no
 * first frame, or a stop that needed a signal), not its first, so one slow
 * start on a loaded runner does not cost the shard its clips.
 */
export const STRIKES = 2;
/**
 * 022av R2: or once its recording has cost this much in all (the starts
 * with their `ps` reads, the first frames waited for, the stops, and,
 * since 022ba, the keeps). The budget and the attempt that crosses it fit
 * the shard's headroom: run 10's slowest shard took 28.3 of its 40
 * minutes (a unit test holds it).
 */
export const OVERHEAD_BUDGET_MS = 180_000;
/**
 * A clip stops itself at 15 minutes, so an ffmpeg left by a dead worker
 * stops too. The longest test, the chart's walk, is bounded at 8.
 */
export const MAX_SECONDS = 900;
/** The pattern's size: the runner's display (the memo, §1). */
const PATTERN = "1024x768";

/**
 * Which attempts this run records. Only on macOS, under VoiceOver, or in a
 * local dry run that asks (`SR_DRY=1 SR_RECORD=all`), so the fixture can be
 * seen working without a reader. NVDA and Orca never record. An unknown
 * value throws, so a typo fails the job, not silently records nothing.
 */
export function recordMode(
  env: Record<string, string | undefined>,
  reader: string,
  platform: string = process.platform,
): RecordMode {
  const given = env.SR_RECORD ?? "";
  const mode = given === "" ? "off" : given;
  if (!(RECORD_MODES as readonly string[]).includes(mode))
    throw new Error(
      `SR_RECORD must be one of ${RECORD_MODES.join(", ")}, not ${JSON.stringify(given)}`,
    );
  if (platform !== "darwin") return "off";
  if (reader !== "voiceover" && reader !== "dry") return "off";
  return mode as RecordMode;
}

/**
 * What is recorded: the screen, or, locally only, ffmpeg's own test
 * pattern (`SR_RECORD_SOURCE=pattern`), so the fixture's keep rule and its
 * times can be seen on a Mac that refuses screen capture to a script.
 */
export function recordSource(
  env: Record<string, string | undefined>,
): "screen" | "pattern" {
  const given = env.SR_RECORD_SOURCE ?? "";
  if (given === "") return "screen";
  if (given !== "pattern")
    throw new Error(
      `SR_RECORD_SOURCE must be "pattern" or unset, not ${JSON.stringify(given)}`,
    );
  if (env.CI)
    throw new Error("SR_RECORD_SOURCE is local only; CI records the screen");
  return "pattern";
}

/**
 * ffmpeg's arguments: `@guidepup/record`'s macOS ones (which ran on the
 * runner, the memo's §1), at 30 fps not 60, into a fragmented MP4 that
 * plays even if ffmpeg is killed, capped at `MAX_SECONDS`. Audio is the
 * default input, in CI only: the memo found it silent there, and the
 * first run measures it again; a local run never records a room.
 */
export function ffmpegArgs(
  out: string,
  { audio, source }: { audio: boolean; source: "screen" | "pattern" },
): string[] {
  const input =
    source === "pattern"
      ? // `-re`: at the wall clock's pace, as a screen is, not as fast as it encodes.
        ["-re", "-f", "lavfi", "-i", `testsrc=size=${PATTERN}:rate=${FPS}`]
      : [
          "-f",
          "avfoundation",
          "-framerate",
          String(FPS),
          "-pixel_format",
          "uyvy422",
          "-capture_cursor",
          "1",
          "-capture_mouse_clicks",
          "1",
          "-i",
          `Capture screen 0:${audio ? "default" : "none"}`,
        ];
  return [
    "-hide_banner",
    "-y",
    "-stats_period",
    "0.1",
    ...input,
    "-t",
    String(MAX_SECONDS),
    "-pix_fmt",
    "yuv420p",
    "-vcodec",
    "mpeg4",
    "-movflags",
    "+frag_keyframe+empty_moov",
    out,
  ];
}

/** An attempt's outcome, as Playwright's `testInfo.status` gives it. */
export type Status =
  "passed" | "failed" | "timedOut" | "skipped" | "interrupted";

/**
 * Why a clip is kept, or null to delete it. Kept: an attempt that did not
 * pass (a ledgered test's expected failure too: the clip is its line's
 * evidence); an attempt whose outcome was not the expected one (the
 * review's finding 3: a ledgered test that passes, which says its line may
 * be stale); a retry, so a flaky test's failing and passing attempts sit
 * side by side; every attempt under `all`, a probe run's setting.
 */
export function keepReason(
  mode: RecordMode,
  status: Status | undefined,
  expectedStatus: Status | undefined,
  retry: number,
): "failed" | "unexpected" | "retry" | "all" | null {
  if (mode === "off") return null;
  if (status === "failed" || status === "timedOut" || status === "interrupted")
    return "failed";
  if (status !== expectedStatus && status !== "skipped") return "unexpected";
  if (retry > 0) return "retry";
  if (mode === "all") return "all";
  return null;
}

export type Size = { width: number; height: number };

/** How the stop ended: by which step, or not at all. */
export type Stopped = {
  by: "q" | "SIGTERM" | "SIGKILL" | "exited" | "stuck" | "never started";
  code: number | null;
  signal: string | null;
};

/** One attempt's recording, from its spawn. */
export type Recording = {
  started: boolean;
  /** ffmpeg's process id, while it runs. */
  pid: number | null;
  spawnedAt: number;
  /** The wall time ffmpeg reported its first frame, or null if none came. */
  firstFrameAt: number | null;
  /** The input's size, read from ffmpeg's stream line: the display. */
  display: Size | null;
  notes: string[];
  /** 022ba: whether ffmpeg has exited (or never started). */
  exited(): boolean;
  stop(ms?: typeof STOP_MS): Promise<Stopped>;
};

/** A frame count above 0 on ffmpeg's stats line. */
const FRAME = /frame=\s*([1-9]\d*)/;
/** The first input's first video stream: its size, in pixels. */
const SIZE =
  /Input #0[\s\S]*?Stream #0:\d+[^\n]*?Video:[^\n]*?\b(\d{2,5})x(\d{2,5})\b/;
/** How much of ffmpeg's stderr is kept: the head (its header), and its last lines. */
const HEAD = 8_000;
const TAIL = 2_000;

const secs = (ms: number) => `${ms / 1000} s`;

/**
 * Spawn ffmpeg, and wait for its first frame, bounded by `firstFrameMs`. It
 * resolves when a frame comes, when ffmpeg exits, or when the bound ends,
 * and never rejects. The caller acts on, and stops, whatever it returns.
 */
export async function startRecording({
  ffmpeg = FFMPEG,
  args,
  out,
  firstFrameMs = FIRST_FRAME_MS,
  log = (line: string) => console.log(line),
}: {
  ffmpeg?: string;
  args: string[];
  out: string;
  firstFrameMs?: number;
  log?: (line: string) => void;
}): Promise<Recording> {
  const notes: string[] = [];
  const note = (n: string) => {
    notes.push(n);
    log(`[sr:record] ${n}`);
  };
  const spawnedAt = Date.now();
  if (!existsSync(ffmpeg)) {
    note(`ffmpeg not found at ${ffmpeg}`);
    return {
      started: false,
      pid: null,
      spawnedAt,
      firstFrameAt: null,
      display: null,
      notes,
      exited: () => true,
      stop: async () => ({ by: "never started", code: null, signal: null }),
    };
  }
  mkdirSync(path.dirname(out), { recursive: true });
  rmSync(out, { force: true });
  const child: ChildProcess = spawn(ffmpeg, args, {
    stdio: ["pipe", "ignore", "pipe"],
  });
  const rec: Recording = {
    started: true,
    pid: child.pid ?? null,
    spawnedAt,
    firstFrameAt: null,
    display: null,
    notes,
    exited: () => exit !== null,
    stop: (ms) => stop(ms),
  };
  let head = "";
  let tail = "";
  let exit: { code: number | null; signal: string | null } | null = null;
  const closed = new Promise<void>((resolve) => {
    child.once("close", (code, signal) => {
      exit = { code, signal };
      resolve();
    });
    child.once("error", (e) => {
      exit ??= { code: null, signal: null };
      tail += `\n${e.message}`;
      resolve();
    });
  });
  const lastLine = () =>
    (head + tail)
      .split(/[\r\n]+/)
      .map((l) => l.trim())
      .filter(Boolean)
      .at(-1) ?? "";
  // Errors on stdin (ffmpeg gone before `q`) are not the test's.
  child.stdin?.on("error", () => undefined);

  let framed: () => void = () => undefined;
  const firstFrame = new Promise<void>((resolve) => (framed = resolve));
  // The end of the last chunk, so a stats line split across two is still read.
  let carry = "";
  child.stderr?.setEncoding("utf8");
  child.stderr?.on("data", (chunk: string) => {
    if (head.length < HEAD) head += chunk;
    else tail = (tail + chunk).slice(-TAIL);
    if (rec.display === null) {
      const m = SIZE.exec(head);
      if (m) rec.display = { width: Number(m[1]), height: Number(m[2]) };
    }
    const seen = carry + chunk;
    carry = seen.slice(-32);
    if (rec.firstFrameAt === null && FRAME.test(seen)) {
      rec.firstFrameAt = Date.now();
      framed();
    }
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const ended = await Promise.race([
    firstFrame.then(() => "frame" as const),
    closed.then(() => "exited" as const),
    new Promise<"late">((resolve) => {
      timer = setTimeout(() => resolve("late"), firstFrameMs);
    }),
  ]);
  clearTimeout(timer);
  if (ended === "late") note(`no frame within ${secs(firstFrameMs)}`);
  if (ended === "exited") {
    const e = exit as { code: number | null; signal: string | null } | null;
    note(
      `ffmpeg exited (${e?.signal ? `signal ${e.signal}` : `code ${e?.code}`}) before its first frame: ${lastLine()}`,
    );
  }

  /** Resolve within `ms` if ffmpeg closes, else false. */
  const closesWithin = async (ms: number) => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const done = await Promise.race([
      closed.then(() => true),
      new Promise<boolean>((resolve) => {
        t = setTimeout(() => resolve(false), ms);
      }),
    ]);
    clearTimeout(t);
    return done;
  };

  let stopping: Promise<Stopped> | undefined;
  function stop(ms = STOP_MS): Promise<Stopped> {
    stopping ??= (async (): Promise<Stopped> => {
      const result = (by: Stopped["by"]): Stopped => {
        const e = exit as { code: number | null; signal: string | null } | null;
        return { by, code: e?.code ?? null, signal: e?.signal ?? null };
      };
      if (exit) return result("exited");
      // The review's finding 1: an ffmpeg that never framed has nothing to
      // finalise, and may never reach its key check, so `q` gets 1 s.
      const quit =
        rec.firstFrameAt === null
          ? Math.min(ms.quit, QUIT_UNFRAMED_MS)
          : ms.quit;
      child.stdin?.end("q");
      if (await closesWithin(quit)) return result("q");
      note(`ffmpeg ignored q for ${secs(quit)}; sent SIGTERM`);
      child.kill("SIGTERM");
      if (await closesWithin(ms.term)) return result("SIGTERM");
      note(`ffmpeg ignored SIGTERM for ${secs(ms.term)}; sent SIGKILL`);
      child.kill("SIGKILL");
      if (await closesWithin(ms.kill)) return result("SIGKILL");
      note(`ffmpeg did not close within ${secs(ms.kill)} of SIGKILL`);
      return result("stuck");
    })();
    return stopping;
  }

  return rec;
}

/**
 * A window's wall times, as `Sr.times` holds them. 022bf decision 6: and,
 * when they were read, its focus names, or null if the read failed.
 */
export type WindowTime = {
  name: string;
  start: number;
  end: number;
  focusNames?: string[] | null;
};

/** 022bf decision 1: what one read of the panel's text found, from the clip's first frame. */
export type PanelRead =
  { atMs: number; text: string } | { atMs: number; error: string };

/** The caption panel as found, or why it could not be read. */
export type CaptionPanel =
  { enabled: boolean; set: boolean } | { error: string };

/**
 * `recording.json`: what a reader of the clip needs to seek straight to a
 * window. Times are milliseconds from the first frame, or, if none came,
 * from ffmpeg's spawn, and it says which.
 */
export function recordingJson({
  clip = CLIP,
  kept,
  recording,
  stopped,
  viewport,
  captionPanel,
  windows,
  panelText,
}: {
  /** The clip's name, or null when ffmpeg wrote none. */
  clip?: string | null;
  kept: string;
  recording: Pick<
    Recording,
    "spawnedAt" | "firstFrameAt" | "display" | "notes"
  >;
  stopped: Stopped;
  viewport: Size | null;
  captionPanel: CaptionPanel | null;
  windows: WindowTime[];
  /** 022bf decision 1: a probe run's read of the panel's text, if one was made. */
  panelText?: PanelRead;
}): object {
  return {
    clip,
    kept,
    fps: FPS,
    firstFrameAt:
      recording.firstFrameAt === null
        ? null
        : new Date(recording.firstFrameAt).toISOString(),
    timesFrom:
      recording.firstFrameAt === null ? "ffmpeg's spawn" : "first frame",
    display: recording.display,
    viewport,
    captionPanel,
    stopped,
    notes: recording.notes,
    windows: windowsFrom(recording, windows),
    ...(panelText ? { panelText } : {}),
  };
}

/** A window's times from the clip's zero, and, 022bf, its focus names when read. */
function windowsFrom(
  recording: Pick<Recording, "spawnedAt" | "firstFrameAt">,
  windows: WindowTime[],
) {
  const zero = recording.firstFrameAt ?? recording.spawnedAt;
  return windows.map((w) => ({
    name: w.name,
    startMs: w.start - zero,
    endMs: w.end - zero,
    ...(w.focusNames !== undefined ? { focusNames: w.focusNames } : {}),
  }));
}

/** Run one AppleScript, bounded; resolve its output, trimmed. */
function osascript(script: string, ms = 5_000): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn("/usr/bin/osascript", ["-e", script], {
      stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let err = "";
    child.stdout.setEncoding("utf8").on("data", (c: string) => (out += c));
    child.stderr.setEncoding("utf8").on("data", (c: string) => (err += c));
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`osascript did not end within ${secs(ms)}`));
    }, ms);
    child.once("error", (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.once("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(out.trim());
      else reject(new Error(err.trim() || `osascript exited ${code}`));
    });
  });
}

/**
 * The caption panel, through VoiceOver's own scripting dictionary
 * (`VoiceOver.sdef`: `caption window`, `enabled`, read and write). Read
 * once VoiceOver is up; set to true if it was false. What was found is
 * recorded. An error is recorded, never thrown.
 */
export async function captionPanel(
  run: (script: string) => Promise<string> = osascript,
): Promise<CaptionPanel> {
  try {
    const found = await run(
      'tell application "VoiceOver" to return enabled of caption window',
    );
    const enabled = found === "true";
    if (!enabled)
      await run(
        'tell application "VoiceOver" to set enabled of caption window to true',
      );
    return { enabled, set: !enabled };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

/** 022bf decision 1: the read's bound, its cut, and how many a shard makes. */
export const PANEL_MS = 5_000;
export const PANEL_MAX = 4_000;
export const PANEL_READS = 3;

/**
 * 022bf decision 1: one AppleScript asking System Events for every window
 * of the process "VoiceOver": each window's name, and the `value` and
 * `description` of every element of its `entire contents`, one a line.
 * guidepup's set-up grants `osascript` Accessibility and Apple Events to
 * System Events on the runner (`updateTccDb.js:56–90`), so a refusal is
 * the runner's, not the panel's.
 */
export const PANEL_SCRIPT = `tell application "System Events"
  set out to {}
  repeat with w in (windows of process "VoiceOver")
    try
      set end of out to "window: " & (name of w as text)
    end try
    repeat with e in (entire contents of w)
      try
        set v to value of e
        if v is not missing value and (v as text) is not "" then set end of out to (v as text)
      end try
      try
        set d to description of e
        if d is not missing value and (d as text) is not "" then set end of out to (d as text)
      end try
    end repeat
  end repeat
  set AppleScript's text item delimiters to linefeed
  return out as text
end tell`;

/**
 * 022bf decision 1: the panel's text, through System Events, bounded at
 * `PANEL_MS`, cut at `PANEL_MAX` characters; or the error. Never throws.
 */
export async function panelText(
  run: (script: string) => Promise<string> = (s) => osascript(s, PANEL_MS),
  ms = PANEL_MS,
): Promise<{ text: string } | { error: string }> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      run(PANEL_SCRIPT).then((text) => ({ text: text.slice(0, PANEL_MAX) })),
      new Promise<{ error: string }>((resolve) => {
        timer = setTimeout(
          () => resolve({ error: `no answer within ${ms / 1000} s` }),
          ms,
        );
      }),
    ]);
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 022bf decision 1: on a probe run, under VoiceOver, not dry, with the
 * attempt recorded, read the panel's text once, after the test body while
 * VoiceOver still runs, on the shard's first `PANEL_READS` recorded
 * attempts, counted in the shard's state. The read goes into the
 * attempt's `recording.json` as `panelText`. Never throws.
 */
export async function readPanel(
  a: Attempt | null,
  outputDir: string,
  o: {
    probe: boolean;
    reader: string;
    dry: boolean;
    shared: boolean;
    run?: (script: string) => Promise<string>;
  },
): Promise<void> {
  if (!a || !o.probe || o.reader !== "voiceover" || o.dry) return;
  try {
    const state = shardState(outputDir, o.shared);
    const s = state.read();
    if (s.panelReads >= PANEL_READS) return;
    state.write({ ...s, panelReads: s.panelReads + 1 });
    const zero = a.recording.firstFrameAt ?? a.recording.spawnedAt;
    const atMs = Date.now() - zero;
    a.panelText = { atMs, ...(await panelText(o.run)) };
  } catch (e) {
    console.log(
      `[sr:captions] the panel's text was not read: ${e instanceof Error ? e.message : String(e)}`,
    );
  }
}

/** The folder a shard's workers share: the breaker and the running ffmpegs. */
const shardDir = (outputDir: string) => path.join(outputDir, ".sr-record");

/**
 * What the shard's recording has cost so far: its degraded attempts (022av
 * R2), its time, and, once tripped, why it stopped.
 */
type ShardState = {
  strikes: string[];
  overheadMs: number;
  tripped: string | null;
  /** 022bf decision 9: the shard's reading of captions so far, in ms, apart from `overheadMs`. */
  captionsMs: number;
  /** 022bf decision 9: the test step's start, as its first attempt saw it. */
  stepStart: number | null;
  /** 022bf decision 1: the panel's text reads made so far. */
  panelReads: number;
};
const fresh = (): ShardState => ({
  strikes: [],
  overheadMs: 0,
  tripped: null,
  captionsMs: 0,
  stepStart: null,
  panelReads: 0,
});

/** 022av R5: a local run's shard state, held by its worker alone. */
const LOCAL = new Map<string, ShardState>();

/**
 * 022av R5: whether the breaker is shared by the shard's workers through a
 * file. In CI it is: Playwright replaces the worker after every failure,
 * and empties the output folder at each run's start, so a file lasts one
 * run. Locally it is not: Playwright's UI and watch modes keep the output
 * folder between runs (`preserveOutputDir`), so a file would outlive its
 * run. A local breaker lasts as long as its worker, and every run starts
 * its own workers (each run's dispatcher stops them at its end).
 */
export function breakerShared(env: Record<string, string | undefined>) {
  return !!env.CI;
}

/** The shard's state: a file under the output folder, or the worker's own. */
function shardState(outputDir: string, shared: boolean) {
  const file = path.join(shardDir(outputDir), "shard.json");
  return {
    read(): ShardState {
      if (!shared) return LOCAL.get(outputDir) ?? fresh();
      if (!existsSync(file)) return fresh();
      try {
        return { ...fresh(), ...JSON.parse(readFileSync(file, "utf8")) };
      } catch {
        return fresh();
      }
    },
    write(s: ShardState) {
      if (!shared) {
        LOCAL.set(outputDir, s);
        return;
      }
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, JSON.stringify(s));
    },
  };
}

/**
 * The review's finding 1: the shard's breaker. Once tripped, no later
 * attempt in the run records, whichever worker runs it (shared), or in
 * this worker (local, 022av R5).
 */
export function shardBreaker(outputDir: string, shared = true) {
  const state = shardState(outputDir, shared);
  return {
    tripped: (): string | null => state.read().tripped,
    trip: (reason: string) => state.write({ ...state.read(), tripped: reason }),
    /** 022ba: what the shard's recording has cost so far, in ms. */
    spent: (): number => state.read().overheadMs,
  };
}

/** 022bf: the shard's captions so far: their reading time, the step's start and the panel's reads. */
export function shardCaptions(outputDir: string, shared = true) {
  const { captionsMs, stepStart, panelReads } = shardState(
    outputDir,
    shared,
  ).read();
  return { captionsMs, stepStart, panelReads };
}

/** A process's whole command line, or null if it is not running. */
function commandOf(pid: number): string | null {
  const ps = spawnSync("ps", ["-ww", "-p", String(pid), "-o", "command="], {
    encoding: "utf8",
    timeout: PS_MS,
  });
  return ps.status === 0 ? ps.stdout.trim() : null;
}

/**
 * The review's finding 4: kill any ffmpeg an earlier attempt left running
 * (its worker killed, or its teardown skipped). Each running ffmpeg has a
 * file naming its pid and, 022av R1, its whole command line as `ps` gave
 * it once it was running. A pid whose command line is not that one exactly
 * (reused by another process, even one that names the clip) is left alone.
 * Returns a note for each one killed.
 */
function killLeftovers(outputDir: string): string[] {
  const dir = path.join(shardDir(outputDir), "pids");
  if (!existsSync(dir)) return [];
  const notes: string[] = [];
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    try {
      const { pid, command } = JSON.parse(readFileSync(file, "utf8")) as {
        pid: number;
        command?: string;
      };
      if (command && commandOf(pid) === command) {
        process.kill(pid, "SIGKILL");
        notes.push(
          `killed an ffmpeg an earlier attempt left running (pid ${pid})`,
        );
      }
    } catch {
      // A file half written, or a process gone: nothing to kill.
    }
    rmSync(file, { force: true });
  }
  return notes;
}

/** What a pid file holds. */
export type PidRecord = { pid: number; out: string; command: string };

/**
 * The pid file for a recording, or null when none is written. 022ba (the
 * change review of 022at to 022az, finding 3): only while ffmpeg runs, and
 * only for a command line that names this attempt's clip. An ffmpeg that
 * exited before its first frame keeps its pid, but Node has reaped it, so
 * `ps` may give another process's line under that pid; the clip's path is
 * unique to the attempt, so no other process's line names it. Not "after
 * the first frame": an ffmpeg late to its first frame still runs, and a
 * later start must be able to kill it.
 */
export function pidRecord(
  recording: Pick<Recording, "pid" | "exited">,
  out: string,
  command: string | null,
): PidRecord | null {
  if (recording.pid === null || command === null || recording.exited())
    return null;
  if (!command.includes(out)) return null;
  return { pid: recording.pid, out, command };
}

/** What the fixture reads from Playwright's `TestInfo`. */
export type AttemptInfo = {
  outputPath(...parts: string[]): string;
  attach(
    name: string,
    options: { body: string; contentType: string },
  ): Promise<void>;
  status?: Status;
  expectedStatus: Status;
  retry: number;
  titlePath: string[];
  project: { outputDir: string; use: { viewport?: Size | null } };
};

export type AttemptOptions = {
  mode: RecordMode;
  source: "screen" | "pattern";
  audio: boolean;
  ffmpeg?: string;
  firstFrameMs?: number;
  stopMs?: typeof STOP_MS;
  /** 022av R5: the breaker shared through a file (CI, the default), or held by this worker. */
  shared?: boolean;
  /** 022av R2: the shard's recording budget, `OVERHEAD_BUDGET_MS` by default. */
  budgetMs?: number;
  log?: (line: string) => void;
  /** 022bf: how a kept attempt's captions are read; the defaults, but in a unit test. */
  captions?: CaptionOptions;
};

/** 022bf: the captions' reader and bounds, each `captions.ts`'s by default. */
export type CaptionOptions = {
  /** The helper, or null for none; by default the one `ocr-build.ts` built. */
  helper?: Helper | null;
  /** The band's decoder; by default ffmpeg's (`bandFrames`). */
  decode?: Decode;
  /** `CAPTIONS_MS`: an attempt's bound, and the reserve kept for held windows. */
  attemptMs?: number;
  /** `CAPTIONS_BUDGET_MS`. */
  budgetMs?: number;
  /** `CAPTIONS_DEADLINE_MS`. */
  deadlineMs?: number;
};

/** One attempt's recording, and what `sr` adds to its `recording.json`. */
export type Attempt = {
  recording: Recording;
  out: string;
  times: WindowTime[];
  captionPanel: CaptionPanel | null;
  /** 022av R2: the time its set-up took, the recording's share of the attempt. */
  startMs: number;
  /** 022bf decision 1: a probe run's read of the panel's text. */
  panelText?: PanelRead;
};

const who = (info: AttemptInfo) =>
  `${info.titlePath.slice(1).join(" › ")}, attempt ${info.retry + 1}`;

/**
 * The fixture's set-up: start this attempt's recording, or null when the
 * mode is off or the shard's breaker is tripped. Kills any ffmpeg left
 * running first. Never throws: an error prints one line and gives null.
 */
export async function startAttempt(
  info: AttemptInfo,
  o: AttemptOptions,
): Promise<Attempt | null> {
  if (o.mode === "off") return null;
  const log = o.log ?? ((line: string) => console.log(line));
  const began = Date.now();
  try {
    // 022bf decision 9: the test step's start, as its first attempt sees it.
    const state = shardState(info.project.outputDir, o.shared ?? true);
    const s = state.read();
    if (s.stepStart === null) state.write({ ...s, stepStart: began });
    if (shardBreaker(info.project.outputDir, o.shared ?? true).tripped())
      return null;
    const left = killLeftovers(info.project.outputDir);
    for (const n of left) log(`[sr:record] ${n} (${who(info)})`);
    const out = info.outputPath(CLIP);
    const recording = await startRecording({
      ffmpeg: o.ffmpeg,
      args: ffmpegArgs(out, { audio: o.audio, source: o.source }),
      out,
      firstFrameMs: o.firstFrameMs,
      log: (line) => log(`${line} (${who(info)})`),
    });
    recording.notes.unshift(...left);
    // 022av R1: the command line as `ps` gives it now ffmpeg runs, so a
    // later start kills this pid only while it still runs this command.
    const saved = pidRecord(
      recording,
      out,
      recording.pid === null ? null : commandOf(recording.pid),
    );
    if (saved) {
      const dir = path.join(shardDir(info.project.outputDir), "pids");
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, `${saved.pid}.json`), JSON.stringify(saved));
    }
    return {
      recording,
      out,
      times: [],
      captionPanel: null,
      startMs: Date.now() - began,
    };
  } catch (e) {
    log(
      `[sr:record] ${e instanceof Error ? e.message : String(e)} (${who(info)})`,
    );
    return null;
  }
}

/**
 * The fixture's teardown: stop the recording; count a strike if this
 * attempt had no first frame or needed a signal to stop, and add its time
 * to the shard's; trip the breaker at the second strike or past the
 * budget (022av R2); keep or delete the clip. Never throws: an error
 * prints one line.
 */
export async function finishAttempt(
  a: Attempt,
  info: AttemptInfo,
  o: AttemptOptions,
): Promise<void> {
  const log = o.log ?? ((line: string) => console.log(line));
  const began = Date.now();
  try {
    const { recording, out } = a;
    const stopped = await recording.stop(o.stopMs);
    if (recording.pid !== null)
      rmSync(
        path.join(
          shardDir(info.project.outputDir),
          "pids",
          `${recording.pid}.json`,
        ),
        { force: true },
      );
    const title = info.titlePath.slice(1).join(" › ");
    const late = recording.notes.find((n) => n.startsWith("no frame within"));
    const why =
      recording.firstFrameAt === null
        ? late
          ? `had ${late.replace(/^no frame/, "no first frame")}`
          : `had no first frame: ${recording.notes.at(-1) ?? "none came"}`
        : stopped.by === "SIGTERM" ||
            stopped.by === "SIGKILL" ||
            stopped.by === "stuck"
          ? `'s stop needed ${stopped.by === "stuck" ? "more than SIGKILL" : stopped.by}`
          : null;
    // 022av R2: a degraded attempt is a strike; the breaker trips at the
    // second, or once the shard's recording has cost its budget.
    const budget = o.budgetMs ?? OVERHEAD_BUDGET_MS;
    const state = shardState(info.project.outputDir, o.shared ?? true);
    const shard = state.read();
    shard.overheadMs += a.startMs + (Date.now() - began);
    let stops: string | null = null;
    if (why !== null) {
      const reason = `attempt ${info.retry + 1} of ${title}${why.startsWith("'") ? "" : " "}${why}`;
      shard.strikes.push(reason);
      if (shard.strikes.length >= STRIKES)
        stops = `${shard.strikes.length} degraded attempts (${shard.strikes.join("; ")})`;
      else {
        const n = `recording degraded: ${reason} (${shard.strikes.length} of ${STRIKES}; the shard stops recording at ${STRIKES}, or past ${budget / 1000} s of recording)`;
        recording.notes.push(n);
        log(`[sr:record] ${n} (${who(info)})`);
      }
    }
    if (stops === null && shard.overheadMs >= budget)
      stops = `its recording has cost ${(shard.overheadMs / 1000).toFixed(1)} s, past its ${budget / 1000} s budget`;
    if (stops !== null) {
      shard.tripped = stops;
      const n = `recording stops for this shard: ${stops}; no later attempt is recorded`;
      recording.notes.push(n);
      log(`[sr:record] ${n} (${who(info)})`);
    }
    state.write(shard);
    // 022ba: the keep's time joins the shard's once it is done, so the
    // budget counts it; it weighs on the next attempt's decision.
    const keepAt = Date.now();
    let made = false;
    const kept =
      keepReason(o.mode, info.status, info.expectedStatus, info.retry) ??
      (stops !== null ? "breaker" : why !== null ? "degraded" : null);
    try {
      if (!kept) {
        rmSync(out, { force: true });
        return;
      }
      made = existsSync(out);
      const body = JSON.stringify(
        recordingJson({
          clip: made ? CLIP : null,
          kept,
          recording,
          stopped,
          viewport: info.project.use.viewport ?? null,
          captionPanel: a.captionPanel,
          windows: a.times,
          panelText: a.panelText,
        }),
        null,
        2,
      );
      const times = info.outputPath(TIMES);
      writeFileSync(times, body);
      await info.attach(TIMES, { body, contentType: "application/json" });
      log(
        made
          ? `[sr:record] kept (${kept}): ${out}`
          : `[sr:record] no clip; its ${TIMES} kept (${kept}): ${times}`,
      );
    } finally {
      const now = state.read();
      state.write({
        ...now,
        overheadMs: now.overheadMs + (Date.now() - keepAt),
      });
    }
    // 022bf decision 9: the captions are read once the keep is counted, and
    // their time goes to `captionsMs` alone, so the recording's breaker
    // trips no sooner than before.
    await readAttemptCaptions(a, info, o, made, log);
  } catch (e) {
    log(
      `[sr:record] ${e instanceof Error ? e.message : String(e)} (${who(info)})`,
    );
  }
}

/**
 * 022bf decision 9: how long this attempt may read, or why it may not. No
 * attempt is read once the step has run `deadlineMs`. An attempt reads its
 * (unheld) windows only while more than `attemptMs` of the shard's budget
 * is left, so the budget's last `attemptMs` stays for held windows
 * (landing 2); and for no longer than `attemptMs`, or what is left past
 * that reserve.
 */
export function captionsLimit({
  now,
  stepStart,
  spentMs,
  attemptMs = CAPTIONS_MS,
  budgetMs = CAPTIONS_BUDGET_MS,
  deadlineMs = CAPTIONS_DEADLINE_MS,
}: {
  now: number;
  stepStart: number | null;
  spentMs: number;
  attemptMs?: number;
  budgetMs?: number;
  deadlineMs?: number;
}): { limitMs: number; why: string } | { notRead: string } {
  const deadline = `the shard's deadline (${+(deadlineMs / 60_000).toFixed(1)} minutes)`;
  const budget = `the shard's budget (${budgetMs / 1000} s)`;
  if (stepStart !== null && now - stepStart >= deadlineMs)
    return { notRead: deadline };
  const past = budgetMs - spentMs - attemptMs;
  if (past <= 0) return { notRead: budget };
  return past < attemptMs
    ? { limitMs: past, why: budget }
    : {
        limitMs: attemptMs,
        why: `the attempt's bound (${attemptMs / 1000} s)`,
      };
}

/**
 * 022bf decisions 5 and 10: a kept attempt's captions, read from its clip
 * at its windows' times, into `captions.json` beside `recording.json`,
 * attached to the test result, and its frames under `captions/`. Every
 * failure (no clip, another display, no helper, revision 3 missing, a
 * bound, the budget, the deadline) is `notRead` and one line; nothing is
 * thrown, and no verdict changes. Its time goes to the shard's
 * `captionsMs`, never `overheadMs`.
 */
async function readAttemptCaptions(
  a: Attempt,
  info: AttemptInfo,
  o: AttemptOptions,
  made: boolean,
  log: (line: string) => void,
): Promise<void> {
  const began = Date.now();
  const c = o.captions ?? {};
  const budgetMs = c.budgetMs ?? CAPTIONS_BUDGET_MS;
  const state = shardState(info.project.outputDir, o.shared ?? true);
  const s = state.read();
  const display = a.recording.display;
  const shown = display ? `${display.width}x${display.height}` : "unknown";
  const limit = captionsLimit({
    now: began,
    stepStart: s.stepStart,
    spentMs: s.captionsMs,
    attemptMs: c.attemptMs,
    budgetMs,
    deadlineMs: c.deadlineMs,
  });
  let notRead: string | null = !made
    ? "no clip"
    : a.recording.firstFrameAt === null
      ? "no first frame"
      : shown !== DISPLAY
        ? `another display (${shown})`
        : "notRead" in limit
          ? limit.notRead
          : null;
  const helper =
    notRead === null
      ? c.helper === undefined
        ? findHelper()
        : c.helper
      : null;
  if (notRead === null && !helper) notRead = "no helper";
  let body: object;
  let read = "";
  if (notRead === null && helper && "limitMs" in limit) {
    const zero = a.recording.firstFrameAt ?? a.recording.spawnedAt;
    const r = await readCaptions({
      clip: a.out,
      dir: path.dirname(info.outputPath(CAPTIONS)),
      windows: a.times.map((t) => ({
        name: t.name,
        startMs: t.start - zero,
        endMs: t.end - zero,
        focusNames: t.focusNames ?? null,
      })),
      helper,
      decode: c.decode ?? bandFrames(o.ffmpeg ?? FFMPEG),
      limitMs: limit.limitMs,
      limitWhy: limit.why,
    });
    body = r.json;
    notRead = (r.json as { notRead: string | null }).notRead;
    read = `${r.windows} window${r.windows === 1 ? "" : "s"}, ${r.captions} caption${r.captions === 1 ? "" : "s"}, `;
  } else
    body = captionsJson({
      helper,
      readMs: 0,
      windows: [],
      notRead,
    });
  const text = JSON.stringify(body, null, 2);
  writeFileSync(info.outputPath(CAPTIONS), text);
  await info.attach(CAPTIONS, { body: text, contentType: "application/json" });
  const took = Date.now() - began;
  const now = state.read();
  state.write({ ...now, captionsMs: now.captionsMs + took });
  const minutes =
    now.stepStart === null ? 0 : (Date.now() - now.stepStart) / 60_000;
  const tally = `the shard's reading ${((now.captionsMs + took) / 1000).toFixed(1)} of ${budgetMs / 1000} s, the step at ${minutes.toFixed(1)} minutes`;
  log(
    read
      ? `[sr:captions] ${who(info)}: ${read}${(took / 1000).toFixed(1)} s; ${tally}${notRead ? `; the rest not read: ${notRead}` : ""}`
      : `[sr:captions] ${who(info)}: not read: ${notRead}; ${tally}`,
  );
}
