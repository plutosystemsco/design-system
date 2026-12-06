/**
 * 028 decision 13: one check per item under forced colours, from the table
 * in `cases.ts`. Two tests per case:
 *
 * - "<item> under forced colours: focus, state and edges are drawn",
 *   assertions A to F, in Chromium (light and dark) and Firefox (light);
 * - "<item> under forced colours: its rules compute", assertion G, in those
 *   and in WebKit (light), which applies the rules but repaints nothing.
 *
 * And, for each item whose source names `forced-colors:`, a third, test 6's
 * second check: "<item>: nothing changes outside the mode", in Chromium.
 *
 * Each test declares `item` and `check: "forced-colors"` in its details,
 * so it appears in Playwright's listing (`030` reads them).
 */
import type { BrowserContext, Locator, Page, TestInfo } from "@playwright/test";
import { FORCED_SKIPS, FORCED_WEBKIT_GAP } from "../../status/interactive.ts";
import { expect, test } from "../../test.ts";
import { notIn, onlyProjects } from "../engines.ts";
import { settled } from "../pages.ts";
import { CASES, CHANGED_ITEMS } from "./cases.ts";
import {
  changedPixels,
  commonestShare,
  decoder,
  grow,
  type Box,
} from "./pixels.ts";
import type { Case, Role, Step, SystemColour } from "./types.ts";

const STAGES = '[data-slot="frame-stage"]';
const HEIGHT = 900;
/** Every project but Firefox's dark one, whose forced palette is its light one. */
const NOT_FIREFOX_DARK = [
  "chromium-light",
  "chromium-dark",
  "firefox-light",
  "webkit-light",
  "webkit-dark",
];
/** Every project but WebKit's dark one, whose system colours are its light one's. */
const NOT_WEBKIT_DARK = [
  "chromium-light",
  "chromium-dark",
  "firefox-light",
  "firefox-dark",
  "webkit-light",
];
/** 002 decision 8: a container draws the ring for these focused children. */
const RINGS: [string, string][] = [
  ['[data-slot="input-group-control"]', '[data-slot="input-group"]'],
  ['[data-slot="input-otp"] input', '[data-slot="input-otp"]'],
  ['[data-slot="code-block-content"]', '[data-slot="code-block"]'],
  [".cm-content", ".cm-editor"],
];
const SYSTEM: SystemColour[] = [
  "Highlight",
  "HighlightText",
  "CanvasText",
  "ButtonText",
  "GrayText",
  "Canvas",
];

const details = (item: string) => ({
  annotation: [
    { type: "item", description: item },
    { type: "check", description: "forced-colors" },
  ],
});

async function load(page: Page, path: string): Promise<void> {
  await page.goto(path);
  if (path.startsWith("/view/"))
    await page
      .locator("main[data-view-ready], body[data-view-ready]")
      .first()
      .waitFor();
  else await page.locator("button[aria-pressed][data-ready]").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function openCase(
  page: Page,
  c: Case,
  width: number,
  run = true,
): Promise<void> {
  await page.setViewportSize({ width, height: HEIGHT });
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await load(page, c.path);
  if (run) await steps(page, c.before ?? []);
}

/** The first visible match of a selector, anywhere in the document. */
function visible(page: Page, selector: string): Locator {
  return page.locator(selector).locator("visible=true").first();
}

async function steps(page: Page, list: Step[]): Promise<void> {
  for (const s of list) {
    if ("click" in s) await visible(page, s.click).click();
    else if ("focus" in s) await visible(page, s.focus).focus();
    else if ("hover" in s) await visible(page, s.hover).hover();
    else if ("press" in s) await page.keyboard.press(s.press);
    else if ("wait" in s) await visible(page, s.wait).waitFor();
    await settle(page);
  }
}

/** Two frames, and every running animation and transition finished. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    await new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r)),
    );
    await Promise.all(
      document.getAnimations().map((a) => a.finished.catch(() => undefined)),
    );
  });
}

/** The scope's selector: the stages, or the case's own. */
const scopeOf = (c: Case) => c.scope ?? STAGES;

async function shot(page: Page, box: Box): Promise<Buffer> {
  return page.screenshot({ clip: box, animations: "disabled", caret: "hide" });
}

/**
 * Marks every focusable element in the scope with `data-fc-n`, and returns
 * how many there are. Visible, enabled, in the tab order.
 */
async function markFocusables(page: Page, scope: string): Promise<number> {
  return page.evaluate((scope) => {
    const sel =
      'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex], [contenteditable="true"]';
    let n = 0;
    for (const root of document.querySelectorAll(scope))
      for (const el of root.querySelectorAll<HTMLElement>(sel)) {
        if ((el as HTMLButtonElement).disabled) continue;
        if (el.tabIndex < 0) continue;
        if (el.closest("[inert], [aria-hidden='true']")) continue;
        if (!el.checkVisibility({ visibilityProperty: true } as never))
          continue;
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) continue;
        el.setAttribute("data-fc-n", String(n++));
      }
    return n;
  }, scope);
}

type Drawn = { checked: number; faults: string[] };

