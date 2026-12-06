/**
 * Reads the theme's runtime variables from script, so a canvas, a count-up or
 * a meter takes its colour and its timing from the one source the stylesheet
 * uses.
 *
 * A name is a variable's name without its two dashes: `mark-1`,
 * `motion-reveal`, `ease-standard`. Only runtime variables read back: the
 * theme's colours and the values on `:root`. A Tailwind theme value such as
 * `text-xs` is inlined into utilities and reads empty.
 *
 * Call these in the browser. On the server there is no document, and
 * `readToken` returns an empty string.
 */

/**
 * The value of `--<name>` on `element`, or on the root. A colour comes back
 * resolved where it is read, as lower-case hex: `#rrggbb`, or `#rrggbbaa`
 * when it is translucent. A theme colour holds both schemes, and the browser
 * picks one where it paints, so the colour inside a part of the page in the
 * other scheme is that scheme's. Any other value comes back as its text,
 * trimmed.
 *
 * To resolve a colour, it appends a hidden span to `element`, reads the
 * span's computed colour, and removes it in the same call. A
 * `MutationObserver` on `element`'s children sees that span come and go;
 * nothing is laid out or painted between the two. A canvas repaints only
 * when told: read again when the scheme around it changes.
 *
 * Under forced colours it still returns the token's colour, not the
 * reader's palette: the probe opts out of the forced palette. Firefox then
 * resolves every part by its palette's scheme, so a part in the other
 * scheme reads the palette's arm, the light value under a light palette;
 * Chromium and WebKit keep each part's. A canvas is not forced by the browser, so
 * drawing one under forced colours is the app's to adapt; the
 * `forced-colors` media query, matched with `matchMedia`, tells it when.
 */
export function readToken(name: string, element?: Element): string {
  if (typeof document === "undefined") return "";
  const at = element ?? document.documentElement;
  const value = getComputedStyle(at)
    .getPropertyValue("--" + name)
    .trim();
  // A misspelled name reads empty; say so while developing.
  if (!value && import.meta.env?.DEV)
    console.warn(`readToken: --${name} is empty here; check the name.`);
  if (!value || typeof CSS === "undefined" || !CSS.supports("color", value))
    return value;
  const probe = document.createElement("span");
  probe.hidden = true;
  probe.style.cssText = `color: var(--${name}); forced-color-adjust: none`;
  at.appendChild(probe);
  const computed = getComputedStyle(probe).color;
  probe.remove();
  return hexOf(computed) ?? computed;
}

/**
 * A computed colour as lower-case hex, or undefined for a form this does not
 * read. The engines compute a theme colour in one of two forms: the sRGB
 * function, with channels 0 to 255 and an optional alpha, or the `color`
 * function in `srgb`, with channels 0 to 1. Each channel rounds to a byte,
 * and alpha to a byte of 255; a canvas round trip would lose precision.
 */
