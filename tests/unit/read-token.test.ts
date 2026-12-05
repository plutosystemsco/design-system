/**
 * 009 decision 10, criterion 12 (the unit half): `read-token` reads a runtime
 * variable, a duration and an easing, and tweens a number. Bun has no
 * document, so it is the server: `readToken` returns "". The browser half is
 * in `tests/e2e/expressive.spec.ts`.
 */
import { afterEach, describe, expect, test } from "bun:test";
import {
  readDuration,
  readEase,
  readToken,
  tween,
} from "../../src/lib/registry/lib/read-token.ts";

const g = globalThis as Record<string, unknown>;

/** A stand-in document whose root holds the given custom properties. */
function stubDocument(vars: Record<string, string>) {
  const root = { vars };
  g.document = { documentElement: root };
  g.getComputedStyle = (el: { vars: Record<string, string> }) => ({
    getPropertyValue: (name: string) => el.vars[name] ?? "",
  });
  return root;
}

/**
 * A stand-in frame clock. Each request gets its own id; a cancel removes only
 * the frame with that id. `next(now)` runs the oldest frame still pending.
 */
function stubFrames() {
  const pending = new Map<number, (now: number) => void>();
  let id = 0;
  g.requestAnimationFrame = (cb: (now: number) => void) => {
    pending.set(++id, cb);
    return id;
  };
  g.cancelAnimationFrame = (frame: number) => pending.delete(frame);
  return {
    pending,
    next(now: number) {
      const [first] = pending;
      if (!first) return;
      pending.delete(first[0]);
      first[1](now);
    },
  };
}

afterEach(() => {
  delete g.document;
  delete g.getComputedStyle;
  delete g.requestAnimationFrame;
  delete g.cancelAnimationFrame;
});

describe("on the server", () => {
  test('readToken returns "" when there is no document', () => {
    expect(typeof document).toBe("undefined");
    expect(readToken("mark-1")).toBe("");
  });

  test("tween with a 0ms duration calls onFrame once, with the final value", () => {
    const frames: number[] = [];
    const cancel = tween({
      from: 0,
      to: 42,
      duration: "motion-fill",
      ease: "ease-standard",
      onFrame: (v) => frames.push(v),
    });
    expect(frames).toEqual([42]);
    expect(typeof cancel).toBe("function");
  });
});