/** A. Each focusable element shows a focus indicator. */
async function assertFocus(page: Page, c: Case, scratch: Page): Promise<Drawn> {
  const n = await markFocusables(page, scopeOf(c));
  const faults: string[] = [];
  const viewport = page.viewportSize()!;
  for (let i = 0; i < n; i++) {
    const el = page.locator(`[data-fc-n="${i}"]`);
    // Where the ring is drawn (the element, or the container of 002 decision
    // 8), its box before and while focused (a skip link moves into view),
    // and its perimeter while focused, fragment by fragment for a link that
    // wraps.
    const where = (e: Element, rings: [string, string][]) => {
      const pair = rings.find(([child]) => e.matches(child));
      return (pair ? e.closest(pair[1]) : null) ?? e;
    };
    const read = await el.evaluate(
      (e, [rings, whereSrc]) => {
        const at = new Function("return " + whereSrc)() as (
          e: Element,
          r: unknown,
        ) => Element;
        e.scrollIntoView({ block: "center", inline: "nearest" });
        const box = (x: Element) => {
          const r = x.getBoundingClientRect();
          return { x: r.x, y: r.y, width: r.width, height: r.height };
        };
        const ring = at(e, rings);
        const before = box(ring);
        (e as HTMLElement).focus({ focusVisible: true } as FocusOptions);
        const focused = box(ring);
        const perimeter = [...ring.getClientRects()].reduce(
          (s, r) => s + 2 * (r.width + r.height),
          0,
        );
        (e as HTMLElement).blur();
        return {
          before,
          focused,
          perimeter: Math.round(perimeter),
          ring: ring !== e,
          name: `${e.tagName.toLowerCase()}${e.getAttribute("data-slot") ? `[${e.getAttribute("data-slot")}]` : ""} "${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 30)}"`,
        };
      },
      [RINGS, where.toString()] as const,
    );
    await settle(page);
    const x = Math.min(read.before.x, read.focused.x);
    const y = Math.min(read.before.y, read.focused.y);
    const union = {
      x,
      y,
      width:
        Math.max(
          read.before.x + read.before.width,
          read.focused.x + read.focused.width,
        ) - x,
      height:
        Math.max(
          read.before.y + read.before.height,
          read.focused.y + read.focused.height,
        ) - y,
    };
    const clip = grow(union, 8, viewport);
    const before = await shot(page, clip);
    await el.evaluate((e) =>
      (e as HTMLElement).focus({ focusVisible: true } as FocusOptions),
    );
    // CodeMirror marks its editor focused from a 10 ms timer (keyboard.spec.ts).
    await page.waitForTimeout(20);
    await settle(page);
    const outline = await el.evaluate(
      (e, [rings, whereSrc]) => {
        const at = new Function("return " + whereSrc)() as (
          e: Element,
          r: unknown,
        ) => Element;
        return getComputedStyle(at(e, rings)).outlineStyle;
      },
      [RINGS, where.toString()] as const,
    );
    const after = await shot(page, clip);
    await el.evaluate((e) => (e as HTMLElement).blur());
    const changed = await changedPixels(scratch, before, after);
    if (changed < read.perimeter)
      faults.push(
        `A: ${read.name}: ${changed} pixels changed on focus, under its perimeter ${read.perimeter}`,
      );
    if (outline === "none")
      faults.push(
        `A: ${read.name}: outline-style none${read.ring ? " on its ring container" : ""}`,
      );
  }
  return { checked: n, faults };
}

/** The first visible, enabled match inside the scope. */
function inScope(page: Page, c: Case, selector: string): Locator {
  return page
    .locator(scopeOf(c))
    .locator(selector)
    .locator("visible=true")
    .first();
}

/** A text box inside an element, cut to whole pixels inside it. */
async function labelBox(el: Locator): Promise<Box | null> {
  return el.evaluate((e) => {
    const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    let text: Text | null = null;
    while (walker.nextNode()) {
      const t = walker.currentNode as Text;
      if (t.data.trim()) {
        text = t;
        break;
      }
    }
    if (!text) return null;
    const range = document.createRange();
    range.selectNodeContents(text);
    const r = range.getBoundingClientRect();
    const x = Math.ceil(r.left) + 1;
    const y = Math.ceil(r.top) + 1;
    const right = Math.floor(r.right) - 1;
    const bottom = Math.floor(r.bottom) - 1;
    if (right - x < 2 || bottom - y < 2) return null;
    return { x, y, width: right - x, height: bottom - y };
  });
}

/** B. Each declared state, driven by a click, changes its attribute and its pixels. */
async function assertFlips(
  page: Page,
  c: Case,
  scratch: Page,
): Promise<string[]> {
  const faults: string[] = [];
  const viewport = page.viewportSize()!;
  for (const [k, f] of (c.flips ?? []).entries()) {
    if (f.width && f.width !== page.viewportSize()!.width) continue;
    const found = inScope(page, c, f.control);
    if (!(await found.count())) {
      faults.push(`B: no visible ${f.control} to drive`);
      continue;
    }
    // Pinned, so the locator still names this control once its state moves.
    await found.evaluate(
      (e, k) => e.setAttribute("data-fc-flip", String(k)),
      k,
    );
    const control = page.locator(`[data-fc-flip="${k}"]`);
    await control.scrollIntoViewIfNeeded();
    await settle(page);
    const was = await control.getAttribute(f.attr);
    const box = (await control.boundingBox())!;
    const clip = grow(box, 3, viewport);
    const before = await shot(page, clip);
    await control.click();
    await page.mouse.move(0, 0);
    await control.evaluate((e) => (e as HTMLElement).blur());
    await settle(page);
    const now = await control.getAttribute(f.attr);
    const after = await shot(page, clip);
    const changed = await changedPixels(scratch, before, after);
    if (now === was) faults.push(`B: ${f.control}: ${f.attr} stayed ${was}`);
    if (changed < 32)
      faults.push(
        `B: ${f.control}: ${f.attr} ${was} → ${now} changed ${changed} pixels, under 32`,
      );
    if (f.label) {
      const lb = await labelBox(control);
      if (!lb) faults.push(`B: ${f.control}: no label to read`);
      else {
        const share = await commonestShare(scratch, await shot(page, lb));
        if (share > 0.95)
          faults.push(
            `B: ${f.control}: its label is not drawn: one colour covers ${(share * 100).toFixed(1)}% of its text box`,
          );
      }
    }
  }
  return faults;
}

