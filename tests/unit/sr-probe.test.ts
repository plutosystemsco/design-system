/**
 * 022ag: the screen-reader probe job. The probe set resolves every page
 * and mode, the routes serve each file, and a normal run selects no probe.
 *
 * The config is loaded in a child Bun process, as `matrix.test.ts` loads
 * it, so `CI`, `SR_READER` and `SR_PROBE` are read at import time as in a
 * real run.
 */
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  PROBES,
  probeLine,
  probeRecord,
  probeResponse,
  probeSet,
  probeUrl,
  reportedChain,
  serveProbe,
  type ProbeCase,
} from "../sr/probe.ts";
// 022by: read through the module, so a name not yet exported fails its own
// test, not the file's load.
import * as probeModule from "../sr/probe.ts";

const SET = "019f";
const FOLDER =
  "context/research/2026-12-04-an-error-summary-every-reader-reads-once";
const PAGES = [
  "a-list",
  "b-box",
  "c-list-described",
  "d-list-described-labelled-links",
  "e-list-text-only",
  "g-list-named-root",
  "h-combined",
];
const MODES = ["", "?message", "?nofocus"];
const key = (c: ProbeCase) => `${c.check} ${c.page}${c.mode}`;

describe("022ag: the 019f probe set resolves every page and mode", () => {
  const set = PROBES[SET]!;

  test("its folder is the memo's, and holds each of its seven pages", () => {
    expect(set.folder).toBe(FOLDER);
    expect(set.pages).toEqual(PAGES);
    for (const p of set.pages)
      expect(existsSync(path.join(FOLDER, `${p}.html`)), p).toBe(true);
  });

  test("its cases are the memo's §8.3: K1 14, K2 8, K3 3, K4 2", () => {
    const want = [
      ...PAGES.flatMap((p) => [`K1 ${p}`, `K1 ${p}?message`]),
      ...[
        "a-list",
        "c-list-described",
        "d-list-described-labelled-links",
        "h-combined",
      ].flatMap((p) => [`K2 ${p}`, `K2 ${p}?message`]),
      "K3 a-list",
      "K3 d-list-described-labelled-links",
      "K3 h-combined",
      "K4 a-list?nofocus",
      "K4 c-list-described?nofocus",
    ];
    expect(set.cases.map(key)).toEqual(want);
  });

  test("every case names a page of the set and a known mode; no case is listed twice", () => {
    for (const c of set.cases) {
      expect(set.pages).toContain(c.page);
      expect(MODES).toContain(c.mode);
    }
    expect(new Set(set.cases.map(key)).size).toBe(set.cases.length);
  });

  test("a case's URL is under /probe/019f/", () => {
    expect(
      probeUrl(SET, {
        check: "K1",
        page: "c-list-described",
        mode: "?message",
      }),
    ).toBe("/probe/019f/c-list-described.html?message");
    expect(probeUrl(SET, { check: "K1", page: "a-list", mode: "" })).toBe(
      "/probe/019f/a-list.html",
    );
  });
});

describe("022ag: the routes serve each file", () => {
  const base = "http://127.0.0.1:4173";

  test("every page, in every mode, is served whole as HTML", () => {
    for (const p of PAGES)
      for (const m of MODES) {
        const r = probeResponse(SET, `${base}/probe/019f/${p}.html${m}`);
        expect(r.status, `${p}${m}`).toBe(200);
        expect(r.contentType).toBe("text/html; charset=utf-8");
        expect(r.body).toBe(
          readFileSync(path.join(FOLDER, `${p}.html`), "utf8"),
        );
      }
  });

  test("any other name, a traversal or another path is 404", () => {
    for (const url of [
      `${base}/probe/019f/f-missing.html`,
      `${base}/probe/019f/a-list`,
      `${base}/probe/019f/../../../package.json`,
      `${base}/probe/019f/%2e%2e%2fpackage.json`,
      `${base}/probe/019f/sub/a-list.html`,
      `${base}/probe/019x/a-list.html`,
      `${base}/example/error-summary/keyboard/`,
    ])
      expect(probeResponse(SET, url).status, url).toBe(404);
  });

  test("serveProbe routes only /probe/019f/, and fulfils from the folder", async () => {
    const routes: {
      match: (u: URL) => boolean;
      handler: (r: unknown) => unknown;
    }[] = [];
    const page = {
      route: async (match: unknown, handler: unknown) => {
        routes.push({ match: match as never, handler: handler as never });
      },
    };
    await serveProbe(page as never, SET);
    expect(routes).toHaveLength(1);
    const { match, handler } = routes[0]!;
    expect(match(new URL(`${base}/probe/019f/a-list.html?nofocus`))).toBe(true);
    expect(match(new URL(`${base}/example/error-summary/keyboard/`))).toBe(
      false,
    );
    expect(match(new URL(`${base}/`))).toBe(false);
    let fulfilled: { status?: number; body?: string } | undefined;
    await handler({
      request: () => ({ url: () => `${base}/probe/019f/b-box.html?message` }),
      fulfill: async (r: { status: number; body: string }) => {
        fulfilled = r;
      },
    });
    expect(fulfilled?.status).toBe(200);
    expect(fulfilled?.body).toBe(
      readFileSync(path.join(FOLDER, "b-box.html"), "utf8"),
    );
  });
});

