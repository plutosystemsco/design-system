/**
 * 018 decision 13: a picture of every component, for the Components index.
 *
 *   bun scripts/site/thumbnails.ts            builds the site first
 *   bun scripts/site/thumbnails.ts --no-build uses build/ as it is
 *   bun scripts/site/thumbnails.ts --hash-only rewrites the manifest alone
 *
 * For each item it opens what the item's page shows first, its first
 * example's view or its block's or composition's first view, in light and
 * in dark, photographs the first 800 × 500 CSS px, scales the picture to
 * 480 × 300 and encodes it as WebP at quality 0.8 in Chromium. It writes
 * src/lib/site/thumbnails/<item>-light.webp and -dark.webp, and the
 * manifest of each item's source hash, which tests/unit/thumbnails.test.ts
 * checks.
 *
 * 031a decision 7: every picture sits on the index's stage, `sunken`. An
 * example's stage is repainted sunken while it is photographed (one rule,
 * on the stage only); the canvas is filled with the resolved `--sunken`;
 * a view, photographed as a page, is drawn as a window of its own ground
 * with the one radius; and the 9 px floor is measured at card B's shown
 * width, 275 px for 480.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { chromium, type Page } from "@playwright/test";
import prettier from "prettier";
import { firstStage, THUMB_STATE } from "../../src/lib/site/example-order.ts";
import { isListed } from "../../src/lib/site/items.ts";
import { readTokens } from "../tokens.ts";
import { MANIFEST, THUMBNAILS, thumbnailHash } from "./thumbnail-hash.ts";

/**
 * 031a decision 3: the width at which card B's tile shows a picture at 1440
 * and above, its stage: a 293 px tile less its 1 px border and 8 px mat on
 * each side. The 9 px floor is measured here; a change to the tile changes
 * this one number.
 */
const TILE_STAGE_WIDTH = 275;
/** The picture's own size. */
const W = 480;
const H = 300;

/**
 * 031a decision 7, rule 1: the example's stage painted sunken while it is
 * photographed. It never touches `html` or `body`, so a view keeps its own
 * page. No colour literal: the ground is the token. 031b decision 11: and
 * `surface-sunken`'s ground and lines with it, so a divider on the stage
 * stays visible on `sunken-line`, and a `bg-background` part matches it.
 */
const CAPTURE_RULE = `[data-slot="frame-stage"] {
  background-color: var(--sunken) !important; /* 031a */
  --background: var(--sunken); /* 031b */
  --border: var(--sunken-line);
  --groove-line: var(--sunken-line);
  --sidebar-border: var(--sunken-line);
}`;

const ROOT = path.resolve(import.meta.dir, "../..");
/** The one radius, in px, for a view's window (031a decision 7, rule 3). */
const tokens = readTokens(ROOT);
const BUILD = path.join(ROOT, "build");
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));

// `--hash-only`: the pictures stand, and only what the hash reads changed
// (as when an input joins it): write the manifest again, and nothing else.
if (process.argv.includes("--hash-only")) {
  const reg = JSON.parse(
    readFileSync(path.join(ROOT, "registry.json"), "utf8"),
  ) as { items: { name: string; meta?: { deprecated?: unknown } }[] };
  const m = Object.fromEntries(
    reg.items
      .filter(isListed)
      .map((i) => [i.name, thumbnailHash(ROOT, i.name)])
      .sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(path.join(ROOT, MANIFEST), JSON.stringify(m, null, 2) + "\n");
  console.log(`thumbnails: manifest rewritten for ${reg.items.length} items`);
  process.exit(0);
}

if (!process.argv.includes("--no-build")) {
  const b = Bun.spawnSync(["bun", "run", "build"], {
    cwd: ROOT,
    stdout: "inherit",
    stderr: "inherit",
  });
  if (b.exitCode !== 0) process.exit(b.exitCode ?? 1);
}

const server = Bun.serve({
  port: 0,
  fetch(req) {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (p.includes("..")) return new Response("", { status: 400 });
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(BUILD, p);
    return existsSync(f) && statSync(f).isFile()
      ? new Response(Bun.file(f))
      : new Response("not found", { status: 404 });
  },
});
const origin = `http://localhost:${server.port}`;

const registry = JSON.parse(
  readFileSync(path.join(ROOT, "registry.json"), "utf8"),
) as {
  items: { name: string }[];
};
const names = registry.items
  .filter(isListed)
  .map((i) => i.name)
  .filter((n) => !only.length || only.includes(n));
mkdirSync(path.join(ROOT, THUMBNAILS), { recursive: true });
const manifestPath = path.join(ROOT, MANIFEST);
const manifest: Record<string, string> = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, "utf8"))
  : {};

type Clip = { x: number; y: number; width: number; height: number };