/** The computed values of the six system colours, read on a probe beside `el`. */
// A fresh probe per keyword: under forced colours Chromium keeps a reused
// element's first resolved colour when its inline style changes.
const PROBE = (el: Element, names: string[]) => {
  const out: Record<string, string> = {};
  for (const k of names) {
    const p = document.createElement("span");
    p.setAttribute("aria-hidden", "true");
    p.style.position = "absolute";
    p.style.color = k;
    el.after(p);
    out[k] = getComputedStyle(p).color;
    p.remove();
  }
  return out;
};

type StaticRead = {
  widths: string;
  styles: string;
  colours: string[];
  weight: string;
  decoration: string;
  bg: string;
  sys: Record<string, string>;
};

const readStatic = (l: Locator): Promise<StaticRead> =>
  l.evaluate(
    (e, names) => {
      const probe = new Function("return " + names[0])() as typeof PROBE;
      const sys = probe(e, names.slice(1));
      const st = getComputedStyle(e);
      const sides = ["top", "right", "bottom", "left"] as const;
      return {
        widths: sides
          .map((s) => st.getPropertyValue(`border-${s}-width`))
          .join(" "),
        styles: sides
          .map((s) => st.getPropertyValue(`border-${s}-style`))
          .join(" "),
        colours: sides.map((s) => st.getPropertyValue(`border-${s}-color`)),
        weight: st.fontWeight,
        decoration: st.textDecorationLine,
        bg: st.backgroundColor,
        sys,
      };
    },
    [PROBE.toString(), ...SYSTEM],
  );

/** Peers read on the page as it opens, before the case's steps (`peerFirst`). */
async function readPeersFirst(
  page: Page,
  c: Case,
  width: number,
): Promise<Map<number, StaticRead>> {
  const out = new Map<number, StaticRead>();
  const first = (c.statics ?? [])
    .map((s, k) => [s, k] as const)
    .filter(([s]) => s.peerFirst && (!s.width || s.width === width));
  if (!first.length) return out;
  await openCase(page, c, width, false);
  for (const [s, k] of first) {
    const peer = inScope(page, c, s.peer);
    if (await peer.count()) out.set(k, await readStatic(peer));
  }
  return out;
}

/** C. Each element in a state differs from its peer in a way the mode keeps. */
async function assertStatics(
  page: Page,
  c: Case,
  width: number,
  first: Map<number, StaticRead>,
): Promise<string[]> {
  const faults: string[] = [];
  for (const [k, s] of (c.statics ?? []).entries()) {
    if (s.width && s.width !== width) continue;
    await steps(page, s.before ?? []);
    const ons = page.locator(scopeOf(c)).locator(s.on).locator("visible=true");
    const count = await ons.count();
    const peer = inScope(page, c, s.peer);
    const p =
      first.get(k) ?? ((await peer.count()) ? await readStatic(peer) : null);
    if (!count || !p) {
      faults.push(`C: no visible ${count ? s.peer : s.on}`);
      continue;
    }
    for (let i = 0; i < count; i++) {
      const o = await readStatic(ons.nth(i));
      const ground = (v: string, sys: Record<string, string>) => {
        const canvas = sys.Canvas!.replace(
          /rgba?\(([^,]+,[^,]+,[^,)]+).*/,
          "$1",
        );
        const self = v.replace(/rgba?\(([^,]+,[^,]+,[^,)]+).*/, "$1");
        return (
          v === "rgba(0, 0, 0, 0)" || v === "transparent" || self === canvas
        );
      };
      const declared = (v: string, sys: Record<string, string>) =>
        !ground(v, sys) && Object.values(sys).includes(v);
      const bgDiffers =
        (declared(o.bg, o.sys) || declared(p.bg, p.sys)) && o.bg !== p.bg;
      // A border colour counts where one side is Highlight, the colour an
      // item names for an edge that marks a state (decisions 6 and 8).
      const edgeDiffers = o.colours.some(
        (col, j) =>
          col !== p.colours[j] &&
          (col === o.sys.Highlight || p.colours[j] === p.sys.Highlight),
      );
      const sameShape =
        o.widths === p.widths &&
        o.styles === p.styles &&
        o.weight === p.weight &&
        o.decoration === p.decoration;
      if (sameShape && (s.shape || (!bgDiffers && !edgeDiffers)))
        faults.push(
          `C: ${s.on} (#${i}) reads as its peer ${s.peer}: border ${o.widths} ${o.styles}, weight ${o.weight}, decoration ${o.decoration}, ground ${o.bg} against ${p.bg}`,
        );
    }
  }
  return faults;
}

type EdgeRead = {
  widths: number[];
  styles: string[];
  colours: string[];
  ground: string;
  name: string;
};

const READ_EDGE = (e: Element): EdgeRead => {
  const st = getComputedStyle(e);
  const sides = ["top", "right", "bottom", "left"];
  let g: Element | null = e.parentElement;
  let ground = "";
  while (g) {
    const bg = getComputedStyle(g).backgroundColor;
    if (bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
      ground = bg;
      break;
    }
    g = g.parentElement;
  }
  return {
    widths: sides.map((s) =>
      parseFloat(st.getPropertyValue(`border-${s}-width`)),
    ),
    styles: sides.map((s) => st.getPropertyValue(`border-${s}-style`)),
    colours: sides.map((s) => st.getPropertyValue(`border-${s}-color`)),
    ground,
    name: `${e.tagName.toLowerCase()}[${e.getAttribute("data-slot") ?? ""}]`,
  };
};

