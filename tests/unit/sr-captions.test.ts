/**
 * 022bf landing 1: VoiceOver's captions read from its clips.
 *
 * - 1.1, the band (`findCaptions`), on synthetic grey frames;
 * - 1.2, the PNG writer, decoded back by ffmpeg-static's binary where it
 *   is fetched;
 * - 1.3, the helper (`ocr.m`, built by `ocr-build.ts`), macOS only, on the
 *   specification's 17 crops;
 * - 1.4, the matching (`captions-match.ts`), and its guard over the judged
 *   texts of a dry run and the 810 captions of two push runs.
 *
 * Landing 2: 2.2, the replay decided as landing 2 decides a held fault
 * (`decide()`); 2.3 as amended by `022bn`, condition 2's begin rule for
 * F1, its lead words (`LEADS`) and their guard against `judged.json`.
 */
import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { inflateSync } from "node:zlib";
import {
  BAND,
  differs,
  findCaptions,
  hasInk,
  HOLD_FRAMES,
  LEAD_IN_MS,
  PIXEL_COUNT,
  PIXEL_DELTA,
  readOcr,
  writePng,
} from "../sr/captions.ts";
import {
  cleanCaption,
  decide,
  heldRuns,
  LEADS,
  holds,
  joinLines,
  resolves,
  wordsMatch,
  type CaptionRecord,
  type CaptionWindow,
  type JudgedFault,
  type Resolution,
} from "../sr/captions-match.ts";
import { FFMPEG } from "../sr/record.ts";
import { normalise, type Spoken } from "../sr/rules.ts";

const dir = mkdtempSync(path.join(tmpdir(), "sr-captions-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

const FIXTURES = "tests/fixtures/sr/captions";

/** A grey 8-bit PNG's pixels, unfiltered: the crops are ffmpeg's. */
export function readPng(file: string): {
  width: number;
  height: number;
  data: Uint8Array;
} {
  const b = readFileSync(file);
  let p = 8;
  let width = 0;
  let height = 0;
  const idat: Buffer[] = [];
  while (p < b.length) {
    const len = b.readUInt32BE(p);
    const type = b.toString("latin1", p + 4, p + 8);
    const body = b.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8 || body[9] !== 0 || body[12] !== 0)
        throw new Error(`${file}: not 8-bit grey, non-interlaced`);
    } else if (type === "IDAT") idat.push(body);
    p += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const out = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (width + 1)]!;
    for (let x = 0; x < width; x++) {
      const v = raw[y * (width + 1) + 1 + x]!;
      const a = x > 0 ? out[y * width + x - 1]! : 0;
      const up = y > 0 ? out[(y - 1) * width + x]! : 0;
      const c = x > 0 && y > 0 ? out[(y - 1) * width + x - 1]! : 0;
      let pred = 0;
      if (filter === 1) pred = a;
      else if (filter === 2) pred = up;
      else if (filter === 3) pred = (a + up) >> 1;
      else if (filter === 4) {
        const q = a + up - c;
        const pa = Math.abs(q - a);
        const pb = Math.abs(q - up);
        const pc = Math.abs(q - c);
        pred = pa <= pb && pa <= pc ? a : pb <= pc ? up : c;
      }
      out[y * width + x] = (v + pred) & 0xff;
    }
  }
  return { width, height, data: out };
}

/** Where the string literal opening at `i` ends (the index after its quote). */
function stringEnd(s: string, i: number): number {
  const q = s[i]!;
  for (let j = i + 1; j < s.length; j++) {
    if (s[j] === "\\") j++;
    else if (s[j] === q) return j + 1;
  }
  return s.length;
}