/**
 * 031a's visual review, M2: no picture cuts a word, or a small control, at
 * its edge.
 *
 * 1. The crop's right and bottom edges step back past any word or small
 *    control (a button, a badge, a check, an icon) they would cut, to 4 px
 *    before its start, again while a new one is cut, but never by more
 *    than a quarter of the crop. A top edge an overlay's foot set steps
 *    down the same way.
 * 2. A word a long line still carries past the right or bottom edge is
 *    hidden for the photograph (a patch of the ground behind it, laid over
 *    the page), so the line ends at its last whole word, as ragged text
 *    does. A short text the edge leaves at one word goes whole (not in
 *    code); a small control or shape the edge still cuts goes whole, with
 *    its label, and so does a wide form control it leaves as a sliver.
 * 3. What is still cut is reported: a word, or a small control. A wide
 *    control (an input, a select, a bar) may run past the edge; its box
 *    reads as the field going on.
 *
 * Words are read through a Range over each text node, as their own
 * scrollers and clippers show them. Across a vertical edge a word counts
 * as cut by 0.5 px; across a horizontal one, by 30% of its line box, since
 * a line box holds leading above and below the ink. Coordinates are the
 * page's, as the screenshot's clip is.
 */
async function fitClip(
  page: Page,
  sel: string,
  clip: Clip,
  box: { l: number; t: number; w: number; h: number },
): Promise<{
  clip: Clip;
  cut: string[];
  hidden: string[];
  trimmed: [number, number];
  runOn: string[];
  codeWrong: string[];
}> {
  return page.evaluate(
    ([sel, clip, box]) => {
      const root =
        [...document.querySelectorAll(sel)].find((e) => {
          const rc = e.getBoundingClientRect();
          return (
            rc.width > 0 &&
            rc.bottom > 0 &&
            getComputedStyle(e).visibility !== "hidden"
          );
        }) ?? document.querySelector(sel)!;
      const shown = (e: Element) => {
        const cs = getComputedStyle(e);
        return (
          cs.visibility !== "hidden" &&
          cs.opacity !== "0" &&
          cs.clip === "auto" &&
          !e.closest(".sr-only")
        );
      };
      type Item = {
        label: string;
        word: boolean;
        range?: Range;
        control?: Element;
        l: number;
        t: number;
        r: number;
        b: number;
      };
      const items: Item[] = [];
      // An item is read as its own scrollers and clippers show it: a word a
      // code block's scroller already hides is not the crop's to cut.
      const add = (
        item: Omit<Item, "l" | "t" | "r" | "b">,
        rc: DOMRect,
        from: Element,
      ) => {
        let [l, t, r, b] = [rc.left, rc.top, rc.right, rc.bottom];
        for (
          let a: Element | null = from;
          a && a !== document.documentElement;
          a = a.parentElement
        ) {
          const cs = getComputedStyle(a);
          if (cs.overflowX === "visible" && cs.overflowY === "visible")
            continue;
          const ar = a.getBoundingClientRect();
          if (cs.overflowX !== "visible")
            [l, r] = [Math.max(l, ar.left), Math.min(r, ar.right)];
          if (cs.overflowY !== "visible")
            [t, b] = [Math.max(t, ar.top), Math.min(b, ar.bottom)];
        }
        if (r - l < 1 || b - t < 1) return;
        items.push({
          ...item,
          l: l + scrollX,
          t: t + scrollY,
          r: r + scrollX,
          b: b + scrollY,
        });
      };
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const parent = n.parentElement;
        if (!parent || !shown(parent)) continue;
        for (const m of (n.textContent ?? "").matchAll(/\S+/g)) {
          const range = document.createRange();
          range.setStart(n, m.index!);
          range.setEnd(n, m.index! + m[0].length);
          const rects = [...range.getClientRects()];
          if (rects.length === 1)
            add({ label: m[0], word: true, range }, rects[0]!, parent);
        }
      }
      for (const e of root.querySelectorAll(
        "button, input, select, textarea, [role='switch'], [role='checkbox'], [role='radio'], [data-slot='badge'], svg, img, canvas, progress, meter",
      ))
        if (shown(e) && !e.closest("svg *"))
          add(
            { label: `<${e.tagName.toLowerCase()}>`, word: false, control: e },
            e.getBoundingClientRect(),
            e,
          );
      // A small painted shape with nothing inside it, such as the mark's dot.
      for (const e of root.querySelectorAll("span, div, i")) {
        if (e.children.length || (e.textContent ?? "").trim() || !shown(e))
          continue;
        const rc = e.getBoundingClientRect();
        const bg = getComputedStyle(e).backgroundColor;
        if (
          rc.width <= 48 &&
          rc.height <= 48 &&
          !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)
        )
          add({ label: "<shape>", word: false, control: e }, rc, e);
      }

      let { x, y, width: w, height: h } = clip;
      const right = () => x + w;
      const bottom = () => y + h;
      const small = (i: Item) => i.word || i.r - i.l < clip.width / 4;
      const across = (i: Item) => i.t < bottom() && i.b > y;
      const along = (i: Item) => i.l < right() && i.r > x;
      const vslack = (i: Item) => (i.word ? 0.3 * (i.b - i.t) : 0.5);
      const cutRight = (i: Item) =>
        across(i) && i.l < right() - 0.5 && i.r > right() + 0.5;
      const cutLeft = (i: Item) => across(i) && i.l < x - 0.5 && i.r > x + 0.5;
      const cutBottom = (i: Item) =>
        along(i) && i.t < bottom() - vslack(i) && i.b > bottom() + vslack(i);
      const cutTop = (i: Item) =>
        along(i) && i.t < y - vslack(i) && i.b > y + vslack(i);
      for (let guard = 0; guard < 50; guard++) {
        const cut = items.filter((i) => small(i) && cutRight(i));
        if (!cut.length) break;
        const to = Math.min(...cut.map((i) => i.l)) - 4;
        if (to - x < clip.width * 0.75) break;
        w = to - x;
      }
      for (let guard = 0; guard < 50; guard++) {
        const cut = items.filter((i) => small(i) && cutBottom(i));
        if (!cut.length) break;
        const to = Math.min(...cut.map((i) => i.t)) - 4;
        if (to - y < clip.height * 0.75) break;
        h = to - y;
      }
      if (y > box.t + 0.5)
        for (let guard = 0; guard < 50; guard++) {
          const cut = items.filter((i) => small(i) && cutTop(i));
          if (!cut.length) break;
          const to = Math.max(...cut.map((i) => i.b)) + 4;
          if (bottom() - to < clip.height * 0.75) break;
          h -= to - y;
          y = to;
        }
      // A small control's label is never hidden: the control would show
      // empty. A wide one's (an accordion's trigger) is a line like any.
      const keptWhole = (e: Element | null) => {
        const c = e?.closest("button, [data-slot='badge']");
        return !!c && c.getBoundingClientRect().width < clip.width / 4;
      };
      // A long line's words past the edge, hidden for the photograph.
      const hidden: string[] = [];
      // Hidden for the photograph by a patch of the ground behind it, laid
      // over the page: a DOM edit would not hold where an editor redraws its
      // own lines.
      // The ground behind an element, its translucent layers (a glass's
      // tint) composited over the first opaque one, so a patch matches it.
      const groundOf = (e: Element | null) => {
        const rgba = (c: string) => {
          const m = /rgba?\(([^)]*)\)/.exec(c);
          const p = (m?.[1] ?? "0, 0, 0, 0").split(/[\s,/]+/).map(Number);
          return [p[0]!, p[1]!, p[2]!, p.length > 3 ? p[3]! : 1];
        };
        const layers: number[][] = [];
        for (let a = e; a; a = a.parentElement) {
          const c = rgba(getComputedStyle(a).backgroundColor);
          if (c[3]! > 0) layers.push(c);
          if (c[3]! >= 1) break;
        }
        let base = rgba(getComputedStyle(document.body).backgroundColor);
        if (base[3]! < 1) base = [255, 255, 255, 1];
        if (layers.at(-1)?.[3] === 1) base = layers.pop()!;
        for (const l of layers.reverse())
          base = [0, 1, 2].map((k) => l[k]! * l[3]! + base[k]! * (1 - l[3]!));
        return `rgb(${base.slice(0, 3).map(Math.round).join(", ")})`;
      };
      const hide = (i: Item) => {
        const patch = document.createElement("div");
        patch.dataset.thumbHidden = "";
        const from = i.range
          ? i.range.startContainer.parentElement
          : i.control!.parentElement;
        Object.assign(patch.style, {
          position: "absolute",
          left: `${i.l - 1}px`,
          top: `${i.t}px`,
          width: `${i.r - i.l + 2}px`,
          // An underlined word's line sits below its box: cover it too.
          height: `${(i.b - i.t) * (from && /underline/.test(getComputedStyle(from).textDecorationLine) ? 1.25 : 1)}px`,
          background: groundOf(from),
          zIndex: "2147483647",
          pointerEvents: "none",
        });
        document.body.append(patch);
        hidden.push(i.label);
        i.label = "";
      };
      const doomed = new Set<Item>();
      const withLabel = (i: Item) => {
        doomed.add(i);
        for (const j of items)
          if (j.range && i.control!.contains(j.range.startContainer))
            doomed.add(j);
      };
      const inside = (i: Item) =>
        i.l >= x - 0.5 &&
        i.r <= right() + 0.5 &&
        i.t >= y - vslack(i) &&
        i.b <= bottom() + vslack(i);
      for (const i of items) {
        if (!(cutRight(i) || cutBottom(i))) continue;
        if (i.word && i.range) {
          if (!keptWhole(i.range.startContainer.parentElement)) doomed.add(i);
        } else if (small(i)) withLabel(i);
        else if (
          i.control!.matches(
            "button, input, select, textarea, progress, meter, [role='switch'], [role='checkbox'], [role='radio']",
          )
        ) {
          // A wide control the edge leaves as a sliver goes too.
          const shownW =
            (Math.min(i.r, right()) - Math.max(i.l, x)) / (i.r - i.l);
          const shownH =
            (Math.min(i.b, bottom()) - Math.max(i.t, y)) / (i.b - i.t);
          if (shownW < 0.4 || shownH < 0.4) withLabel(i);
        }
      }
      // A short text (four words or fewer, in one element, not code) the
      // edge leaves at one word goes whole: "3" alone is not "3 of 12
      // files", and "No" alone is not "No messages".
      const groups = new Map<Element, Item[]>();
      for (const i of items) {
        const e = i.range?.startContainer.parentElement;
        if (e) groups.set(e, [...(groups.get(e) ?? []), i]);
      }
      for (const [e, all] of groups) {
        if (all.length > 4 || all.length < 2) continue;
        if (e.closest("code, pre, kbd, .cm-content") || keptWhole(e)) continue;
        const left = all.filter((j) => inside(j) && !doomed.has(j));
        if (left.length === 1 && left.length < all.length) doomed.add(left[0]!);
      }
      // The design lead's rule (031a's visual re-check, R2, refined at the
      // second re-check, S1 and S2). A line that loses words, under a patch
      // or past the crop's edge, ends its block: nothing below it in that
      // paragraph or heading stays visible, so no line reads on into the
      // next; no ellipsis. In code each line is its own block: a numbered
      // line that would be cut is hidden whole, with its number, and the
      // lines above and below it stay; an unnumbered line (a shell command)
      // loses only its tail, unless what is left would leave a bracket or a
      // quote open, when it goes whole.
      const text = new Map(items.map((i) => [i, i.label]));
      const elOf = (i: Item) => i.range!.startContainer.parentElement!;
      const blockOf = (e: Element): Element => {
        for (let a: Element | null = e; a && a !== root; a = a.parentElement)
          if (!/^(inline|contents)/.test(getComputedStyle(a).display)) return a;
        return root;
      };
      const codeOf = (e: Element) => e.closest("code, pre, kbd, .cm-content");
      const pastEdge = (i: Item) =>
        i.l >= right() - 0.5 && i.t < bottom() && i.b > y;
      const cutBefore = new Set(doomed);
      const lost = (i: Item) => cutBefore.has(i) || pastEdge(i);
      const words = items.filter((i) => i.word && i.range);
      type Box = { l: number; t: number; r: number; b: number };
      const patches: Box[] = [];
      const lay = (box: Box, ground: string) => {
        if (box.b - box.t < 1 || box.r - box.l < 1) return;
        const patch = document.createElement("div");
        patch.dataset.thumbHidden = "";
        Object.assign(patch.style, {
          position: "absolute",
          left: `${box.l}px`,
          top: `${box.t}px`,
          width: `${box.r - box.l}px`,
          height: `${box.b - box.t}px`,
          background: ground,
          zIndex: "2147483647",
          pointerEvents: "none",
        });
        document.body.append(patch);
        patches.push(box);
      };
      const pageBox = (e: Element): Box => {
        const rc = e.getBoundingClientRect();
        return {
          l: rc.left + scrollX,
          t: rc.top + scrollY,
          r: rc.right + scrollX,
          b: rc.bottom + scrollY,
        };
      };
      /** Words in reading order, grouped into lines by their tops. */
      const linesOf = (ws: Item[]) => {
        const sorted = [...ws].sort((a, b) => a.t - b.t || a.l - b.l);
        const lines: Item[][] = [];
        for (const w of sorted) {
          const line = lines.at(-1);
          if (line && w.t <= line[0]!.t + (line[0]!.b - line[0]!.t) / 2)
            line.push(w);
          else lines.push([w]);
        }
        return lines.map((l) => l.sort((a, b) => a.l - b.l));
      };
      const unbalanced = (s: string) =>
        (s.match(/\(/g) ?? []).length !== (s.match(/\)/g) ?? []).length ||
        (s.match(/"/g) ?? []).length % 2 === 1 ||
        (s.match(/'/g) ?? []).length % 2 === 1;

      // 1. Code: each line its own block.
      const codeLines: {
        words: Item[];
        numbered: boolean;
        drop: "none" | "tail" | "whole";
      }[] = [];
      const codeGroups = new Map<Element, Item[]>();
      for (const w of words) {
        const code = codeOf(elOf(w));
        if (code) codeGroups.set(code, [...(codeGroups.get(code) ?? []), w]);
      }
      for (const [code, ws] of codeGroups)
        for (const line of linesOf(ws)) {
          if (!line.some((w) => w.t < bottom() - vslack(w) && w.b > y))
            continue;
          const numbered = !!code.closest(".cm-editor, [data-numbered]");
          const k = line.findIndex(lost);
          let drop: "none" | "tail" | "whole" = "none";
          if (k >= 0)
            drop =
              numbered ||
              unbalanced(
                line
                  .slice(0, k)
                  .map((w) => text.get(w))
                  .join(" "),
              )
                ? "whole"
                : "tail";
          codeLines.push({ words: line, numbered, drop });
          if (drop === "none") continue;
          if (drop === "tail") {
            for (const w of line.slice(k)) doomed.add(w);
            continue;
          }
          for (const w of line) doomed.add(w);
          const top = Math.min(...line.map((w) => w.t));
          const bot = Math.max(...line.map((w) => w.b));
          if (numbered) {
            // A strip across the panel, the line's number included.
            const panel = code.closest(".cm-editor, [data-numbered]")!;
            const row =
              elOf(line[0]!).closest(
                ".cm-line, [data-slot='code-block-line']",
              ) ?? null;
            const rb = row ? pageBox(row) : { t: top, b: bot };
            const pb = pageBox(panel);
            lay({ l: pb.l, t: rb.t, r: pb.r, b: rb.b }, groundOf(code));
          } else {
            // The line's own painted box (a list item's card) goes with it.
            let boxEl: Element | null = null;
            for (
              let a: Element | null = code.parentElement;
              a && a !== root;
              a = a.parentElement
            ) {
              const cs = getComputedStyle(a);
              if (
                !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) ||
                parseFloat(cs.borderTopWidth) > 0
              ) {
                boxEl = a;
                break;
              }
            }
            if (boxEl) lay(pageBox(boxEl), groundOf(boxEl.parentElement));
          }
        }

      // 2. Prose: a line that loses words ends its block.
      const proseGroups = new Map<Element, Item[]>();
      for (const w of words) {
        if (codeOf(elOf(w))) continue;
        const b = blockOf(elOf(w));
        proseGroups.set(b, [...(proseGroups.get(b) ?? []), w]);
      }
      for (const [block, ws] of proseGroups) {
        const lines = linesOf(ws).filter((l) => l[0]!.t < bottom());
        const k = lines.findIndex((l) => l.some(lost));
        if (k < 0 || k === lines.length - 1) continue;
        for (const l of lines.slice(k + 1)) for (const w of l) doomed.add(w);
        const later = lines.slice(k + 1).flat();
        const bb = pageBox(block);
        lay(
          {
            l: bb.l,
            t: Math.min(...later.map((w) => w.t)),
            r: bb.r,
            b: Math.max(bb.b, ...later.map((w) => w.b)),
          },
          groundOf(block),
        );
      }

      // A word a larger patch already covers takes no patch of its own,
      // which would paint its own ground back over that patch.
      const inPatch = (i: Item) =>
        patches.some(
          (b) =>
            i.l >= b.l - 1 &&
            i.r <= b.r + 1 &&
            i.t >= b.t - 1 &&
            i.b <= b.b + 1,
        );
      for (const i of items)
        if (doomed.has(i)) {
          if (inPatch(i)) {
            hidden.push(i.label);
            i.label = "";
          } else hide(i);
        }

      // The checks: each line's full text against what is drawn.
      const covered = (i: Item) =>
        patches.some(
          (b) =>
            i.l >= b.l - 1 &&
            i.r <= b.r + 1 &&
            i.t >= b.t - 1 &&
            i.b <= b.b + 1,
        );
      const drawn = (i: Item) =>
        !doomed.has(i) &&
        !covered(i) &&
        i.l >= x - 0.5 &&
        i.r <= right() + 0.5 &&
        i.t < bottom() &&
        i.b > y;
      // runOn: in a paragraph or heading, a line that shows fewer words than
      // it holds, then a later line that shows any.
      const runOn: string[] = [];
      for (const [, ws] of proseGroups) {
        const lines = linesOf(ws).filter((l) => l[0]!.t < bottom());
        const k = lines.findIndex((l) => l.some((w) => !drawn(w)));
        if (k < 0) continue;
        const after = lines
          .slice(k + 1)
          .flat()
          .find(drawn);
        if (after)
          runOn.push(
            `${lines[k]!.map((w) => text.get(w)).join(" ")} … ${text.get(after)}`,
          );
      }
      // codeWrong: a code line drawn otherwise than its own rule says: a
      // line that lost no word must show whole; a numbered line that lost a
      // word must show none of it; an unnumbered one, its head or nothing.
      const codeWrong: string[] = [];
      for (const { words: line, numbered } of codeLines) {
        if (!line.some((w) => w.t < bottom() - vslack(w) && w.b > y)) continue;
        const shown = line.map(drawn);
        const k = line.findIndex(lost);
        const head = k < 0 ? line : line.slice(0, k);
        const label = line.map((w) => text.get(w)).join(" ");
        if (k < 0 && shown.some((s) => !s)) codeWrong.push(`hidden: ${label}`);
        else if (k >= 0 && numbered && shown.some(Boolean))
          codeWrong.push(`partly shown: ${label}`);
        else if (k >= 0 && !numbered) {
          const want = !unbalanced(head.map((w) => text.get(w)).join(" "));
          if (head.some((w) => drawn(w) !== want) || line.slice(k).some(drawn))
            codeWrong.push(
              `${want ? "head hidden" : "cut expression"}: ${label}`,
            );
        }
      }
      const cut: string[] = [];
      for (const i of items) {
        if (!i.label || !small(i)) continue;
        if (cutLeft(i)) cut.push(`left: ${i.label}`);
        if (cutRight(i)) cut.push(`right: ${i.label}`);
        if (cutTop(i)) cut.push(`top: ${i.label}`);
        if (cutBottom(i)) cut.push(`bottom: ${i.label}`);
      }
      return {
        trimmed: [
          +(1 - w / clip.width).toFixed(3),
          +(1 - h / clip.height).toFixed(3),
        ],
        clip: { x, y, width: w, height: h },
        cut: [...new Set(cut)],
        hidden,
        runOn,
        codeWrong,
      };
    },
    [sel, clip, box] as const,
  );
}

