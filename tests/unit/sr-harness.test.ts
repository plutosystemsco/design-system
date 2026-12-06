/**
 * 022q, the change review's finding 5: `Sr` driven by a fake reader and a
 * fake page, as NVDA and as VoiceOver, so its reader-only paths are proven
 * before a runner reaches them. The fake logs one entry for each capture,
 * command or step, as guidepup does.
 *
 * Covered: the cover's two X0s (decision 3); the captures by reader and
 * VoiceOver's item text (decisions 7 and 8); the browse-mode step's three
 * outcomes (decision 2); the still-open X0 (decision 2); the
 * `previous()` step after a walk that ends on the trigger's name alone
 * (decision 1, step 4); and, for `022ad`, a web-content helper that stalls
 * or throws "VoiceOver not running".
 */
import { describe, expect, spyOn, test } from "bun:test";
import path from "node:path";
import type { ScreenReaderPlaywright } from "@guidepup/playwright";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { layCover, liftCover } from "../sr/cover.ts";
import {
  appears,
  CANNOT_START,
  focusArrives,
  focusNamesIn,
  HELPER_MS,
  onceWrapped,
  OSASCRIPT_TIMEDOUT,
  readOverlay,
  RESTART_MS,
  Sr,
  type SrOptions,
  START_PAUSE_MS,
  START_RESERVE_MS,
  START_RETRY_MS,
  startTimedOut,
  startWithRetry,
  UNFOCUSED,
  WHERE_MS,
} from "../sr/sr.ts";
import {
  B1,
  F1,
  L1,
  L2,
  L3,
  L4,
  normalise,
  O1,
  U1,
  type Fault,
} from "../sr/rules.ts";
import { HELD_AT_END, type ReaderLine } from "../ledger.ts";
import { failHeld } from "../sr/sr.ts";
import { nvdaVersion, readVersions } from "../sr/versions.ts";

const ORIGIN = "http://127.0.0.1:4173";

type Read = ReturnType<typeof readOverlay>;

const ALERT: Read = {
  open: true,
  title: "Delete this project?",
  descriptions: [
    "Its 412 runs and their logs are deleted. This cannot be undone.",
  ],
  texts: [
    "Delete this project?",
    "Its 412 runs and their logs are deleted. This cannot be undone.",
    "Cancel",
    "Delete project",
  ],
  focused: "Cancel",
};

/** A page that runs the suite's in-page functions by their identity. */
class FakePage {
  href = `${ORIGIN}/`;
  covered = false;
  hits = 0;
  overlay: Read = ALERT;
  async goto(path: string) {
    this.href = ORIGIN + path;
  }
  locator() {
    return { first: () => ({ waitFor: async () => undefined }) };
  }
  fronted = 0;
  async bringToFront() {
    this.fronted++;
  }
  url() {
    return this.href;
  }
  async waitForTimeout() {}
  async evaluate(fn: unknown): Promise<unknown> {
    if (fn === layCover) {
      this.covered = true;
      this.hits = 0;
      return undefined;
    }
    if (fn === liftCover) {
      const hit = this.covered && this.hits > 0;
      this.covered = false;
      return hit;
    }
    if (fn === readOverlay) return this.overlay;
    return undefined; // the sentinels
  }
  /** guidepup's NVDA helper: a click at the centre of `<body>`. */
  clickBody() {
    if (this.covered) this.hits++;
    else this.href = `${ORIGIN}/`; // the app shell's home link, at 360
  }
}

/** A reader whose speech is scripted, one log entry for each capture, command or step. */
class FakeReader {
  log: string[] = [];
  items: string[] = [];
  calls: string[] = [];
  constructor(
    public said: string[] = [],
    public helper: (page: FakePage) => void = () => undefined,
    public page?: FakePage,
  ) {}
  private speak() {
    const entry = this.said.shift() ?? "";
    this.log.push(entry);
    this.items.push(`item: ${entry}`);
  }
  async capture(action: () => Promise<unknown>) {
    this.calls.push("capture");
    const result = await action();
    this.speak();
    return { result, spokenPhrase: "", itemText: "" };
  }
  async perform() {
    this.calls.push("perform");
    this.speak();
  }
  async next() {
    this.calls.push("next");
    this.speak();
  }
  async previous() {
    this.calls.push("previous");
    this.speak();
  }
  /**
   * 022ad: how each helper call ends, in turn; once none is left, as
   * `helper` says. "hang" is guidepup's item-chooser loop, which spins until
   * `stop()` sets guidepup's stopping flag and its next call throws "VoiceOver
   * not running". While it spins it says `stallSays`, each with its item
   * text, as the loop's VO-I presses do (the review, finding 1). "deaf"
   * hangs outside guidepup's guarded calls, so `stop()` does not end it
   * (finding 4a). A number throws "VoiceOver not running" after so many
   * milliseconds. An Error is thrown at once.
   */
  ends: ("hang" | "deaf" | number | Error)[] = [];
  stallSays: string[] = [];
  /** 022ad: `stop()` never ends, or throws; or `start()` throws. */
  stopHangs = false;
  stopFails?: Error;
  startFails?: Error;
  started: unknown[] = [];
  private stopping?: () => void;
  async navigateToWebContent() {
    this.calls.push("helper");
    const end = this.ends.shift();
    if (end === "hang" || end === "deaf") {
      for (const p of this.stallSays) {
        this.log.push(p);
        this.items.push(`item: ${p}`);
      }
      return new Promise<void>((_, reject) => {
        if (end === "hang")
          this.stopping = () => reject(new Error("VoiceOver not running"));
      });
    }
    if (typeof end === "number") {
      await new Promise((r) => setTimeout(r, end));
      throw new Error("VoiceOver not running");
    }
    if (end) throw end;
    if (this.page) this.helper(this.page);
  }
  async stop() {
    this.calls.push("stop");
    if (this.stopHangs) return new Promise<void>(() => undefined);
    if (this.stopFails) throw this.stopFails;
    this.stopping?.();
    this.stopping = undefined;
  }
  async start(options: unknown) {
    this.calls.push("start");
    this.started.push(options);
    if (this.startFails) throw this.startFails;
  }
  async clearSpokenPhraseLog() {
    this.log = [];
  }
  async clearItemTextLog() {
    this.items = [];
  }
  async spokenPhraseLog() {
    return [...this.log];
  }
  async itemTextLog() {
    return [...this.items];
  }
}

const info = { attach: async () => undefined } as unknown as TestInfo;

function make(
  reader: "nvda" | "voiceover",
  said: string[] = [],
  helper?: (page: FakePage) => void,
  more: Partial<SrOptions> = {},
) {
  const page = new FakePage();
  const fake = new FakeReader(said, helper, page);
  const sr = new Sr(
    page as unknown as Page,
    fake as unknown as ScreenReaderPlaywright,
    info,
    { reader, dry: false, ...more },
  );
  return { sr, page, fake };
}

const x0s = (sr: Sr) =>
  sr.faults.filter((f) => f.rule === "X0").map((f) => f.message);

describe("022q decision 3: open()'s cover, under a fake helper", () => {
  test("NVDA: the helper's click lands on the cover, and nothing faults", async () => {
    const { sr, page, fake } = make("nvda", [], (p) => p.clickBody());
    await sr.open("/view/app-shell/");
    expect(fake.calls).toEqual(["helper"]);
    expect(page.url()).toBe(`${ORIGIN}/view/app-shell/`);
    expect(page.covered).toBe(false); // lifted
    expect(sr.faults).toEqual([]);
  });
  test("NVDA: a helper that clicks nothing is X0, through judge()", async () => {
    const { sr } = make("nvda", [], () => undefined);
    await expect(sr.open("/view/app-shell/")).rejects.toThrow();
    expect(x0s(sr)).toEqual([
      expect.stringContaining("the cover took no click"),
    ]);
  });
  test("a helper that moves the page is X0, through judge()", async () => {
    const { sr } = make("voiceover", [], (p) => {
      p.href = `${ORIGIN}/`;
    });
    await expect(sr.open("/view/app-shell/")).rejects.toThrow();
    expect(x0s(sr)).toEqual([expect.stringContaining("moved the page from")]);
  });
  test("VoiceOver: the helper clicks nothing, and only the URL is checked", async () => {
    const { sr } = make("voiceover", [], () => undefined);
    await sr.open("/view/app-shell/");
    expect(sr.faults).toEqual([]);
  });
});

describe("022q decisions 7 and 8: the captures by reader", () => {
  test("NVDA: one capture for the action and its wait; no item text", async () => {
    const { sr, fake } = make("nvda", ["Copy, button. Copied"]);
    const after = await sr.after(async () => undefined);
    expect(fake.calls).toEqual(["capture"]);
    expect(after).toEqual(["Copy, button. Copied"]);
    expect(Object.keys(sr.windows)).toEqual(["after"]);
  });
  test("VoiceOver: two captures, the stale repeat dropped at the join, and the item text beside", async () => {
    const { sr, fake } = make("voiceover", [
      "Page 6 of 12",
      "Page 6 of 12. You are currently on a button.",
    ]);
    const after = await sr.after(async () => undefined);
    expect(fake.calls).toEqual(["capture", "capture"]);
    expect(after).toEqual(["Page 6 of 12", "You are currently on a button."]);
    expect(sr.windows["after: item text"]).toEqual([
      "item: Page 6 of 12",
      "item: Page 6 of 12. You are currently on a button.",
    ]);
  });
});