/** `src` with its comments blanked, its strings kept. */
function withoutComments(src: string): string {
  let out = "";
  for (let i = 0; i < src.length;) {
    const c = src[i]!;
    if (c === '"' || c === "'" || c === "`") {
      const end = stringEnd(src, i);
      out += src.slice(i, end);
      i = end;
    } else if (src.startsWith("//", i)) {
      const end = src.indexOf("\n", i);
      i = end < 0 ? src.length : end;
    } else if (src.startsWith("/*", i)) {
      const end = src.indexOf("*/", i + 2);
      i = end < 0 ? src.length : end + 2;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** The top-level arguments of the call whose `(` ends just before `start`. */
function argsAt(code: string, start: number): string[] {
  const args: string[] = [];
  let depth = 0;
  let from = start;
  for (let i = start; i < code.length;) {
    const c = code[i]!;
    if (c === '"' || c === "'" || c === "`") {
      i = stringEnd(code, i);
      continue;
    }
    if ("([{".includes(c)) depth++;
    else if (")]}".includes(c)) {
      if (depth === 0) {
        args.push(code.slice(from, i));
        return args;
      }
      depth--;
    } else if (c === "," && depth === 0) {
      args.push(code.slice(from, i));
      from = i + 1;
    }
    i++;
  }
  return args;
}

/** A string literal's value, or null. */
function literal(a: string): string | null {
  const t = a.trim();
  if (/^"(?:[^"\\]|\\.)*"$/.test(t)) return JSON.parse(t) as string;
  if (/^'(?:[^'\\]|\\.)*'$/.test(t))
    return t.slice(1, -1).replace(/\\(.)/g, "$1");
  if (/^`[^`$\\]*`$/.test(t)) return t.slice(1, -1);
  return null;
}

/**
 * The change review's Low 5: every text a speech file passes to L1, F1, O1
 * or B1 that the source alone gives: a string literal, a list of them, or
 * a `const` bound to one in the same file. Run-time values (S8's page
 * title) only the dry run gives, so they are not read here.
 */
function presenceTexts(src: string): string[] {
  const code = withoutComments(src);
  const consts = new Map<string, string[]>();
  for (const m of code.matchAll(
    /\bconst\s+([A-Za-z_$][\w$]*)\s*=\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`$\\]*`)\s*[;,\n]/g,
  ))
    consts.set(m[1]!, [...(consts.get(m[1]!) ?? []), literal(m[2]!)!]);
  const out: string[] = [];
  for (const m of code.matchAll(/\b(?:L1|F1|O1|B1)\(/g))
    for (const a of argsAt(code, m.index + m[0].length).slice(1)) {
      const t = a.trim();
      const one = literal(t);
      if (one !== null) out.push(one);
      else if (t.startsWith("[") && t.endsWith("]"))
        out.push(
          ...argsAt(t, 1)
            .map(literal)
            .filter((x): x is string => x !== null),
        );
      else out.push(...(consts.get(t) ?? []));
    }
  return out;
}

describe("022bf 1.1: the band", () => {
  // Frames of 40 x 10 pixels: enough for a change of more than 150.
  const W = 40;
  const H = 10;
  const blank = () => new Uint8Array(W * H);
  /** `n` pixels lit from `from`: a caption's ink. */
  const lit = (from: number, n = 200) => {
    const f = blank();
    for (let i = 0; i < n; i++) f[(from + i) % (W * H)] = 255;
    return f;
  };
  const A = lit(0);
  const B = lit(200);
  const C = lit(100);
  /** A frame of a fade: every frame a different grey, 70 levels from the last. */
  let k = 0;
  const fade = () => new Uint8Array(W * H).fill((k += 70) % 256);
  const at = (o: { atMs: number }) => o.atMs;
  const window = { window: "after", fps: 30, endMs: 6000 };

  test("the constants are the memo's and 022ak's panel.py's", () => {
    expect(HOLD_FRAMES).toBe(3);
    expect(PIXEL_DELTA).toBe(40);
    expect(PIXEL_COUNT).toBe(150);
    expect(LEAD_IN_MS).toBe(500);
  });

  test("a 3-frame hold is a caption; a 2-frame hold is not", () => {
    const found = findCaptions([fade(), A, A, fade(), B, B, B], {
      ...window,
      firstMs: 0,
    });
    expect(found.captions.map(at)).toEqual([133]);
    expect(found.captions[0]!.frame).toEqual(B);
  });

  test("a fade that changes every frame is no caption", () => {
    const frames = Array.from({ length: 20 }, fade);
    expect(findCaptions(frames, { ...window, firstMs: 0 }).captions).toEqual(
      [],
    );
  });

  test("the same words redrawn after a fade are not a new caption", () => {
    const found = findCaptions([A, A, A, fade(), fade(), A, A, A], {
      ...window,
      firstMs: 0,
    });
    expect(found.captions.map(at)).toEqual([0]);
    expect(found.captions[0]!.holdMs).toBe(6000);
  });

  test("a change of 150 pixels or fewer is not a change; of 151 it is", () => {
    const near = A.slice();
    for (let i = 0; i < 150; i++) near[200 + i] = 255;
    expect(differs(A, near)).toBe(false);
    const far = A.slice();
    for (let i = 0; i < 151; i++) far[200 + i] = 255;
    expect(differs(A, far)).toBe(true);
    // And a change of 40 grey levels or fewer is no change at all.
    const dim = A.map((v) => (v ? 215 : 0));
    expect(differs(A, dim)).toBe(false);
    expect(
      findCaptions([A, A, A, near, near, near], { ...window, firstMs: 0 })
        .captions,
    ).toHaveLength(1);
  });

  test("the opening caption is the last held in the lead-in; earlier ones are the lead-in's", () => {
    // 15 frames of lead-in at 30 fps: A for 5, B for 10; then C.
    const frames = [
      ...Array(5).fill(A),
      ...Array(10).fill(B),
      ...Array(10).fill(C),
    ];
    const found = findCaptions(frames, { ...window, firstMs: -500 });
    expect(found.leadIn.map(at)).toEqual([-500]);
    expect(found.opening?.atMs).toBe(-333);
    expect(found.opening?.frame).toEqual(B);
    expect(found.opening?.holdMs).toBe(333);
    expect(found.captions.map(at)).toEqual([0]);
  });

  test("a lead-in with no hold gives no opening", () => {
    const frames = [...Array.from({ length: 15 }, fade), ...Array(5).fill(C)];
    const found = findCaptions(frames, { ...window, firstMs: -500 });
    expect(found.opening).toBeNull();
    expect(found.leadIn).toEqual([]);
    expect(found.captions.map(at)).toEqual([0]);
  });

  test("ink: found on a band with text, not on a blank one", () => {
    expect(hasInk(A)).toBe(true);
    expect(hasInk(blank())).toBe(false);
    // 150 pixels off the median is not ink; 151 is.
    expect(hasInk(lit(0, 150))).toBe(false);
    expect(hasInk(lit(0, 151))).toBe(true);
    const found = findCaptions([A, A, A, blank(), blank(), blank()], {
      ...window,
      firstMs: 0,
    });
    expect(found.captions.map((c) => c.ink)).toEqual([true, false]);
  });

  test("sameAs names an earlier caption of identical pixels, in another window or this one; null for a new band", () => {
    const earlier = [{ window: "before", atMs: 100, frame: A }];
    const found = findCaptions([A, A, A, B, B, B, C, C, C, B, B, B], {
      ...window,
      firstMs: 0,
      earlier,
    });
    expect(found.captions.map((c) => c.sameAs)).toEqual([
      { window: "before", atMs: 100 },
      null,
      null,
      { window: "after", atMs: 100 },
    ]);
  });
});

const REAL = existsSync(FFMPEG);

describe("022bf 1.2: the PNG writer", () => {
  test.skipIf(!REAL)("a written frame decodes back to the same bytes", () => {
    const { width, height } = BAND;
    const frame = new Uint8Array(width * height);
    for (let i = 0; i < frame.length; i++) frame[i] = (i * 7 + (i >> 9)) & 0xff;
    const file = path.join(dir, "frame.png");
    writePng(frame, width, height, file);
    const read = spawnSync(
      FFMPEG,
      ["-v", "error", "-i", file, "-f", "rawvideo", "-pix_fmt", "gray", "-"],
      { maxBuffer: 1 << 24 },
    );
    expect(read.status).toBe(0);
    expect(new Uint8Array(read.stdout)).toEqual(frame);
    // And this file's own decoder agrees, so 1.3 can cut the crops with it.
    expect(readPng(file).data).toEqual(frame);
  });
});

const MAC = process.platform === "darwin";

describe("022bf 1.3: the helper, on macOS", () => {
  const out = path.join(dir, "helper");
  const bin = path.join(out, "ocr");
  const build = () =>
    spawnSync("bun", ["tests/sr/ocr-build.ts", "--out", out], {
      encoding: "utf8",
      timeout: 120_000,
    });

  test.skipIf(!MAC)(
    "ocr-build.ts compiles ocr.m and records the toolchain in ocr.json",
    () => {
      const r = build();
      expect(r.status).toBe(0);
      expect(existsSync(bin)).toBe(true);
      const record = JSON.parse(
        readFileSync(path.join(out, "ocr.json"), "utf8"),
      );
      for (const key of [
        "image",
        "macos",
        "clang",
        "sdk",
        "source",
        "binary",
        "revisions",
      ])
        expect(record[key]).toBeDefined();
      expect(record.clang).toStartWith("Apple clang version");
      expect(record.source).toMatch(/^[0-9a-f]{64}$/);
      expect(record.binary).toMatch(/^[0-9a-f]{64}$/);
      expect(record.revisions.supported).toContain(3);
      expect(record.revision3).toBe(true);
    },
    120_000,
  );

  test.skipIf(!MAC)(
    "the helper reports revision 3, and exits non-zero naming it when revision 3 is made unavailable",
    () => {
      if (!existsSync(bin)) build();
      const check = spawnSync(bin, ["--check"], { encoding: "utf8" });
      expect(check.status).toBe(0);
      expect(check.stdout).toContain("supported");
      const png = path.join(dir, "blank.png");
      writePng(new Uint8Array(100 * 20), 100, 20, png);
      const ok = spawnSync(bin, [png], { encoding: "utf8" });
      expect(ok.status).toBe(0);
      expect(ok.stdout.split("\t")[1]).toBe("3");
      const without = spawnSync(bin, [png], {
        encoding: "utf8",
        env: { ...process.env, SR_OCR_WITHOUT_REVISION: "3" },
      });
      expect(without.status).not.toBe(0);
      expect(without.stderr).toContain("VNRecognizeTextRequestRevision3");
      const checkWithout = spawnSync(bin, ["--check"], {
        encoding: "utf8",
        env: { ...process.env, SR_OCR_WITHOUT_REVISION: "3" },
      });
      expect(checkWithout.status).not.toBe(0);
    },
    120_000,
  );

  test.skipIf(!MAC)(
    "on the 17 crops cut at the band's left edge: the words readings.txt records, none for the empty panel, and no button glyph",
    async () => {
      if (!existsSync(bin)) build();
      const { x, crops } = JSON.parse(
        readFileSync(path.join(FIXTURES, "crops.json"), "utf8"),
      ) as { x: number; crops: Record<string, string | null> };
      expect(Object.keys(crops).sort()).toEqual(
        readdirSync(path.join(FIXTURES, "crops"))
          .map((f) => f.replace(/\.png$/, ""))
          .sort(),
      );
      expect(Object.keys(crops)).toHaveLength(17);
      const cut = path.join(dir, "cut");
      mkdirSync(cut, { recursive: true });
      const files: Record<string, string> = {};
      for (const name of Object.keys(crops)) {
        const png = readPng(path.join(FIXTURES, "crops", `${name}.png`));
        expect(png.height).toBe(BAND.height);
        // The crop starts at x 110; the band at BAND.x.
        const left = BAND.x - x;
        const band = new Uint8Array(BAND.width * BAND.height);
        for (let r = 0; r < BAND.height; r++)
          band.set(
            png.data.subarray(
              r * png.width + left,
              r * png.width + left + BAND.width,
            ),
            r * BAND.width,
          );
        files[name] = path.join(cut, `${name}.png`);
        writePng(band, BAND.width, BAND.height, files[name]!);
      }
      const read = await readOcr(
        { bin, record: {} },
        Object.values(files),
        60_000,
      );
      expect("error" in read).toBe(false);
      if ("error" in read) return;
      for (const [name, want] of Object.entries(crops)) {
        const got = read.texts.get(files[name]!)!;
        expect(got.revision).toBe(3);
        const text = got.text ?? "(not read)";
        if (want === null) expect(text).toBe("");
        else
          expect({
            name,
            text,
            holds: holds(text, want),
          }).toEqual({ name, text, holds: true });
        expect({ name, glyph: /^[xX×*•]/.test(text.trim()) }).toEqual({
          name,
          glyph: false,
        });
      }
    },
    120_000,
  );

  test.skipIf(!MAC)(
    "the review's Low 8: an unreadable frame reads as not read, alone; every frame unreadable fails the read",
    async () => {
      if (!existsSync(bin)) build();
      const good = path.join(dir, "good.png");
      writePng(new Uint8Array(100 * 20), 100, 20, good);
      const bad = path.join(dir, "bad.png");
      writeFileSync(bad, "not a png");
      const mixed = spawnSync(bin, [good, bad], { encoding: "utf8" });
      expect(mixed.status).toBe(0);
      expect(mixed.stdout.split("\n").filter(Boolean)).toEqual([
        `${good}\t3\t`,
        `${bad}\t-\t`,
      ]);
      expect(mixed.stderr).toContain(`${bad}: unreadable`);
      const all = spawnSync(bin, [bad, bad], { encoding: "utf8" });
      expect(all.status).toBe(2);
      const read = await readOcr({ bin, record: {} }, [good, bad], 60_000);
      expect("texts" in read && Object.fromEntries(read.texts)).toEqual({
        [good]: { revision: 3, text: "" },
        [bad]: { revision: null, text: null },
      });
      expect(await readOcr({ bin, record: {} }, [bad], 60_000)).toEqual({
        error: `the helper exited 2: ${bad}: unreadable`,
      });
    },
    120_000,
  );
});

describe("022bf: the helper's output, read", () => {
  test("a frame the helper could not read is text null, not read; the others keep their text", async () => {
    const bin = path.join(dir, "fake-ocr.sh");
    writeFileSync(
      bin,
      `#!/bin/sh\nprintf '%s\\t3\\tPage 12\\037of 12\\n' "$1"\nprintf '%s\\t-\\t\\n' "$2"\n`,
    );
    chmodSync(bin, 0o755);
    const read = await readOcr({ bin, record: {} }, ["a.png", "b.png"], 5_000);
    expect("texts" in read && Object.fromEntries(read.texts)).toEqual({
      "a.png": { revision: 3, text: "Page 12 of 12" },
      "b.png": { revision: null, text: null },
    });
  });
});