describe("in a document", () => {
  test("readToken trims the value of --<name> on the root, or on an element", () => {
    stubDocument({ "--mark-1": " #2456E6 " });
    expect(readToken("mark-1")).toBe("#2456E6");
    const el = { vars: { "--mark-1": "#7A9BFF" } } as unknown as Element;
    expect(readToken("mark-1", el)).toBe("#7A9BFF");
    expect(readToken("no-such-token")).toBe("");
  });

  test("readDuration reads ms and s, and 0 for an empty or unreadable value", () => {
    stubDocument({
      "--motion-reveal": "600ms",
      "--motion-busy": ".4s",
      "--motion-micro": "0ms",
      "--motion-odd": "fast",
    });
    expect(readDuration("motion-reveal")).toBe(600);
    expect(readDuration("motion-busy")).toBe(400);
    expect(readDuration("motion-micro")).toBe(0);
    expect(readDuration("motion-odd")).toBe(0);
    expect(readDuration("motion-none")).toBe(0);
  });

  // Review finding 4: `..ms` matches the pattern but parses to NaN.
  test("readDuration reads 0 for a value that matches but is not a number", () => {
    stubDocument({ "--motion-odd": "..ms", "--motion-dots": ".s" });
    expect(readDuration("motion-odd")).toBe(0);
    expect(readDuration("motion-dots")).toBe(0);
  });

  test("tween over a duration that is not a number lands on the final value at once", () => {
    stubDocument({ "--motion-odd": "..ms" });
    g.requestAnimationFrame = () => {
      throw new Error("no frame should be requested");
    };
    const frames: number[] = [];
    tween({
      from: 0,
      to: 7,
      duration: "motion-odd",
      ease: "ease-standard",
      onFrame: (v) => frames.push(v),
    });
    expect(frames).toEqual([7]);
  });

  // Review finding 5: the server's 0 ms test has no requestAnimationFrame, so
  // it cannot tell the duration check from the missing clock. Here the clock
  // is present and throws if it is used.
  test("tween with a 0ms duration, with a frame clock present, calls onFrame once with the final value", () => {
    stubDocument({ "--motion-fill": "0ms" });
    g.requestAnimationFrame = () => {
      throw new Error("no frame should be requested");
    };
    const frames: number[] = [];
    const cancel = tween({
      from: 0,
      to: 42,
      duration: "motion-fill",
      ease: "ease-standard",
      onFrame: (v) => frames.push(v),
    });
    expect(frames).toEqual([42]);
    expect(typeof cancel).toBe("function");
  });

  test("readEase parses a cubic-bezier into t → eased t", () => {
    stubDocument({
      "--ease-standard": "cubic-bezier(0.2, 0.7, 0.2, 1)",
      "--ease-short": "cubic-bezier(.2,.7,.2,1)",
      "--ease-linear": "cubic-bezier(0, 0, 1, 1)",
    });
    const ease = readEase("ease-standard");
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    // Fast out of the gate, settling slowly: past the midpoint at half time.
    expect(ease(0.5)).toBeGreaterThan(0.8);
    expect(ease(0.25)).toBeLessThan(ease(0.5));
    expect(readEase("ease-short")(0.5)).toBeCloseTo(ease(0.5), 6);
    const linear = readEase("ease-linear");
    for (const t of [0.1, 0.3, 0.7]) expect(linear(t)).toBeCloseTo(t, 4);
  });

  test("readEase falls back to linear when the token is not a cubic-bezier", () => {
    stubDocument({});
    expect(readEase("ease-none")(0.3)).toBeCloseTo(0.3, 9);
  });

  test("tween over a duration calls onFrame per frame, ends on the final value, and stops when cancelled", () => {
    stubDocument({
      "--motion-fill": "700ms",
      "--ease-linear": "cubic-bezier(0, 0, 1, 1)",
    });
    const clock = stubFrames();
    const frames: number[] = [];
    tween({
      from: 0,
      to: 100,
      duration: "motion-fill",
      ease: "ease-linear",
      onFrame: (v) => frames.push(v),
    });
    for (const now of [1000, 1350, 1700, 1800]) clock.next(now);
    expect(frames[0]).toBe(0);
    expect(frames[1]).toBeCloseTo(50, 1);
    expect(frames.at(-1)).toBe(100);
    expect(frames).toHaveLength(3);

    // A second tween runs beside the cancelled one; the cancel removes only
    // the cancelled tween's own frame.
    const cancelled: number[] = [];
    const other: number[] = [];
    const cancel = tween({
      from: 0,
      to: 1,
      duration: "motion-fill",
      ease: "ease-linear",
      onFrame: (v) => cancelled.push(v),
    });
    tween({
      from: 0,
      to: 1,
      duration: "motion-fill",
      ease: "ease-linear",
      onFrame: (v) => other.push(v),
    });
    clock.next(0);
    clock.next(0);
    expect(clock.pending.size).toBe(2);
    cancel();
    expect(clock.pending.size).toBe(1);
    for (const now of [350, 700]) clock.next(now);
    expect(cancelled).toEqual([0]);
    expect(other).toEqual([0, expect.closeTo(0.5, 3), 1] as never);
  });

  // Review finding 4: a cancel from inside onFrame stops the tween.
  test("tween stops when cancelled from inside onFrame", () => {
    stubDocument({
      "--motion-fill": "700ms",
      "--ease-linear": "cubic-bezier(0, 0, 1, 1)",
    });
    const clock = stubFrames();
    const frames: number[] = [];
    const cancel = tween({
      from: 0,
      to: 100,
      duration: "motion-fill",
      ease: "ease-linear",
      onFrame: (v) => {
        frames.push(v);
        if (frames.length === 2) cancel();
      },
    });
    for (let now = 0; now <= 700; now += 70) clock.next(now);
    expect(frames).toHaveLength(2);
    expect(clock.pending.size).toBe(0);
  });
});

/**
 * 029 T9, decision 11: `readToken` resolves a colour where it is read. A
 * colour's text is now a `light-dark()` pair, which a canvas cannot take;
 * so a colour is painted on a hidden probe inside the element, its computed
 * colour read, and the probe removed in the same call. Every engine's
 * computed form for Kuiper's colours parses to lower-case hex.
 */