describe("022q decision 2: the walk starts in browse mode under NVDA", () => {
  const TRIGGER = { trigger: "Delete project" };
  test("NVDA says Browse mode: one press, then the walk", async () => {
    const { sr, fake } = make("nvda", ["Browse mode", "button, Cancel"]);
    const steps = await sr.steps(1, TRIGGER);
    expect(fake.calls).toEqual(["perform", "next"]);
    expect(sr.windows["steps: browse mode"]).toEqual(["Browse mode"]);
    expect(steps).toEqual(["button, Cancel"]);
    expect(sr.faults).toEqual([]);
  });
  test("NVDA says Focus mode: a second press, then the walk", async () => {
    const { sr, fake } = make("nvda", [
      "Focus mode",
      "Browse mode",
      "button, Cancel",
    ]);
    await sr.steps(1, TRIGGER);
    expect(fake.calls).toEqual(["perform", "perform", "next"]);
    expect(sr.windows["steps: browse mode"]).toEqual([
      "Focus mode",
      "Browse mode",
    ]);
    expect(sr.faults).toEqual([]);
  });
  test("NVDA says Focus mode, then nothing on the second press: X0, through judge()", async () => {
    const { sr } = make("nvda", ["Focus mode", "", "button, Cancel"]);
    await expect(sr.steps(1, TRIGGER)).rejects.toThrow();
    expect(x0s(sr)).toEqual([
      expect.stringContaining(
        'the second NVDA+Space did not say "browse mode"',
      ),
    ]);
  });
  test("NVDA says neither: X0, through judge(), and no walk", async () => {
    const { sr, fake } = make("nvda", [""]);
    await expect(sr.steps(1, TRIGGER)).rejects.toThrow();
    expect(fake.calls).toEqual(["perform"]);
    expect(x0s(sr)).toEqual([
      expect.stringContaining('neither "focus mode" nor "browse mode"'),
    ]);
  });
  test("VoiceOver: no browse-mode step", async () => {
    const { sr, fake } = make("voiceover", ["Cancel button"]);
    await sr.steps(1, TRIGGER);
    expect(fake.calls).toEqual(["next"]);
  });
  test("the overlay closed before the walk: X0 in a real run, through judge()", async () => {
    const { sr, page } = make("voiceover", ["Cancel button"]);
    page.overlay = { ...ALERT, open: false };
    await expect(sr.steps(1, TRIGGER)).rejects.toThrow();
    expect(x0s(sr)).toEqual([
      expect.stringContaining("the overlay closed before the walk"),
    ]);
  });
});

describe("022q decision 1, step 4: one previous() step after a walk that ends on the trigger's name", () => {
  test("the last phrase holds only the trigger's name: one previous() step, recorded apart", async () => {
    const { sr, fake } = make("nvda", [
      "Browse mode",
      "button, Delete project",
      "button, Delete project",
      "button, Cancel",
    ]);
    const steps = await sr.steps(2, { trigger: "Delete project" });
    expect(fake.calls).toEqual(["perform", "next", "next", "previous"]);
    expect(steps).toEqual(["button, Delete project", "button, Delete project"]);
    expect(sr.back).toEqual(["button, Cancel"]);
    expect(sr.windows["steps: back"]).toEqual(["button, Cancel"]);
  });
  // Re-check finding 11: steps() decides by the name O2 judges with, which
  // the test passes, not the DOM's title.
  test("the test's title, not the DOM's, decides the previous() step", async () => {
    const { sr, fake } = make("nvda", [
      "Browse mode",
      "end of Remove the project? alert dialog Delete project",
    ]);
    await sr.steps(1, {
      trigger: "Delete project",
      title: "Remove the project?",
    });
    expect(fake.calls).toEqual(["perform", "next"]);
  });
  test("the last phrase holds an inside text: no previous() step", async () => {
    const { sr, fake } = make("nvda", [
      "Browse mode",
      "button, Delete project",
      "button, Cancel",
    ]);
    await sr.steps(2, { trigger: "Delete project" });
    expect(fake.calls).toEqual(["perform", "next", "next"]);
    expect(sr.back).toEqual([]);
  });
});

describe("022aa: a wait with a bound", () => {
  /** A locator on `page` whose wait ends as `ends` says. */
  const waiting = (page: FakePage, ends: "came" | "timeout" | "crash") =>
    ({
      page: () => page,
      waitFor: async (o: { timeout?: number }) => {
        if (!o.timeout) throw new Error("waited without a bound");
        if (ends === "came") return;
        const e = new Error(ends === "timeout" ? "Timeout exceeded" : "crash");
        if (ends === "timeout") e.name = "TimeoutError";
        throw e;
      },
    }) as unknown as Locator;

  test("it comes: true, and the fact holds", async () => {
    const { sr, page } = make("voiceover");
    expect(await appears(waiting(page, "came"), "the dialog")).toBe(true);
    expect(sr.faults).toEqual([]);
  });
  test("a timeout inside a window: the window is recorded first, then X0 names what and where focus was", async () => {
    const { sr, page } = make("voiceover", ["Dialog"]);
    let ran = false;
    await expect(
      sr.after(async () => {
        await appears(waiting(page, "timeout"), "the dialog");
        ran = true;
      }, "open"),
    ).rejects.toThrow();
    expect(ran).toBe(true);
    expect(Object.keys(sr.windows)).toEqual(["open", "open: item text"]);
    expect(x0s(sr)).toEqual([
      expect.stringMatching(
        /^the dialog was not visible within 10 s; focus was on /,
      ),
    ]);
  });
  test("a timeout inside a window, and then a throw: the X0 is kept and attached (the change review, finding 5)", async () => {
    const page = new FakePage();
    const attached: string[] = [];
    const sr = new Sr(
      page as unknown as Page,
      new FakeReader([], undefined, page) as unknown as ScreenReaderPlaywright,
      {
        attach: async (name: string, o: { body: string }) => {
          attached.push(`${name}: ${o.body}`);
        },
      } as unknown as TestInfo,
      { reader: "voiceover", dry: false },
    );
    await expect(
      sr.after(async () => {
        await appears(waiting(page, "timeout"), "the dialog");
        throw new Error("click: Timeout 10000ms exceeded");
      }, "open"),
    ).rejects.toThrow("click: Timeout 10000ms exceeded");
    expect(x0s(sr)).toEqual([
      expect.stringMatching(/^the dialog was not visible within 10 s/),
    ]);
    expect(attached.at(-1)).toContain("faults.json");
    expect(attached.at(-1)).toContain("the dialog was not visible");
  });
  test("a timeout outside a window fails at once; its own bound is named", async () => {
    const { sr, page } = make("nvda");
    await expect(
      appears(waiting(page, "timeout"), "the summary", { timeout: 2000 }),
    ).rejects.toThrow();
    expect(x0s(sr)).toEqual([
      expect.stringContaining("the summary was not visible within 2 s"),
    ]);
  });
  test("a dry run fails on the fact", async () => {
    const page = new FakePage();
    const sr = new Sr(
      page as unknown as Page,
      new FakeReader() as unknown as ScreenReaderPlaywright,
      info,
      { reader: "dry", dry: true },
    );
    await expect(
      appears(waiting(page, "timeout"), "the menu", { state: "attached" }),
    ).rejects.toThrow(/the menu is attached within 10 s/);
  });
  test("any error but a timeout is thrown on, unchanged", async () => {
    const { sr, page } = make("voiceover");
    await expect(appears(waiting(page, "crash"), "the menu")).rejects.toThrow(
      "crash",
    );
    expect(sr.faults).toEqual([]);
  });
});

/**
 * 022at, from 022al's review, finding 4: a bounded wait for focus that
 * reads `document.activeElement`, as `focusIs` and `Sr.focused` do, not the
 * `:focus` pseudo-class, which also needs the window to hold the system's
 * focus. It fails as `appears()` does: a fact, then X0 naming where focus
 * was, judged once the window is recorded.
 */