describe("022aw: a probe whose reader never started still prints its record", () => {
  const c: ProbeCase = { check: "K1", page: "b-box", mode: "" };
  /** As Playwright reports the probe run's lost case (READ, the job log). */
  const NEVER_STARTED = {
    message: "Error: VoiceOver cannot be started",
    cause: {
      message: "Error: VoiceOver cannot be started",
      cause: { message: "SystemError: spawnSync /usr/bin/osascript ETIMEDOUT" },
    },
  };
  const info = (status: string, error?: object) => ({
    project: { name: "webkit" },
    repeatEachIndex: 0,
    retry: 0,
    status,
    error,
  });

  test("with no run (the test body never ran), the case, the status and the cause, and empty windows", () => {
    const record = probeRecord(
      SET,
      "voiceover",
      c,
      info("failed", NEVER_STARTED),
    );
    expect(record).toEqual({
      set: SET,
      reader: "voiceover",
      browser: "webkit",
      check: "K1",
      page: "b-box",
      mode: "",
      repeat: 0,
      retry: 0,
      status: "failed",
      windows: {},
      advisory: {},
      dom: [],
      faults: [],
      error:
        "Error: VoiceOver cannot be started ← Error: VoiceOver cannot be started ← SystemError: spawnSync /usr/bin/osascript ETIMEDOUT",
    });
    expect(probeLine(SET, record)).toStartWith('[probe 019f] {"set":"019f"');
  });

  test("with a run, its windows, advisory faults, DOM facts and faults, as before; no error on a pass", () => {
    const record = probeRecord(SET, "nvda", c, info("passed"), {
      advisory: { after: [] },
      windows: { after: ["There is a problem"] },
      dom: [{ fact: "focus on #summary", holds: true }],
      faults: [],
    });
    expect(record).toEqual({
      set: SET,
      reader: "nvda",
      browser: "webkit",
      check: "K1",
      page: "b-box",
      mode: "",
      repeat: 0,
      retry: 0,
      status: "passed",
      windows: { after: ["There is a problem"] },
      advisory: { after: [] },
      dom: [{ fact: "focus on #summary", holds: true }],
      faults: [],
      error: null,
    });
  });

  test("a reported error's chain: messages, or a thrown value, outermost first", () => {
    expect(reportedChain(undefined)).toBeNull();
    expect(reportedChain({ message: "Error: a" })).toBe("Error: a");
    expect(reportedChain({ value: "'thrown'" })).toBe("'thrown'");
    expect(
      reportedChain({ message: "Error: a", cause: { value: "'b'" } }),
    ).toBe("Error: a ← 'b'");
  });

  test("the probe file's afterEach asks for no fixture, so a fixture that fails to start cannot stop its record", () => {
    const source = readFileSync("tests/sr/probe-019f.probe.ts", "utf8");
    const hooks = [
      ...source.matchAll(/test\.afterEach\(\s*async\s*\(([^)]*)\)/g),
    ];
    expect(hooks).toHaveLength(1);
    expect(hooks[0]![1]!.replace(/\s+/g, "")).toBe("{},info");
  });
});

describe("022ag: which set a run serves", () => {
  test("unset, empty and none are a normal run", () => {
    expect(probeSet({})).toBeNull();
    expect(probeSet({ SR_PROBE: "" })).toBeNull();
    expect(probeSet({ SR_PROBE: "none" })).toBeNull();
  });
  test("019f is the set; an unknown set throws", () => {
    expect(probeSet({ SR_PROBE: "019f" })).toBe("019f");
    expect(() => probeSet({ SR_PROBE: "019g" })).toThrow(/019g/);
  });
});

type Loaded = {
  testMatch: string[];
  retries?: number;
  repeatEach?: number;
  webServer: boolean;
  workers?: number;
};

/** Load the speech config in a child process with `env`. */
function load(
  env: Record<string, string | undefined>,
): Loaded | { error: string } {
  const file = path.resolve("playwright.sr.config.ts");
  const script = `
    const c = (await import(${JSON.stringify(file)})).default;
    const arr = (x) => (x === undefined ? [] : Array.isArray(x) ? x : [x]).map(String);
    console.log(JSON.stringify({
      testMatch: arr(c.testMatch),
      retries: c.retries,
      repeatEach: c.repeatEach,
      webServer: !!c.webServer,
      workers: c.workers,
    }));
  `;
  const base = { ...process.env };
  for (const k of ["CI", "SR_READER", "SR_PROBE", "SR_DRY"]) delete base[k];
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete base[k];
    else base[k] = v;
  }
  const r = Bun.spawnSync(["bun", "-e", script], { env: base });
  if (r.exitCode !== 0) return { error: r.stderr.toString() };
  return JSON.parse(r.stdout.toString().trim().split("\n").pop()!);
}
const ok = (l: Loaded | { error: string }): Loaded => {
  if ("error" in l) throw new Error(l.error);
  return l;
};

describe("022ag: a normal run selects no probe", () => {
  const SUITE = ["/\\.sr\\.ts$/"];
  for (const probe of [undefined, "", "none"]) {
    test(`CI, SR_PROBE ${JSON.stringify(probe)}: the suite as before`, () => {
      const c = ok(load({ CI: "1", SR_READER: "voiceover", SR_PROBE: probe }));
      expect(c.testMatch).toEqual(SUITE);
      expect(c.retries).toBe(2);
      expect(c.repeatEach ?? 1).toBe(1);
      expect(c.webServer).toBe(true);
    });
    test(`locally, SR_PROBE ${JSON.stringify(probe)}: the suite as before`, () => {
      const c = ok(load({ SR_PROBE: probe }));
      expect(c.testMatch).toEqual(SUITE);
      expect(c.retries).toBe(0);
      expect(c.webServer).toBe(true);
    });
  }

  test("SR_PROBE=019f: only the probe file, no retries, three repeats, no server, one worker", () => {
    for (const env of [
      { CI: "1", SR_READER: "nvda", SR_PROBE: "019f" },
      { SR_PROBE: "019f" },
    ]) {
      const c = ok(load(env));
      expect(c.testMatch).toEqual(["/probe-019f\\.probe\\.ts$/"]);
      expect(c.retries).toBe(0);
      expect(c.repeatEach).toBe(3);
      expect(c.webServer).toBe(false);
      expect(c.workers).toBe(1);
    }
  });

  test("an unknown SR_PROBE throws at import", () => {
    expect(
      "error" in load({ CI: "1", SR_READER: "nvda", SR_PROBE: "019g" }),
    ).toBe(true);
  });

  /** `playwright test --list` of the speech config, one project. */
  const list = (env: Record<string, string>) => {
    const base = { ...process.env };
    for (const k of ["CI", "SR_READER", "SR_PROBE"]) delete base[k];
    const r = Bun.spawnSync(
      [
        "bun",
        "--bun",
        "playwright",
        "test",
        "-c",
        "playwright.sr.config.ts",
        "--list",
        "--project=chromium",
      ],
      { env: { ...base, SR_DRY: "1", ...env } },
    );
    const lines = r.stdout
      .toString()
      .split("\n")
      .filter((l) => l.includes("[chromium] ›"));
    return { code: r.exitCode, lines, err: r.stderr.toString() };
  };

  test("the normal listing holds no probe test; the probe listing holds the 81 probe runs and nothing else", () => {
    const normal = list({});
    expect(normal.code, normal.err).toBe(0);
    expect(normal.lines.length).toBeGreaterThan(0);
    expect(normal.lines.filter((l) => l.includes(".probe.ts"))).toEqual([]);
    const probe = list({ SR_PROBE: "019f" });
    expect(probe.code, probe.err).toBe(0);
    expect(probe.lines).toHaveLength(PROBES[SET]!.cases.length * 3);
    expect(probe.lines.every((l) => l.includes("probe-019f.probe.ts"))).toBe(
      true,
    );
  }, 60_000);
});