describe("029 T9: readToken resolves a colour", () => {
  type Probe = {
    hidden: boolean;
    style: {
      setProperty: (p: string, v: string) => void;
      cssText: string;
      written: string[];
    };
    parent?: Holder;
    remove: () => void;
    computed: string;
  };
  type Holder = {
    vars: Record<string, string>;
    children: Probe[];
    appendChild: (p: Probe) => Probe;
  };

  /** A root whose probes compute to `computed`; `supports` stands in for CSS.supports. */
  function stub(
    vars: Record<string, string>,
    computed: string,
    supports = true,
  ) {
    const made: Probe[] = [];
    const holder = (own: Record<string, string>): Holder => {
      const h: Holder = {
        vars: own,
        children: [],
        appendChild: (p) => {
          p.parent = h;
          h.children.push(p);
          return p;
        },
      };
      return h;
    };
    const root = holder(vars);
    g.document = {
      documentElement: root,
      createElement: () => {
        const probe: Probe = {
          hidden: false,
          style: {
            written: [],
            set cssText(text: string) {
              this.written.push(text);
            },
            get cssText() {
              return this.written.join("; ");
            },
            setProperty(p, v) {
              this.written.push(`${p}: ${v}`);
            },
          },
          remove() {
            const kids = probe.parent!.children;
            kids.splice(kids.indexOf(probe), 1);
          },
          computed,
        };
        made.push(probe);
        return probe;
      },
    };
    g.getComputedStyle = (el: Holder | Probe) =>
      "vars" in el
        ? { getPropertyValue: (n: string) => el.vars[n] ?? "" }
        : { color: el.computed, getPropertyValue: () => "" };
    g.CSS = {
      supports: (_p: string, v: string) =>
        supports && /^(#|light-dark\()/.test(v),
    };
    return { root, made, holder };
  }

  afterEach(() => {
    delete g.CSS;
  });

  test.each([
    ["rgb(45, 72, 212)", "#2d48d4"],
    ["rgba(11, 15, 23, 0.1)", "#0b0f171a"],
    ["color(srgb 1 1 1 / 0.24)", "#ffffff3d"],
    ["color(srgb 0.0862745 0.0784314 0.0588235 / 0.24)", "#16140f3d"],
  ])("a probe computing %s gives %s, and is removed", (computed, hex) => {
    const { root, made } = stub(
      { "--mark-1": "light-dark(#2d48d4, #f3f0e8)" },
      computed,
    );
    expect(readToken("mark-1")).toBe(hex);
    expect(made).toHaveLength(1);
    expect(made[0].hidden).toBe(true);
    // The token's own colour, not the user's palette: under forced
    // colours the engines force `color`, so the probe opts out.
    expect(made[0].style.written).toEqual([
      "color: var(--mark-1); forced-color-adjust: none",
    ]);
    expect(root.children).toEqual([]);
  });

  test("an upper-case hex comes back lower case, resolved", () => {
    stub({ "--mark-1": "#2D48D4" }, "rgb(45, 72, 212)");
    expect(readToken("mark-1")).toBe("#2d48d4");
  });

  test("the probe goes into the element given, so it takes that element's scheme", () => {
    const { holder, made } = stub({}, "rgb(243, 240, 232)");
    const scope = holder({ "--mark-1": "light-dark(#2d48d4, #f3f0e8)" });
    expect(readToken("mark-1", scope as unknown as Element)).toBe("#f3f0e8");
    expect(made[0].parent).toBe(scope);
    expect(scope.children).toEqual([]);
  });

  test("a value that is not a colour comes back as its text, and no probe is made", () => {
    const { made } = stub({ "--motion-reveal": "600ms" }, "rgb(0, 0, 0)");
    expect(readToken("motion-reveal")).toBe("600ms");
    expect(readDuration("motion-reveal")).toBe(600);
    expect(made).toEqual([]);
  });

  test("with no CSS, the text comes back as written", () => {
    const { made } = stub(
      { "--mark-1": "light-dark(#2d48d4, #f3f0e8)" },
      "rgb(45, 72, 212)",
    );
    delete g.CSS;
    expect(readToken("mark-1")).toBe("light-dark(#2d48d4, #f3f0e8)");
    expect(made).toEqual([]);
  });

  test("a computed form it does not parse comes back as the engine's text", () => {
    stub({ "--x": "#2d48d4" }, "oklch(0.5 0.2 260)");
    expect(readToken("x")).toBe("oklch(0.5 0.2 260)");
  });
});