describe("022bf 1.4: matching", () => {
  test("misreads that match: problern, Contral, tentry and centry", () => {
    expect(
      holds("X There is a problern, and 1 more item", "There is a problem"),
    ).toBe(true);
    expect(wordsMatch("Contral", "Control")).toBe(true);
    expect(holds("press Contral-Option-Space.", "Control-Option-Space")).toBe(
      true,
    );
    expect(holds("text tentry area", "text entry area")).toBe(true);
    expect(holds("text centry area", "text entry area")).toBe(true);
  });

  test("lines join with a space, or with nothing after a line ending in a hyphen", () => {
    expect(
      joinLines(["Press Control-Option-", "Command-Slash to bring up"]),
    ).toBe("Press Control-Option-Command-Slash to bring up");
    expect(joinLines(["You are currently on a text area. To", "Show"])).toBe(
      "You are currently on a text area. To Show",
    );
    expect(
      holds(
        joinLines(["Press Control-Option-", "Command-Slash to bring up"]),
        "Control-Option-Command-Slash",
      ),
    ).toBe(true);
  });

  test('a lone leading "x", "×", "*" or "•" is dropped; a word that starts with x is kept', () => {
    for (const g of ["X", "x", "×", "*", "•"])
      expect(cleanCaption(`${g} Stopped`)).toBe("stopped");
    expect(cleanCaption("Xylophone, button")).toBe("xylophone button");
    expect(cleanCaption("x")).toBe("");
    expect(holds("X Stopped", "Stopped")).toBe(true);
    expect(holds("× Route", "x Route")).toBe(false);
  });

  test("no match: other numbers, other short words, a four-letter word, two edits", () => {
    expect(holds("Page 11", "Page 12")).toBe(false);
    expect(holds("Record B", "Record A")).toBe(false);
    expect(holds("Sane", "Save")).toBe(false);
    expect(wordsMatch("pxoblxm", "problem")).toBe(false);
    expect(wordsMatch("prob1em", "problem")).toBe(false);
  });

  test("no match: each different-word pair the review found, but whole/whose", () => {
    const pairs: [string, string][] = [
      ["messages", "message"],
      ["projects", "project"],
      ["deleted", "delete"],
      ["created", "create"],
      ["results", "result"],
      ["buttons", "button"],
      ["closes", "closed"],
      ["Loading project", "Loading projects"],
      ["Filter", "Filters"],
    ];
    for (const [caption, text] of pairs)
      expect({ caption, text, holds: holds(caption, text) }).toEqual({
        caption,
        text,
        holds: false,
      });
    // The one the last-letter rule leaves; neither word is judged today.
    expect(wordsMatch("whose", "whole")).toBe(true);
  });

  test("without: a loose run of its words is taken out", () => {
    expect(holds("Page 12 of I2", "Page 12", ["Page 12 of 12"])).toBe(false);
    expect(holds("Page 12 of 12", "Page 12", ["Page 12 of 12"])).toBe(false);
    expect(
      holds("Page 12, current page, button", "Page 12", ["Page 12 of 12"]),
    ).toBe(true);
    expect(holds("Page 12 of I2", "Page 12")).toBe(true);
  });

  test("a list of spoken forms is held when any form is", () => {
    expect(
      holds("ada at example dot com", [
        "ada@example.com",
        "ada at example dot com",
      ]),
    ).toBe(true);
    expect(holds("nothing here", ["one", "two"])).toBe(false);
  });

  describe("the guard", () => {
    const judged = JSON.parse(
      readFileSync(path.join(FIXTURES, "judged.json"), "utf8"),
    ) as { texts: Spoken[] };
    const forms = (t: Spoken) => (typeof t === "string" ? [t] : [...t]);
    const key = (t: Spoken) => JSON.stringify(t);
    const tsv = readFileSync(
      "context/specifications/022bf-voiceovers-captions-read-from-its-clips/captions.tsv",
      "utf8",
    )
      .split("\n")
      .filter(Boolean)
      .map((l) => joinLines(l.split("\t")[4]!.split(" / ")));
    const listed = JSON.parse(
      readFileSync(path.join(FIXTURES, "tolerance.json"), "utf8"),
    ) as { holdings: { caption: string; text: Spoken; read: string }[] };

    test("the judged texts come from a dry run, constants and run-time values both", () => {
      const all = judged.texts.flatMap(forms);
      expect(all.length).toBeGreaterThan(40);
      // A constant (pagination P1) and a run-time value (S8's page title).
      expect(all).toContain("Page 6 of 12");
      expect(all).toContain("Route");
    });

    test("the review's Low 5: judged.json is fresh: every text the speech files pass to L1, F1, O1 or B1 is in it", () => {
      const all = new Set(judged.texts.flatMap(forms));
      const missing: string[] = [];
      let seen = 0;
      for (const f of readdirSync("tests/sr").filter((f) =>
        f.endsWith(".sr.ts"),
      ))
        for (const t of presenceTexts(readFileSync(`tests/sr/${f}`, "utf8"))) {
          seen++;
          if (!all.has(t)) missing.push(`${f}: ${JSON.stringify(t)}`);
        }
      // The scanner reads the suite's literals and constants: P2's "Page 12",
      // not "Page 12 of 12" inside sr.without(), which is no judged text.
      expect(seen).toBeGreaterThan(40);
      expect(missing).toEqual([]);
    });

    test("the freshness scanner reads literals, constants and lists, at the call's top level only (fixture)", () => {
      const src = `
        const NAME = "Edit profile";
        const message = 'Page 6 of 12';
        // F1(after, "a comment");
        await sr.judge(F1(sr.without(after, "Page 12 of 12"), "Page 12"));
        await sr.judge(O1(after, NAME), L1(after, message), L2(before, after, "not presence"));
        await sr.judge(B1(after, title, "Success: Project created"));
        await sr.judge(L1(after, ["F8", "F 8"]), F1(after, link.field));
      `;
      expect(presenceTexts(src).sort()).toEqual(
        [
          "Page 12",
          "Edit profile",
          "Page 6 of 12",
          "Success: Project created",
          "F8",
          "F 8",
        ].sort(),
      );
    });

    test("among the judged texts, the tolerance makes no text hold another it does not hold exactly", () => {
      const made: string[] = [];
      for (const a of judged.texts.flatMap(forms))
        for (const b of judged.texts)
          if (holds(a, b) !== holds(a, b, [], { exact: true }))
            made.push(
              `${JSON.stringify(a)} holds ${key(b)} only by the tolerance`,
            );
      expect(made).toEqual([]);
    });

    test("over captions.tsv's 810 captions, every holding the tolerance alone makes is listed, read by eye", () => {
      expect(tsv).toHaveLength(810);
      const found: string[] = [];
      for (const c of tsv)
        for (const t of judged.texts)
          if (holds(c, t) && !holds(c, t, [], { exact: true }))
            found.push(`${c}\t${key(t)}`);
      const fixture = listed.holdings.map(
        (h) => `${h.caption}\t${key(h.text)}`,
      );
      expect([...new Set(found)].sort()).toEqual([...new Set(fixture)].sort());
      for (const h of listed.holdings)
        expect(h.read).toStartWith("a misread of");
    });

    test("no listed caption holds a different judged text exactly, in the words the tolerance matched", () => {
      // The builder's reading (Landing notes): the words that hold the text
      // only by the tolerance are not, exactly, another judged text. A long
      // caption may hold other judged texts elsewhere, exactly, as the
      // error summary's does its messages; that is no misread.
      const same = (a: Spoken, b: Spoken) =>
        forms(a).some((x) =>
          forms(b).some((y) => normalise(x) === normalise(y)),
        );
      expect(listed.holdings.length).toBeGreaterThan(0);
      for (const h of listed.holdings) {
        const runs = heldRuns(h.caption, h.text);
        expect(runs.length).toBeGreaterThan(0);
        for (const run of runs)
          for (const t of judged.texts)
            if (!same(t, h.text))
              expect({
                run,
                text: t,
                exact: holds(run, t, [], { exact: true }),
              }).toEqual({ run, text: t, exact: false });
      }
    });
  });
});