function edgeFaults(r: EdgeRead, min: number, what: string): string[] {
  const out: string[] = [];
  r.widths.forEach((w, k) => {
    if (w < min - 0.01)
      out.push(`D: ${what} ${r.name}: side ${k} is ${w} px, under ${min}`);
    if (["none", "hidden"].includes(r.styles[k]!))
      out.push(`D: ${what} ${r.name}: side ${k} has style ${r.styles[k]}`);
    if (r.ground && r.colours[k] === r.ground)
      out.push(
        `D: ${what} ${r.name}: side ${k}'s colour is its ground's, ${r.ground}`,
      );
  });
  return out;
}

/** D. Each declared control draws an edge. */
async function assertEdges(page: Page, c: Case): Promise<string[]> {
  const faults: string[] = [];
  for (const sel of c.edges ?? []) {
    const all = page.locator(scopeOf(c)).locator(sel).locator("visible=true");
    const n = await all.count();
    if (!n) faults.push(`D: no visible ${sel}`);
    for (let i = 0; i < n; i++)
      faults.push(
        ...edgeFaults(await all.nth(i).evaluate(READ_EDGE), 1, "control"),
      );
  }
  return faults;
}

/** D. Each fill graphic draws its fill: its 10% and 90% pixels differ (027 test 48). */
async function assertFills(
  page: Page,
  c: Case,
  scratch: Page,
): Promise<string[]> {
  const faults: string[] = [];
  for (const sel of c.fills ?? []) {
    const all = page.locator(scopeOf(c)).locator(sel).locator("visible=true");
    const n = await all.count();
    let read = 0;
    for (let i = 0; i < n; i++) {
      const el = all.nth(i);
      const ratio = await el.evaluate((e) => {
        const m = e as HTMLMeterElement;
        const min = Number(m.min ?? 0) || 0;
        return (Number(m.value) - min) / (Number(m.max) - min);
      });
      if (!(ratio > 0.15 && ratio < 0.85)) continue;
      read++;
      await el.scrollIntoViewIfNeeded();
      const box = (await el.boundingBox())!;
      const y = Math.floor(box.y + box.height / 2);
      const at = (f: number) => ({
        x: Math.floor(box.x + box.width * f),
        y,
        width: 1,
        height: 1,
      });
      const [a, b] = [await shot(page, at(0.1)), await shot(page, at(0.9))];
      const differ = await changedPixels(scratch, a, b);
      if (differ < 1)
        faults.push(
          `D: ${sel} #${i}: its 10% and 90% pixels are the same colour, so its fill is not drawn`,
        );
    }
    if (!read) faults.push(`D: no visible ${sel} between 15% and 85% to read`);
  }
  return faults;
}

/** D3. A composite's reset of a composed control's edge holds under the mode. */
async function assertBare(page: Page, c: Case): Promise<string[]> {
  const faults: string[] = [];
  for (const sel of c.bare ?? []) {
    const all = page.locator(scopeOf(c)).locator(sel).locator("visible=true");
    const n = await all.count();
    for (let i = 0; i < n; i++) {
      const r = await all.nth(i).evaluate(READ_EDGE);
      if (r.widths.some((w) => w > 0))
        faults.push(
          `D3: ${sel} #${i}: its composite resets its edge, but it draws ${r.widths.join(" ")} px`,
        );
    }
  }
  return faults;
}

/** D4. An element the item hides by design draws nothing: hiding it changes no pixel. */
async function assertUnpainted(
  page: Page,
  c: Case,
  scratch: Page,
): Promise<string[]> {
  const faults: string[] = [];
  const viewport = page.viewportSize()!;
  for (const sel of c.unpainted ?? []) {
    const all = page.locator(scopeOf(c)).locator(sel);
    const n = await all.count();
    let read = 0;
    for (let i = 0; i < n; i++) {
      const el = all.nth(i);
      const box = await el.boundingBox();
      if (!box || box.width < 1) continue;
      read++;
      // Nothing focused: hiding a focused input would blur it, and its
      // cells would lose their active mark between the two shots.
      await page.evaluate(() =>
        (document.activeElement as HTMLElement | null)?.blur(),
      );
      await el.scrollIntoViewIfNeeded();
      await settle(page);
      const clip = grow((await el.boundingBox())!, 2, viewport);
      const shown = await shot(page, clip);
      await el.evaluate((e) =>
        (e as HTMLElement).style.setProperty(
          "visibility",
          "hidden",
          "important",
        ),
      );
      await settle(page);
      const hidden = await shot(page, clip);
      await el.evaluate((e) =>
        (e as HTMLElement).style.removeProperty("visibility"),
      );
      const changed = await changedPixels(scratch, shown, hidden);
      if (changed > 0)
        faults.push(
          `D4: ${sel} #${i} (value "${await el.inputValue().catch(() => "")}") is hidden by design, yet ${changed} pixels are its own`,
        );
    }
    if (!read) faults.push(`D4: no ${sel} to read`);
  }
  return faults;
}

