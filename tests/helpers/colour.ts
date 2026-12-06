/**
 * Colour helpers the tests need beyond `scripts/contrast.ts` (013 decision
 * 18): OKLCH both ways, and full-severity colour-vision deficiency. ΔE, `mix`
 * and the WCAG ratio live in `scripts/contrast.ts` alone; import them from
 * there.
 */
import { deltaE, parseHex, toHex } from "../../scripts/contrast.ts";

type Rgb = [number, number, number];

const linear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const gamma = (v: number) =>
  Math.round(
    255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055),
  );

function linearRgb(hex: string): Rgb {
  const { r, g, b } = parseHex(hex);
  return [linear(r), linear(g), linear(b)];
}

function fromLinear([r, g, b]: Rgb): string {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return toHex({ r: gamma(clamp(r)), g: gamma(clamp(g)), b: gamma(clamp(b)) });
}

// 031 decision 5: OKLCH both ways moved to `scripts/contrast.ts`, the one
// home for the arithmetic, where the high-contrast derivation needs it.
export { fromOklch, oklch, type Oklch } from "../../scripts/contrast.ts";

/**
 * Full-severity colour-vision deficiency (Machado, Oliveira and Fernandes,
 * 2009), applied in linear RGB: the matrices the workbench showed.
 */
export const VISIONS = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
} as const;

export type Vision = keyof typeof VISIONS;

/** The colour as a reader with the deficiency sees it. */
export function simulate(hex: string, vision: Vision): string {
  const rgb = linearRgb(hex);
  const m = VISIONS[vision];
  return fromLinear(
    m.map((row) => row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]) as Rgb,
  );
}

/** ΔE of two colours as a reader with the deficiency sees them. */
export function deltaEUnder(a: string, b: string, vision: Vision): number {
  return deltaE(simulate(a, vision), simulate(b, vision));
}