/**
 * The change review's Medium 1: decision 8's conditions, one case each,
 * criterion 2.3's shapes brought into landing 1. Each case differs from a
 * case that resolves by one thing, and names the condition it fails, so
 * removing any one check, even one another check backs up, fails a test.
 */
describe("022bf decision 8: when a caption resolves a fault, condition by condition", () => {
  const cap = (
    atMs: number,
    text: string | null,
    more: Partial<CaptionRecord> = {},
  ): CaptionRecord => ({
    atMs,
    holdMs: 100,
    text,
    ink: text !== "",
    sameAs: null,
    frame: `captions/after-${atMs}.png`,
    ...more,
  });
  const MAIN = "You are currently on a main, inside of web content.";
  /** P2 VO chr r0's window: F1 "Page 12", focus on Next page in "Invoice pages". */
  const p2 = (more: Partial<CaptionWindow> = {}): CaptionWindow => ({
    name: "after",
    startMs: 20_000,
    endMs: 26_000,
    focusNames: ["Next page", "Invoice pages"],
    leadIn: [],
    opening: cap(-200, MAIN),
    captions: [
      cap(670, "Page 12, current page, button, list 6 items"),
      cap(4130, "Page 12 of 12"),
    ],
    ...more,
  });
  const F1f: JudgedFault = {
    rule: "F1",
    text: "Page 12",
    window: "after",
    without: ["Page 12 of 12"],
    dom: [{ fact: "focus on Page 12", holds: true }],
  };
  /** S8 VO wk r0's window: B1, "Route" before the toast. */
  const s8 = (more: Partial<CaptionWindow> = {}): CaptionWindow => ({
    name: "after",
    startMs: 20_000,
    endMs: 26_000,
    focusNames: ["Create project"],
    leadIn: [],
    opening: cap(-200, MAIN),
    captions: [cap(600, "Route"), cap(1030, "Success: Project created.")],
    ...more,
  });
  const B1f: JudgedFault = {
    rule: "B1",
    text: "Route",
    then: "Success: Project created",
    window: "after",
    dom: [],
  };
  /** An earlier window of the same attempt. */
  const before = (captions: CaptionRecord[]): CaptionWindow => ({
    name: "before",
    startMs: 12_000,
    endMs: 14_000,
    focusNames: ["Next page", "Invoice pages"],
    leadIn: [],
    opening: cap(-200, MAIN),
    captions,
  });
  const judge = (
    w: CaptionWindow,
    f: JudgedFault,
    o: { windows?: CaptionWindow[]; phrases?: Record<string, string[]> } = {},
  ): Resolution =>
    resolves(w, f, { windows: o.windows ?? [w], phrases: o.phrases ?? {} });
  const why = (r: Resolution) =>
    "why" in r ? r.why : `resolves at ${r.caption.atMs}`;

  test("the controls resolve: P2's F1 at 0.67 s, S8's B1 at 0.60 s", () => {
    expect(why(judge(p2(), F1f))).toBe("resolves at 670");
    expect(why(judge(s8(), B1f))).toBe("resolves at 600");
  });

  test("3: the opening caption holds the text, though a later caption holds it too", () => {
    const w = p2({ opening: cap(-200, "Page 12, current page, button") });
    expect(why(judge(w, F1f))).toBe('the opening caption holds "Page 12"');
  });

  test("3: no opening caption", () => {
    expect(why(judge(p2({ opening: null }), F1f))).toBe("no opening caption");
  });

  test("3: an unread opening caption (ink, no text), or one never read", () => {
    expect(why(judge(p2({ opening: cap(-200, "", { ink: true }) }), F1f))).toBe(
      "the opening caption is unread",
    );
    expect(why(judge(p2({ opening: cap(-200, null) }), F1f))).toBe(
      "the opening caption is unread",
    );
  });

  test("6: the focus names were not read", () => {
    expect(why(judge(p2({ focusNames: null }), F1f))).toBe(
      "the focus names were not read",
    );
  });

  test('6, T3\'s shape: F1 "Filters", the list around the focused remove button, captioned in the window', () => {
    const w = p2({
      focusNames: ["Remove Writing", "Filters"],
      captions: [cap(400, "Filters, list 3 items")],
    });
    const f = { ...F1f, text: "Filters", without: [] };
    expect(why(judge(w, f))).toBe('a focus name holds "Filters"');
  });

  test("6, S9's shape: B1's first, \"Delete project\", the button focused as the window opens, captioned at 0.3 s", () => {
    const w = s8({
      focusNames: ["Delete project", "Delete pluto-sandbox?"],
      captions: [
        cap(300, "Delete project, button"),
        cap(1030, "Success: Project deleted."),
      ],
    });
    const f = {
      ...B1f,
      text: "Delete project",
      then: "Success: Project deleted",
    };
    expect(why(judge(w, f))).toBe('first: a focus name holds "Delete project"');
  });

  test("7: F1 with no DOM fact recorded", () => {
    expect(why(judge(p2(), { ...F1f, dom: [] }))).toBe(
      "no DOM fact was recorded",
    );
    expect(why(judge(p2(), { ...F1f, dom: undefined }))).toBe(
      "no DOM fact was recorded",
    );
  });

  test("7: F1 with a DOM fact that fails: the composer's Send message, focus left on the button", () => {
    const w = p2({
      focusNames: ["Stop response"],
      opening: cap(-300, "Estimate pi"),
      captions: [
        cap(330, "Send message, button"),
        cap(500, "Message Enter to send. Shift Enter for a new line."),
      ],
    });
    const f: JudgedFault = {
      rule: "F1",
      text: "Message",
      window: "after",
      dom: [
        { fact: "the composer is streaming", holds: true },
        { fact: "focus on the textbox", holds: false },
      ],
    };
    expect(why(judge(w, f))).toBe(
      "a DOM fact does not hold: focus on the textbox",
    );
    // The same with the fact holding resolves: the condition alone decides.
    // 022bn: on the field's own caption, which begins with its name.
    f.dom![1]!.holds = true;
    expect(why(judge(w, f))).toBe("resolves at 500");
  });

  test("4: the misread opening; a later caption of the same pixels, read well", () => {
    const w = p2({
      opening: cap(-200, "Paqe I2, current paqe, button"),
      captions: [
        cap(670, "Page 12, current page, button", {
          sameAs: { window: "after", atMs: -200 },
        }),
      ],
    });
    expect(holds("Paqe I2, current paqe, button", "Page 12")).toBe(false);
    expect(why(judge(w, F1f))).toBe(
      'no new caption in the window holds "Page 12"',
    );
  });

  test("5, the carry-over: an earlier window's caption holds the text", () => {
    const b = before([cap(300, "Page 12, current page, button")]);
    const w = p2();
    expect(why(judge(w, F1f, { windows: [b, w] }))).toBe(
      'an earlier caption holds "Page 12"',
    );
  });

  test("5: an earlier caption is unread, so what it said is unknown", () => {
    const b = before([cap(300, "", { ink: true })]);
    const w = p2();
    expect(why(judge(w, F1f, { windows: [b, w] }))).toBe(
      "an earlier caption is unread (at 300 ms)",
    );
  });

  test("5, the carry-over: an earlier window's log phrase holds the text", () => {
    const b = before([cap(300, "Next page, button")]);
    const w = p2();
    expect(
      why(
        judge(w, F1f, {
          windows: [b, w],
          phrases: { before: ["Page 12, button, current page"], after: [] },
        }),
      ),
    ).toBe('an earlier window\'s log holds "Page 12"');
  });

  test("1: a caption after the window's end, or before its start, resolves nothing", () => {
    const late = p2({ captions: [cap(6100, "Page 12, current page")] });
    expect(why(judge(late, F1f))).toBe(
      'no new caption in the window holds "Page 12"',
    );
    const early = p2({ captions: [cap(-100, "Page 12, current page")] });
    expect(why(judge(early, F1f))).toBe('an earlier caption holds "Page 12"');
  });

  test("B1: then only in the opening caption, with first captioned in the window", () => {
    const w = s8({
      opening: cap(-200, "Success: Project created."),
      captions: [cap(600, "Route")],
    });
    expect(why(judge(w, B1f))).toBe(
      'then: the opening caption holds "Success: Project created"',
    );
  });

  test("B1: then not captioned in the window", () => {
    expect(why(judge(s8({ captions: [cap(600, "Route")] }), B1f))).toBe(
      'then: no new caption in the window holds "Success: Project created"',
    );
  });

  test("B1: then captioned before first", () => {
    const w = s8({
      captions: [cap(400, "Success: Project created."), cap(900, "Route")],
    });
    expect(why(judge(w, B1f))).toBe("first is not captioned before then");
  });

  test("B1: one caption holds both, then's words first", () => {
    const w = s8({ captions: [cap(600, "Success: Project created. Route")] });
    expect(why(judge(w, B1f))).toBe(
      "first does not come before then in its caption",
    );
    const ok = s8({ captions: [cap(600, "Route. Success: Project created.")] });
    expect(why(judge(ok, B1f))).toBe("resolves at 600");
  });

  test("B1: then on pixels seen before, captioned before first, though new pixels show it after", () => {
    // The toast misread in an earlier window, then read well on the same
    // pixels before "Route": not new speech, yet said before first.
    const b = before([cap(500, "5ucce55: Pr0ject created.")]);
    const w = s8({
      captions: [
        cap(200, "Success: Project created.", {
          sameAs: { window: "before", atMs: 500 },
        }),
        cap(600, "Route"),
        cap(1030, "Success: Project created!"),
      ],
    });
    expect(why(judge(w, B1f, { windows: [b, w] }))).toBe(
      "then is captioned before first",
    );
  });

  test("B1, the review's Low 2: an unread caption before first may have said then", () => {
    const w = s8({
      captions: [
        cap(300, "", { ink: true }),
        cap(600, "Route"),
        cap(1030, "Success: Project created."),
      ],
    });
    expect(why(judge(w, B1f))).toBe(
      "then may be captioned before first (unread at 300 ms)",
    );
  });
});