/** A2. A container that draws the ring for a child ends where its content ends. */
async function assertRingFits(page: Page, c: Case): Promise<string[]> {
  const faults: string[] = [];
  for (const { ring, content } of c.ringFits ?? []) {
    const rows = await page
      .locator(scopeOf(c))
      .locator(ring)
      .evaluateAll(
        (els, content) =>
          els.map((e) => {
            const r = e.getBoundingClientRect();
            const k = e.querySelector(content)?.getBoundingClientRect();
            return {
              ring: [r.left, r.right],
              content: k ? [k.left, k.right] : null,
            };
          }),
        content,
      );
    rows.forEach((r, i) => {
      if (!r.content) faults.push(`A2: ${ring} #${i} holds no ${content}`);
      else if (
        r.ring[0]! < r.content[0]! - 0.5 ||
        r.ring[1]! > r.content[1]! + 0.5
      )
        faults.push(
          `A2: ${ring} #${i} spans ${Math.round(r.ring[0]!)}–${Math.round(r.ring[1]!)} px, past its content's ${Math.round(r.content[0]!)}–${Math.round(r.content[1]!)}, so its ring does not follow the target`,
        );
    });
  }
  return faults;
}

/** D2. Each thumb lies inside its track's padding box, on and off. */
async function assertGeometry(page: Page, c: Case): Promise<string[]> {
  if (!c.geometry) return [];
  const { track, thumb } = c.geometry;
  return page.evaluate(
    ([scope, track, thumb]) => {
      const out: string[] = [];
      for (const root of document.querySelectorAll(scope))
        for (const t of root.querySelectorAll(track)) {
          const h = t.querySelector(thumb);
          if (!h) continue;
          const st = getComputedStyle(t);
          const r = t.getBoundingClientRect();
          const inner = {
            left: r.left + parseFloat(st.borderLeftWidth),
            top: r.top + parseFloat(st.borderTopWidth),
            right: r.right - parseFloat(st.borderRightWidth),
            bottom: r.bottom - parseFloat(st.borderBottomWidth),
          };
          const b = h.getBoundingClientRect();
          const e = 0.01;
          if (
            b.left < inner.left - e ||
            b.top < inner.top - e ||
            b.right > inner.right + e ||
            b.bottom > inner.bottom + e
          )
            out.push(
              `D2: a ${t.getAttribute("data-state")} thumb at ${b.left}–${b.right} × ${b.top}–${b.bottom} leaves its track's padding box ${inner.left}–${inner.right} × ${inner.top}–${inner.bottom}`,
            );
        }
      return out;
    },
    [scopeOf(c), track, thumb] as const,
  );
}

/** E. Disabled elements, their labels and their marks, in `GrayText` at full opacity. */
async function assertDisabled(
  page: Page,
  scope: string,
  marks: string[],
): Promise<{ checked: number; faults: string[] }> {
  return page.evaluate(
    ([scope, marks, probeSrc]) => {
      const probe = new Function("return " + probeSrc)() as (
        el: Element,
        names: string[],
      ) => Record<string, string>;
      const faults: string[] = [];
      const opacity = (e: Element | null) => {
        let o = 1;
        for (; e; e = e.parentElement)
          o *= parseFloat(getComputedStyle(e).opacity);
        return o;
      };
      const name = (e: Element) =>
        `${e.tagName.toLowerCase()}[${e.getAttribute("data-slot") ?? ""}] "${(e.getAttribute("aria-label") ?? e.textContent ?? "").trim().slice(0, 24)}"`;
      const controls = new Set<Element>();
      for (const root of document.querySelectorAll(scope))
        for (const e of root.querySelectorAll(
          'button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"], :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"], [role="button"], [role="link"], a)[data-disabled]:not([data-disabled="false"])',
        ))
          if ((e as HTMLElement).checkVisibility?.() !== false) controls.add(e);
      // Labels the source fades beside a disabled control (decision 9): a
      // disabled field's label and title, and a label after a disabled peer.
      const labels = new Set<Element>();
      for (const root of document.querySelectorAll(scope))
        for (const l of root.querySelectorAll(
          '[data-slot="field"][data-disabled="true"] :is([data-slot="field-label"], [data-slot="field-title"]), .peer:disabled ~ [data-slot="label"]',
        ))
          if ((l as HTMLElement).checkVisibility?.() !== false) labels.add(l);
      const check = (e: Element, kind: string) => {
        const st = getComputedStyle(e);
        // A control hidden by design (the OTP's real input, at opacity 0
        // under the mode) draws nothing of its own; D4 holds it. Its
        // ancestors' opacity is still read.
        if (parseFloat(st.opacity) === 0) {
          const o = opacity(e.parentElement);
          if (Math.abs(o - 1) > 0.001)
            faults.push(`E: ${kind} ${name(e)}: its ancestors' opacity ${o}`);
          return;
        }
        const sys = probe(e, ["GrayText", "Canvas"]);
        const o = opacity(e);
        if (Math.abs(o - 1) > 0.001)
          faults.push(`E: ${kind} ${name(e)}: opacity ${o}`);
        const clear = (v: string) =>
          /rgba\([^)]*,\s*0\)$/.test(v) || v === "transparent";
        // No text is drawn: the OTP's input fills its text transparent.
        const transparent =
          clear(st.color) || clear(st.webkitTextFillColor ?? "");
        // The design lead's ruling at 028's checkpoint: a disabled state fill
        // is inverted, GrayText under Canvas text.
        const inverted = st.backgroundColor === sys.GrayText;
        if (!transparent && !inverted && st.color !== sys.GrayText)
          faults.push(
            `E: ${kind} ${name(e)}: text ${st.color}, not GrayText ${sys.GrayText}`,
          );
        if (kind === "control")
          for (const s of ["top", "right", "bottom", "left"]) {
            if (parseFloat(st.getPropertyValue(`border-${s}-width`)) <= 0)
              continue;
            const col = st.getPropertyValue(`border-${s}-color`);
            // A reserved edge held in Canvas (decision 6) is not drawn.
            if (col !== sys.GrayText && col !== sys.Canvas)
              faults.push(
                `E: ${kind} ${name(e)}: border-${s} ${col}, not GrayText ${sys.GrayText}`,
              );
          }
        if (kind === "control")
          for (const m of marks)
            for (const mk of e.querySelectorAll(m)) {
              const bg = getComputedStyle(mk).backgroundColor;
              // 031b decision 10: a mark on a GrayText state fill (an on,
              // disabled switch's track) is Canvas, so it shows.
              const onFill = inverted && bg === sys.Canvas && mk.matches(m);
              if (bg !== sys.GrayText && !onFill)
                faults.push(
                  `E: the mark ${m} in ${name(e)}: ${bg}, not GrayText ${sys.GrayText}`,
                );
            }
      };
      for (const e of controls) check(e, "control");
      for (const l of labels) check(l, "label");
      return { checked: controls.size + labels.size, faults };
    },
    [scope, marks, PROBE.toString()] as const,
  );
}