const browser = await chromium.launch();
const encoder = await (await browser.newContext()).newPage();
const started = Date.now();
/** The smallest text in each picture, in px as the tile shows it. */
const sizesPath = path.join(ROOT, THUMBNAILS, "text-sizes.json");
const sizes: Record<string, number | null> = existsSync(sizesPath)
  ? JSON.parse(readFileSync(sizesPath, "utf8"))
  : {};
/**
 * 031a's visual review, M1 and M2: how each picture was cropped. `scale` is
 * the scale the script drew at; `scaleAt300` the scale the old 300 px floor
 * would have drawn at, from the same measurements, so a picture re-fitted
 * at 275 px is one whose two differ. `leading` is true when an open
 * overlay's crop does not start at its left edge; `cut` lists every word or
 * small control the crop still cuts, by edge; `hidden`, the words hidden
 * at its edge (`fitClip`).
 */
type Crop = {
  scale: number;
  scaleAt300: number;
  overlay: boolean;
  leading: boolean;
  cut: string[];
  /** Words a long line carried past the edge, hidden for the photograph. */
  hidden: string[];
  /** How much of the crop's width and height stepping back took. */
  trimmed: [number, number];
  /** A paragraph or heading that shows a later line after one that lost words: none may. */
  runOn: string[];
  /** A code line drawn otherwise than its rule says: none may. */
  codeWrong: string[];
};
const cropsPath = path.join(ROOT, THUMBNAILS, "crops.json");
const crops: Record<string, Crop> = existsSync(cropsPath)
  ? JSON.parse(readFileSync(cropsPath, "utf8"))
  : {};
