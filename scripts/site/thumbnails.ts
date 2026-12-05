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
import { chromium } from "@playwright/test";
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
 * page. No colour literal: the ground is the token.
 */
const CAPTURE_RULE = `[data-slot="frame-stage"] {
  background-color: var(--sunken) !important; /* 031a */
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

const browser = await chromium.launch();
const encoder = await (await browser.newContext()).newPage();
const started = Date.now();
/** The smallest text in each picture, in px as the tile shows it. */
const sizesPath = path.join(ROOT, THUMBNAILS, "text-sizes.json");
const sizes: Record<string, number | null> = existsSync(sizesPath)
  ? JSON.parse(readFileSync(sizesPath, "utf8"))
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
      await page.setViewportSize(
        stage.kind === "example"
          ? { width: 1000, height: 900 }
          : { width: 800, height: 500 },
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
                root.matches('[data-slot="frame-stage"]')
                  ? root
                  : document.body,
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
      const cw = Math.min(box.w, (480 - 2 * PAD) / s);
      const ch = Math.min(box.h, (300 - 2 * PAD) / s);
      const clip = {
        x: overlay ? box.l + box.w - cw : box.l,
        y:
          overlay && !(state as { open: { top?: boolean } }).open.top
            ? box.t + box.h - ch
            : box.t,
        width: Math.max(1, cw),
        height: Math.max(1, ch),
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
