/**
 * 028 decision 13: changed pixels between two screenshots of one clip, and
 * the share of a clip's commonest colour (`022b`'s "label is drawn" check).
 * Screenshots are decoded in a page, as `bar-glass.spec.ts` does, so no
 * package is added. The decoding page is a blank one of the same context,
 * so the page under test keeps its focus, hover and forced colours.
 */
import type { BrowserContext, Page } from "@playwright/test";

/**
 * A pixel changes when its three channels differ by more than this in sum.
 * Firefox's `ButtonFace` on white `Canvas` differs by 62 and does not count;
 * its `Highlight` on white differs by 306 and its `GrayText` by 438 (028
 * decision 13, the review's finding 4).
 */
export const CHANGED = 150;

export type Box = { x: number; y: number; width: number; height: number };

/** A blank page in the same context, for decoding, opened once per test. */
export async function decoder(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto("about:blank");
  return page;
}

/** The clip, grown by `pad` on each side and cut to the viewport, in whole pixels. */
export function grow(
  box: Box,
  pad: number,
  viewport: { width: number; height: number },
): Box {
  const x = Math.max(0, Math.floor(box.x - pad));
  const y = Math.max(0, Math.floor(box.y - pad));
  const right = Math.min(viewport.width, Math.ceil(box.x + box.width + pad));
  const bottom = Math.min(viewport.height, Math.ceil(box.y + box.height + pad));
  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  };
}

/** How many pixels differ by more than `limit` (default `CHANGED`) in channel sum between two PNGs of one clip. */
export async function changedPixels(
  scratch: Page,
  before: Buffer,
  after: Buffer,
  limit: number = CHANGED,
): Promise<number> {
  return scratch.evaluate(
    async ([a, b, limit]) => {
      const read = async (src: string) => {
        const img = new Image();
        img.src = `data:image/png;base64,${src}`;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const g = c.getContext("2d")!;
        g.drawImage(img, 0, 0);
        return g.getImageData(0, 0, c.width, c.height);
      };
      const [x, y] = await Promise.all([read(a as string), read(b as string)]);
      if (x.width !== y.width || x.height !== y.height) return -1;
      let n = 0;
      for (let i = 0; i < x.data.length; i += 4) {
        const d =
          Math.abs(x.data[i]! - y.data[i]!) +
          Math.abs(x.data[i + 1]! - y.data[i + 1]!) +
          Math.abs(x.data[i + 2]! - y.data[i + 2]!);
        if (d > (limit as number)) n++;
      }
      return n;
    },
    [before.toString("base64"), after.toString("base64"), limit] as const,
  );
}

/** The share of a PNG's pixels held by its commonest colour, from 0 to 1. */
export async function commonestShare(
  scratch: Page,
  png: Buffer,
): Promise<number> {
  return scratch.evaluate(async (src) => {
    const img = new Image();
    img.src = `data:image/png;base64,${src}`;
    await img.decode();
    const c = document.createElement("canvas");
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext("2d")!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const counts = new Map<string, number>();
    for (let i = 0; i < d.length; i += 4) {
      const k = `${d[i]},${d[i + 1]},${d[i + 2]}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    return Math.max(...counts.values()) / (d.length / 4);
  }, png.toString("base64"));
}