/**
 * 022ak: a probe set for run 9's rows. Its eight pages, 28 cases and three
 * repeats; the routes; the config; the listing and its shards.
 */
const AK = "022ak";
const AK_FOLDER = "context/research/2026-12-05-a-probe-set-for-run-9s-rows";
/** Each page, and the modes its cases open it in. */
const AK_PAGES: Record<string, string[]> = {
  "pagination-end-words": ["?a", "?b", "?j"],
  "tooltip-described": ["?before", "?atfocus", "?later"],
  "status-repeat": ["", "?w1", "?w2", "?w3", "?different"],
  "spinner-label": ["", "?different"],
  "two-regions": [""],
  "alert-names": [
    "?only=1",
    "?only=2",
    "?only=3",
    "?only=4",
    "?only=5",
    "",
    "?summary",
  ],
  "i-described-named-root": ["", "?message"],
  "summary-at-load": [
    "?a",
    "?cg",
    "?cg&describe-root",
    "?cg&describe-root&message",
  ],
};
const AK_CASES = [
  ...AK_PAGES["pagination-end-words"]!.map(
    (m) => `pagination pagination-end-words${m}`,
  ),
  ...AK_PAGES["tooltip-described"]!.map((m) => `tooltip tooltip-described${m}`),
  ...AK_PAGES["status-repeat"]!.map((m) => `status status-repeat${m}`),
  ...AK_PAGES["spinner-label"]!.map((m) => `spinner spinner-label${m}`),
  "two-regions two-regions",
  ...AK_PAGES["alert-names"]!.map((m) => `alert-names alert-names${m}`),
  "insertion i-described-named-root",
  "insertion i-described-named-root?message",
  "second-submit i-described-named-root",
  ...AK_PAGES["summary-at-load"]!.map((m) => `at-load summary-at-load${m}`),
];

describe("022ak: the set resolves every page and mode", () => {
  const set = () => PROBES[AK]!;

  test("its folder holds its eight pages, each stating its question, rows and memo", () => {
    expect(set().folder).toBe(AK_FOLDER);
    expect(set().pages).toEqual(Object.keys(AK_PAGES));
    for (const p of set().pages) {
      const file = path.join(AK_FOLDER, `${p}.html`);
      expect(existsSync(file), p).toBe(true);
      const head = readFileSync(file, "utf8").match(/<!--([\s\S]*?)-->/)?.[1];
      expect(head, p).toContain(`022ak probe page ${p}.html`);
      expect(head, p).toMatch(/Question: \S/);
      expect(head, p).toMatch(/Rows?: \S/);
      expect(head, p).toMatch(/From: \.\.\/\S+\.md/);
      expect(readFileSync(file, "utf8"), p).toContain("data-view-ready");
    }
  });

  test("its cases are the 28 of the spec, each a page of the set in one of its modes, none twice; three repeats", () => {
    expect(set().cases.map(key)).toEqual(AK_CASES);
    expect(set().cases).toHaveLength(28);
    for (const c of set().cases) expect(AK_PAGES[c.page]).toContain(c.mode);
    expect(new Set(set().cases.map(key)).size).toBe(set().cases.length);
    expect(set().repeats).toBe(3);
  });

  test("019f's set is unchanged: 27 cases, three repeats", () => {
    expect(PROBES[SET]!.cases).toHaveLength(27);
    expect(PROBES[SET]!.repeats).toBe(3);
  });

  test("022ak is a set; its URLs are under /probe/022ak/", () => {
    expect(probeSet({ SR_PROBE: AK })).toBe(AK);
    expect(
      probeUrl(AK, {
        check: "at-load",
        page: "summary-at-load",
        mode: "?cg&describe-root",
      }),
    ).toBe("/probe/022ak/summary-at-load.html?cg&describe-root");
  });
});

describe("022ak: the routes serve each file", () => {
  const base = "http://127.0.0.1:4173";

  test("every page, in each of its modes, is served whole as HTML", () => {
    for (const [p, modes] of Object.entries(AK_PAGES))
      for (const m of modes) {
        const r = probeResponse(AK, `${base}/probe/022ak/${p}.html${m}`);
        expect(r.status, `${p}${m}`).toBe(200);
        expect(r.contentType).toBe("text/html; charset=utf-8");
        expect(r.body).toBe(
          readFileSync(path.join(AK_FOLDER, `${p}.html`), "utf8"),
        );
      }
  });

  test("another name, a 019f page, a traversal or another path is 404", () => {
    for (const url of [
      `${base}/probe/022ak/missing.html`,
      `${base}/probe/022ak/a-list.html`,
      `${base}/probe/022ak/status-repeat`,
      `${base}/probe/022ak/../../../package.json`,
      `${base}/probe/022ak/%2e%2e%2fpackage.json`,
      `${base}/probe/022ak/sub/status-repeat.html`,
      `${base}/probe/019f/status-repeat.html`,
      `${base}/example/status/variants/`,
    ])
      expect(probeResponse(AK, url).status, url).toBe(404);
    // And 019f's routes do not serve 022ak's pages.
    expect(
      probeResponse(SET, `${base}/probe/019f/status-repeat.html`).status,
    ).toBe(404);
  });

  test("serveProbe routes only /probe/022ak/", async () => {
    const routes: { match: (u: URL) => boolean }[] = [];
    await serveProbe(
      {
        route: async (match: unknown) => {
          routes.push({ match: match as never });
        },
      } as never,
      AK,
    );
    expect(routes).toHaveLength(1);
    const { match } = routes[0]!;
    expect(match(new URL(`${base}/probe/022ak/alert-names.html?only=2`))).toBe(
      true,
    );
    expect(match(new URL(`${base}/probe/019f/a-list.html`))).toBe(false);
    expect(match(new URL(`${base}/`))).toBe(false);
  });

  test("the probe file's afterEach asks for no fixture (022aw)", () => {
    const source = readFileSync("tests/sr/probe-022ak.probe.ts", "utf8");
    const hooks = [
      ...source.matchAll(/test\.afterEach\(\s*async\s*\(([^)]*)\)/g),
    ];
    expect(hooks).toHaveLength(1);
    expect(hooks[0]![1]!.replace(/\s+/g, "")).toBe("{},info");
  });
});