/**
 * 022bf criterion 2.3, as amended 2026-12-06 (`022bn`): condition 2's
 * begin rule. For F1 alone, after `without` and a leading run of lead
 * words, the text begins the caption; every caption of the window is
 * tried. Conditions 3, 5 and 6, and O1, L1 and B1, are untouched.
 */
describe("022bf 2.3, amended (022bn): for F1, the text begins the caption", () => {
  const cap = (
    atMs: number,
    text: string | null,
    more: Partial<CaptionRecord> = {},
  ): CaptionRecord => ({
    atMs,
    holdMs: 100,
    text,
    ink: text !== "",
    sameAs: null,
    frame: `captions/after-${atMs}.png`,
    ...more,
  });
  /** The composer after Stop: focus on the button, "Estimate pi" showing. */
  const composer = (more: Partial<CaptionWindow> = {}): CaptionWindow => ({
    name: "after",
    startMs: 20_000,
    endMs: 27_000,
    focusNames: ["Stop response"],
    leadIn: [],
    opening: cap(-300, "X Estimate pi"),
    captions: [],
    ...more,
  });
  const message: JudgedFault = {
    rule: "F1",
    text: "Message",
    window: "after",
    dom: [{ fact: "focus on the composer's textbox", holds: true }],
  };
  const FIELD =
    "X Message Enter to send. Shift Enter for a new line., text entry area";
  const judge = (w: CaptionWindow, f: JudgedFault): Resolution =>
    resolves(w, f, { windows: [w], phrases: {} });
  const why = (r: Resolution) =>
    "why" in r ? r.why : `resolves at ${r.caption.atMs}`;
  const further = (text: string, atMs: number) =>
    `no new caption in the window begins with "${text}" (F1's begin rule, 022bn): one holds it further in, at ${atMs} ms`;

  test('the composer\'s renamed button: F1 "Message" held only further in, by "Send message, button" (VO chr a1\'s shape)', () => {
    const w = composer({ captions: [cap(267, "X Send message, button")] });
    expect(why(judge(w, message))).toBe(further("Message", 267));
  });

  test("the same, then the field: it resolves at 0.50 s, on the field's own caption (VO wk a2's shape)", () => {
    const w = composer({
      captions: [cap(330, "X Send message, button"), cap(500, FIELD)],
    });
    expect(why(judge(w, message))).toBe("resolves at 500");
  });

  test('a status that begins with the text: P2\'s F1 "Page 12", without "Page 12 of 12", on "Page 12 of 12" alone', () => {
    const w: CaptionWindow = {
      name: "after",
      startMs: 20_000,
      endMs: 26_000,
      focusNames: ["Next page", "Invoice pages"],
      leadIn: [],
      opening: cap(
        -200,
        "* You are currently on a main, inside of web content.",
      ),
      captions: [cap(4130, "X Page 12 of 12")],
    };
    const f: JudgedFault = {
      rule: "F1",
      text: "Page 12",
      window: "after",
      without: ["Page 12 of 12"],
      dom: [{ fact: "focus on Page 12", holds: true }],
    };
    expect(why(judge(w, f))).toBe(
      'no new caption in the window holds "Page 12"',
    );
  });

  test('a lead word: F1 "Error summary" on "main Error summary There is a problem group"', () => {
    const w = composer({
      focusNames: ["Save project"],
      opening: cap(-300, "X You are currently on a button."),
      captions: [cap(400, "X main Error summary There is a problem group")],
    });
    const f: JudgedFault = {
      rule: "F1",
      text: "Error summary",
      window: "after",
      dom: [{ fact: "focus on the summary", holds: true }],
    };
    expect(why(judge(w, f))).toBe("resolves at 400");
    // A run of lead words, each whole: T3's "main, list".
    const listed = composer({
      focusNames: ["Remove Writing"],
      opening: cap(-300, "X You are currently on a button."),
      captions: [cap(400, "X main, list Filters 1 item")],
    });
    expect(why(judge(listed, { ...f, text: "Filters" }))).toBe(
      "resolves at 400",
    );
    // A word that only starts like a lead word is no lead word.
    const linked = composer({
      focusNames: ["Skip"],
      opening: cap(-300, "X You are currently on a link."),
      captions: [cap(400, "X linked Projects heading")],
    });
    expect(why(judge(linked, { ...f, text: "Projects" }))).toBe(
      further("Projects", 400),
    );
  });

  test('the block keeps reaching in: F1 "Message", the opening caption "Send message, button" (condition 3)', () => {
    const w = composer({
      opening: cap(-300, "X Send message, button"),
      captions: [cap(500, FIELD)],
    });
    expect(why(judge(w, message))).toBe('the opening caption holds "Message"');
  });

  test('O1 is not touched: O1 "Delete pluto-sandbox?" on "Cancel, button, Delete pluto-sandbox? …, web alert dialog"', () => {
    const w = composer({
      focusNames: ["Delete project"],
      opening: cap(-300, "X You are currently on a button."),
      captions: [
        cap(
          600,
          "X Cancel, button, Delete pluto-sandbox? Its 412 runs and their logs are deleted., web alert dialog",
        ),
      ],
    });
    const f: JudgedFault = {
      rule: "O1",
      text: "Delete pluto-sandbox?",
      window: "after",
      dom: [{ fact: "focus on Cancel", holds: true }],
    };
    expect(why(judge(w, f))).toBe("resolves at 600");
  });

  describe("the lead words", () => {
    const judged = JSON.parse(
      readFileSync(path.join(FIXTURES, "judged.json"), "utf8"),
    ) as { texts: Spoken[] };
    const forms = (t: Spoken) => (typeof t === "string" ? [t] : [...t]);

    test("the closed list: main, list and link, each citing a caption that shows it before a name", () => {
      expect(LEADS.map((l) => l.word)).toEqual(["main", "list", "link"]);
      const words = new Set(LEADS.map((l) => l.word));
      for (const l of LEADS) {
        expect(l.at.length).toBeGreaterThan(0);
        // The cited caption opens with a run of lead words holding this one.
        const said = cleanCaption(l.seen).split(" ");
        const run = said.slice(
          0,
          Math.max(
            said.findIndex((w) => !words.has(w)),
            0,
          ),
        );
        expect({ word: l.word, run }).toEqual({
          word: l.word,
          run: expect.arrayContaining([l.word]),
        });
      }
    });

    test("no entry's words begin a text in judged.json", () => {
      const begun: string[] = [];
      for (const l of LEADS)
        for (const t of judged.texts.flatMap(forms)) {
          const words = normalise(t).split(" ");
          if (l.word.split(" ").every((w, i) => words[i] === w))
            begun.push(`${l.word} begins ${JSON.stringify(t)}`);
        }
      expect(begun).toEqual([]);
    });
  });
});