/** F. Each painted shape of each icon takes its colour from the text around it. */
async function assertIcons(page: Page, scope: string): Promise<string[]> {
  return page.evaluate(
    ([scope, names, probeSrc]) => {
      const probe = new Function("return " + probeSrc)() as (
        el: Element,
        names: string[],
      ) => Record<string, string>;
      const out: string[] = [];
      for (const root of document.querySelectorAll(scope))
        for (const svg of root.querySelectorAll("svg")) {
          if (svg.getBoundingClientRect().width < 1) continue;
          const parent = svg.parentElement;
          if (!parent) continue;
          const want = getComputedStyle(parent).color;
          const sys = Object.values(probe(svg, names));
          for (const shape of svg.querySelectorAll(
            "path, circle, rect, line, polyline, polygon, ellipse, use, text",
          ))
            for (const prop of ["fill", "stroke"] as const) {
              const v = getComputedStyle(shape)[prop];
              if (
                v === "none" ||
                v === "transparent" ||
                /rgba\([^)]*,\s*0\)$/.test(v)
              )
                continue;
              if (v !== want && !sys.includes(v))
                out.push(
                  `F: an icon's ${shape.tagName} in ${parent.tagName.toLowerCase()}[${parent.getAttribute("data-slot") ?? ""}] has ${prop} ${v}, not its text colour ${want}`,
                );
            }
        }
      return [...new Set(out)];
    },
    [scope, SYSTEM, PROBE.toString()] as const,
  );
}

function engineOf(info: TestInfo): string {
  return (info.project.use.defaultBrowserType ??
    info.project.use.browserName ??
    "chromium") as string;
}

/** G. One role: the computed property equals its system colour, read beside the element. */
async function readRole(page: Page, r: Role): Promise<string | null> {
  const el = visible(page, r.at);
  if (!(await el.count())) return `G: ${r.name}: no visible ${r.at}`;
  if (r.hover) {
    await el.hover();
    await settle(page);
  }
  if (r.focus) {
    // Blurred first: a control a click focused shows no ring on a second focus.
    await el.evaluate((e) => {
      (e as HTMLElement).blur();
      (e as HTMLElement).focus({ focusVisible: true } as FocusOptions);
    });
    await settle(page);
  }
  const got = await el.evaluate(
    (e, [r, probeSrc, system]) => {
      const role = r as Role;
      const probe = new Function("return " + probeSrc)() as (
        el: Element,
        names: string[],
      ) => Record<string, string>;
      let target: Element = e;
      let added: Element | null = null;
      if (role.set || role.within || role.afterDisabledPeer) {
        target = e.cloneNode(true) as Element;
        for (const [k, v] of Object.entries(role.set ?? {}))
          target.setAttribute(k, v);
        target.removeAttribute("id");
        added = target;
        if (role.within || role.afterDisabledPeer) {
          added = document.createElement("div");
          for (const [k, v] of Object.entries(role.within ?? {}))
            added.setAttribute(k, v);
          if (role.afterDisabledPeer) {
            const peer = document.createElement("input");
            peer.className = "peer";
            peer.disabled = true;
            added.append(peer);
          }
          added.append(target);
        }
        e.after(added);
      }
      if (role.read) target = target.querySelector(role.read) ?? target;
      // getComputedStyle cannot read a -webkit- pseudo-element of a form
      // control, so its rule under the mode is read from the stylesheets.
      if (role.pseudo?.startsWith("::-webkit-")) {
        const found: string[] = [];
        const walk = (rules: CSSRuleList, forced: boolean) => {
          for (const rule of rules) {
            if (rule instanceof CSSMediaRule)
              walk(
                rule.cssRules,
                forced || rule.conditionText.includes("forced-colors"),
              );
            else if ("cssRules" in rule && !(rule instanceof CSSStyleRule))
              walk((rule as CSSGroupingRule).cssRules, forced);
            else if (forced && rule instanceof CSSStyleRule)
              for (const sel of rule.selectorText.split(","))
                if (sel.trim().endsWith(role.pseudo!)) {
                  const base = sel.trim().slice(0, -role.pseudo!.length);
                  try {
                    if (target.matches(base))
                      found.push(rule.style.getPropertyValue(role.prop).trim());
                  } catch {
                    /* a selector this engine cannot parse */
                  }
                }
          }
        };
        for (const sheet of document.styleSheets) {
          try {
            walk(sheet.cssRules, false);
          } catch {
            /* a sheet from another origin */
          }
        }
        const value = found.at(-1) ?? "";
        added?.remove();
        return { value: value.toLowerCase(), want: role.is.toLowerCase() };
      }
      const value = getComputedStyle(target, role.pseudo ?? null)
        .getPropertyValue(role.prop)
        .trim();
      const want = (system as string[]).includes(role.is)
        ? probe(target, [role.is])[role.is]!
        : role.is;
      added?.remove();
      return { value, want };
    },
    [r, PROBE.toString(), SYSTEM] as const,
  );
  if (r.hover) await page.mouse.move(0, 0);
  const norm = (v: string) => (v === "100%" ? "1" : v);
  return norm(got.value) === norm(got.want)
    ? null
    : `G: ${r.name}: ${r.prop} is ${got.value}, not ${r.is} (${got.want})${r.set || r.within ? ` with ${JSON.stringify({ ...r.set, ...r.within })}` : ""}`;
}