describe("022ak: the config and the listing", () => {
  test("SR_PROBE=022ak: only its probe file, no retries, three repeats, no server, one worker", () => {
    for (const env of [
      { CI: "1", SR_READER: "voiceover", SR_PROBE: AK },
      { SR_PROBE: AK },
    ]) {
      const c = ok(load(env));
      expect(c.testMatch).toEqual(["/probe-022ak\\.probe\\.ts$/"]);
      expect(c.retries).toBe(0);
      expect(c.repeatEach).toBe(3);
      expect(c.webServer).toBe(false);
      expect(c.workers).toBe(1);
    }
  });

  /** `playwright test --list` of the speech config, one project, one shard. */
  const listed = (project: string, shard?: string) => {
    const base = { ...process.env };
    for (const k of ["CI", "SR_READER", "SR_PROBE"]) delete base[k];
    const r = Bun.spawnSync(
      [
        "bun",
        "--bun",
        "playwright",
        "test",
        "-c",
        "playwright.sr.config.ts",
        "--list",
        `--project=${project}`,
        ...(shard ? [`--shard=${shard}`] : []),
      ],
      { env: { ...base, SR_DRY: "1", SR_PROBE: AK } },
    );
    expect(r.exitCode, r.stderr.toString()).toBe(0);
    return r.stdout
      .toString()
      .split("\n")
      .filter((l) => l.includes(`[${project}] ›`));
  };

  test("the listing holds the 84 runs of probe-022ak.probe.ts and nothing else", () => {
    const lines = listed("chromium");
    expect(lines).toHaveLength(84);
    expect(lines.every((l) => l.includes("probe-022ak.probe.ts"))).toBe(true);
  }, 60_000);

  test("CI's shards cut them 17, 17, 17, 17, 16 for VoiceOver and 28, 28, 28 for NVDA", () => {
    const vo = [1, 2, 3, 4, 5].map((k) => listed("webkit", `${k}/5`).length);
    expect(vo).toEqual([17, 17, 17, 17, 16]);
    const nvda = [1, 2, 3].map((k) => listed("firefox", `${k}/3`).length);
    expect(nvda).toEqual([28, 28, 28]);
  }, 120_000);
});

/**
 * 022be: the status re-probe with words between, from the 022ak probe
 * run's memo (§2.3, §3.1, §3.2, §3.6, §6 item 3). Its three pages, nine
 * cases and five repeats; the routes; the config; the listing and its
 * shards.
 */
const BE = "022be";
const BE_FOLDER =
  "context/research/2026-12-05-the-status-re-probe-with-words-between";
const BE_PAGES: Record<string, string[]> = {
  "status-words-between": ["", "?w1", "?w2", "?w3", "?different"],
  "two-regions-rewrite": ["", "?rewrite"],
  "spinner-insert": ["?different", "?insert"],
};
const BE_CASES = [
  ...BE_PAGES["status-words-between"]!.map(
    (m) => `status status-words-between${m}`,
  ),
  ...BE_PAGES["two-regions-rewrite"]!.map(
    (m) => `two-regions two-regions-rewrite${m}`,
  ),
  ...BE_PAGES["spinner-insert"]!.map((m) => `spinner spinner-insert${m}`),
];

describe("022be: the set resolves every page and mode", () => {
  const set = () => PROBES[BE]!;

  test("its folder holds its three pages, each stating its question, rows and memo", () => {
    expect(set().folder).toBe(BE_FOLDER);
    expect(set().pages).toEqual(Object.keys(BE_PAGES));
    for (const p of set().pages) {
      const file = path.join(BE_FOLDER, `${p}.html`);
      expect(existsSync(file), p).toBe(true);
      const head = readFileSync(file, "utf8").match(/<!--([\s\S]*?)-->/)?.[1];
      expect(head, p).toContain(`022be probe page ${p}.html`);
      expect(head, p).toMatch(/Question: \S/);
      expect(head, p).toMatch(/Rows?: \S/);
      expect(head, p).toMatch(/From: \.\.\/\S+\.md/);
      expect(readFileSync(file, "utf8"), p).toContain("data-view-ready");
    }
  });

  test("its cases are the nine of the spec, each a page of the set in one of its modes, none twice; five repeats", () => {
    expect(set().cases.map(key)).toEqual(BE_CASES);
    expect(set().cases).toHaveLength(9);
    for (const c of set().cases) expect(BE_PAGES[c.page]).toContain(c.mode);
    expect(new Set(set().cases.map(key)).size).toBe(set().cases.length);
    expect(set().repeats).toBe(5);
  });

  test("022ak's and 019f's sets are unchanged", () => {
    expect(PROBES[AK]!.cases.map(key)).toEqual(AK_CASES);
    expect(PROBES[AK]!.repeats).toBe(3);
    expect(PROBES[SET]!.cases).toHaveLength(27);
  });

  test("022be is a set; its URLs are under /probe/022be/", () => {
    expect(probeSet({ SR_PROBE: BE })).toBe(BE);
    expect(
      probeUrl(BE, {
        check: "two-regions",
        page: "two-regions-rewrite",
        mode: "?rewrite",
      }),
    ).toBe("/probe/022be/two-regions-rewrite.html?rewrite");
  });
});

/**
 * 022be's review, finding 1 (High): W2's trailing no-break space was lost
 * as a plain space in both the page and the probe, so W2 read as W0. The
 * status page's second texts are 022ak's, character for character, and
 * the probe expects W2's as 022ak's probe does.
 */