describe("022at: a bounded wait for focus", () => {
  /**
   * A locator whose element gains focus on its `focusAt`th read (never, if
   * 0). Each read runs the page function against a fake document, so the
   * test sees what it reads. "missing" times out as a locator with no
   * element does; "crash" throws another error.
   */
  const focusing = (
    page: FakePage,
    focusAt: number,
    ends: "found" | "missing" | "crash" = "found",
  ) => {
    const el = { id: "the element" };
    const reads: (number | undefined)[] = [];
    const locator = {
      page: () => page,
      evaluate: async (
        fn: (e: unknown) => boolean,
        _arg: unknown,
        o?: { timeout?: number },
      ) => {
        reads.push(o?.timeout);
        if (!o?.timeout) throw new Error("read without a bound");
        if (ends === "crash") throw new Error("crash");
        if (ends === "missing") {
          const e = new Error("Timeout exceeded");
          e.name = "TimeoutError";
          throw e;
        }
        const g = globalThis as { document?: unknown };
        const saved = g.document;
        g.document = {
          activeElement:
            focusAt > 0 && reads.length >= focusAt ? el : { id: "other" },
        };
        try {
          return fn(el);
        } finally {
          g.document = saved;
        }
      },
    } as unknown as Locator;
    return { locator, reads };
  };

  test("it has focus: true at the first read, and no fault", async () => {
    const { sr, page } = make("voiceover");
    const { locator, reads } = focusing(page, 1);
    expect(await focusArrives(locator, "the parent item")).toBe(true);
    expect(reads).toHaveLength(1);
    expect(sr.faults).toEqual([]);
    expect(sr.dom).toEqual([
      { fact: "the parent item is focused within 10 s", holds: true },
    ]);
  });
  test("focus arrives on the third read: true, every read bounded", async () => {
    const { sr, page } = make("voiceover");
    const { locator, reads } = focusing(page, 3);
    expect(await focusArrives(locator, "Undo")).toBe(true);
    expect(reads).toHaveLength(3);
    expect(reads.every((t) => typeof t === "number" && t > 0)).toBe(true);
    expect(sr.faults).toEqual([]);
  });
  test("it reads document.activeElement: an element that is not it never holds", async () => {
    const { sr, page } = make("nvda");
    const { locator, reads } = focusing(page, 0);
    await expect(
      focusArrives(locator, "the list", { timeout: 300 }),
    ).rejects.toThrow();
    expect(reads.length).toBeGreaterThan(1);
    expect(x0s(sr)).toEqual([
      expect.stringMatching(
        /^the list was not focused within 0\.3 s; focus was on /,
      ),
    ]);
  });
  test("a timeout inside a window: the window is recorded first, then X0", async () => {
    const { sr, page } = make("voiceover", ["Notifications"]);
    const { locator } = focusing(page, 0);
    let ran = false;
    await expect(
      sr.after(async () => {
        await focusArrives(locator, "the list", { timeout: 200 });
        ran = true;
      }, "into"),
    ).rejects.toThrow();
    expect(ran).toBe(true);
    expect(Object.keys(sr.windows)).toEqual(["into", "into: item text"]);
    expect(x0s(sr)).toEqual([
      expect.stringMatching(/^the list was not focused within 0\.2 s/),
    ]);
  });
  test("an element that never appears is a timeout, named the same way", async () => {
    const { sr, page } = make("voiceover");
    const { locator } = focusing(page, 1, "missing");
    await expect(
      focusArrives(locator, "Next page", { timeout: 200 }),
    ).rejects.toThrow();
    expect(x0s(sr)).toEqual([
      expect.stringMatching(/^Next page was not focused within 0\.2 s/),
    ]);
  });
  test("a dry run fails on the fact", async () => {
    const page = new FakePage();
    new Sr(
      page as unknown as Page,
      new FakeReader() as unknown as ScreenReaderPlaywright,
      info,
      { reader: "dry", dry: true },
    );
    const { locator } = focusing(page, 0);
    await expect(
      focusArrives(locator, "the list", { timeout: 200 }),
    ).rejects.toThrow(/the list is focused within 0\.2 s/);
  });
  test("any error but a timeout is thrown on, unchanged", async () => {
    const { sr, page } = make("voiceover");
    const { locator } = focusing(page, 1, "crash");
    await expect(focusArrives(locator, "the list")).rejects.toThrow("crash");
    expect(sr.faults).toEqual([]);
  });

  // 022ba, from the change review of 022at to 022az, finding 2: Playwright
  // bounds a locator's evaluate only while it finds the element; the
  // evaluation itself has no deadline. A page whose main thread hangs must
  // still end the wait at its bound, and the X0 must still be written.
  test("022ba: a read that never answers ends at the bound, and so does the read of where focus was", async () => {
    const hang = () => new Promise<never>(() => undefined);
    class HungPage extends FakePage {
      override async evaluate(): Promise<unknown> {
        return hang();
      }
    }
    const page = new HungPage();
    const sr = new Sr(
      page as unknown as Page,
      new FakeReader() as unknown as ScreenReaderPlaywright,
      info,
      { reader: "voiceover", dry: false },
    );
    const locator = {
      page: () => page,
      evaluate: () => hang(),
    } as unknown as Locator;
    const t0 = Date.now();
    const ended = await Promise.race([
      focusArrives(locator, "the list", { timeout: 200 }).then(
        () => "resolved",
        () => "rejected",
      ),
      new Promise((r) => setTimeout(() => r("hung"), 4_000)),
    ]);
    expect(ended).toBe("rejected");
    expect(WHERE_MS).toBe(2_000);
    expect(Date.now() - t0).toBeLessThan(200 + WHERE_MS + 1_000);
    expect(x0s(sr)).toEqual([
      "the list was not focused within 0.2 s; focus was on (the page did not answer)",
    ]);
  });
});

describe("022ad: a stalled web-content helper fails fast, by name", () => {
  /** The fixture's start options, and bounds short enough for a unit test. */
  const START = { capture: true };
  const FAST = { start: START, helperMs: 50, restartMs: 50 };
  /** `open()` under VoiceOver, its helper ending as `ends` says, timed. */
  async function opened(
    ends: FakeReader["ends"],
    more: Partial<SrOptions> = FAST,
    set: (fake: FakeReader) => void = () => undefined,
    reader: "nvda" | "voiceover" = "voiceover",
  ) {
    const made = make(reader, [], (p) => p.clickBody(), more);
    made.fake.ends = ends;
    set(made.fake);
    const t0 = Date.now();
    const result = await made.sr.open("/example/chart/variants/").then(
      () => "opened",
      (e: Error) => e.message,
    );
    return { ...made, result, ms: Date.now() - t0 };
  }

  test("the helper stalls, and the restarted helper ends: VoiceOver is restarted once, with the fixture's options, and the test goes on", async () => {
    const { sr, fake, page, result } = await opened(["hang"]);
    expect(result).toBe("opened");
    expect(fake.calls).toEqual(["helper", "stop", "start", "helper"]);
    expect(fake.started).toEqual([START]);
    expect(sr.faults).toEqual([]);
    expect(page.covered).toBe(false);
    expect(sr.windows["open: restart"]).toEqual([
      expect.stringContaining("did not end within 0.05 s"),
    ]);
  });
  test("it stalls again after the restart: X0 within the bounds, naming both", async () => {
    const { sr, fake, page, result, ms } = await opened(["hang", "hang"]);
    expect(result).toContain("rule faults");
    expect(ms).toBeLessThan(2000);
    expect(fake.calls).toEqual(["helper", "stop", "start", "helper"]);
    expect(page.covered).toBe(false);
    expect(x0s(sr)).toEqual([
      expect.stringMatching(
        /^open: navigateToWebContent\(\) did not end within 0\.05 s, and again after VoiceOver was restarted: did not end within 0\.05 s/,
      ),
    ]);
  });
  test('it throws "VoiceOver not running" after a delay: restarted, and it recovers', async () => {
    const { sr, fake, result } = await opened([20]);
    expect(result).toBe("opened");
    expect(fake.calls).toEqual(["helper", "stop", "start", "helper"]);
    expect(sr.windows["open: restart"]).toEqual([
      expect.stringContaining('threw "VoiceOver not running" after'),
    ]);
  });
  test('it throws "VoiceOver not running" twice: X0 names the cause', async () => {
    const { sr, result } = await opened([20, 20]);
    expect(result).toContain("rule faults");
    expect(x0s(sr)).toEqual([
      expect.stringMatching(
        /^open: navigateToWebContent\(\) threw "VoiceOver not running" after .* s, and again after VoiceOver was restarted: threw "VoiceOver not running"/,
      ),
    ]);
  });
  test("the restart's start() fails: X0 names the stall and the restart", async () => {
    const { sr, fake, result } = await opened(["hang"], FAST, (f) => {
      f.startFails = new Error("VoiceOver cannot be started");
    });
    expect(result).toContain("rule faults");
    expect(fake.calls).toEqual(["helper", "stop", "start"]);
    expect(x0s(sr)).toEqual([
      expect.stringMatching(
        /^open: navigateToWebContent\(\) did not end within 0\.05 s; VoiceOver's restart failed: VoiceOver cannot be started/,
      ),
    ]);
  });
  test("the restart's stop() never ends: X0 within its bound, and no start()", async () => {
    const { sr, fake, result, ms } = await opened(["hang"], FAST, (f) => {
      f.stopHangs = true;
    });
    expect(result).toContain("rule faults");
    expect(ms).toBeLessThan(2000);
    expect(fake.calls).toEqual(["helper", "stop"]);
    expect(x0s(sr)).toEqual([
      expect.stringContaining("VoiceOver's restart did not end within 0.05 s"),
    ]);
  });
  // The review, finding 1: what VoiceOver said while the helper stalled is kept.
  test("what VoiceOver said in the stall is kept: the open: stalled window, the last phrase in the X0, and the times on the [sr] line", async () => {
    const log = spyOn(console, "log").mockImplementation(() => undefined);
    try {
      const { sr, result } = await opened(["hang", "hang"], FAST, (f) => {
        f.stallSays = ["Safari", "Notification Centre", "Safari"];
      });
      expect(result).toContain("rule faults");
      expect(sr.windows["open: stalled"]).toEqual([
        "Notification Centre",
        "Safari",
      ]);
      expect(sr.windows["open: stalled: item text"]).toEqual([
        "item: Notification Centre",
        "item: Safari",
      ]);
      expect(x0s(sr)).toEqual([
        expect.stringContaining('; VoiceOver last said "Safari"'),
      ]);
      const line = log.mock.calls.map((c) => String(c[0])).join("\n");
      expect(line).toMatch(
        /\[sr\] .*stall \d+\.\d s, restart \d+\.\d s, helper again \d+\.\d s/,
      );
    } finally {
      log.mockRestore();
    }
  });
  // The review, finding 4a: no second helper, and no start, while the first lives.
  test("the stalled helper does not end on stop(): no start(), and X0 names the restart's bound", async () => {
    const { sr, fake, result, ms } = await opened(["deaf"]);
    expect(result).toContain("rule faults");
    expect(ms).toBeLessThan(2000);
    expect(fake.calls).toEqual(["helper", "stop"]);
    expect(x0s(sr)).toEqual([
      expect.stringContaining("VoiceOver's restart did not end within 0.05 s"),
    ]);
  });
  // The review, finding 4b: a failed stop() starts nothing.
  test("the restart's stop() throws: X0 names it, and no start()", async () => {
    const { sr, fake, result } = await opened(["hang"], FAST, (f) => {
      f.stopFails = new Error(
        "Timed out waiting for VoiceOver to not be running",
      );
    });
    expect(result).toContain("rule faults");
    expect(fake.calls).toEqual(["helper", "stop"]);
    expect(x0s(sr)).toEqual([
      expect.stringContaining(
        "VoiceOver's restart failed: Timed out waiting for VoiceOver to not be running",
      ),
    ]);
  });
  test("NVDA: a stalled helper is X0 at its bound, with no restart, and the cover is lifted", async () => {
    const { sr, fake, page, result, ms } = await opened(
      ["hang"],
      FAST,
      undefined,
      "nvda",
    );
    expect(result).toContain("rule faults");
    expect(ms).toBeLessThan(2000);
    expect(fake.calls).toEqual(["helper"]);
    expect(page.covered).toBe(false);
    expect(x0s(sr)).toEqual([
      "open: navigateToWebContent() did not end within 0.05 s",
    ]);
  });
  test("any other helper error is thrown on, unchanged, with no restart", async () => {
    const { sr, fake, result } = await opened([
      new Error("Unable to focus the application window"),
    ]);
    expect(result).toBe("Unable to focus the application window");
    expect(fake.calls).toEqual(["helper"]);
    expect(sr.faults).toEqual([]);
  });
  test("a helper that ends in time is called once, as before", async () => {
    const { sr, fake, result } = await opened([]);
    expect(result).toBe("opened");
    expect(fake.calls).toEqual(["helper"]);
    expect(sr.windows).toEqual({});
  });
  test("the bounds: a whole stall, restart and second stall fit inside the suite's 5-minute timeout", () => {
    expect(HELPER_MS).toBe(60_000);
    expect(RESTART_MS).toBe(60_000);
    expect(2 * HELPER_MS + RESTART_MS).toBeLessThan(5 * 60_000);
  });
});