/**
 * Assertions A to F for one case, at each of its widths: the drawn check.
 * 031 T9 runs it again with `prefers-contrast: more` beside forced colours.
 */
async function drawnFaults(
  page: Page,
  context: BrowserContext,
  c: Case,
): Promise<string[]> {
  const scratch = await decoder(context);
  const faults: string[] = [];
  let focusables = 0;
  for (const width of c.widths ?? [1280]) {
    const at = (list: string[]) => list.map((f) => `${width}: ${f}`);
    const first = await readPeersFirst(page, c, width);
    await openCase(page, c, width);
    const a = await assertFocus(page, c, scratch);
    focusables += a.checked;
    faults.push(...at(a.faults));
    faults.push(...at(await assertStatics(page, c, width, first)));
    faults.push(...at(await assertEdges(page, c)));
    faults.push(...at(await assertGeometry(page, c)));
    faults.push(...at(await assertFills(page, c, scratch)));
    faults.push(...at(await assertBare(page, c)));
    faults.push(...at(await assertUnpainted(page, c, scratch)));
    faults.push(...at(await assertRingFits(page, c)));
    faults.push(
      ...at((await assertDisabled(page, scopeOf(c), c.marks ?? [])).faults),
    );
    if (!c.noIcons) faults.push(...at(await assertIcons(page, scopeOf(c))));
    for (const layer of (c.layers ?? []).filter(
      (l) => !l.width || l.width === width,
    )) {
      await openCase(page, c, width);
      await steps(page, layer.open);
      const content = visible(page, layer.content);
      if (!(await content.count())) {
        faults.push(`${width}: D: ${layer.name}: no visible ${layer.content}`);
        continue;
      }
      faults.push(
        ...at(
          edgeFaults(
            await content.evaluate(READ_EDGE),
            layer.min ?? 2,
            layer.name,
          ),
        ),
      );
      faults.push(
        ...at(
          (await assertDisabled(page, layer.content, c.marks ?? [])).faults,
        ),
      );
      if (!c.noIcons)
        faults.push(...at(await assertIcons(page, layer.content)));
    }
    if (c.flips?.length) {
      await openCase(page, c, width);
      faults.push(...at(await assertFlips(page, c, scratch)));
    }
  }
  await scratch.close();
  test.info().annotations.push({
    type: "focusables",
    description: String(focusables),
  });
  return faults;
}

test.describe("028: forced colours, drawn", () => {
  test.describe.configure({ timeout: 240_000 });
  notIn("webkit", FORCED_WEBKIT_GAP.reason);
  onlyProjects(NOT_FIREFOX_DARK, FORCED_SKIPS["firefox-dark"]);

  for (const c of CASES)
    test(
      `${c.item} under forced colours: focus, state and edges are drawn`,
      details(c.item),
      async ({ page, context }) => {
        const faults = await drawnFaults(page, context, c);
        expect(faults, `${c.item}: ${faults.length} fault(s)`).toEqual([]);
      },
    );
});

/**
 * 031 T9, decision 15: a Windows contrast theme matches forced colours and,
 * by Media Queries 5, `prefers-contrast: more`, so both apply at once. The
 * forced palette replaces every author colour, so Kuiper's high contrast
 * does nothing there: every case's drawn check gives the forced-only run's
 * result, 0 faults, in Chromium and Firefox. With `KUIPER_MUTATE=031-t9` a
 * high-contrast rule drops the focus outline, which the check finds.
 */