type ReplayCase = {
  name: string;
  marked: boolean;
  captions: { windows: CaptionWindow[]; notRead: string | null };
  phrases: Record<string, string[]>;
  faults: JudgedFault[];
  mark: { rule: string; atMs: number } | null;
};

/**
 * 022bf criterion 2.2: the eight replay cases of decision 11, item 6,
 * decided as landing 2 decides a held fault, by `decide()`: under all of
 * decision 8's conditions, the begin rule included. The composer's focus
 * names, `["Stop response"]`, are as the built page gives them: its
 * groups are unnamed (`field.svelte:88`, `input-group.svelte:20`); the
 * Landing notes record the read.
 */
describe("022bf 2.2: the replay, decided as landing 2 decides", () => {
  const replay = (
    JSON.parse(readFileSync(path.join(FIXTURES, "replay.json"), "utf8")) as {
      cases: ReplayCase[];
    }
  ).cases;
  const decided = (c: ReplayCase) =>
    c.faults.map((f) => decide(f, c.captions, c.phrases));
  const shown = (w: CaptionWindow, atMs: number) => {
    const c = w.captions.find((x) => x.atMs === atMs)!;
    return { atMs, text: c.text!, frame: c.frame };
  };

  test("the four resolve, each with its caption, its frame and the opening caption's", () => {
    const want: Record<string, [number, number?]> = {
      "P2 VO chr r0": [670],
      "composer VO wk r0": [430],
      "P3 VO wk r0": [300],
      "S8 VO wk r0": [600, 1030],
    };
    const marked = replay.filter((c) => c.marked);
    expect(marked.map((c) => c.name).sort()).toEqual(Object.keys(want).sort());
    for (const c of marked) {
      const w = c.captions.windows[0]!;
      const [at, then] = want[c.name]!;
      expect({ name: c.name, r: decided(c) }).toEqual({
        name: c.name,
        r: [
          {
            resolved: {
              by: "captions",
              caption: shown(w, at),
              opening: {
                text: w.opening!.text!,
                frame: "captions/after-opening.png",
              },
              ...(then === undefined ? {} : { then: shown(w, then) }),
            },
          },
        ],
      });
      expect(shown(w, at).frame).toMatch(/^captions\/after-\d{5}\.png$/);
    }
    // The composer's caption begins with its name (022bn), and its focus
    // names are the built page's.
    const composer = replay.find((c) => c.name === "composer VO wk r0")!;
    expect(composer.captions.windows[0]!.focusNames).toEqual(["Stop response"]);
  });

  test("the four stay, each with its reason", () => {
    const want: Record<string, string> = {
      "the skip link VO chr r0":
        'no new caption in the window holds "Projects"',
      "S3 VO wk r0": 'no new caption in the window holds "Search projects"',
      "S8 VO chr r0": "X0 is not a presence rule",
      "the spinner VO chr r0":
        'no new caption in the window holds "Loading runs"',
    };
    const stay = replay.filter((c) => !c.marked);
    expect(stay.map((c) => c.name).sort()).toEqual(Object.keys(want).sort());
    for (const c of stay)
      expect({ name: c.name, r: decided(c) }).toEqual({
        name: c.name,
        r: [{ unresolved: want[c.name]! }],
      });
  });

  test("a fault is decided only in its own window, read: no window, no record, a window not read, a name used twice", () => {
    const p2 = replay.find((c) => c.name === "P2 VO chr r0")!;
    const f = p2.faults[0]!;
    expect(
      decide({ ...f, window: undefined }, p2.captions, p2.phrases),
    ).toEqual({
      unresolved: "the window is derived: no caption can resolve it",
    });
    expect(decide(f, null, p2.phrases)).toEqual({
      unresolved: "no captions.json",
    });
    expect(
      decide(
        f,
        { windows: [], notRead: "the shard's deadline (34 minutes)" },
        p2.phrases,
      ),
    ).toEqual({
      unresolved: "its window was not read: the shard's deadline (34 minutes)",
    });
    const w = p2.captions.windows[0]!;
    expect(
      decide(
        f,
        { windows: [w, { ...w, startMs: w.endMs + 100 }], notRead: null },
        p2.phrases,
      ),
    ).toEqual({ unresolved: 'its window\'s name, "after", names two windows' });
  });
});