let bytes = 0;
try {
  for (const scheme of ["light", "dark"] as const) {
    const ctx = await browser.newContext({
      colorScheme: scheme,
      viewport: { width: 1000, height: 900 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    // 031a decision 7, rule 2: the canvas is always the stage's ground, the
    // resolved --sunken, read once per scheme from a probe on the index.
    await page.goto(`${origin}/components/`, { waitUntil: "networkidle" });
    const sunken = await page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.backgroundColor = "var(--sunken)";
      document.body.append(probe);
      const colour = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return colour;
    });
    if (!sunken || /rgba\(0, 0, 0, 0\)|transparent/.test(sunken))
      throw new Error(
        `thumbnails: --sunken did not resolve in the ${scheme} scheme (read ${JSON.stringify(sunken)})`,
      );
    for (const name of names) {
      const stage = firstStage(name);
      if (!stage) throw new Error(`${name}: no first stage`);
      const state = THUMB_STATE[name];
      // An example item: its page's first example stage, in the page at a
      // width where the stage is wider than 800 px. A block or a
      // composition: its first view, alone, at 800 × 500.
      const url =
        stage.kind === "example"
          ? `${origin}/components/${name}/`
          : `${origin}${stage.url}`;
      const viewPage = state && "page" in state ? state.page : undefined;
      const narrow =
        state && "open" in state ? state.open.width : viewPage?.width;
      await page.setViewportSize(
        stage.kind === "example"
          ? { width: narrow ?? 1000, height: 900 }
          : (viewPage ?? { width: 800, height: 500 }),
      );
      const res = await page.goto(url, { waitUntil: "networkidle" });
      if (!res || res.status() !== 200)
        throw new Error(`${name}: ${url} answered ${res?.status()}`);
      if (stage.kind === "view")
        await page
          .locator("main[data-view-ready], body[data-view-ready]")
          .first()
          .waitFor({ timeout: 15_000 })
          .catch(() => {});
      await page.evaluate(() => document.fonts.ready);
      if (stage.kind === "example")
        await page.addStyleTag({ content: CAPTURE_RULE });
      const stageSel =
        stage.kind === "example"
          ? `[data-slot="frame"][data-example="${stage.id}"] [data-slot="frame-stage"]`
          : "body";
      const el = page.locator(stageSel).first();
      await el.scrollIntoViewIfNeeded();
      let capture = stageSel;
      if (state && "face" in state)
        // A font: a large "Aa" and a short line in its own face.
        await el.evaluate((e, face) => {
          // One box for every face: the cap height trimmed to the top, the
          // baseline to the bottom, so "Aa" and the line sit alike in each.
          e.innerHTML = `<div data-thumb-box style="box-sizing: content-box; width: 360px; height: 200px; padding: 0; font-family: var(${face}); color: var(--foreground); display: grid; align-content: start; gap: 28px"><div style="font-size: 112px; line-height: 1; text-box: trim-both cap alphabetic">Aa</div><div style="font-size: 22px; line-height: 1; text-box: trim-both cap alphabetic">Work runs on data.</div></div>`;
        }, state.face);
      if (state && "crop" in state) capture = `${stageSel} ${state.crop}`;
      if (state && "open" in state) {
        const t = el.locator(state.open.trigger).first();
        if (state.open.hover) await t.hover();
        else await t.click();
        await page.locator(state.open.capture).first().waitFor();
        capture = state.open.capture;
      }
      await page.waitForTimeout(400);
      // The content's box: every painted descendant, clipped to the stage
      // (or the open overlay), and its smallest text.
      const box = await page.evaluate((sel) => {
        // The first match that is on screen: a tooltip leaves a hidden copy.
        const root =
          [...document.querySelectorAll(sel)].find((e) => {
            const rc = e.getBoundingClientRect();
            return (
              rc.width > 0 &&
              rc.bottom > 0 &&
              getComputedStyle(e).visibility !== "hidden"
            );
          }) ?? document.querySelector(sel)!;
        const limit = root.getBoundingClientRect();
        let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity];
        let minFont = Infinity;
        const painted = (e: Element) => {
          const cs = getComputedStyle(e);
          if (cs.visibility === "hidden" || cs.opacity === "0") return false;
          if (cs.clip !== "auto" || e.closest(".sr-only")) return false;
          const text = [...e.childNodes].some(
            (n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim(),
          );
          if (text) minFont = Math.min(minFont, parseFloat(cs.fontSize));
          return (
            text ||
            /^(IMG|SVG|CANVAS|INPUT|TEXTAREA|SELECT|HR|METER|PROGRESS|svg)$/.test(
              e.tagName,
            ) ||
            !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor) ||
            parseFloat(cs.borderTopWidth) > 0 ||
            parseFloat(cs.borderLeftWidth) > 0
          );
        };
        const all =
          sel === "body"
            ? [...root.querySelectorAll("*")]
            : [root, ...root.querySelectorAll("*")];
        for (const e of all) {
          if (
            e === root &&
            sel !== "body" &&
            !root.matches(
              '[role="dialog"], [role="alertdialog"], [role="menu"], [role="tooltip"], [data-slot="popover-content"]',
            )
          )
            continue;
          const rc = e.getBoundingClientRect();
          // Past what a reader sees: hidden copies, and one-pixel live regions.
          if (rc.width <= 1 || rc.height <= 1 || !painted(e)) continue;
          const cs = getComputedStyle(e);
          if (
            cs.clip !== "auto" ||
            cs.clipPath !== "none" ||
            e.closest(".sr-only")
          )
            continue;
          l = Math.min(l, Math.max(rc.left, limit.left));
          t = Math.min(t, Math.max(rc.top, limit.top));
          r = Math.max(r, Math.min(rc.right, limit.right));
          b = Math.max(b, Math.min(rc.bottom, limit.bottom));
        }
        // A specimen the script set: its own box.
        const fixed = document.querySelector("[data-thumb-box]");
        if (fixed) {
          const rc = fixed.getBoundingClientRect();
          [l, t, r, b] = [rc.left, rc.top, rc.right, rc.bottom];
        }
        if (!isFinite(l))
          [l, t, r, b] = [
            limit.left,
            limit.top,
            limit.left + 400,
            limit.top + 250,
          ];
        const ground =
          sel === "body"
            ? getComputedStyle(document.body).backgroundColor
            : getComputedStyle(
                // An element cropped within a stage sits on the stage.
                root.closest('[data-slot="frame-stage"]') ?? document.body,
              ).backgroundColor;
        return {
          l: l + scrollX,
          t: t + scrollY,
          w: r - l,
          h: b - t,
          minFont: isFinite(minFont) ? minFont : null,
          ground,
        };
      }, capture);
      // Fill the tile with even padding, at most 2×; and never set text
      // below 9 px as the tile shows it (031a decision 7, rule 4: card B's
      // stage, 275 px wide for 480, at 1440).
      // An open overlay shows its actions: fit it whole where the 9 px floor
      // allows, with a narrower margin; where it cannot, keep its foot (the
      // actions) and lose the top of its description.
      const overlay = !!state && "open" in state;
      const PAD = overlay ? 12 : 24;
      const SHOWN = TILE_STAGE_WIDTH / W;
      let s = Math.min(2, (480 - 2 * PAD) / box.w, (300 - 2 * PAD) / box.h);
      if (box.minFont) s = Math.max(s, Math.min(2, 9 / (box.minFont * SHOWN)));
      const scaleAt = (shown: number) =>
        box.minFont
          ? Math.max(
              Math.min(2, (480 - 2 * PAD) / box.w, (300 - 2 * PAD) / box.h),
              Math.min(2, 9 / (box.minFont * shown)),
            )
          : Math.min(2, (480 - 2 * PAD) / box.w, (300 - 2 * PAD) / box.h);
      // 031a's visual review, M1: a crop starts at the content's left edge,
      // an overlay's too, so a cut falls at the end of a line, never at its
      // start. An overlay keeps its foot, as before, unless it opens from the
      // top. M2: the right and bottom edges then step back past any word or
      // control they would cut (`fitClip`).
      const fitted = await fitClip(
        page,
        capture,
        {
          x: box.l,
          y:
            overlay && !(state as { open: { top?: boolean } }).open.top
              ? box.t + box.h - Math.min(box.h, (300 - 2 * PAD) / s)
              : box.t,
          width: Math.max(1, Math.min(box.w, (480 - 2 * PAD) / s)),
          height: Math.max(1, Math.min(box.h, (300 - 2 * PAD) / s)),
        },
        box,
      );
      const clip = fitted.clip;
      const cw = clip.width;
      const ch = clip.height;
      crops[`${name}-${scheme}`] = {
        scale: +s.toFixed(4),
        scaleAt300: +scaleAt(300 / W).toFixed(4),
        overlay,
        leading: overlay && clip.x > box.l + 0.5,
        cut: fitted.cut,
        hidden: fitted.hidden,
        trimmed: fitted.trimmed,
        runOn: fitted.runOn,
        codeWrong: fitted.codeWrong,
      };
      sizes[`${name}-${scheme}`] = box.minFont
        ? +(box.minFont * s * SHOWN).toFixed(2)
        : null;
      let png: string;
      try {
        png = (await page.screenshot({ clip, fullPage: true })).toString(
          "base64",
        );
      } catch (e) {
        throw new Error(
          `${name} ${scheme}: clip ${JSON.stringify(clip)} of ${JSON.stringify(box)}: ${(e as Error).message}`,
        );
      }
      // 031a decision 7, rules 2 and 3: two colours. The trim colour is the
      // capture root's own ground (an example's stage, now sunken; a view's
      // or an open overlay's page); the canvas is always sunken. A view is
      // drawn as a window of its own page: its ground behind the content,
      // 16 px past it, at least 8 px inside the picture, with the one radius
      // as the tile shows it.
      const view = stage.kind === "view";
      const radius = (tokens.radius.case * W) / TILE_STAGE_WIDTH;
      const webp = await encoder.evaluate(
        async ([b64, trim, fill, w, h, win, r]) => {
          const img = new Image();
          img.src = `data:image/png;base64,${b64}`;
          await img.decode();
          const c = document.createElement("canvas");
          c.width = 480;
          c.height = 300;
          const g = c.getContext("2d")!;
          g.imageSmoothingQuality = "high";
          g.fillStyle = fill;
          g.fillRect(0, 0, 480, 300);
          const dw = Number(w);
          const dh = Number(h);
          // Centre what is painted, not the crop: trim the ground's colour
          // from the edges of the scaled picture, then centre the rest.
          const t = document.createElement("canvas");
          t.width = Math.max(1, Math.round(dw));
          t.height = Math.max(1, Math.round(dh));
          const tg = t.getContext("2d")!;
          tg.fillStyle = trim;
          tg.fillRect(0, 0, t.width, t.height);
          tg.drawImage(img, 0, 0, t.width, t.height);
          const px = tg.getImageData(0, 0, t.width, t.height).data;
          const probe = document.createElement("canvas").getContext("2d")!;
          probe.fillStyle = trim;
          probe.fillRect(0, 0, 1, 1);
          const gr = probe.getImageData(0, 0, 1, 1).data;
          let [x0, y0, x1, y1] = [t.width, t.height, -1, -1];
          for (let y = 0; y < t.height; y++)
            for (let x = 0; x < t.width; x++) {
              const k = (y * t.width + x) * 4;
              if (
                Math.abs(px[k] - gr[0]) +
                  Math.abs(px[k + 1] - gr[1]) +
                  Math.abs(px[k + 2] - gr[2]) >
                24
              ) {
                if (x < x0) x0 = x;
                if (y < y0) y0 = y;
                if (x > x1) x1 = x;
                if (y > y1) y1 = y;
              }
            }
          if (x1 < 0) [x0, y0, x1, y1] = [0, 0, t.width - 1, t.height - 1];
          const cw2 = x1 - x0 + 1;
          const ch2 = y1 - y0 + 1;
          const [dx, dy] = [(480 - cw2) / 2, (300 - ch2) / 2];
          if (win === "1") {
            const left = Math.max(8, dx - 16);
            const top = Math.max(8, dy - 16);
            const right = Math.min(480 - 8, dx + cw2 + 16);
            const bottom = Math.min(300 - 8, dy + ch2 + 16);
            g.fillStyle = trim;
            g.beginPath();
            g.roundRect(left, top, right - left, bottom - top, Number(r));
            g.fill();
          }
          g.drawImage(t, x0, y0, cw2, ch2, dx, dy, cw2, ch2);
          const blob: Blob = await new Promise((r) =>
            c.toBlob((b) => r(b!), "image/webp", 0.8),
          );
          const buf = new Uint8Array(await blob.arrayBuffer());
          let str = "";
          for (const x of buf) str += String.fromCharCode(x);
          return btoa(str);
        },
        [
          png,
          box.ground,
          sunken,
          String(cw * s),
          String(ch * s),
          view ? "1" : "",
          String(radius),
        ] as const,
      );
      const out = Buffer.from(webp, "base64");
      bytes += out.length;
      writeFileSync(path.join(ROOT, THUMBNAILS, `${name}-${scheme}.webp`), out);
    }
    await ctx.close();
  }
  for (const name of names) manifest[name] = thumbnailHash(ROOT, name);
  writeFileSync(
    cropsPath,
    // In the repository's own JSON form, so the lint reads it as written.
    await prettier.format(
      JSON.stringify(
        Object.fromEntries(
          Object.entries(crops).sort(([a], [b]) => a.localeCompare(b)),
        ),
      ),
      { parser: "json" },
    ),
  );
  writeFileSync(
    sizesPath,
    JSON.stringify(
      Object.fromEntries(
        Object.entries(sizes).sort(([a], [b]) => a.localeCompare(b)),
      ),
      null,
      2,
    ) + "\n",
  );
  writeFileSync(
    manifestPath,
    JSON.stringify(
      Object.fromEntries(
        Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
      ),
      null,
      2,
    ) + "\n",
  );
  console.log(
    `thumbnails: ${names.length * 2} images, ${(bytes / 1024).toFixed(0)} kB, in ${((Date.now() - started) / 1000).toFixed(0)} s`,
  );
} finally {
  await browser.close();
  server.stop(true);
}