describe("022be: the status page writes 022ak's texts", () => {
  /** A page's `SECOND` texts, each string literal read as JavaScript reads it. */
  const secondTexts = (file: string): Record<string, string> => {
    const block =
      /const SECOND = \{([\s\S]*?)\};/.exec(readFileSync(file, "utf8"))?.[1] ??
      "";
    return Object.fromEntries(
      [...block.matchAll(/(\w+):\s*("(?:\\.|[^"\\])*")/g)].map((m) => [
        m[1]!,
        JSON.parse(m[2]!) as string,
      ]),
    );
  };
  /** What a probe file expects the region to say under W2. */
  const w2Want = (file: string): string => {
    const m = /mode === "w2" \? `([^`]*)`/.exec(readFileSync(file, "utf8"));
    return JSON.parse(`"${(m?.[1] ?? "").replace("${FIRST}", "3 results")}"`);
  };

  test("W0 to W3 and the control write 022ak's texts; W2 ends in U+00A0", () => {
    const ak = secondTexts(path.join(AK_FOLDER, "status-repeat.html"));
    const be = secondTexts(path.join(BE_FOLDER, "status-words-between.html"));
    expect(Object.keys(be)).toEqual(["w0", "w1", "w2", "w3", "different"]);
    expect(be).toEqual(ak);
    expect(be.w2).toBe("3 results\u00a0");
    expect(be.w2).not.toBe(be.w0 + " ");
  });

  test("the probe expects W2's no-break space, as 022ak's does", () => {
    expect(w2Want("tests/sr/probe-022ak.probe.ts")).toBe("3 results\u00a0");
    expect(w2Want("tests/sr/probe-022be.probe.ts")).toBe("3 results\u00a0");
  });
});

/**
 * 022be's review, finding 7: the change's one new idea, the words between
 * the writes, is pinned. The status body records a `between` window after
 * `first` and before `again`, and in it waits for focus on Filter, then on
 * Save.
 */
describe("022be: the status body says other words between the writes", () => {
  test("first, then a between window that focuses Filter and then Save, then again", () => {
    const source = readFileSync("tests/sr/probe-022be.probe.ts", "utf8");
    const from = source.indexOf("const status: Body");
    const to = source.indexOf("\n};", from);
    expect(from).toBeGreaterThan(0);
    const body = source.slice(from, to).replace(/^\s*\/\/.*$/gm, "");
    const at = (re: RegExp) => {
      const m = re.exec(body);
      expect(m, String(re)).not.toBeNull();
      return m!.index;
    };
    const first = at(/enter\(page, sr, "first"\)/);
    const opens = at(/sr\.after\(async \(\) => \{/);
    const filter = at(/await filter\.focus\(\);\s*await focusArrives\(filter,/);
    const save = at(/await save\.focus\(\);\s*await focusArrives\(save,/);
    const named = at(/\}, "between"\);/);
    const again = at(/enter\(page, sr, "again"\)/);
    expect(first < opens).toBe(true);
    expect(opens < filter && filter < save && save < named).toBe(true);
    expect(named < again).toBe(true);
    // Its words are recorded beside the windows, as advisory F1s.
    expect(body).toMatch(
      /advisory\.between = \[\s*\.\.\.F1\(between, "Filter"\),\s*\.\.\.F1\(between, "Save"\),?\s*\]/,
    );
  });
});

describe("022be: the routes serve each file", () => {
  const base = "http://127.0.0.1:4173";

  test("every page, in each of its modes, is served whole as HTML", () => {
    for (const [p, modes] of Object.entries(BE_PAGES))
      for (const m of modes) {
        const r = probeResponse(BE, `${base}/probe/022be/${p}.html${m}`);
        expect(r.status, `${p}${m}`).toBe(200);
        expect(r.body).toBe(
          readFileSync(path.join(BE_FOLDER, `${p}.html`), "utf8"),
        );
      }
  });

  test("a 022ak page, a traversal or another path is 404, and 022ak does not serve 022be's pages", () => {
    for (const url of [
      `${base}/probe/022be/status-repeat.html`,
      `${base}/probe/022be/../../../package.json`,
      `${base}/probe/022be/sub/spinner-insert.html`,
      `${base}/probe/022ak/spinner-insert.html`,
    ])
      expect(probeResponse(BE, url).status, url).toBe(404);
    expect(
      probeResponse(AK, `${base}/probe/022ak/spinner-insert.html`).status,
    ).toBe(404);
  });

  test("the probe file's afterEach asks for no fixture (022aw)", () => {
    const source = readFileSync("tests/sr/probe-022be.probe.ts", "utf8");
    const hooks = [
      ...source.matchAll(/test\.afterEach\(\s*async\s*\(([^)]*)\)/g),
    ];
    expect(hooks).toHaveLength(1);
    expect(hooks[0]![1]!.replace(/\s+/g, "")).toBe("{},info");
  });
});

describe("022be: the config and the listing", () => {
  test("SR_PROBE=022be: only its probe file, no retries, five repeats, no server, one worker", () => {
    for (const env of [
      { CI: "1", SR_READER: "voiceover", SR_PROBE: BE },
      { SR_PROBE: BE },
    ]) {
      const c = ok(load(env));
      expect(c.testMatch).toEqual(["/probe-022be\\.probe\\.ts$/"]);
      expect(c.retries).toBe(0);
      expect(c.repeatEach).toBe(5);
      expect(c.webServer).toBe(false);
      expect(c.workers).toBe(1);
    }
  });

  const listed = (project: string, shard?: string) => {
    const base = { ...process.env };
    for (const k of ["CI", "SR_READER", "SR_PROBE"]) delete base[k];
    const r = Bun.spawnSync(
      [
        "bun",
        "--bun",
        "playwright",
        "test",
        "-c",
        "playwright.sr.config.ts",
        "--list",
        `--project=${project}`,
        ...(shard ? [`--shard=${shard}`] : []),
      ],
      { env: { ...base, SR_DRY: "1", SR_PROBE: BE } },
    );
    expect(r.exitCode, r.stderr.toString()).toBe(0);
    return r.stdout
      .toString()
      .split("\n")
      .filter((l) => l.includes(`[${project}] ›`));
  };

  test("the listing holds the 45 runs of probe-022be.probe.ts and nothing else", () => {
    const lines = listed("chromium");
    expect(lines).toHaveLength(45);
    expect(lines.every((l) => l.includes("probe-022be.probe.ts"))).toBe(true);
  }, 60_000);

  test("CI's shards cut them 9 a VoiceOver shard and 15 an NVDA shard", () => {
    const vo = [1, 2, 3, 4, 5].map((k) => listed("webkit", `${k}/5`).length);
    expect(vo).toEqual([9, 9, 9, 9, 9]);
    const nvda = [1, 2, 3].map((k) => listed("firefox", `${k}/3`).length);
    expect(nvda).toEqual([15, 15, 15]);
  }, 120_000);
});

/**
 * 022by: `pagination-end`, from the memo on NVDA with Chrome at
 * pagination's end (`2026-12-06-nvda-pagination-p2.md`, §7): pagination as
 * built (A) and focus first (B), each with NVDA's log at 022af's IO level
 * and at the events depth; fifteen repeats, so each NVDA shard runs each
 * case five times; each NVDA attempt's own log kept.
 */
const PE = "pagination-end";
const PE_FOLDER =
  "context/research/2026-12-06-a-probe-for-nvda-at-paginations-end";
const PE_PAGES: Record<string, string[]> = {
  "a-as-built": ["", "?events"],
  "b-focus-first": ["", "?events"],
};
const PE_CASES = [
  "end a-as-built",
  "end b-focus-first",
  "end a-as-built?events",
  "end b-focus-first?events",
];
const PE_FILE = "tests/sr/probe-pagination-end.probe.ts";
const pe = probeModule as Record<string, unknown>;
type SetLike = {
  folder: string;
  pages: string[];
  cases: ProbeCase[];
  repeats: number;
};
const peSet = () => (PROBES as Record<string, SetLike | undefined>)[PE] ?? null;

describe("022by: the pagination-end set resolves its two pages", () => {
  test("pagination-end is a set; its URLs are under /probe/pagination-end/", () => {
    expect(probeSet({ SR_PROBE: PE })).toBe(PE);
    expect(
      probeUrl(PE, { check: "end", page: "b-focus-first", mode: "?events" }),
    ).toBe("/probe/pagination-end/b-focus-first.html?events");
  });

  test("its folder holds its two pages, each stating its question, its test and the memo", () => {
    expect(peSet()?.folder).toBe(PE_FOLDER);
    expect(peSet()?.pages).toEqual(Object.keys(PE_PAGES));
    for (const p of Object.keys(PE_PAGES)) {
      const file = path.join(PE_FOLDER, `${p}.html`);
      expect(existsSync(file), p).toBe(true);
      const head = readFileSync(file, "utf8").match(/<!--([\s\S]*?)-->/)?.[1];
      expect(head, p).toContain(`pagination-end probe page ${p}.html`);
      expect(head, p).toMatch(/Question: \S/);
      expect(head, p).toMatch(/Rows?: \S/);
      expect(head, p).toContain("From: ../2026-12-06-nvda-pagination-p2.md");
      expect(readFileSync(file, "utf8"), p).toContain("data-view-ready");
    }
  });

  // 022bz: the set's routed cases; C, the site's page, is its group's.
  test("its routed cases: A and B, at the IO level and at the events depth; fifteen repeats", () => {
    const routed = (peSet()?.cases ?? []).filter((c) => c.page in PE_PAGES);
    expect(routed.map(key)).toEqual(PE_CASES);
    for (const c of routed) expect(PE_PAGES[c.page]).toContain(c.mode);
    expect(peSet()?.repeats).toBe(15);
  });

  test("the other sets are unchanged", () => {
    expect(PROBES[SET]!.cases).toHaveLength(27);
    expect(PROBES[SET]!.repeats).toBe(3);
    expect(PROBES[AK]!.cases.map(key)).toEqual(AK_CASES);
    expect(PROBES[AK]!.repeats).toBe(3);
    expect(PROBES[BE]!.cases.map(key)).toEqual(BE_CASES);
    expect(PROBES[BE]!.repeats).toBe(5);
  });

  test("the two pages differ only in their header and in go(), between its markers; A focuses after the update, B before it", () => {
    const read = (p: string) =>
      readFileSync(path.join(PE_FOLDER, `${p}.html`), "utf8");
    const GO = /\/\/ go: begin([\s\S]*?)\/\/ go: end/;
    const rest = (p: string) =>
      read(p)
        .replace(/<title>[\s\S]*?<\/title>/, "")
        .replace(/<!--[\s\S]*?-->/, "")
        .replace(GO, "");
    const a = read("a-as-built");
    const b = read("b-focus-first");
    expect(GO.test(a)).toBe(true);
    expect(GO.test(b)).toBe(true);
    expect(rest("a-as-built")).toBe(rest("b-focus-first"));
    const at = (s: string, re: RegExp) => GO.exec(s)![1]!.search(re);
    expect(at(a, /render\(/)).toBeGreaterThan(-1);
    expect(at(a, /render\(/)).toBeLessThan(at(a, /\.focus\(\)/));
    expect(at(b, /\.focus\(\)/)).toBeGreaterThan(-1);
    expect(at(b, /\.focus\(\)/)).toBeLessThan(at(b, /render\(/));
  });
});

describe("022by: the routes serve each file", () => {
  const base = "http://127.0.0.1:4173";

  test("both pages, in both modes, are served whole as HTML", () => {
    for (const [p, modes] of Object.entries(PE_PAGES))
      for (const m of modes) {
        const r = probeResponse(PE, `${base}/probe/${PE}/${p}.html${m}`);
        expect(r.status, `${p}${m}`).toBe(200);
        expect(r.body).toBe(
          readFileSync(path.join(PE_FOLDER, `${p}.html`), "utf8"),
        );
      }
  });

  test("another set's page, a traversal or another path is 404, and 022ak does not serve these pages", () => {
    for (const url of [
      `${base}/probe/${PE}/pagination-end-words.html`,
      `${base}/probe/${PE}/../../../package.json`,
      `${base}/probe/${PE}/sub/a-as-built.html`,
      `${base}/probe/022ak/a-as-built.html`,
    ])
      expect(probeResponse(PE, url).status, url).toBe(404);
    expect(
      probeResponse(AK, `${base}/probe/022ak/a-as-built.html`).status,
    ).toBe(404);
  });
});

describe("022by: NVDA's log, at the events depth, and kept per attempt", () => {
  test("022af's IO level stays every probe's; the events depth is DEBUG with four of NVDA 2026.3's categories", () => {
    expect(pe.NVDA_LOG).toEqual({
      io: { general: { loggingLevel: "IO" } },
      events: {
        general: { loggingLevel: "DEBUG" },
        debugLog: {
          MSAA: true,
          events: true,
          speechManager: true,
          timeSinceInput: true,
        },
      },
    });
  });

  test("NVDA's start options keep 022q's setting and add the log given", () => {
    const start = pe.nvdaStartOptions as
      ((log: object | null) => object) | undefined;
    expect(typeof start).toBe("function");
    expect(start?.(null)).toEqual({
      capture: true,
      settings: { virtualBuffers: { passThroughAudioIndication: false } },
    });
    expect(start?.({ general: { loggingLevel: "IO" } })).toEqual({
      capture: true,
      settings: {
        virtualBuffers: { passThroughAudioIndication: false },
        general: { loggingLevel: "IO" },
      },
    });
  });

  test("the fixtures build NVDA's options from it, with the IO level on a probe run", () => {
    const source = readFileSync("tests/sr/fixtures.ts", "utf8");
    expect(source).toMatch(/nvdaStartOptions\(PROBE \? NVDA_LOG\.io : null\)/);
  });

  // 022bz: the choice moved into `probeStartOptions`, which the file uses.
  test("an events case starts NVDA at the events depth, under NVDA only", () => {
    const start = pe.probeStartOptions as
      ((r: string, s: string, c: ProbeCase) => object | null) | undefined;
    expect(typeof start).toBe("function");
    const events = { check: "end", page: "a-as-built", mode: "?events" };
    const io = { check: "end", page: "a-as-built", mode: "" };
    const nvda = pe.nvdaStartOptions as (log: object | null) => object;
    const LOG = pe.NVDA_LOG as { events: object };
    expect(start?.("nvda", PE, events)).toEqual(nvda(LOG.events));
    for (const r of ["voiceover", "dry"])
      expect(start?.(r, PE, events), r).toBeNull();
    // A and B at no query keep the fixtures' start: 022af's IO level.
    expect(start?.("nvda", PE, io)).toBeNull();
    const source = existsSync(PE_FILE) ? readFileSync(PE_FILE, "utf8") : "";
    expect(source).toMatch(
      /const start = probeStartOptions\(READER, SET, c\);\s*if \(start\) test\.use\(\{ screenReaderStartOptions: start \}\)/,
    );
  });

  test("keepLog writes an attempt's log to its output, and keeps nothing when there is none", () => {
    const keepLog = pe.keepLog as
      ((text: string | null, to: string) => string | null) | undefined;
    expect(typeof keepLog).toBe("function");
    const dir = path.join(
      os.tmpdir(),
      `022by-keep-log-${process.pid}-${Date.now()}`,
    );
    const to = path.join(dir, "attempt", "nvda.log");
    try {
      expect(keepLog?.(null, to)).toBeNull();
      expect(existsSync(to)).toBe(false);
      const log = "INFO - core.main (12:00:00.000) - MainThread (1):\n";
      expect(keepLog?.(log, to)).toBe(to);
      expect(readFileSync(to, "utf8")).toBe(log);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test("the probe file's afterEach asks for no fixture (022aw), and keeps NVDA's log when its body ran under NVDA", () => {
    const source = existsSync(PE_FILE) ? readFileSync(PE_FILE, "utf8") : "";
    const hooks = [
      ...source.matchAll(/test\.afterEach\(\s*async\s*\(([^)]*)\)/g),
    ];
    expect(hooks).toHaveLength(1);
    expect(hooks[0]![1]!.replace(/\s+/g, "")).toBe("{},info");
    expect(source).toMatch(
      /run && READER === "nvda"\s*\?\s*keepLog\(nvdaLog\(\), info\.outputPath\("nvda\.log"\)\)/,
    );
  });
});

/**
 * 022bz: a third case, C, on the real example `/example/pagination/buttons/`
 * (the `022by` run's memo, §5 option 2). P2's own steps, at the IO level
 * and the events depth, interleaved with A and B on each runner: six cases,
 * fifteen repeats, so each NVDA shard runs each case five times. The site
 * serves C, so the set's run starts the web server. This group holds the
 * set's config and listing, which were `022by`'s (60 runs, no server).
 */
const PE_SITE = "c-the-example";
const BUTTONS = "/example/pagination/buttons/";
const PE_ALL = [
  "end a-as-built",
  "end b-focus-first",
  `end ${PE_SITE}`,
  "end a-as-built?events",
  "end b-focus-first?events",
  `end ${PE_SITE}?events`,
];
type SiteSet = SetLike & { site?: Record<string, string> };

describe("022bz: the pagination-end set runs the real example too", () => {
  test("its cases: A, B and C at the IO level, then at the events depth; fifteen repeats", () => {
    expect(peSet()?.cases.map(key)).toEqual(PE_ALL);
    expect(peSet()?.repeats).toBe(15);
  });

  test("C is the site's page, P2's own, not a file of the folder", () => {
    const s = peSet() as SiteSet | null;
    expect(s?.site).toEqual({ [PE_SITE]: BUTTONS });
    expect(s?.pages).not.toContain(PE_SITE);
    expect(readFileSync("tests/sr/pagination.sr.ts", "utf8")).toContain(
      `const BUTTONS = "${BUTTONS}";`,
    );
    for (const mode of ["", "?events"])
      expect(probeUrl(PE, { check: "end", page: PE_SITE, mode })).toBe(BUTTONS);
    expect(
      probeResponse(PE, `http://127.0.0.1:4173/probe/${PE}/${PE_SITE}.html`)
        .status,
    ).toBe(404);
  });

  test("the probe file routes only the bare pages, and names C's runs", () => {
    const source = existsSync(PE_FILE) ? readFileSync(PE_FILE, "utf8") : "";
    expect(source).toMatch(/if \(!site\) await serveProbe\(page, SET\)/);
    expect(source).toContain(
      `"${PE_SITE}": "Next onto the last page, the real example"`,
    );
  });

  // The review's Medium 1, the design lead's ruling: C at no query starts
  // NVDA as P2 does in a push run, so it differs from P2 in nothing.
  test("C at no query starts NVDA as P2 in a push run, at NVDA's default level; C at ?events at the events depth", () => {
    const start = pe.probeStartOptions as
      ((r: string, s: string, c: ProbeCase) => object | null) | undefined;
    const nvda = pe.nvdaStartOptions as (log: object | null) => object;
    const LOG = pe.NVDA_LOG as { io: object; events: object };
    const C = { check: "end", page: PE_SITE, mode: "" };
    // P2's start in a push run: the fixtures' expression with no probe set.
    const fixtures = readFileSync("tests/sr/fixtures.ts", "utf8");
    expect(fixtures).toMatch(
      /nvdaStartOptions\(PROBE \? NVDA_LOG\.io : null\)/,
    );
    const PUSH = probeSet({}) ? LOG.io : null;
    expect(PUSH).toBeNull();
    expect(start?.("nvda", PE, C)).toEqual(nvda(PUSH));
    // No log setting at all, so NVDA keeps its default (INFO).
    expect(start?.("nvda", PE, C)).toEqual({
      capture: true,
      settings: { virtualBuffers: { passThroughAudioIndication: false } },
    });
    expect(start?.("nvda", PE, { ...C, mode: "?events" })).toEqual(
      nvda(LOG.events),
    );
    expect(start?.("voiceover", PE, C)).toBeNull();
    // The record names the start each attempt used.
    const source = existsSync(PE_FILE) ? readFileSync(PE_FILE, "utf8") : "";
    expect(source).toMatch(/start: run\?\.sr\.options\.start \?\? null/);
  });

  // The review's Low 6: C is the reproduction check, so its steps are held
  // to P2's, statement by statement, from the page's open to the focus.
  test("C's steps are P2's, word for word, but for the bare pages' focus-log clear", () => {
    const statements = (s: string) =>
      s
        .replace(/^\s*\/\/.*$/gm, "")
        .split(";")
        .map((x) => x.replace(/\s+/g, " ").trim())
        .filter(Boolean);
    const p2 = readFileSync("tests/sr/pagination.sr.ts", "utf8");
    const body = p2.slice(p2.indexOf('"P2 the end'));
    const from = body.indexOf("await sr.open(BUTTONS);");
    const to = body.indexOf("await sr.focused(");
    expect(from).toBeGreaterThan(-1);
    expect(to).toBeGreaterThan(from);
    const p2Steps = statements(
      body.slice(
        from + "await sr.open(BUTTONS);".length,
        body.indexOf(";", to),
      ),
    );
    const probe = existsSync(PE_FILE) ? readFileSync(PE_FILE, "utf8") : "";
    const end = probe.slice(probe.indexOf("async function end("));
    const start = end.indexOf("const want = ORDER[c.page];");
    const focused = end.indexOf("await sr.focused(");
    expect(start).toBeGreaterThan(-1);
    expect(focused).toBeGreaterThan(start);
    const CLEAR =
      /if \(want\)\s*await page\.evaluate\(\(\) => \{[\s\S]*?probeLog\.length = 0;\s*\}\);/;
    const block = end.slice(
      start + "const want = ORDER[c.page];".length,
      end.indexOf(";", focused),
    );
    expect(CLEAR.test(block)).toBe(true);
    expect(statements(block.replace(CLEAR, ""))).toEqual(p2Steps);
    expect(p2Steps).toEqual([
      'await press(page, "Page 12")',
      'await press(page, "Page 11")',
      'await button(page, "Next page").focus()',
      'const after = await sr.after(() => page.keyboard.press("Enter"))',
      'await sr.focused(button(page, "Page 12"))',
    ]);
    // P2's judgement, kept as the advisory.
    const judged = 'F1(sr.without(after, "Page 12 of 12"), "Page 12")';
    expect(p2).toContain(`sr.judge(${judged})`);
    expect(end).toContain(`run.advisory.after = ${judged}`);
  });

  test("SR_PROBE=pagination-end starts the web server; the other sets do not", () => {
    for (const env of [
      { CI: "1", SR_READER: "nvda", SR_PROBE: PE },
      { SR_PROBE: PE },
    ]) {
      const c = ok(load(env));
      expect(c.testMatch).toEqual(["/probe-pagination-end\\.probe\\.ts$/"]);
      expect(c.retries).toBe(0);
      expect(c.repeatEach).toBe(15);
      expect(c.webServer).toBe(true);
      expect(c.workers).toBe(1);
    }
    for (const set of ["019f", AK, BE])
      expect(
        ok(load({ CI: "1", SR_READER: "nvda", SR_PROBE: set })).webServer,
        set,
      ).toBe(false);
  });

  const listed = (project: string, shard?: string) => {
    const base = { ...process.env };
    for (const k of ["CI", "SR_READER", "SR_PROBE"]) delete base[k];
    const r = Bun.spawnSync(
      [
        "bun",
        "--bun",
        "playwright",
        "test",
        "-c",
        "playwright.sr.config.ts",
        "--list",
        `--project=${project}`,
        ...(shard ? [`--shard=${shard}`] : []),
      ],
      { env: { ...base, SR_DRY: "1", SR_PROBE: PE } },
    );
    expect(r.exitCode, r.stderr.toString()).toBe(0);
    return r.stdout
      .toString()
      .split("\n")
      .filter((l) => l.includes(`[${project}] ›`));
  };

  test("the listing holds C, and the 90 runs of probe-pagination-end.probe.ts and nothing else", () => {
    const lines = listed("chromium");
    expect(lines).toHaveLength(90);
    expect(
      lines.every((l) => l.includes("probe-pagination-end.probe.ts")),
    ).toBe(true);
    for (const c of [`end ${PE_SITE}`, `end ${PE_SITE}?events`])
      expect(
        lines.filter((l) => l.includes(` ${c}: `)),
        c,
      ).toHaveLength(15);
  }, 60_000);

  test("each NVDA with Chrome shard runs each of the six cases five times, interleaved; each VoiceOver shard takes eighteen runs", () => {
    for (const k of [1, 2, 3]) {
      const lines = listed("chromium", `${k}/3`);
      expect(lines, `shard ${k}`).toHaveLength(30);
      for (const c of PE_ALL) {
        const n = lines.filter((l) => l.includes(` ${c}: `)).length;
        expect(n, `shard ${k}, ${c}`).toBe(5);
      }
      // Interleaved: the shard's first six runs are the six cases, once each.
      const first = lines
        .slice(0, 6)
        .map((l) => PE_ALL.find((c) => l.includes(` ${c}: `)) ?? l);
      expect(new Set(first).size, `shard ${k}`).toBe(6);
    }
    const vo = [1, 2, 3, 4, 5].map((k) => listed("webkit", `${k}/5`).length);
    expect(vo).toEqual([18, 18, 18, 18, 18]);
  }, 180_000);
});