test.describe("031 T9: forced colours with more contrast", () => {
  test.describe.configure({ timeout: 240_000 });
  test.use({ contrast: "more" });
  notIn("webkit", FORCED_WEBKIT_GAP.reason);
  onlyProjects(NOT_FIREFOX_DARK, FORCED_SKIPS["firefox-dark"]);

  for (const c of CASES)
    test(
      `${c.item} under forced colours and more contrast: as under forced colours alone`,
      details(c.item),
      async ({ page, context }) => {
        if (process.env.KUIPER_MUTATE === "031-t9")
          await context.addInitScript(() =>
            document.addEventListener("DOMContentLoaded", () => {
              const style = document.createElement("style");
              style.textContent =
                'html[data-contrast="more"] :focus-visible { outline-style: none !important; }';
              document.head.append(style);
            }),
          );
        const faults = await drawnFaults(page, context, c);
        expect(
          await page.evaluate(() =>
            document.documentElement.getAttribute("data-contrast"),
          ),
        ).toBe("more");
        expect(faults, `${c.item}: ${faults.length} fault(s)`).toEqual([]);
      },
    );

  // The change review's finding 2: forced colours win, element by element.
  // Every visible element's computed colours under forced colours alone
  // equal those under forced colours with more. With
  // `KUIPER_MUTATE=031-t9-adjust`, a high-contrast rule lets author colours
  // through (`forced-color-adjust: none`), which this finds.
  for (const c of CASES)
    test(
      `${c.item} under forced colours and more contrast: every element's colours as under forced colours alone`,
      details(c.item),
      async ({ page, context }) => {
        if (process.env.KUIPER_MUTATE === "031-t9-adjust")
          await context.addInitScript(() =>
            document.addEventListener("DOMContentLoaded", () => {
              const style = document.createElement("style");
              style.textContent =
                'html[data-contrast="more"] * { forced-color-adjust: none !important; }';
              document.head.append(style);
            }),
          );
        const width = (c.widths ?? [1280])[0]!;
        const snapshot = async (contrast: "no-preference" | "more") => {
          await page.emulateMedia({ contrast });
          await openCase(page, c, width);
          await expect(page.locator("html")).toHaveAttribute(
            "data-contrast",
            contrast === "more" ? "more" : "standard",
          );
          await settled(page);
          // Read until two reads 250 ms apart agree: hydration sets pressed
          // states after load, and a read taken across it is neither.
          let last = await read();
          for (let i = 0; i < 8; i++) {
            await page.waitForTimeout(250);
            const next = await read();
            if (next.join("\n") === last.join("\n")) return next;
            last = next;
          }
          return last;
        };
        const read = async () => {
          // An SVG's default `preserve-parent-color` keeps its parent's
          // colour: it paints the parent's forced colour (`028`'s icon check
          // reads its pixels), while its computed `color` reports the
          // author's value from before forcing. So it is read through its
          // parent, which is compared, and left out here.
          return page.evaluate(() =>
            [...document.body.querySelectorAll("*")]
              .filter((e) => (e as HTMLElement).offsetParent !== null)
              .filter(
                (e) =>
                  getComputedStyle(e).getPropertyValue(
                    "forced-color-adjust",
                  ) !== "preserve-parent-color",
              )
              .map((e) => {
                const s = getComputedStyle(e);
                return `${e.tagName.toLowerCase()}${e.getAttribute("data-slot") ? `[${e.getAttribute("data-slot")}]` : ""}: ${[
                  s.color,
                  s.backgroundColor,
                  s.borderTopColor,
                  s.borderRightColor,
                  s.borderBottomColor,
                  s.borderLeftColor,
                  s.outlineColor,
                  s.getPropertyValue("forced-color-adjust"),
                ].join(" | ")}`;
              }),
          );
        };
        // Each element's kind and its colours, as a set: a page whose
        // content moves (an editor's rows, a stream) draws a different count
        // of the same kinds, but no colour that forced colours alone do not.
        const alone = new Set(await snapshot("no-preference"));
        const more = new Set(await snapshot("more"));
        expect(alone.size).toBeGreaterThan(0);
        expect(
          [...more].filter((line) => !alone.has(line)).slice(0, 12),
          c.item,
        ).toEqual([]);
      },
    );
});

test.describe("028: forced colours, computed", () => {
  test.describe.configure({ timeout: 120_000 });
  onlyProjects(NOT_FIREFOX_DARK, FORCED_SKIPS["firefox-dark"]);
  onlyProjects(NOT_WEBKIT_DARK, FORCED_SKIPS["webkit-dark"]);

  for (const c of CASES.filter((c) => c.roles?.length))
    test(
      `${c.item} under forced colours: its rules compute`,
      details(c.item),
      async ({ page }, info) => {
        const faults: string[] = [];
        const engine = engineOf(info);
        let opened = "";
        for (const r of c.roles!) {
          if (r.engines && !r.engines.includes(engine as never)) continue;
          const key = JSON.stringify(r.before ?? []);
          if (r.before || opened !== key) {
            await openCase(page, c, (c.widths ?? [1280])[0]!);
            await steps(page, r.before ?? []);
            opened = r.before ? "" : key;
          }
          const f = await readRole(page, r);
          if (f) faults.push(f);
        }
        expect(faults, `${c.item}: ${faults.length} fault(s)`).toEqual([]);
      },
    );
});

/**
 * 028 test 6, its second check: with forced colours off, each changed
 * item's stages look the same with and without its `forced-colors:` tokens.
 */
test.describe("028: nothing changes outside the mode", () => {
  test.describe.configure({ timeout: 120_000 });
  onlyProjects(
    ["chromium-light", "chromium-dark"],
    "the same-tree screenshots of test 6 are Chromium's",
  );

  for (const c of CASES.filter((c) => CHANGED_ITEMS.includes(c.item)))
    test(
      `${c.item}: nothing changes outside the mode`,
      details(c.item),
      async ({ page, context }) => {
        const scratch = await decoder(context);
        await page.setViewportSize({ width: 1280, height: HEIGHT });
        await page.emulateMedia({
          forcedColors: "none",
          reducedMotion: "reduce",
        });
        await load(page, c.path);
        const stages = page.locator(scopeOf(c));
        const n = await stages.count();
        const faults: string[] = [];
        for (let i = 0; i < n; i++) {
          const stage = stages.nth(i);
          await stage.scrollIntoViewIfNeeded();
          await settle(page);
          const before = await stage.screenshot({
            animations: "disabled",
            caret: "hide",
          });
          const stripped = await stage.evaluate((root) => {
            let k = 0;
            for (const e of [root, ...root.querySelectorAll("*")])
              for (const cls of [...e.classList])
                if (
                  cls.includes("forced-colors:") ||
                  cls.includes("forced-color-adjust")
                ) {
                  e.classList.remove(cls);
                  k++;
                }
            return k;
          });
          await settle(page);
          const after = await stage.screenshot({
            animations: "disabled",
            caret: "hide",
          });
          const changed = await changedPixels(scratch, before, after, 0);
          if (changed !== 0)
            faults.push(
              `stage ${i}: ${changed} pixels changed with ${stripped} forced tokens stripped`,
            );
        }
        await scratch.close();
        expect(faults).toEqual([]);
      },
    );
});
