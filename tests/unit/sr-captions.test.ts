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
 */
import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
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
  heldRuns,
  holds,
  joinLines,
  wordsMatch,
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
        if (want === null) expect(got.text).toBe("");
        else
          expect({
            name,
            text: got.text,
            holds: holds(got.text, want),
          }).toEqual({ name, text: got.text, holds: true });
        expect({ name, glyph: /^[xX×*•]/.test(got.text.trim()) }).toEqual({
          name,
          glyph: false,
        });
      }
    },
    120_000,
  );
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