describe('022ao: NVDA\'s "Unable to focus" is retried once, with its evidence', () => {
  /** `@guidepup/playwright` 0.21.0's message, as the landing run and run 9 printed it (READ). */
  const NIGHTLY = (title = "Pagination") =>
    new Error(
      `Unable to focus the application window with name "Nightly" or title "${title}" after 10 attempts.`,
    );
  const FAST = { helperMs: 50, restartMs: 50 };
  async function opened(
    ends: FakeReader["ends"],
    reader: "nvda" | "voiceover" = "nvda",
    said: string[] = [],
  ) {
    const made = make(reader, [], (p) => p.clickBody(), {
      ...FAST,
      ...(reader === "voiceover" ? { start: { capture: true } } : {}),
    });
    made.fake.ends = ends;
    made.fake.log = [...said];
    const t0 = Date.now();
    const result = await made.sr.open("/example/pagination/narrow/").then(
      () => "opened",
      (e: Error) => e.message,
    );
    return { ...made, result, ms: Date.now() - t0 };
  }
  const quiet = () => spyOn(console, "log").mockImplementation(() => undefined);

  test("the pattern is guidepup's message, whole, for any window name and title", () => {
    expect(UNFOCUSED.test(NIGHTLY().message)).toBe(true);
    expect(UNFOCUSED.test(NIGHTLY('Settings "beta"').message)).toBe(true);
    for (const m of [
      "Unable to focus the application window",
      'Unable to focus the application window with name "Nightly" or title "x" after 9 attempts.',
      'Unable to focus the application window with name "Nightly" or title "x" after 10 attempts',
      'Error: Unable to focus the application window with name "Nightly" or title "x" after 10 attempts.',
    ])
      expect(UNFOCUSED.test(m)).toBe(false);
  });

  test("it throws once, then the helper ends: one retry, the page brought to the front, and the test goes on", async () => {
    const log = quiet();
    try {
      const { sr, fake, page, result } = await opened([NIGHTLY()], "nvda", [
        "Taskbar",
        "Nightly",
        "Program Manager",
      ]);
      expect(result).toBe("opened");
      expect(fake.calls).toEqual(["helper", "helper"]);
      expect(fake.calls).not.toContain("stop");
      // open()'s own, then the retry's.
      expect(page.fronted).toBe(2);
      expect(sr.faults).toEqual([]);
      expect(page.covered).toBe(false);
      expect(sr.windows["open: unfocused"]).toEqual([
        "Taskbar",
        "Nightly",
        "Program Manager",
      ]);
      expect(sr.windows["open: retry"]).toEqual([
        expect.stringMatching(
          /^open: navigateToWebContent\(\) threw "Unable to focus the application window with name \\"Nightly\\" or title \\"Pagination\\" after 10 attempts\." after \d+\.\d s; retried once, and the helper ended; NVDA last said "Program Manager" before the retry \(first \d+\.\d s, retry \d+\.\d s\)$/,
        ),
      ]);
      const line = log.mock.calls.map((c) => String(c[0])).join("\n");
      expect(line).toContain("[sr] ");
      expect(line).toContain("retried once, and the helper ended");
    } finally {
      log.mockRestore();
    }
  });

  test("it throws twice: X0 names both, and there is no third helper", async () => {
    const log = quiet();
    try {
      const { sr, fake, page, result } = await opened([NIGHTLY(), NIGHTLY()]);
      expect(result).toContain("rule faults");
      expect(fake.calls).toEqual(["helper", "helper"]);
      expect(page.covered).toBe(false);
      expect(x0s(sr)).toEqual([
        expect.stringMatching(
          /^open: navigateToWebContent\(\) threw "Unable to focus .* after 10 attempts\." after \d+\.\d s, and again on its one retry: threw "Unable to focus .* after 10 attempts\." after \d+\.\d s; NVDA said nothing before the retry$/,
        ),
      ]);
    } finally {
      log.mockRestore();
    }
  });

  test("the retry stalls: X0 within its bound", async () => {
    const log = quiet();
    try {
      const { sr, fake, result, ms } = await opened([NIGHTLY(), "hang"]);
      expect(result).toContain("rule faults");
      expect(ms).toBeLessThan(2000);
      expect(fake.calls).toEqual(["helper", "helper"]);
      expect(x0s(sr)).toEqual([
        expect.stringContaining(
          "and again on its one retry: did not end within 0.05 s",
        ),
      ]);
    } finally {
      log.mockRestore();
    }
  });

  test("the retry throws another error: it is thrown on, unchanged", async () => {
    const log = quiet();
    try {
      const { fake, page, result } = await opened([
        NIGHTLY(),
        new Error("Timed out waiting for NVDA"),
      ]);
      expect(result).toBe("Timed out waiting for NVDA");
      expect(fake.calls).toEqual(["helper", "helper"]);
      expect(page.covered).toBe(false);
    } finally {
      log.mockRestore();
    }
  });

  test("any other NVDA helper error is thrown on, with no retry", async () => {
    for (const e of [
      new Error("Unable to focus the application window"),
      new Error(
        'Unable to focus the application window with name "Nightly" or title "x" after 9 attempts.',
      ),
      new Error("NVDA is not running"),
    ]) {
      const { sr, fake, result } = await opened([e]);
      expect(result).toBe(e.message);
      expect(fake.calls).toEqual(["helper"]);
      expect(sr.faults).toEqual([]);
      expect(sr.windows).toEqual({});
    }
  });

  test("under VoiceOver the same message is thrown on, with no retry and no restart", async () => {
    const { fake, result } = await opened([NIGHTLY()], "voiceover");
    expect(result).toBe(NIGHTLY().message);
    expect(fake.calls).toEqual(["helper"]);
  });

  test("an NVDA stall is still X0 at its bound, with no retry (022ad)", async () => {
    const { sr, fake, result } = await opened(["hang"]);
    expect(result).toContain("rule faults");
    expect(fake.calls).toEqual(["helper"]);
    expect(x0s(sr)).toEqual([
      "open: navigateToWebContent() did not end within 0.05 s",
    ]);
  });
});