function hexOf(computed: string): string | undefined {
  const open = computed.indexOf("(");
  const close = computed.lastIndexOf(")");
  if (open < 0 || close < open) return undefined;
  const form = computed.slice(0, open).trim();
  let body = computed.slice(open + 1, close).trim();
  let scale = 1;
  if (form === "color") {
    if (!body.startsWith("srgb ")) return undefined;
    body = body.slice(4);
    scale = 255;
  } else if (form !== "rgb" && form !== "rgba") return undefined;
  const numbers = (body.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  if (numbers.length !== 3 && numbers.length !== 4) return undefined;
  if (numbers.some((n) => !Number.isFinite(n))) return undefined;
  const byte = (n: number) =>
    Math.min(255, Math.max(0, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  const [r, g, b] = numbers.slice(0, 3).map((n) => byte(n * scale));
  const alpha = numbers.length === 4 ? Math.round(numbers[3] * 255) : 255;
  return `#${r}${g}${b}${alpha < 255 ? byte(alpha) : ""}`;
}

/** A duration token in milliseconds: 600 for `600ms` or `.6s`, 0 when it does not read. */
export function readDuration(name: string, element?: Element): number {
  const match = /^(-?[\d.]+)(ms|s)$/.exec(readToken(name, element));
  if (!match) return 0;
  const value = parseFloat(match[1]) * (match[2] === "s" ? 1000 : 1);
  // `..ms` matches the pattern but is not a number.
  return Number.isFinite(value) ? value : 0;
}

/**
 * The curve of a `cubic-bezier(x1, y1, x2, y2)` token as a function from
 * time to progress, both 0 to 1. The time is found on the curve's x by
 * Newton's method, with bisection where the slope is too flat. A token that
 * is not a cubic-bezier reads as linear.
 */
export function readEase(
  name: string,
  element?: Element,
): (t: number) => number {
  const match = /^cubic-bezier\(([^)]*)\)$/.exec(readToken(name, element));
  const points = match?.[1].split(",").map((n) => parseFloat(n));
  if (!points || points.length !== 4 || points.some(Number.isNaN))
    return (t) => t;
  const [x1, y1, x2, y2] = points as [number, number, number, number];
  // One axis of the curve, from its two control values, at parameter s.
  const axis = (s: number, a: number, b: number) =>
    3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
  const slope = (s: number, a: number, b: number) =>
    3 * (1 - s) * (1 - s) * a + 6 * (1 - s) * s * (b - a) + 3 * s * s * (1 - b);
  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let s = t;
    for (let i = 0; i < 8; i++) {
      const error = axis(s, x1, x2) - t;
      if (Math.abs(error) < 1e-7) break;
      const d = slope(s, x1, x2);
      if (Math.abs(d) < 1e-6) break;
      s -= error / d;
    }
    if (!(s >= 0 && s <= 1) || Math.abs(axis(s, x1, x2) - t) > 1e-6) {
      let lo = 0;
      let hi = 1;
      s = t;
      for (let i = 0; i < 40; i++) {
        if (axis(s, x1, x2) < t) lo = s;
        else hi = s;
        s = (lo + hi) / 2;
      }
    }
    return axis(s, y1, y2);
  };
}

/**
 * What `tween` animates: a number from `from` to `to`, over a duration and an
 * easing named by their tokens.
 */
export type TweenOptions = {
  /** The value at the start. */
  from: number;
  /** The value at the end, which `onFrame` always receives last. */
  to: number;
  /** A duration token's name, such as `motion-fill`. */
  duration: string;
  /** An easing token's name, such as `ease-standard`. */
  ease: string;
  /** Where the tokens are read; the root when omitted. */
  element?: Element;
  /**
   * Called on each frame with the value, and once with `to` when motion is
   * reduced.
   */
  onFrame: (value: number) => void;
};

/**
 * Animates a number from `from` to `to` over a duration token and an easing
 * token, calling `onFrame` once per animation frame. When the duration reads
 * 0, as it does under reduced motion, it calls `onFrame` once with `to` at
 * once. Returns a function that cancels the animation.
 */
export function tween(options: TweenOptions): () => void {
  const { from, to, element, onFrame } = options;
  const duration = readDuration(options.duration, element);
  if (duration <= 0 || typeof requestAnimationFrame === "undefined") {
    onFrame(to);
    return () => {};
  }
  const curve = readEase(options.ease, element);
  let start: number | undefined;
  let frame = 0;
  // Set by the cancel function, so a cancel from inside onFrame stops the
  // frame that step would otherwise schedule after it.
  let cancelled = false;
  const step = (now: number) => {
    start ??= now;
    const progress = Math.min(1, (now - start) / duration);
    onFrame(progress === 1 ? to : from + (to - from) * curve(progress));
    if (progress < 1 && !cancelled) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
  return () => {
    cancelled = true;
    cancelAnimationFrame(frame);
  };
}
