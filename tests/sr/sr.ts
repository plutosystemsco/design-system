/**
 * 022 decisions 12 and 16, 022q: `Sr`, one screen-reader test's windows,
 * sentinel and judgement, and what it reads from the page. The reader and
 * the dry mode are passed in (`SrOptions`), so this module resolves no
 * reader when it loads: `tests/unit/sr-harness.test.ts` drives it with a
 * fake reader, as NVDA and as VoiceOver, in any job.
 */
import { NVDAKeyCodeCommands } from "@guidepup/guidepup";
import type { ScreenReaderPlaywright } from "@guidepup/playwright";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { expect } from "@playwright/test";
import { HELD_AT_END, heldBy, type ReaderLine } from "../ledger.ts";
import { layCover, liftCover } from "./cover.ts";
import type { WindowTime } from "./record.ts";
import {
  AFTER_MS,
  BEFORE_MS,
  joinCaptures,
  judgedOf,
  needsBack,
  normalise,
  type Fault,
  type Overlay,
} from "./rules.ts";

/** Every example and view page sets this once it has hydrated. */
export const READY = "main[data-view-ready], body[data-view-ready]";

/**
 * 022aa: how long a wait in the suite may take unless it says otherwise.
 * A wait without a bound waited out the 5-minute test timeout, then 5 more
 * in teardown (the fifth matrix run, §3.3).
 */
export const WAIT_MS = 10_000;

/**
 * 022ad: how long guidepup's `navigateToWebContent()` may take, and how
 * long a restart of VoiceOver may take. The helper's VoiceOver path opens
 * the Item Chooser in a loop with no bound
 * (`@guidepup/playwright/lib/navigateVoiceOverToWebContent.js`, `openItemChooser`),
 * so a chooser that never says "Item Chooser" spins until the test times
 * out. Teardown's `stop()` then makes the loop's next call throw "VoiceOver
 * not running" (runs 5, 6 and 7: each attempt 5.1 or 7.1 minutes).
 */
export const HELPER_MS = 60_000;
export const RESTART_MS = 60_000;
/**
 * 022ad, the change review's finding 1: how long reading guidepup's logs
 * after a stall may take. Its client waits for the action in flight first.
 */
export const LOG_MS = 5_000;
/** How many of the stall's last distinct phrases `open: stalled` keeps. */
const STALL_PHRASES = 10;

/** The last `n` distinct entries of `list`, each at its last place. */
function lastDistinct(list: readonly string[], n: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (let i = list.length - 1; i >= 0 && out.length < n; i--) {
    const entry = list[i] ?? "";
    if (!entry || seen.has(entry)) continue;
    seen.add(entry);
    out.unshift(entry);
  }
  return out;
}

/** guidepup's `ERR_VOICE_OVER_NOT_RUNNING` (`macOS/errors.js`), not exported. */
const NOT_RUNNING = "VoiceOver not running";

/**
 * 022ao: the error `@guidepup/playwright` 0.21.0's NVDA helper throws when
 * ten Alt+Escape switches never bring the browser's window to the front
 * (`navigateNVDAtoWebContent.js:42`), matched whole. Its two quoted parts
 * are the browser's name ("Nightly" for Firefox) and the page's title.
 */
export const UNFOCUSED =
  /^Unable to focus the application window with name ".*" or title ".*" after 10 attempts\.$/;

/** How one bounded call ended: in time, or with why it did not. */
type Ended = { ok: true } | { ok: false; why: string };

/**
 * Race `run` against `ms`. Resolves `{ ok: true }` if it ends in time; a
 * stall, or an error `late` accepts, as why; any other error is thrown on.
 * The losing promise keeps a handler, so a later rejection is not unhandled.
 */