describe('022aw: "VoiceOver cannot be started" by osascript\'s timeout is retried once', () => {
  /**
   * guidepup 0.40.0's error, as the probe run's VO wk shard 1 and run 12's
   * VO chr shard 4 printed it (READ): `start()` wraps its last attempt's
   * error, which `requestStart()` wrapped around the `execFileSync`
   * timeout (`macOS/VoiceOver/start.js`, `VoiceOver.js`).
   */
  const osascript = () => {
    const e = new Error("spawnSync /usr/bin/osascript ETIMEDOUT");
    e.name = "SystemError";
    return e;
  };
  const SEEN = () =>
    new Error(CANNOT_START, {
      cause: new Error(CANNOT_START, { cause: osascript() }),
    });
  const FAST = { pauseMs: 20, retryMs: 50 };
  const quiet = () => spyOn(console, "log").mockImplementation(() => undefined);
  type End = Error | "hang" | undefined;

  /** A start that ends, in turn, as `ends` says: an Error thrown, "hang", or started. */
  function starter(ends: End[]) {
    const calls: number[] = [];
    const start = async () => {
      calls.push(Date.now());
      const end = ends.shift();
      if (end === "hang") return new Promise<void>(() => undefined);
      if (end) throw end;
    };
    return { start, calls };
  }
  const retried = (ends: End[], reader = "voiceover") => {
    const { start, calls } = starter(ends);
    const t0 = Date.now();
    return startWithRetry(start, { reader, title: "a test", ...FAST }).then(
      (note) => ({ note, error: undefined, calls, ms: Date.now() - t0 }),
      (error: Error) => ({
        note: undefined,
        error,
        calls,
        ms: Date.now() - t0,
      }),
    );
  };

  test("the match is guidepup's chain, each message whole: the form seen, and its cause wrapped once", () => {
    expect(startTimedOut(SEEN())).toBe(true);
    expect(startTimedOut(new Error(CANNOT_START, { cause: osascript() }))).toBe(
      true,
    );
    expect(
      OSASCRIPT_TIMEDOUT.test("spawnSync /usr/bin/osascript ETIMEDOUT"),
    ).toBe(true);
  });

  test("anything else is no match: no cause, another cause, another wording, or another link between", () => {
    const wrap = (...messages: string[]) =>
      messages.reduceRight<Error | undefined>(
        (cause, m) => new Error(m, cause ? { cause } : undefined),
        undefined,
      );
    for (const e of [
      new Error(CANNOT_START),
      wrap(CANNOT_START, "Timed out waiting."),
      wrap(CANNOT_START, CANNOT_START, "spawnSync /usr/bin/osascript EACCES"),
      wrap(CANNOT_START, "spawnSync /usr/bin/osascript ETIMEDOUT "),
      wrap(CANNOT_START, "Error: spawnSync /usr/bin/osascript ETIMEDOUT"),
      wrap(CANNOT_START, "spawnSync osascript ETIMEDOUT"),
      wrap(
        "VoiceOver cannot be started.",
        "spawnSync /usr/bin/osascript ETIMEDOUT",
      ),
      wrap("VoiceOver not running", "spawnSync /usr/bin/osascript ETIMEDOUT"),
      wrap(
        CANNOT_START,
        "Timed out waiting.",
        "spawnSync /usr/bin/osascript ETIMEDOUT",
      ),
      osascript(),
      "VoiceOver cannot be started",
      undefined,
    ])
      expect(startTimedOut(e)).toBe(false);
  });

  test("a start that ends is called once, and nothing is logged", async () => {
    const log = quiet();
    try {
      const { note, error, calls } = await retried([undefined]);
      expect(error).toBeUndefined();
      expect(note).toBeNull();
      expect(calls).toHaveLength(1);
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  test("it fails once, then starts: one retry after the pause, the first error kept in the note and on an [sr] line", async () => {
    const log = quiet();
    try {
      const { note, error, calls } = await retried([SEEN(), undefined]);
      expect(error).toBeUndefined();
      expect(calls).toHaveLength(2);
      expect(calls[1]! - calls[0]!).toBeGreaterThanOrEqual(FAST.pauseMs - 2);
      expect(note).toMatch(
        /^start: guidepup's start\(\) threw "VoiceOver cannot be started ← VoiceOver cannot be started ← SystemError: spawnSync \/usr\/bin\/osascript ETIMEDOUT" after \d+\.\d s; retried once, and VoiceOver started \(first \d+\.\d s, pause 0\.02 s, retry \d+\.\d s\)$/,
      );
      expect(log.mock.calls.map((c) => String(c[0]))).toEqual([
        `[sr] a test: ${note}`,
      ]);
    } finally {
      log.mockRestore();
    }
  });

  test("it fails twice: the test fails, naming both, the second error as the cause, and there is no third start", async () => {
    const log = quiet();
    try {
      const second = SEEN();
      const { error, calls } = await retried([SEEN(), second, undefined]);
      expect(calls).toHaveLength(2);
      expect(error?.message).toMatch(
        /^start: guidepup's start\(\) threw "VoiceOver cannot be started ← VoiceOver cannot be started ← SystemError: spawnSync \/usr\/bin\/osascript ETIMEDOUT" after \d+\.\d s, and again on its one retry: threw "VoiceOver cannot be started ← VoiceOver cannot be started ← SystemError: spawnSync \/usr\/bin\/osascript ETIMEDOUT" after \d+\.\d s \(first \d+\.\d s, pause 0\.02 s, retry \d+\.\d s\)$/,
      );
      expect(error?.cause).toBe(second);
      // What is thrown is not the error retried, so nothing retries it again.
      expect(startTimedOut(error)).toBe(false);
      expect(log.mock.calls.map((c) => String(c[0]))).toEqual([
        `[sr] a test: ${error?.message}`,
      ]);
    } finally {
      log.mockRestore();
    }
  });

  test("the retry never ends: the test fails within its bound", async () => {
    const log = quiet();
    try {
      const { error, calls, ms } = await retried([SEEN(), "hang"]);
      expect(calls).toHaveLength(2);
      expect(ms).toBeLessThan(2000);
      expect(error?.message).toContain(
        "and again on its one retry: did not end within 0.05 s",
      );
    } finally {
      log.mockRestore();
    }
  });

  test("the retry throws another error: the test fails, naming both", async () => {
    const log = quiet();
    try {
      const other = new Error("VoiceOver is already running");
      const { error, calls } = await retried([SEEN(), other]);
      expect(calls).toHaveLength(2);
      expect(error?.message).toContain(
        'and again on its one retry: threw "VoiceOver is already running"',
      );
      expect(error?.cause).toBe(other);
    } finally {
      log.mockRestore();
    }
  });

  test("any other start error is thrown on, unchanged, with no retry and no line", async () => {
    const log = quiet();
    try {
      for (const e of [
        new Error(CANNOT_START),
        new Error(CANNOT_START, { cause: new Error("Timed out waiting.") }),
        new Error("VoiceOver is not supported"),
        osascript(),
      ]) {
        const { error, calls } = await retried([e, undefined]);
        expect(error).toBe(e);
        expect(calls).toHaveLength(1);
      }
      expect(log).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  test("under NVDA, Orca or a dry run the same error is thrown on, with no retry", async () => {
    for (const reader of ["nvda", "orca", "dry"]) {
      const e = SEEN();
      const { error, calls } = await retried([e, undefined], reader);
      expect(error).toBe(e);
      expect(calls).toHaveLength(1);
    }
  });

  test("the bounds: a first start, the pause and a bounded retry fit inside the suite's 5-minute timeout", () => {
    expect(START_PAUSE_MS).toBe(5_000);
    // 022ba, from the change review of 022at to 022az, finding 5 (READ,
    // guidepup 0.40.0's `lib/`). `start()` first stops any VoiceOver
    // (`terminateVoiceOverProcess`, then `waitForNotRunning`), then tries
    // twice (`#START_ATTEMPTS`). Each try stops any VoiceOver again, waits
    // for it not to run, asks by osascript, waits for it to answer, pauses,
    // activates it and waits for it to run. Each step at its bound:
    const pgrep = 2_000; // `isRunning`'s `pgrep`, when nothing runs
    const notRunning = 30_000; // `waitForNotRunning`
    const osascript = 5_000; // `requestStart`'s `execFileSync`
    const ready = 30_000; // `waitForReady`
    const pause = 500;
    // `activate`: three tries (`DEFAULT_RETRY_COUNT`), each osascript's
    // 5 s timeout and its 1 s grace, then 0.5 s.
    const activate = 3 * (5_000 + 1_000 + 500);
    const running = 30_000; // `waitForRunning`
    expect(activate).toBe(19_500);
    const stops = pgrep + notRunning;
    const slow =
      pgrep + notRunning + osascript + ready + pause + activate + running;
    const timedOut = pgrep + notRunning + osascript;
    expect(slow).toBe(117_000);
    // The case the bound covers: the retry's first try times out at
    // osascript, as the one before it did, and its second starts slowly,
    // every step near its bound: 186 s. 120 s failed it.
    const slowRetry = stops + timedOut + slow;
    expect(slowRetry).toBe(186_000);
    expect(START_RETRY_MS).toBe(190_000);
    expect(slowRetry).toBeLessThanOrEqual(START_RETRY_MS);
    // A retry whose first try fails late (another 117 s), or that must
    // quit a VoiceOver the timed-out request started, can need more, and
    // is failed, naming both errors.
    expect(stops + slow + slow).toBeGreaterThan(START_RETRY_MS);
    // Before the first window: the first start seen (12.1 s, the 022aw
    // memo's READ), the pause and the bound fit the 5 minutes, less the
    // reserve. A slower first start cuts the bound to the test's deadline
    // (below), so the retry's failure is still named before the timeout.
    expect(START_RESERVE_MS).toBe(15_000);
    expect(12_100 + START_PAUSE_MS + START_RETRY_MS).toBeLessThan(
      5 * 60_000 - START_RESERVE_MS,
    );
    // The worst first start that still matches: a slow try, then one timed
    // out at osascript. With it, the full bound would not fit.
    const worstFirst = stops + slow + timedOut;
    expect(worstFirst + START_PAUSE_MS + START_RETRY_MS).toBeGreaterThan(
      5 * 60_000,
    );
  });

  test("022ba: the retry's bound is cut to the test's deadline, so its failure is named before the timeout", async () => {
    const log = quiet();
    try {
      const { start, calls } = starter([SEEN(), "hang"]);
      const t0 = Date.now();
      const error = await startWithRetry(start, {
        reader: "voiceover",
        title: "a test",
        pauseMs: 20,
        retryMs: 60_000,
        deadline: Date.now() + 400,
      }).then(
        () => undefined,
        (e: Error) => e,
      );
      expect(calls).toHaveLength(2);
      expect(Date.now() - t0).toBeLessThan(1_500);
      expect(error?.message).toMatch(
        /and again on its one retry: did not end within 0\.[1-4] s/,
      );
    } finally {
      log.mockRestore();
    }
  });

  test("022ba: the fixture gives the retry the test's deadline, less the reserve", async () => {
    const source = await Bun.file("tests/sr/fixtures.ts").text();
    expect(source).toMatch(
      /deadline:\s*info\.timeout\s*\?\s*began \+ info\.timeout - START_RESERVE_MS\s*:\s*undefined/,
    );
  });

  // 022ay, from 022aw's review, finding 4: the spec says one wrap or two.
  test("one wrap or two match, as guidepup wraps; three do not", () => {
    const chain = (wraps: number) => {
      let e: Error = osascript();
      for (let i = 0; i < wraps; i++) e = new Error(CANNOT_START, { cause: e });
      return e;
    };
    expect(startTimedOut(chain(1))).toBe(true);
    expect(startTimedOut(chain(2))).toBe(true);
    expect(startTimedOut(chain(3))).toBe(false);
    expect(startTimedOut(chain(7))).toBe(false);
    // A cause below the timeout is one more link, so it is refused too.
    const deeper = osascript();
    deeper.cause = new Error("EAGAIN");
    expect(startTimedOut(new Error(CANNOT_START, { cause: deeper }))).toBe(
      false,
    );
  });

  test("onceWrapped: the first call goes to the wrapper, the next to the original; restore leaves the object as it was", async () => {
    class Reader {
      async start(o: string) {
        return `original ${o}`;
      }
    }
    const r = new Reader();
    const restore = onceWrapped(
      r,
      "start",
      (original) => async (o: string) => `wrapped ${await original.call(r, o)}`,
    );
    expect(Object.hasOwn(r, "start")).toBe(true);
    expect(await r.start("a")).toBe("wrapped original a");
    expect(await r.start("b")).toBe("original b");
    expect(Object.hasOwn(r, "start")).toBe(false);
    restore();
    expect(Object.hasOwn(r, "start")).toBe(false);
    const unused = onceWrapped(r, "start", () => async () => "wrapped");
    unused();
    expect(await r.start("c")).toBe("original c");
    expect(Object.hasOwn(r, "start")).toBe(false);
  });

  test("guidepup's fixture and the suite share one guidepup: @guidepup/playwright resolves the same @guidepup/guidepup", () => {
    const ours = require.resolve("@guidepup/guidepup");
    const theirs = require.resolve("@guidepup/guidepup", {
      paths: [path.dirname(require.resolve("@guidepup/playwright"))],
    });
    expect(theirs).toBe(ours);
  });
});

describe("022bf 1.5: the window a fault judged, and what was focused as it opened", () => {
  /** A `TestInfo` that keeps what is attached. */
  const keeping = () => {
    const attached: { name: string; body: string }[] = [];
    const info = {
      title: "a test",
      attach: async (name: string, o: { body: string }) => {
        attached.push({ name, body: o.body });
      },
    } as unknown as TestInfo;
    const faults = () =>
      JSON.parse(attached.findLast((a) => a.name === "faults.json")!.body);
    return { info, attached, faults };
  };
  const build = (
    reader: "voiceover" | "nvda",
    said: string[],
    more: Partial<SrOptions> = {},
    page = new FakePage(),
  ) => {
    const k = keeping();
    const fake = new FakeReader(said, undefined, page);
    const sr = new Sr(
      page as unknown as Page,
      fake as unknown as ScreenReaderPlaywright,
      k.info,
      { reader, dry: false, ...more },
    );
    return { sr, fake, page, ...k };
  };

  test("each L1, F1, O1 and B1 fault names its window and text, B1's its then; their X0s carry text", async () => {
    const { sr, faults } = build("voiceover", ["Something else", "Other"]);
    const after = await sr.after(async () => undefined);
    const quiet = await sr.after(async () => undefined, "quiet");
    sr.fact("focus on the target", true);
    await expect(
      sr.judge(
        L1(after, "Saved"),
        F1(after, ["Name", "Name field"]),
        O1(after, "Edit profile"),
        B1(after, "Route", "Something else"),
        B1(after, "Route", "Success"),
        L1(quiet, "Saved"),
      ),
    ).rejects.toThrow();
    const got = faults() as Record<string, unknown>[];
    expect(got.map((f) => [f.rule, f.window, f.text, f.then])).toEqual([
      ["L1", "after", "Saved", undefined],
      ["F1", "after", ["Name", "Name field"], undefined],
      ["O1", "after", "Edit profile", undefined],
      ["B1", "after", "Route", "Something else"],
      ["X0", "after", "Route", "Success"],
      ["X0", "quiet", "Saved", undefined],
    ]);
    // Every fault that names its window carries the attempt's DOM facts.
    for (const f of got)
      expect(f.dom).toEqual([{ fact: "focus on the target", holds: true }]);
  });

  test("no other field changes: the rule and the message are as before", async () => {
    const { sr, faults } = build("voiceover", ["Something else", ""]);
    const after = await sr.after(async () => undefined);
    const before = L1(["Something else"], "Saved");
    await expect(sr.judge(L1(after, "Saved"))).rejects.toThrow();
    const [f] = faults();
    // 022af decision 6 adds `call`, the judge() call's number.
    expect(Object.keys(f).sort()).toEqual(
      ["call", "dom", "message", "rule", "text", "window"].sort(),
    );
    expect(f.rule).toBe(before[0]!.rule);
    expect(f.message).toBe(before[0]!.message);
    // The judged array is not written: it is not an enumerable property.
    expect(JSON.stringify(before[0])).not.toContain("Something else");
    // The count rules and the rest carry nothing of 022bf's; 022af
    // decision 6 gives every fault about one text its `text`.
    const plain = L2(["Saved"], ["Saved"], "Saved");
    expect(Object.keys(plain[0]!).sort()).toEqual(["message", "rule", "text"]);
  });

  test("a fault on a mapped array has no window", async () => {
    const { sr, faults } = build("voiceover", ["Something else", ""]);
    const after = await sr.after(async () => undefined);
    await expect(
      sr.judge(
        F1(
          after.map((p) => p),
          "Name",
        ),
      ),
    ).rejects.toThrow();
    const [f] = faults();
    expect(f.window).toBeUndefined();
    expect(f.dom).toBeUndefined();
    expect(f.text).toBe("Name");
  });

  test("sr.without() is P2's old expression, element for element, and carries the window and without", async () => {
    const said = [
      "Page 12 of 12",
      "Page 12 of 12. list, with 6 items, Page, 12, button, current page",
    ];
    const { sr, faults } = build("nvda", [said.join(". ")]);
    const after = await sr.after(async () => undefined);
    const status = normalise("Page 12 of 12");
    const old = after.map((p) => normalise(p).replaceAll(status, " "));
    const now = sr.without(after, "Page 12 of 12");
    expect(now).toEqual(old);
    await expect(sr.judge(F1(now, "Previous page"))).rejects.toThrow();
    const [f] = faults();
    expect(f.window).toBe("after");
    expect(f.without).toEqual(["Page 12 of 12"]);
    // A derived window stays a derived window through without().
    const { sr: sr2, faults: faults2 } = build("nvda", ["x"]);
    const a2 = await sr2.after(async () => undefined);
    await expect(
      sr2.judge(
        F1(
          sr2.without(
            a2.map((p) => p),
            "x",
          ),
          "Name",
        ),
      ),
    ).rejects.toThrow();
    expect(faults2()[0].window).toBeUndefined();
  });

  /** A fake DOM: the focused element and its ancestors. */
  type El = {
    getAttribute(name: string): string | null;
    parentElement: El | null;
    textContent: string;
    labels?: El[];
  };
  const el = (
    attrs: Record<string, string>,
    text = "",
    parent: El | null = null,
  ): El => ({
    getAttribute: (n) => attrs[n] ?? null,
    parentElement: parent,
    textContent: text,
  });
  const withDocument = async <T>(
    doc: { activeElement: El | null; body: El; ids?: Record<string, El> },
    run: () => Promise<T>,
  ): Promise<T> => {
    const g = globalThis as { document?: unknown };
    const was = g.document;
    g.document = {
      activeElement: doc.activeElement,
      body: doc.body,
      getElementById: (id: string) => doc.ids?.[id] ?? null,
    };
    try {
      return await run();
    } finally {
      g.document = was;
    }
  };
  /** A page whose `evaluate` runs the in-page function, noting when. */
  class NamesPage extends FakePage {
    readAt: number[] = [];
    hang = false;
    override async evaluate(fn: unknown): Promise<unknown> {
      if (fn === focusNamesIn) {
        this.readAt.push(Date.now());
        if (this.hang) return new Promise(() => undefined);
        return (fn as () => unknown)();
      }
      return super.evaluate(fn);
    }
  }

  test("the focus names: the focused element's and its named ancestors' only, read before the window starts", async () => {
    const body = el({});
    const main = el({}, "", body);
    const nav = el({ "aria-label": "Invoice pages" }, "", main);
    const list = el({}, "", nav);
    const heading = el({}, "Pages", null);
    const region = el({ "aria-labelledby": "h" }, "", list);
    const item = el({}, "", region);
    const button = el({}, " Next   page ", item);
    const page = new NamesPage();
    const { sr } = build("voiceover", ["Page 12"], { focusNames: true }, page);
    await withDocument(
      { activeElement: button, body, ids: { h: heading } },
      async () => {
        await sr.after(async () => undefined);
      },
    );
    expect(sr.times[0]!.focusNames).toEqual([
      "Next page",
      "Pages",
      "Invoice pages",
    ]);
    expect(page.readAt).toHaveLength(1);
    expect(page.readAt[0]!).toBeLessThanOrEqual(sr.times[0]!.start);
  });

  test("the focused element's own name: aria-label, then aria-labelledby, then its label, then its text", async () => {
    const body = el({});
    const label = el({}, "Message");
    const textarea = { ...el({}, "typed text", body), labels: [label] };
    const page = new NamesPage();
    const { sr } = build("voiceover", ["x"], { focusNames: true }, page);
    await withDocument({ activeElement: textarea, body }, () =>
      sr.after(async () => undefined),
    );
    expect(sr.times[0]!.focusNames).toEqual(["Message"]);
    const labelled = el({ "aria-label": "Stop response" }, "Stop", body);
    const page2 = new NamesPage();
    const b = build("voiceover", ["x"], { focusNames: true }, page2);
    await withDocument({ activeElement: labelled, body }, () =>
      b.sr.after(async () => undefined),
    );
    expect(b.sr.times[0]!.focusNames).toEqual(["Stop response"]);
    const page3 = new NamesPage();
    const c = build("voiceover", ["x"], { focusNames: true }, page3);
    await withDocument({ activeElement: body, body }, () =>
      c.sr.after(async () => undefined),
    );
    expect(c.sr.times[0]!.focusNames).toEqual([]);
  });

  test("a read that never answers is null at its 2 s bound", async () => {
    const page = new NamesPage();
    page.hang = true;
    const { sr } = build("voiceover", ["x"], { focusNames: true }, page);
    const t0 = Date.now();
    await sr.after(async () => undefined);
    expect(sr.times[0]!.focusNames).toBeNull();
    expect(Date.now() - t0).toBeGreaterThanOrEqual(WHERE_MS - 50);
    expect(Date.now() - t0).toBeLessThan(WHERE_MS + 1000);
  }, 10_000);

  test("not read under NVDA, dry, or with no recording", async () => {
    for (const [reader, more] of [
      ["nvda", { focusNames: true }],
      ["voiceover", { focusNames: true, dry: true }],
      ["voiceover", { focusNames: false }],
      ["voiceover", {}],
    ] as const) {
      const page = new NamesPage();
      const { sr } = build(reader, ["x"], more, page);
      await sr.after(async () => undefined);
      expect(page.readAt).toEqual([]);
      expect("focusNames" in sr.times[0]!).toBe(false);
    }
  });
});

// 022af criterion 4: under a reader line, `judge()` holds the faults the
// line names, throws on any other at once, and the test goes on.
describe("022af criterion 4: holding a reader's own fault", () => {
  const TITLE = "There is a problem";
  const MSG = "Enter a project name";
  const LINE: ReaderLine = {
    kind: "reader",
    file: "error-summary.sr.ts",
    title: "t",
    where: { reader: "nvda", browser: "firefox" },
    expect: {
      faults: [
        { rule: "L1", says: TITLE },
        { rule: "L3", says: MSG },
      ],
    },
    finding: "f",
    culprit: "nvda",
    reason: "r",
    versions: { reader: "2026.3", browser: "150", os: "10.0.26100" },
    evidence: [{ kind: "source", at: "https://example.org", on: "2026-12-01" }],
    memo: "context/research/x.md",
    agreedIn: "context/reviews/x.md",
    since: "2026-12-01",
    checked: "2026-12-01",
    reviewBy: "2027-02-01",
    shown: "The title is not said.",
  };
  const build = (said: string[], line?: ReaderLine) => {
    const attached: { name: string; body: string }[] = [];
    const info = {
      title: "t",
      attach: async (name: string, o: { body: string }) => {
        attached.push({ name, body: o.body });
      },
    } as unknown as TestInfo;
    const page = new FakePage();
    const fake = new FakeReader(said, undefined, page);
    const sr = new Sr(
      page as unknown as Page,
      fake as unknown as ScreenReaderPlaywright,
      info,
      { reader: "nvda", dry: false, line },
    );
    const last = () =>
      JSON.parse(attached.findLast((a) => a.name === "faults.json")!.body);
    return { sr, last };
  };
  const DOUBLED = `${MSG}. ${MSG}`;

  test("a first window that faults as the line says is held; the second window runs and is judged", async () => {
    const { sr, last } = build([DOUBLED, "Saved"], LINE);
    const first = await sr.after(async () => undefined, "first");
    await sr.judge(L1(first, TITLE), L3(first, MSG));
    const second = await sr.after(async () => undefined, "second");
    await sr.judge(L1(second, "Saved"));
    expect(Object.keys(sr.windows)).toEqual(["first", "second"]);
    const got = last() as Record<string, unknown>[];
    expect(got.map((f) => [f.rule, f.call, f.held])).toEqual([
      ["L1", 1, true],
      ["L3", 1, true],
    ]);
    expect(() => failHeld(sr)).toThrow(HELD_AT_END);
  });

  test("a second-window fault of another rule throws at once", async () => {
    const { sr, last } = build([DOUBLED, "Other"], LINE);
    const first = await sr.after(async () => undefined, "first");
    await sr.judge(L1(first, TITLE), L3(first, MSG));
    const second = await sr.after(async () => undefined, "second");
    await expect(
      sr.judge(L2(["Saved"], second.concat("Saved"), "Saved")),
    ).rejects.toThrow();
    const got = last() as Record<string, unknown>[];
    expect(got.map((f) => [f.rule, f.call, f.held])).toEqual([
      ["L1", 1, true],
      ["L3", 1, true],
      ["L2", 2, undefined],
    ]);
  });

  test("an O2 X0 in a call that holds an L1 fault throws", async () => {
    const { sr } = build([MSG], LINE);
    const first = await sr.after(async () => undefined, "first");
    await expect(
      sr.judge(L1(first, TITLE), [
        {
          rule: "X0",
          message:
            "O2: the overlay has no inside text to prove the reader got in",
        },
      ]),
    ).rejects.toThrow();
  });

  test("an L3 follow-on X0 beside a held L1 for its text is held", async () => {
    const { sr, last } = build([MSG], LINE);
    const first = await sr.after(async () => undefined, "first");
    await sr.judge(L1(first, TITLE), L3(first, TITLE));
    const got = last() as Record<string, unknown>[];
    expect(got.map((f) => [f.rule, f.after, f.held])).toEqual([
      ["L1", undefined, true],
      ["X0", "L1", true],
    ]);
  });

  test("with no fault held, the end does not fail; with no line, the first fault throws as today, with its call", async () => {
    const quiet = build([TITLE], LINE);
    await quiet.sr.judge(
      L1(await quiet.sr.after(async () => undefined), TITLE),
    );
    expect(() => failHeld(quiet.sr)).not.toThrow();
    const { sr, last } = build([MSG]);
    const after = await sr.after(async () => undefined);
    await expect(sr.judge(L1(after, TITLE))).rejects.toThrow();
    expect(
      (last() as Record<string, unknown>[]).map((f) => [f.call, f.held]),
    ).toEqual([[1, undefined]]);
  });
});

/**
 * 022bf criteria 2.1 and 2.4: under VoiceOver, with the attempt recorded,
 * a call whose every fault but those a reader line holds is a presence
 * fault on a window `Sr` returned (L1, F1, O1, B1; no X0) is held for the
 * captions, `pending`, and does not throw. Any other fault beside them,
 * and the call throws at once, holding nothing.
 */
describe("022bf 2.1 and 2.4: a presence fault held for the captions", () => {
  const LINE: ReaderLine = {
    kind: "reader",
    file: "error-summary.sr.ts",
    title: "t",
    where: { reader: "voiceover", browser: "chromium" },
    expect: { faults: [{ rule: "L3", says: "Enter a project name" }] },
    finding: "f",
    culprit: "chromium",
    reason: "r",
    versions: { reader: "26.5", browser: "156", os: "26.5" },
    evidence: [{ kind: "source", at: "https://example.org", on: "2026-12-01" }],
    memo: "context/research/x.md",
    agreedIn: "context/reviews/x.md",
    since: "2026-12-01",
    checked: "2026-12-01",
    reviewBy: "2027-02-01",
    shown: "The message is said twice.",
  };
  const build = (
    said: string[],
    more: Partial<SrOptions> = {},
    reader: "voiceover" | "nvda" = "voiceover",
  ) => {
    const attached: { name: string; body: string }[] = [];
    const info = {
      title: "t",
      attach: async (name: string, o: { body: string }) => {
        attached.push({ name, body: o.body });
      },
    } as unknown as TestInfo;
    const page = new FakePage();
    const fake = new FakeReader(said, undefined, page);
    const sr = new Sr(
      page as unknown as Page,
      fake as unknown as ScreenReaderPlaywright,
      info,
      { reader, dry: false, captions: true, ...more },
    );
    const last = () =>
      JSON.parse(attached.findLast((a) => a.name === "faults.json")!.body) as {
        rule: string;
        pending?: string;
        held?: boolean;
      }[];
    return { sr, last };
  };
  const pendings = (fs: { rule: string; pending?: string }[]) =>
    fs.map((f) => [f.rule, f.pending ?? null]);

  test("a call of presence faults alone is held, not thrown, and marked pending; the test goes on", async () => {
    // Two captures a window under VoiceOver: the action's and the wait's.
    const { sr, last } = build(["Something else", "Other", "Saved", ""]);
    const after = await sr.after(async () => undefined);
    sr.fact("focus on the target", true);
    await sr.judge(
      L1(after, "Saved"),
      F1(after, "Name"),
      O1(after, "Edit profile"),
      B1(after, "Route", "Something else"),
    );
    expect(pendings(last())).toEqual([
      ["L1", "captions"],
      ["F1", "captions"],
      ["O1", "captions"],
      ["B1", "captions"],
    ]);
    // A later window runs and is judged; the held call does not make it throw.
    const second = await sr.after(async () => undefined, "second");
    await sr.judge(L1(second, "Saved"));
    expect(sr.faults.filter((f) => f.pending)).toHaveLength(4);
    expect(() => failHeld(sr)).not.toThrow();
  });

  test("a call with any X0, count-rule fault, O2, O3, T1, T2, C1 or C2 beside them throws at once and holds nothing", async () => {
    const beside: Fault[][] = [
      [{ rule: "X0", message: "O2: the overlay has no inside text" }],
      [{ rule: "L2", message: '"Saved" was spoken before the action' }],
      [{ rule: "L3", message: '"Saved" was read twice in a row' }],
      [{ rule: "L4", message: '"Saved" was not spoken again' }],
      [{ rule: "U1", message: '"Draft" was spoken: "Draft"' }],
      [{ rule: "O2", message: "o2" }],
      [{ rule: "O3", message: "o3", focus: true }],
      [{ rule: "O3s", message: "o3s", focus: true }],
      [{ rule: "T1", message: "t1" }],
      [{ rule: "T2", message: "t2", focus: true }],
      [{ rule: "C1", message: "c1" }],
      [{ rule: "C2", message: "c2" }],
    ];
    for (const other of beside) {
      const { sr, last } = build(["Something else"]);
      const after = await sr.after(async () => undefined);
      await expect(sr.judge(L1(after, "Saved"), other)).rejects.toThrow(
        "rule faults",
      );
      expect({ other: other[0]!.rule, got: pendings(last()) }).toEqual({
        other: other[0]!.rule,
        got: [
          ["L1", null],
          [other[0]!.rule, null],
        ],
      });
    }
  });

  test("an X0 of a presence rule (an empty window) is never held, and a fault on a mapped window has no window, so it is not held", async () => {
    const empty = build([""]);
    const quiet = await empty.sr.after(async () => undefined);
    await expect(empty.sr.judge(L1(quiet, "Saved"))).rejects.toThrow();
    expect(pendings(empty.last())).toEqual([["X0", null]]);
    const mapped = build(["Something else"]);
    const after = await mapped.sr.after(async () => undefined);
    await expect(
      mapped.sr.judge(
        L1(
          after.map((p) => p.toUpperCase()),
          "Saved",
        ),
      ),
    ).rejects.toThrow();
    expect(pendings(mapped.last())).toEqual([["L1", null]]);
  });

  test("with no recording, under NVDA, and dry, every call is judged as today", async () => {
    const off = build(["Something else"], { captions: false });
    await expect(
      off.sr.judge(L1(await off.sr.after(async () => undefined), "Saved")),
    ).rejects.toThrow("rule faults");
    expect(pendings(off.last())).toEqual([["L1", null]]);
    const nvda = build(["Something else"], {}, "nvda");
    await expect(
      nvda.sr.judge(L1(await nvda.sr.after(async () => undefined), "Saved")),
    ).rejects.toThrow("rule faults");
    expect(pendings(nvda.last())).toEqual([["L1", null]]);
    // A dry run judges no speech, as today: it neither throws nor holds.
    const dry = build(["Something else"], { dry: true });
    await dry.sr.judge(L1(["Something else"], "Saved"));
    expect(pendings(dry.last())).toEqual([["L1", null]]);
  });

  test("a reader line's held fault and a pending one sit in one call, each as it decides", async () => {
    const MSG = "Enter a project name";
    const { sr, last } = build([`${MSG}. ${MSG}`], { line: LINE });
    const after = await sr.after(async () => undefined);
    await sr.judge(L1(after, "There is a problem"), L3(after, MSG));
    expect(
      last().map((f) => [f.rule, f.held ?? null, f.pending ?? null]),
    ).toEqual([
      ["L1", null, "captions"],
      ["L3", true, null],
    ]);
    expect(() => failHeld(sr)).toThrow(HELD_AT_END);
  });

  test("2.4: L2, L3, L4, U1 and L2's and L3's follow-on X0s read only the log, even beside a holdable L1", async () => {
    const cases: [string, (w: string[]) => Fault[]][] = [
      ["L2", () => L2(["Saved"], ["Saved"], "Saved")],
      ["L3", () => L3(["Saved", "Saved"], "Saved")],
      ["L4", () => L4(["Other"], "Saved", true)],
      ["U1", () => U1(["Draft"], "Draft")],
      ["L2's X0", (w) => L2([], w, "Saved")],
      ["L3's X0", (w) => L3(w, "Saved")],
    ];
    for (const [name, rule] of cases) {
      const { sr, last } = build(["Something else"]);
      const after = await sr.after(async () => undefined);
      await expect(sr.judge(L1(after, "Saved"), rule(after))).rejects.toThrow(
        "rule faults",
      );
      expect({ name, pending: last().filter((f) => f.pending) }).toEqual({
        name,
        pending: [],
      });
    }
  });
});

// 022af criterion 8 (unit part): each version has one source, and a value
// that cannot be read is "unknown".
describe("022af decision 9: the versions annotation's sources", () => {
  const base = {
    browser: "156.0.1",
    swVers: () => "26.5",
    release: () => "10.0.26100",
    nvdaLog: () =>
      "INFO - __main__ (10:00:00.000) - MainThread (1):\nStarting NVDA version 2026.3.0.12345 AMD64\n",
  };
  test("NVDA's version from its log's start line; the OS from os.release() off macOS", () => {
    expect(
      readVersions({ ...base, reader: "nvda", dry: false, platform: "win32" }),
    ).toEqual({
      reader: "2026.3.0.12345",
      browser: "156.0.1",
      os: "10.0.26100",
    });
    expect(nvdaVersion("nothing here")).toBeNull();
  });
  test("VoiceOver is its macOS, from sw_vers", () => {
    expect(
      readVersions({
        ...base,
        reader: "voiceover",
        dry: false,
        platform: "darwin",
      }),
    ).toEqual({
      reader: "VoiceOver (macOS 26.5)",
      browser: "156.0.1",
      os: "26.5",
    });
  });
  test('a dry run writes reader "unknown"; anything unread is "unknown"', () => {
    expect(
      readVersions({ ...base, reader: "dry", dry: true, platform: "darwin" }),
    ).toEqual({ reader: "unknown", browser: "156.0.1", os: "26.5" });
    expect(
      readVersions({
        reader: "voiceover",
        dry: false,
        platform: "darwin",
        browser: null,
        swVers: () => null,
        release: () => "",
        nvdaLog: () => null,
      }),
    ).toEqual({ reader: "unknown", browser: "unknown", os: "unknown" });
    expect(
      readVersions({
        ...base,
        reader: "nvda",
        dry: false,
        platform: "win32",
        nvdaLog: () => null,
      }).reader,
    ).toBe("unknown");
  });
});