async function bounded(
  run: Promise<unknown>,
  ms: number,
  late: (e: unknown, s: string) => string | null = () => null,
): Promise<Ended> {
  const t0 = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      run.then(
        (): Ended => ({ ok: true }),
        (e: unknown): Ended => {
          const why = late(e, `${((Date.now() - t0) / 1000).toFixed(1)} s`);
          if (why === null) throw e;
          return { ok: false, why };
        },
      ),
      new Promise<Ended>((resolve) => {
        timer = setTimeout(
          () =>
            resolve({ ok: false, why: `did not end within ${ms / 1000} s` }),
          ms,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 022aw: guidepup's `ERR_VOICE_OVER_CANNOT_BE_STARTED` (`macOS/errors.js`),
 * and the message of the timeout it wrapped in the probe run (VO wk shard
 * 1) and run 12 (VO chr shard 4): `requestStart()` runs `osascript` by
 * `execFileSync` with a 5 s timeout (`macOS/VoiceOver/start.js`), and the
 * timeout ended it. Each is matched whole.
 */
export const CANNOT_START = "VoiceOver cannot be started";
export const OSASCRIPT_TIMEDOUT = /^spawnSync \/usr\/bin\/osascript ETIMEDOUT$/;
/**
 * 022aw: the pause before the one retry, and the retry's bound. guidepup's
 * own `start()` already tried twice, back to back, and both timed out
 * (READ: 12.1 s); each test's next attempt, a fresh worker seconds later,
 * started. So the retry waits a little first (INFERRED: it may not need
 * to).
 *
 * 022ay raised the retry's bound to 120 s. 022ba (the change review of
 * 022at to 022az, finding 5) counts the steps 022ay left out, from
 * guidepup 0.40.0's `lib/`: `start()` first stops any VoiceOver (`pgrep`,
 * 2 s, when none runs; `waitForNotRunning`, 30 s), then tries twice. A
 * try is `pgrep` (2 s), `waitForNotRunning` (30 s), osascript (5 s),
 * `waitForReady` (30 s), 0.5 s, `activate` (three tries of osascript's
 * 5 s and its 1 s grace, each then 0.5 s: 19.5 s) and `waitForRunning`
 * (30 s): 117 s, each step at its bound. A retry whose first try times
 * out at osascript (37 s) and whose second starts slowly (117 s) needs
 * 32 + 37 + 117 = 186 s, so the bound is 190 s. One whose first try fails
 * late, or that must first quit a VoiceOver the timed-out request
 * started, can need more, and is failed, naming both errors.
 *
 * The bound never runs past the test's deadline, less `START_RESERVE_MS`
 * (the fixture passes it), so the retry's failure is always named before
 * the suite's 5-minute timeout. The first start seen took 12.1 s; with
 * the pause and the full bound that is 207.1 s. A slower first start cuts
 * the bound (the slowest that still matches, 32 + 117 + 37 = 186 s,
 * leaves the retry 94 s).
 */
export const START_PAUSE_MS = 5_000;
export const START_RETRY_MS = 190_000;
/**
 * 022ba: what the retry leaves of the test's time: its failure's throw,
 * and the fixtures set up before the retry's own clock starts.
 */
export const START_RESERVE_MS = 15_000;

/** An error's message, if it has one. */
const messageOf = (e: unknown): string | null =>
  e instanceof Error ? e.message : null;

/** An error and its causes, outermost first (at most 8). */
function causes(e: unknown): unknown[] {
  const out: unknown[] = [];
  for (let at = e; at !== undefined && out.length < 8;) {
    out.push(at);
    at = at instanceof Error ? at.cause : undefined;
  }
  return out;
}

/** An error's chain, as `name: message` (no name for a plain Error), joined by ←. */
function chainText(e: unknown): string {
  return causes(e)
    .map((l) =>
      l instanceof Error
        ? `${l.name && l.name !== "Error" ? `${l.name}: ` : ""}${l.message}`
        : String(l),
    )
    .join(" ← ");
}

/**
 * 022aw: whether `e` is the start failure seen: `CANNOT_START`, wrapped as
 * guidepup wraps it (022ay: once or twice, as the spec says: `start.js`
 * wraps the timeout, `VoiceOver.js` wraps that), each link exactly
 * `CANNOT_START`, around `OSASCRIPT_TIMEDOUT` alone. Any other link,
 * wording or cause is not; a cause under the timeout is one more link, so
 * the length refuses it.
 */
export function startTimedOut(e: unknown): boolean {
  const chain = causes(e);
  const last = chain.at(-1);
  return (
    (chain.length === 2 || chain.length === 3) &&
    chain.slice(0, -1).every((l) => messageOf(l) === CANNOT_START) &&
    last instanceof Error &&
    OSASCRIPT_TIMEDOUT.test(last.message)
  );
}

/**
 * 022aw: start the reader. Under VoiceOver, a start that fails with
 * `startTimedOut` is tried once more, after `START_PAUSE_MS`, bounded by
 * `START_RETRY_MS`. guidepup's failed `start()` has already quit VoiceOver
 * and unmounted its preferences (its teardown handler, in `start()`'s
 * `finally`), and a new `start()` quits any VoiceOver first, so nothing is
 * stopped in between.
 *
 * Resolves null if the first start ended, or the note naming the first
 * error and the times, once the retry has started VoiceOver; the note is
 * also printed as an `[sr]` line. A second failure of any kind, or a retry
 * that does not end, rejects with an error naming both, whose cause is the
 * second error. Any other first error, and any error under another reader,
 * is thrown on, unchanged.
 */
export async function startWithRetry(
  start: () => Promise<void>,
  options: {
    reader: string;
    title: string;
    pauseMs?: number;
    retryMs?: number;
    /**
     * 022ba: the wall time by which the retry must end, if any: the test's
     * deadline less `START_RESERVE_MS`. The retry's bound is cut to it.
     */
    deadline?: number;
  },
): Promise<string | null> {
  const secs = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
  const t0 = Date.now();
  try {
    await start();
    return null;
  } catch (e) {
    if (options.reader !== "voiceover" || !startTimedOut(e)) throw e;
    const took = secs(Date.now() - t0);
    const first = `start: guidepup's start() threw ${JSON.stringify(chainText(e))} after ${took}`;
    const pause = options.pauseMs ?? START_PAUSE_MS;
    await new Promise((r) => setTimeout(r, pause));
    const t1 = Date.now();
    let bound = options.retryMs ?? START_RETRY_MS;
    if (options.deadline !== undefined)
      bound = Math.min(
        bound,
        Math.max(0, Math.floor((options.deadline - t1) / 100) * 100),
      );
    let second: unknown;
    const again = await bounded(start(), bound, (e2, s) => {
      second = e2;
      return `threw ${JSON.stringify(chainText(e2))} after ${s}`;
    });
    const times = `(first ${took}, pause ${pause / 1000} s, retry ${secs(Date.now() - t1)})`;
    if (again.ok) {
      const note = `${first}; retried once, and VoiceOver started ${times}`;
      console.log(`[sr] ${options.title}: ${note}`);
      return note;
    }
    const failed = new Error(
      `${first}, and again on its one retry: ${again.why} ${times}`,
      second === undefined ? undefined : { cause: second },
    );
    console.log(`[sr] ${options.title}: ${failed.message}`);
    throw failed;
  }
}

/**
 * 022aw: set `wrap(original)` as `target[key]` for one call. The first call
 * restores `target` before it runs the wrapper, so every later call (022ad's
 * restart of VoiceOver, say) reaches the original. The returned function
 * restores it if the wrapper was never called. `target[key]` must not be
 * an own property already, as a method on a prototype is not.
 */
export function onceWrapped<T extends object, K extends keyof T>(
  target: T,
  key: K,
  wrap: (original: T[K]) => T[K],
): () => void {
  if (Object.hasOwn(target, key))
    throw new Error(`onceWrapped: ${String(key)} is already set on the object`);
  const original = target[key];
  const restore = () => {
    if (Object.hasOwn(target, key)) delete target[key];
  };
  const wrapped = wrap(original) as unknown as (...a: unknown[]) => unknown;
  target[key] = function (this: unknown, ...args: unknown[]) {
    restore();
    return wrapped.apply(this, args);
  } as T[K];
  return restore;
}

type WaitState = "attached" | "detached" | "visible" | "hidden";

/** Each page's `Sr`, so `appears()` can record on the test that owns the page. */
const OWNERS = new WeakMap<Page, Sr>();

/**
 * 022aa: wait, with a bound, for `locator` to reach `state` ("visible" by
 * default). On a timeout the test records a false fact, then fails as X0
 * with what was waited for and where focus was (as `022x`'s sub-menu
 * wait). Inside a window, the failure waits for the window to end, so its
 * phrases are recorded first. Any error but a timeout is thrown on.
 * Resolves whether it came.
 */
export function appears(
  locator: Locator,
  what: string,
  options: { state?: WaitState; timeout?: number } = {},
): Promise<boolean> {
  const sr = OWNERS.get(locator.page());
  if (sr) return sr.appears(locator, what, options);
  const { state = "visible", timeout = WAIT_MS } = options;
  return locator.waitFor({ state, timeout }).then(() => true);
}

/**
 * 022at: wait, with a bound, for `locator` to be `document.activeElement`,
 * the focus `focusIs` and `Sr.focused` read. Not the `:focus` pseudo-class,
 * which also needs the window to hold the system's focus, which a headed
 * browser under a reader may not (022al's review, finding 4). On a timeout
 * it fails as `appears()` does: a false fact, then X0 naming what was
 * waited for and where focus was, judged after the window it is in.
 */
export function focusArrives(
  locator: Locator,
  what: string,
  options: { timeout?: number } = {},
): Promise<boolean> {
  const sr = OWNERS.get(locator.page());
  if (sr) return sr.focusArrives(locator, what, options);
  return pollFocus(locator, options.timeout ?? WAIT_MS);
}

/** How often `focusArrives()` reads focus. */
const FOCUS_POLL_MS = 50;

/**
 * 022ba: the bound on reading where focus was, for a wait's X0. A page
 * that does not answer within it is named as such.
 */
export const WHERE_MS = 2_000;

/** 022ba: `p`, or `fallback` once `ms` has passed, whichever comes first. */
function within<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p,
    new Promise<T>((resolve) => {
      timer = setTimeout(() => resolve(fallback), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Read whether `locator` is `document.activeElement` until it is or
 * `timeout` ends. A locator with no element waits within what is left of
 * the bound; any error but a timeout is thrown on. 022ba: each read is
 * also raced against what is left, since Playwright bounds only the
 * finding of the element, not the evaluation, so a page whose main thread
 * hangs still ends the wait at its bound.
 */
async function pollFocus(locator: Locator, timeout: number): Promise<boolean> {
  const end = Date.now() + timeout;
  for (;;) {
    const left = Math.max(1, end - Date.now());
    const read = locator
      .evaluate((el) => el === document.activeElement, undefined, {
        timeout: left,
      })
      .catch((e: unknown) => {
        if (e instanceof Error && e.name === "TimeoutError") return false;
        throw e;
      });
    const holds = await within(read, left, false);
    if (holds) return true;
    const rest = end - Date.now();
    if (rest <= 0) return false;
    await locator.page().waitForTimeout(Math.min(FOCUS_POLL_MS, rest));
  }
}

/** The focused element, by tag, `data-slot` and text. Runs in the page. */
function focusedElement(): string {
  const a = document.activeElement;
  if (!a || a === document.body) return "<body>";
  const text = (a.textContent ?? "").replace(/\s+/g, " ").trim();
  return `${a.tagName.toLowerCase()}[data-slot="${a.getAttribute("data-slot") ?? ""}"] "${text.length > 60 ? `${text.slice(0, 60)}…` : text}"`;
}

/**
 * The reader `Sr` drives ("voiceover", "nvda", "orca" or "dry"), and whether
 * the run is dry. 022ad: `start` is the fixture's `screenReaderStartOptions`,
 * which a restart of VoiceOver passes again (without it, no restart);
 * `helperMs`, `restartMs` and `logMs` replace `HELPER_MS`, `RESTART_MS`
 * and `LOG_MS`, for a unit test.
 */
export type SrOptions = {
  reader: string;
  dry: boolean;
  start?: Parameters<ScreenReaderPlaywright["start"]>[0];
  helperMs?: number;
  restartMs?: number;
  logMs?: number;
  /**
   * 022bf decision 6: read each window's focus names as it opens, for the
   * clip's `recording.json`. The fixture sets it when the attempt is
   * recorded; it is read only under VoiceOver, and never in a dry run.
   */
  focusNames?: boolean;
  /**
   * 022af decision 7: the test's reader line, in this pair, if it has one.
   * `judge()` then holds the faults the line names (`heldBy`), and throws
   * only on the rest.
   */
  line?: ReaderLine;
  /**
   * 022bf decision 11: this attempt is recorded under VoiceOver, so its
   * captions are read at its end. `judge()` then holds a call of presence
   * faults for them (`holdable`), and the `recording` fixture decides
   * each. Never in a dry run.
   */
  captions?: boolean;
};

/** 022bf decision 11: the rules whose faults the captions may resolve. */
const HOLDABLE = new Set(["L1", "F1", "O1", "B1"]);

/**
 * 022bf decision 11: whether a fault may wait for the captions: its rule
 * is L1, F1, O1 or B1, it is not an X0, and it says its window and text
 * (and, for B1, `then`). Every X0, the count rules (L2, L3, L4, U1), O2,
 * O3, O3s, T1, T2, C1 and C2 read only the log.
 */
export function holdable(f: Fault): boolean {
  return (
    HOLDABLE.has(f.rule) &&
    f.window !== undefined &&
    f.text !== undefined &&
    (f.rule !== "B1" || f.then !== undefined)
  );
}

/**
 * 022af decision 7: at the test's end, a test whose reader line held a
 * fault fails, so its line's `test.fail()` is met. The `sr` fixture calls
 * this last in its teardown.
 */
export function failHeld(sr: Sr): void {
  if (sr.faults.some((f) => f.held)) throw new Error(HELD_AT_END);
}

/**
 * 022bf decision 6: the window's _focus names_, read from the page as the
 * window opens: the accessible name of the focused element (its
 * `aria-label`, its `aria-labelledby` text, its `<label>`, else its text),
 * then that of every ancestor named by `aria-label` or `aria-labelledby`,
 * nearest first. A text any of them holds was queued with the focus before
 * the window, so no caption resolves it. Runs in the page.
 */
export function focusNamesIn(): string[] {
  const clean = (t: string | null | undefined) =>
    (t ?? "").replace(/\s+/g, " ").trim();
  const textOf = (el: Element) =>
    clean(el.getAttribute("aria-label")) || clean(el.textContent);
  const labelledBy = (el: Element) =>
    clean(
      (el.getAttribute("aria-labelledby") ?? "")
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => document.getElementById(id))
        .filter((e): e is HTMLElement => !!e)
        .map(textOf)
        .join(" "),
    );
  const a = document.activeElement;
  if (!a || a === document.body) return [];
  const labels =
    "labels" in a && a.labels
      ? Array.from(a.labels as ArrayLike<Element>)
          .map(textOf)
          .join(" ")
      : "";
  const names: string[] = [];
  const own =
    clean(a.getAttribute("aria-label")) ||
    labelledBy(a) ||
    clean(labels) ||
    clean(a.textContent);
  if (own) names.push(own);
  for (let p = a.parentElement; p; p = p.parentElement) {
    const name = clean(p.getAttribute("aria-label")) || labelledBy(p);
    if (name) names.push(name);
  }
  return names;
}

/** 022bf decision 6: which window an array `Sr` returned is, and what was taken out of it. */
type Tag = { window: string; without?: string[] };

/** The windows of one test, its sentinel, and its judgement. */
export class Sr {
  readonly windows: Record<string, string[]> = {};
  readonly faults: Fault[] = [];
  /** 022af decision 6: `judge()`'s calls so far; each fault says its call. */
  private calls = 0;
  /**
   * 022as: each window's wall times, in order, for `recording.json`, so a
   * reader of the attempt's clip seeks straight to it. A window that throws
   * is still timed.
   */
  readonly times: WindowTime[] = [];

  constructor(
    readonly page: Page,
    readonly reader: ScreenReaderPlaywright,
    readonly info: TestInfo,
    /**
     * Which reader drives this test, and whether it is a dry run: passed in,
     * never read at module load, so a unit test can drive `Sr` with a fake
     * reader as NVDA or as VoiceOver (the change review, finding 5).
     */
    readonly options: SrOptions,
  ) {
    OWNERS.set(page, this);
  }

  /**
   * 022bf decision 6: each array `listen()` returned, or `without()` made
   * from one, by its identity, so `judge()` can say which window a
   * presence rule judged. An array a test maps or filters is not here.
   */
  private readonly tags = new WeakMap<readonly string[], Tag>();

  /**
   * 022bf decision 6: a window with `texts` taken out of each phrase, as
   * `normalise(p).replaceAll(normalise(text), " ")`, text by text. It is
   * still the window it came from, and says what was taken out, so a
   * caption has the same texts taken out before it is matched.
   */
  without(window: string[], ...texts: string[]): string[] {
    const out = window.map((p) =>
      texts.reduce((s, t) => s.replaceAll(normalise(t), " "), normalise(p)),
    );
    const tag = this.tags.get(window);
    if (tag)
      this.tags.set(out, {
        window: tag.window,
        without: [...(tag.without ?? []), ...texts],
      });
    return out;
  }

  /** Whether a window's action is running, and the waits that timed out in it. */
  private inWindow = false;
  private late: Fault[] = [];

  /** `appears()`, on this test. */
  async appears(
    locator: Locator,
    what: string,
    {
      state = "visible",
      timeout = WAIT_MS,
    }: { state?: WaitState; timeout?: number } = {},
  ): Promise<boolean> {
    const came = await locator.waitFor({ state, timeout }).then(
      () => true,
      (e: unknown) => {
        if (e instanceof Error && e.name === "TimeoutError") return false;
        throw e;
      },
    );
    return this.waited(came, what, state, timeout);
  }

  /** `focusArrives()`, on this test. */
  async focusArrives(
    locator: Locator,
    what: string,
    { timeout = WAIT_MS }: { timeout?: number } = {},
  ): Promise<boolean> {
    const came = await pollFocus(locator, timeout);
    return this.waited(came, what, "focused", timeout);
  }

  /**
   * A bounded wait's end: its fact, and on a timeout X0 naming what was
   * waited for and where focus was, judged now or after the window.
   */
  private async waited(
    came: boolean,
    what: string,
    state: string,
    timeout: number,
  ): Promise<boolean> {
    const bound = `${timeout / 1000} s`;
    this.fact(`${what} is ${state} within ${bound}`, came);
    if (came) return true;
    // 022ba: bounded, so a hung page still gets its X0.
    const silent = "(the page did not answer)";
    const where = await within(
      this.page.evaluate(focusedElement).catch(() => silent),
      WHERE_MS,
      silent,
    );
    const fault: Fault = {
      rule: "X0",
      message: `${what} was not ${state} within ${bound}; focus was on ${where}`,
    };
    if (this.inWindow) this.late.push(fault);
    else await this.judge([fault]);
    return false;
  }

  /**
   * Open an example or view, wait for it, and move the reader into it.
   *
   * 022q decision 3: guidepup's `navigateToWebContent()` clicks the centre
   * of `<body>` under NVDA, so a cover (`cover.ts`) takes that click while
   * the helper runs, and is lifted after. If the URL moved, or, under NVDA,
   * the cover took no click, the test fails as X0, recorded through
   * `judge()` in `faults.json`. The helper's Tab still leaves focus on the
   * page's first tab stop: a test that then `focus()`es that same element
   * hears an empty focus window, so it blurs first (tooltip T2). A dry run
   * calls no helper and lays no cover, so the check never fires there.
   *
   * 022ad: the helper is bounded (`toWebContent()`). One that stalls, or
   * throws "VoiceOver not running", fails as X0 naming it, within
   * `HELPER_MS`, not at the test's timeout. Under VoiceOver it is first
   * retried once after a restart of VoiceOver.
   *
   * 022ao: under NVDA, a helper that throws `UNFOCUSED` is retried once,
   * the cover still laid, and fails as X0 only if the retry does not end.
   */
  async open(path: string, ready = READY): Promise<void> {
    await this.page.goto(path);
    await this.appears(
      this.page.locator(ready).first(),
      `${path}'s ready mark`,
    );
    await this.page.bringToFront();
    if (this.options.dry) return;
    const url = this.page.url();
    await this.page.evaluate(layCover);
    let hit = false;
    let stalled: string | null;
    try {
      stalled = await this.toWebContent();
    } finally {
      // A page the click took away has no cover to lift.
      hit = await this.page.evaluate(liftCover).catch(() => false);
    }
    const faults: Fault[] = [];
    if (stalled) faults.push({ rule: "X0", message: stalled });
    if (this.page.url() !== url)
      faults.push({
        rule: "X0",
        message: `open: navigateToWebContent() moved the page from ${url} to ${this.page.url()}`,
      });
    if (this.options.reader === "nvda" && !hit && !stalled)
      faults.push({
        rule: "X0",
        message:
          "open: the cover took no click, so navigateToWebContent()'s click may have reached the page",
      });
    if (faults.length) await this.judge(faults);
  }

  /**
   * 022ad: guidepup's helper, bounded by `HELPER_MS`. Resolves null once it
   * ends, or the X0's message if it does not. A stall and a throw of "VoiceOver
   * not running" count as not ending; so does, under NVDA only, a throw of
   * `UNFOCUSED`, which gets one retry (`refocus()`, 022ao). Any other error
   * is thrown on, as before.
   *
   * Under VoiceOver, with the fixture's start options, a helper that does
   * not end gets one restart: `stop()`, whose stopping flag makes the
   * stalled loop's next guidepup call throw, so the loop ends (and removes
   * its marker) before `start()`; then the helper once more, bounded again.
   * The restart is `RESTART_MS`-bounded.
   *
   * The change review's finding 1: before `stop()` drops guidepup's logs,
   * what VoiceOver said in the stall (its last distinct phrases, and their
   * item text) is kept as the window `open: stalled`, and its last phrase
   * goes in the X0. The restart is recorded as the window `open: restart`;
   * both sit beside the others in `phrases.json`. The `[sr]` line in the log
   * names the outcome and times the stall, the restart and the second helper.
   */
  private async toWebContent(): Promise<string | null> {
    const ms = this.options.helperMs ?? HELPER_MS;
    const secs = (t0: number) => `${((Date.now() - t0) / 1000).toFixed(1)} s`;
    const nvda = this.options.reader === "nvda";
    let unfocused = false;
    const once = () => {
      const run = this.reader.navigateToWebContent();
      const settled = run.then(
        () => undefined,
        () => undefined,
      );
      unfocused = false;
      const ended = bounded(run, ms, (e, s) => {
        if (!(e instanceof Error)) return null;
        if (e.message === NOT_RUNNING)
          return `threw "${NOT_RUNNING}" after ${s}`;
        // 022ao: NVDA's window switch, matched whole; under NVDA only.
        if (nvda && UNFOCUSED.test(e.message)) {
          unfocused = true;
          return `threw ${JSON.stringify(e.message)} after ${s}`;
        }
        return null;
      });
      return { ended, settled };
    };
    let t0 = Date.now();
    const first = once();
    const one = await first.ended;
    if (one.ok) return null;
    const times = [`stall ${secs(t0)}`];
    const stalled = `open: navigateToWebContent() ${one.why}`;
    if (nvda && unfocused) return this.refocus(stalled, secs(t0), once);
    if (this.options.reader !== "voiceover" || !this.options.start)
      return stalled;
    const said = await this.stallEvidence();
    const report = (outcome: string) => {
      const note = `${outcome} (${times.join(", ")})`;
      this.windows["open: restart"] = [note];
      console.log(`[sr] ${this.info.title}: ${note}`);
    };
    t0 = Date.now();
    const restart = await bounded(
      this.restart(first.settled),
      this.options.restartMs ?? RESTART_MS,
      (e) => `failed: ${e instanceof Error ? e.message : String(e)}`,
    );
    times.push(`restart ${secs(t0)}`);
    if (!restart.ok) {
      const x0 = `${stalled}; VoiceOver's restart ${restart.why}${said}`;
      report(x0);
      return x0;
    }
    t0 = Date.now();
    const two = await once().ended;
    times.push(`helper again ${secs(t0)}`);
    if (two.ok) {
      report(
        `${stalled}; VoiceOver was restarted, and the helper ended${said}`,
      );
      return null;
    }
    const x0 = `${stalled}, and again after VoiceOver was restarted: ${two.why}${said}`;
    report(x0);
    return x0;
  }

  /**
   * 022ao: under NVDA, guidepup's helper threw `UNFOCUSED` (the landing run
   * and run 9, NVDA with Firefox: three attempts lost before a window, and
   * each test's next attempt got past it). What NVDA said while it switched
   * windows is kept as `open: unfocused`; the page is brought to the front,
   * and the helper runs once more, bounded as before. NVDA is not restarted.
   * A retry that ends lets the test go on; one that throws `UNFOCUSED`
   * again, or stalls, is the X0; any other error is thrown on. The outcome
   * is the window `open: retry` and a `[sr]` line, with both helpers' times.
   */
  private async refocus(
    first: string,
    took: string,
    once: () => { ended: Promise<Ended> },
  ): Promise<string | null> {
    const said = await this.stallEvidence(
      "open: unfocused",
      "NVDA",
      "before the retry",
    );
    const report = (outcome: string, times: string) => {
      const note = `${outcome} (${times})`;
      this.windows["open: retry"] = [note];
      console.log(`[sr] ${this.info.title}: ${note}`);
    };
    await this.page.bringToFront();
    const t0 = Date.now();
    const two = await once().ended;
    const times = `first ${took}, retry ${((Date.now() - t0) / 1000).toFixed(1)} s`;
    if (two.ok) {
      report(`${first}; retried once, and the helper ended${said}`, times);
      return null;
    }
    const x0 = `${first}, and again on its one retry: ${two.why}${said}`;
    report(x0, times);
    return x0;
  }

  /**
   * 022ad, finding 1: what VoiceOver said while the helper stalled, read
   * before `stop()` drops it, each log bounded by `LOG_MS`. Records the
   * window `open: stalled` and its item text; returns the X0's clause.
   * 022ao: the same read, named for NVDA, before its helper's retry.
   */
  private async stallEvidence(
    window = "open: stalled",
    who = "VoiceOver",
    when = "in the stall",
  ): Promise<string> {
    const ms = this.options.logMs ?? LOG_MS;
    const read = async (
      log: () => Promise<string[]>,
    ): Promise<string[] | string> => {
      let got: string[] = [];
      const ended = await bounded(
        log().then((l) => {
          got = [...l];
        }),
        ms,
        (e) => `failed: ${e instanceof Error ? e.message : String(e)}`,
      );
      return ended.ok ? lastDistinct(got, STALL_PHRASES) : ended.why;
    };
    const phrases = await read(() => this.reader.spokenPhraseLog());
    const items = await read(() => this.reader.itemTextLog());
    this.windows[window] = Array.isArray(phrases) ? phrases : [];
    this.windows[`${window}: item text`] = Array.isArray(items) ? items : [];
    if (!Array.isArray(phrases))
      return `; guidepup's spoken-phrase log ${phrases}`;
    const last = phrases.at(-1);
    return last === undefined
      ? `; ${who} said nothing ${when}`
      : `; ${who} last said ${JSON.stringify(last)} ${when}`;
  }

  /** 022ad: stop VoiceOver, let the stalled helper end, and start it again. */
  private async restart(settled: Promise<void>): Promise<void> {
    // guidepup's own flag, not the process, says "not running": nothing to stop.
    await this.reader.stop().catch((e: unknown) => {
      if (!(e instanceof Error && e.message === NOT_RUNNING)) throw e;
    });
    await settled;
    await this.reader.start(this.options.start);
  }

  /**
   * A window. guidepup logs speech only around its own commands, so a
   * Playwright action and the wait after it run inside
   * `screenReader.capture()`. Found by the Orca rehearsal (022 Q9): a bare
   * `page.keyboard.press` and a wait left the log empty.
   *
   * 022q decision 7, by reader:
   * - NVDA: one capture for the action and its wait. NVDA's client listens
   *   during the action, and a second capture cancels speech mid-window.
   * - VoiceOver: two captures, the action's and the wait's, since guidepup
   *   polls VoiceOver only after an action ends. The wait capture's first
   *   phrase is dropped when it repeats the action capture's last
   *   (`joinCaptures`).
   * - Orca (the rehearsal) and a dry run: two captures, as before.
   *
   * 022q decision 8: under VoiceOver the item-text log is cleared at the
   * window's start and recorded after it, as `<name>: item text`, beside
   * the window: evidence of where VoiceOver's cursor was, not judged.
   */
  private async listen(
    name: string,
    ms: number,
    act?: () => Promise<unknown>,
  ): Promise<string[]> {
    // 022bf decision 6: what was focused as the window opens, read before
    // the logs are cleared, so the window's times do not move. Bounded;
    // a read that fails or does not answer is null.
    const names =
      this.options.focusNames &&
      this.options.reader === "voiceover" &&
      !this.options.dry
        ? {
            focusNames: await within(
              this.page.evaluate(focusNamesIn).catch(() => null),
              WHERE_MS,
              null,
            ),
          }
        : {};
    await this.reader.clearSpokenPhraseLog();
    if (this.options.reader === "voiceover")
      await this.reader.clearItemTextLog();
    const start = Date.now();
    const wait = async () => {
      const left = (this.options.dry ? 200 : ms) - (Date.now() - start);
      if (left > 0) await this.page.waitForTimeout(left);
    };
    let phrases: string[];
    this.inWindow = true;
    try {
      phrases = await this.capture(act, wait);
    } catch (e) {
      // The change review, finding 5: a wait that timed out before the
      // action threw keeps its X0, attached, and the action's error is
      // thrown on.
      if (this.late.length) {
        const call = ++this.calls;
        this.faults.push(
          ...this.late.splice(0).map((f) => Object.assign(f, { call })),
        );
        await this.info.attach("faults.json", {
          body: JSON.stringify(this.faults, null, 2),
          contentType: "application/json",
        });
      }
      throw e;
    } finally {
      this.inWindow = false;
      this.times.push({ name, start, end: Date.now(), ...names });
    }
    if (this.options.dry) phrases = [];
    this.windows[name] = phrases;
    this.tags.set(phrases, { window: name });
    await this.itemText(name);
    // 022aa: a wait that timed out in the action fails once the window is recorded.
    if (this.late.length) await this.judge(this.late.splice(0));
    return phrases;
  }

  /** One window's captures, by reader (`listen`). */
  private async capture(
    act: (() => Promise<unknown>) | undefined,
    wait: () => Promise<void>,
  ): Promise<string[]> {
    let phrases: string[];
    if (this.options.reader === "nvda") {
      await this.reader.capture(
        async () => {
          if (act) await act();
          await wait();
        },
        { capture: true },
      );
      phrases = await this.reader.spokenPhraseLog();
    } else {
      if (act) await this.reader.capture(act, { capture: true });
      const action = [...(await this.reader.spokenPhraseLog())];
      await this.reader.capture(wait, { capture: true });
      const all = await this.reader.spokenPhraseLog();
      const rest = all.slice(action.length);
      phrases =
        this.options.reader === "voiceover"
          ? joinCaptures(action, rest)
          : [...action, ...rest];
    }
    return phrases;
  }

  /** 022q decision 8: VoiceOver's item text for a window, beside it. */
  private async itemText(name: string): Promise<void> {
    if (this.options.reader !== "voiceover") return;
    this.windows[`${name}: item text`] = [...(await this.reader.itemTextLog())];
  }

  /** The before window: 2 s, once the page is ready, before the action. */
  before(name = "before"): Promise<string[]> {
    return this.listen(name, BEFORE_MS);
  }

  /** The after window: it starts with the action and runs 6 s. */
  after(act: () => Promise<unknown>, name = "after"): Promise<string[]> {
    return this.listen(name, AFTER_MS, act);
  }

  /**
   * What `steps()` read from the DOM of the open overlay before it walked:
   * O2's overlay texts, the trigger and the focused element (022q
   * decision 1).
   */
  overlay: Overlay = {
    trigger: "",
    title: "",
    descriptions: [],
    texts: [],
    focused: "",
  };

  /**
   * `n` of the reader's `next()` steps, and what they spoke. With a sentinel
   * set, a second copy goes at the end of `<body>` first, after the portal
   * the overlay opened into: a reader leaving a non-modal overlay forward
   * meets it there, as one leaving backward meets the first.
   *
   * 022q decisions 1 and 2, for an overlay's walk (`trigger` given):
   * - `overlay` records the overlay texts, the overlay's title, the
   *   trigger's name and the accessible text of the element focused when
   *   the walk begins, for O2;
   * - under NVDA the walk starts in browse mode: NVDA+Space inside a
   *   capture, read back, and pressed again if NVDA says "focus mode".
   *   guidepup's `exitFocusMode` is a plain Escape, which NVDA passes to
   *   the page in browse mode and which closes the overlay: it is not used
   *   here. Under VoiceOver this step does nothing. NVDA is started with
   *   its mode spoken (`fixtures.ts`); if neither "focus mode" nor "browse
   *   mode" is heard, the test fails as X0, through `judge()`, and so it
   *   does if a second press, after "focus mode", does not say "browse
   *   mode" (the re-check's finding 10);
   * - a check then holds the overlay still open: a DOM fact in a dry run,
   *   and its own X0 in a real one, so the walk's X0 names the cause (the
   *   change review, finding 6);
   * - after the walk, if its last phrase holds the trigger's name and no
   *   inside text, one `previous()` step is taken and recorded apart, as
   *   `back` and `<name>: back` (decision 1, step 4). It decides by
   *   `title`, the overlay's name O2 is judged with, and falls back to the
   *   DOM's title (the re-check's finding 11).
   */
  async steps(
    n = 10,
    {
      trigger,
      title,
      name = "steps",
    }: { trigger?: string; title?: string; name?: string } = {},
  ): Promise<string[]> {
    await this.page.evaluate((sentinel) => {
      if (!sentinel) return;
      const p = document.createElement("p");
      p.setAttribute("data-sr-sentinel", "");
      p.textContent = sentinel;
      document.body.append(p);
    }, this.sentinelText);
    if (trigger !== undefined) {
      await this.browseMode(name);
      const read = await this.page.evaluate(readOverlay);
      this.fact("the overlay is still open when the walk begins", read.open);
      if (!this.options.dry && !read.open)
        await this.judge([
          {
            rule: "X0",
            message:
              "steps: the overlay closed before the walk, so it judges nothing",
          },
        ]);
      this.overlay = {
        trigger,
        title: read.title,
        descriptions: read.descriptions,
        texts: read.texts,
        focused: read.focused,
      };
      // Beside the steps in phrases.json.
      this.windows[`${name}: overlay`] = read.texts;
      this.windows[`${name}: focused`] = [read.focused];
    }
    await this.reader.clearSpokenPhraseLog();
    if (this.options.reader === "voiceover")
      await this.reader.clearItemTextLog();
    const start = Date.now();
    let phrases: string[];
    try {
      for (let i = 0; i < n; i++) await this.reader.next();
      await this.page.waitForTimeout(this.options.dry ? 100 : 1000);
      phrases = this.options.dry ? [] : await this.reader.spokenPhraseLog();
    } finally {
      this.times.push({ name, start, end: Date.now() });
    }
    this.windows[name] = phrases;
    await this.itemText(name);
    if (
      trigger !== undefined &&
      !this.options.dry &&
      needsBack(phrases, this.overlay, title ?? this.overlay.title)
    ) {
      await this.reader.clearSpokenPhraseLog();
      if (this.options.reader === "voiceover")
        await this.reader.clearItemTextLog();
      const back = Date.now();
      try {
        await this.reader.previous();
        await this.page.waitForTimeout(1000);
        this.back = [...(await this.reader.spokenPhraseLog())];
      } finally {
        this.times.push({
          name: `${name}: back`,
          start: back,
          end: Date.now(),
        });
      }
      this.windows[`${name}: back`] = this.back;
      await this.itemText(`${name}: back`);
    }
    return phrases;
  }

  /**
   * The one `previous()` step `steps()` took after a walk that ended on the
   * trigger's name alone, for O2's stall (022q decision 1, step 4); empty
   * when none was needed.
   */
  back: string[] = [];

  /**
   * 022q decision 2: NVDA's walk starts in browse mode, by a key NVDA keeps.
   * 022ag: public, so a probe's walk (`probe-019f.probe.ts`, K5) starts as
   * an overlay's does. Under any other reader it does nothing.
   */
  async browseMode(name: string): Promise<void> {
    if (this.options.reader !== "nvda") return;
    const toggle = async () => {
      await this.reader.clearSpokenPhraseLog();
      await this.reader.perform(
        NVDAKeyCodeCommands.toggleBetweenBrowseAndFocusMode,
        { capture: true },
      );
      return [...(await this.reader.spokenPhraseLog())];
    };
    const says = (phrases: string[], mode: string) =>
      phrases.some((p) => normalise(p).includes(mode));
    const said = await toggle();
    const again = says(said, "focus mode") ? await toggle() : [];
    this.windows[`${name}: browse mode`] = [...said, ...again];
    if (!says(said, "focus mode") && !says(said, "browse mode"))
      await this.judge([
        {
          rule: "X0",
          message: `steps: NVDA+Space spoke neither "focus mode" nor "browse mode" (${JSON.stringify(said)}), so NVDA's mode is unknown`,
        },
      ]);
    else if (says(said, "focus mode") && !says(again, "browse mode"))
      await this.judge([
        {
          rule: "X0",
          message: `steps: NVDA said "focus mode", and the second NVDA+Space did not say "browse mode" (${JSON.stringify(again)}), so NVDA's mode is unknown`,
        },
      ]);
    await this.reader.clearSpokenPhraseLog();
  }

  /**
   * O2's sentinel: a visible paragraph with unique text, the first child of
   * `<main>`, outside the overlay. Test code, injected; no site file changes.
   */
  private sentinelText: string | null = null;

  async sentinel(): Promise<string> {
    const text = `sentinel ${Math.floor(Math.random() * 0xffffffff)
      .toString(16)
      .padStart(8, "0")}`;
    this.sentinelText = text;
    await this.page.evaluate((t) => {
      const p = document.createElement("p");
      p.setAttribute("data-sr-sentinel", "");
      p.textContent = t;
      const main = document.querySelector("main") ?? document.body;
      main.prepend(p);
    }, text);
    return text;
  }

  /** The page's facts a dry run still checks: focus and the DOM. */
  readonly dom: { fact: string; holds: boolean }[] = [];

  /** Whether `locator` is `document.activeElement`. */
  async focused(locator: Locator): Promise<boolean> {
    const holds = await locator.evaluate((el) => el === document.activeElement);
    this.dom.push({ fact: `focus on ${locator}`, holds });
    return holds;
  }

  /** A DOM fact a rule reads (T2's tooltip gone, say), recorded for a dry run. */
  fact(fact: string, holds: boolean): boolean {
    this.dom.push({ fact, holds });
    return holds;
  }

  /**
   * Record the faults of some rules, attach them, and fail on any. A dry run
   * judges no speech; it fails only on a DOM fact that does not hold.
   *
   * 022af decisions 6 and 7: each call is numbered from 1, and each of its
   * faults says its `call`. Under a reader line, the faults the line holds
   * (`heldBy`, over this call's faults) are marked `held` and do not
   * throw; every fault, held or not, is attached; any other fault throws
   * at once, as without a line.
   */
  async judge(...faults: Fault[][]): Promise<void> {
    const call = ++this.calls;
    const mine = faults.flat();
    // 022bf decision 6: a presence fault on a window `Sr` returned says
    // which, with what was taken out of it and the DOM facts recorded so
    // far (decision 8's condition 7). A derived window says nothing.
    for (const f of mine) {
      f.call = call;
      const judged = judgedOf(f);
      const tag = judged && this.tags.get(judged);
      if (!tag) continue;
      f.window = tag.window;
      if (tag.without) f.without = [...tag.without];
      f.dom = this.dom.map((d) => ({ ...d }));
    }
    const line = this.options.line;
    if (line && !this.options.dry)
      for (const f of mine) if (heldBy(line, f, mine)) f.held = true;
    // 022bf decision 11: under VoiceOver, with this attempt recorded, a
    // call whose every fault a reader line does not hold is holdable waits
    // for the captions, all or nothing. A call that fails on another fault
    // throws now, as before.
    if (
      this.options.captions &&
      this.options.reader === "voiceover" &&
      !this.options.dry
    ) {
      const rest = mine.filter((f) => !f.held);
      if (rest.length && rest.every(holdable))
        for (const f of rest) f.pending = "captions";
    }
    this.faults.push(...mine);
    await this.info.attach("faults.json", {
      body: JSON.stringify(this.faults, null, 2),
      contentType: "application/json",
    });
    if (this.options.dry) {
      expect(this.dom.filter((d) => !d.holds).map((d) => d.fact)).toEqual([]);
      return;
    }
    // A pending fault is the `recording` fixture's to decide, at its teardown.
    expect(
      this.faults.filter((f) => !f.held && !f.pending),
      `rule faults (phrases: ${JSON.stringify(this.windows)})`,
    ).toEqual([]);
  }
}

/**
 * 022q decision 1: read the open overlay from the DOM. Runs in the page.
 * The overlays are the visible dialogs, alert dialogs and modals. Their
 * texts are found by containment, plus the elements their
 * `aria-labelledby` and `aria-describedby` name (bits-ui renders a
 * dialog's title and description as `div`s). An element with an
 * `aria-label` (a close button's "Close") gives that, else its text.
 */
export function readOverlay(): {
  open: boolean;
  title: string;
  descriptions: string[];
  texts: string[];
  focused: string;
} {
  const clean = (t: string | null | undefined) =>
    (t ?? "").replace(/\s+/g, " ").trim();
  const named = (el: Element, attr: string) =>
    (el.getAttribute(attr) ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((e): e is HTMLElement => !!e);
  const textOf = (el: Element) =>
    clean(el.getAttribute("aria-label")) || clean(el.textContent);
  const overlays = [
    ...document.querySelectorAll(
      '[role="dialog"], [role="alertdialog"], [aria-modal="true"]',
    ),
  ].filter((el) => el.getClientRects().length > 0);
  const texts = new Set<string>();
  const titles: string[] = [];
  const descriptions: string[] = [];
  for (const o of overlays) {
    const labels = named(o, "aria-labelledby");
    titles.push(
      labels.length
        ? labels.map(textOf).join(" ")
        : clean(o.getAttribute("aria-label")),
    );
    const described = named(o, "aria-describedby");
    descriptions.push(...described.map(textOf).filter(Boolean));
    for (const el of [
      ...o.querySelectorAll(
        'h1, h2, h3, h4, [role="heading"], p, label, button, a, li',
      ),
      ...labels,
      ...described,
    ]) {
      const t = textOf(el);
      if (t.length >= 3) texts.add(t);
    }
  }
  // The focused element's accessible text: its label, else its text.
  const a = document.activeElement;
  let focused = "";
  if (a && a !== document.body) {
    const byIds = named(a, "aria-labelledby").map(textOf).join(" ");
    const labels =
      "labels" in a && a.labels
        ? [...(a.labels as NodeListOf<HTMLLabelElement>)].map(textOf).join(" ")
        : "";
    focused =
      clean(a.getAttribute("aria-label")) ||
      clean(byIds) ||
      clean(labels) ||
      clean(a.textContent);
  }
  return {
    open: overlays.length > 0,
    title: titles.filter(Boolean).join(" "),
    descriptions,
    texts: [...texts],
    focused,
  };
}
