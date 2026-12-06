/**
 * 031b decision 17: the runtime reader of the owner's rule, "transparency
 * always signifies depth", generalising `019a`'s bar test. `translucent()`
 * returns every translucent thing (decision 4) under a scope, or in the
 * whole document, each with its element, property, value and nearest layer
 * root; `allowed()` applies decision 3's table; `settled()` waits for every
 * finite animation and CSS transition (decision 5).
 *
 * Translucent: a background, border, outline, text, `fill` or `stroke`
 * colour with alpha strictly between 0 and 1 (a border or an outline only
 * where it is drawn); such a colour inside `background-image` or a mask's
 * stops; a shadow (decision 6: a part whose colour has alpha above 0, and
 * alpha below 1 or a blur above 0; a solid unblurred part is an edge); a
 * `backdrop-filter`; `opacity`, `fill-opacity`, `stroke-opacity` or
 * `stop-opacity` strictly between 0 and 1; a `filter` holding `opacity()`
 * or `drop-shadow()`; a blend mode; and a translucent decoration, caret,
 * column rule or accent colour, also on `::selection` and `::marker`.
 * Opacity 0 hides: an element hidden by it, and what it holds, is skipped.
 */
import type { Frame, Page } from "@playwright/test";

export type Layer = "glass" | "scrim" | "surface";

export type Finding = {
  /** `tag[data-slot or class]`, as 019a's bar test names an element. */
  element: string;
  /** The pseudo-element read, or "". */
  pseudo: string;
  property: string;
  value: string;
  /** The nearest `[data-layer]` or `.glass` at or above the element. */
  layer: { kind: Layer; element: string; self: boolean } | null;
  /** The surface's own `box-shadow` equals a `shadow-elevation` probe's. */
  elevation?: boolean;
  /** The path of the element under the document, for a report. */
  path: string;
};

/** Reads every translucent thing under `scope` (its descendants), or in the whole document. */
export function translucent(
  target: Page | Frame,
  scope?: string,
): Promise<Finding[]> {
  return target.evaluate(readDocument, scope ?? null);
}

/** Decision 3's table: what a layer's root may paint. */
export function allowed(f: Finding): boolean {
  if (!f.layer?.self) return false;
  switch (f.layer.kind) {
    // The glass's tint, edge, rim, shadow, blur and light, on the root and
    // its `::before` and `::after`; not container opacity, an `opacity()`
    // filter or a blend mode on the root (the change review's finding 7).
    case "glass":
      return !(
        f.pseudo === "" &&
        (/opacity$/.test(f.property) ||
          f.property === "mix-blend-mode" ||
          (f.property === "filter" && /opacity\(/.test(f.value)))
      );
    // The scrim's fill, in the scrim role.
    case "scrim":
      return f.pseudo === "" && f.property === "background-color";
    // A surface casts a shadow through `shadow-elevation` only.
    case "surface":
      return (
        f.pseudo === "" && f.property === "box-shadow" && f.elevation === true
      );
  }
}

/** The findings outside the allowances, as lines for a failure's message. */
export async function outside(
  target: Page | Frame,
  scope?: string,
): Promise<string[]> {
  return (await translucent(target, scope))
    .filter((f) => !allowed(f))
    .map(line);
}

export const line = (f: Finding) =>
  `${f.element}${f.pseudo} ${f.property} ${f.value}${f.layer ? ` (in ${f.layer.kind} ${f.layer.element})` : ""} @ ${f.path}`;

/**
 * Decision 5: waits for every finite animation and CSS transition in the
 * document, those that start while it waits included; an infinite one is
 * read as it is found.
 */
export async function settled(target: Page | Frame): Promise<void> {
  await target.evaluate(async () => {
    for (let round = 0; round < 20; round++) {
      // A running animation only: a paused one never finishes.
      const finite = document.getAnimations().filter((a) => {
        const timing = a.effect?.getComputedTiming();
        return (
          a.playState === "running" &&
          (timing ? timing.iterations !== Infinity : true)
        );
      });
      if (finite.length === 0) return;
      await Promise.race([
        Promise.all(finite.map((a) => a.finished.catch(() => undefined))),
        new Promise((r) => setTimeout(r, 5000)),
      ]);
    }
  });
}

/** In the page: the reader. Self-contained, as `evaluate` needs. */
function readDocument(scopeSelector: string | null): Finding[] {
  const alphaOf = (c: string): number => {
    const t = c.trim();
    if (t === "transparent") return 0;
    if (!/\(/.test(t)) return 1;
    const inner = /\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/.exec(t)?.[1];
    if (!inner) return 1;
    const slash = inner.split("/");
    if (slash.length >= 2) {
      const a = slash.at(-1)!.trim();
      const n = parseFloat(a);
      return a.endsWith("%") ? n / 100 : n;
    }
    const parts = inner.split(",").map((p) => p.trim());
    return /^rgba?\(/.test(t) && parts.length === 4 ? parseFloat(parts[3]!) : 1;
  };
  const part = (a: number) => a > 0 && a < 1;
  /** Every colour written in a computed value, each with its alpha. */
  const colours = (value: string): string[] =>
    value.match(
      /(?:rgba?|color|oklab|oklch|lab|lch|hsla?|hwb)\((?:[^()]|\([^()]*\))*\)|transparent/g,
    ) ?? [];
  const translucentColours = (value: string) =>
    colours(value).filter((c) => part(alphaOf(c)));
  /** A shadow list's parts that cast a shadow (decision 6). */
  const shadows = (value: string): string[] => {
    if (!value || value === "none") return [];
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < value.length; i++) {
      if (value[i] === "(") depth++;
      else if (value[i] === ")") depth--;
      else if (value[i] === "," && depth === 0) {
        parts.push(value.slice(start, i));
        start = i + 1;
      }
    }
    parts.push(value.slice(start));
    return parts
      .map((p) => p.trim())
      .filter((p) => {
        const colour = colours(p)[0] ?? "rgb(0, 0, 0)";
        const a = alphaOf(colour);
        if (!(a > 0)) return false;
        const lengths = p
          .replace(colour, "")
          .replace(/\binset\b/, "")
          .trim()
          .split(/\s+/)
          .map((n) => parseFloat(n));
        const blur = lengths[2] ?? 0;
        return a < 1 || blur > 0;
      });
  };
  const name = (el: Element) =>
    `${el.tagName.toLowerCase()}[${el.getAttribute("data-slot") ?? (el.getAttribute("class") ?? "").slice(0, 40)}]`;
  const pathOf = (el: Element) => {
    const out: string[] = [];
    for (let e: Element | null = el; e && out.length < 4; e = e.parentElement)
      out.unshift(name(e));
    return out.join(" > ");
  };
  const layerOf = (el: Element): Finding["layer"] => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const kind = e.getAttribute("data-layer");
      if (kind === "scrim" || kind === "surface")
        return { kind, element: name(e), self: e === el };
      if (e.classList.contains("glass"))
        return { kind: "glass", element: name(e), self: e === el };
    }
    return null;
  };
  // A `shadow-elevation` probe's box-shadow, read beside a surface root.
  const elevationOf = (el: Element): string => {
    const probe = document.createElement("div");
    probe.className = "shadow-elevation";
    probe.style.setProperty("position", "absolute");
    probe.style.setProperty("visibility", "hidden");
    (el.parentElement ?? document.body).append(probe);
    const value = getComputedStyle(probe).boxShadow;
    probe.remove();
    return value;
  };
  const hidden = (el: Element) => {
    const v = (
      el as Element & {
        checkVisibility?: (o: object) => boolean;
      }
    ).checkVisibility;
    if (v)
      return !v.call(el, {
        opacityProperty: true,
        visibilityProperty: true,
        contentVisibilityAuto: false,
      });
    const s = getComputedStyle(el);
    return s.display === "none" || s.visibility === "hidden";
  };

  const out: Finding[] = [];
  const scope = scopeSelector ? document.querySelector(scopeSelector) : null;
  const elements = scope
    ? [...scope.querySelectorAll("*")]
    : [...document.querySelectorAll("*")];
  for (const el of elements) {
    if (hidden(el)) continue;
    const layer = layerOf(el);
    const push = (pseudo: string, property: string, value: string) => {
      const f: Finding = {
        element: name(el),
        pseudo,
        property,
        value,
        layer,
        path: pathOf(el),
      };
      if (
        layer?.self &&
        layer.kind === "surface" &&
        property === "box-shadow" &&
        pseudo === ""
      )
        f.elevation = value === elevationOf(el);
      out.push(f);
    };
    const svg = el instanceof SVGElement;
    for (const pseudo of ["", "::before", "::after"]) {
      const s = getComputedStyle(el, pseudo || null);
      if (pseudo && (s.content === "none" || s.content === "normal")) continue;
      if (pseudo && s.display === "none") continue;
      const read = (property: string, value: string, drawn = true) => {
        if (drawn && part(alphaOf(value))) push(pseudo, property, value);
      };
      read("background-color", s.backgroundColor);
      for (const c of translucentColours(s.backgroundImage))
        push(pseudo, "background-image", c);
      for (const side of ["top", "right", "bottom", "left"])
        read(
          `border-${side}-color`,
          s.getPropertyValue(`border-${side}-color`),
          parseFloat(s.getPropertyValue(`border-${side}-width`)) > 0 &&
            s.getPropertyValue(`border-${side}-style`) !== "none",
        );
      read(
        "outline-color",
        s.outlineColor,
        parseFloat(s.outlineWidth) > 0 && s.outlineStyle !== "none",
      );
      read("color", s.color);
      if (svg || pseudo) {
        if (s.fill && s.fill !== "none") read("fill", s.fill);
        if (s.stroke && s.stroke !== "none") read("stroke", s.stroke);
      }
      for (const p of shadows(s.boxShadow)) push(pseudo, "box-shadow", p);
      for (const p of shadows(s.textShadow)) push(pseudo, "text-shadow", p);
      const backdrop =
        s.backdropFilter ||
        s.getPropertyValue("-webkit-backdrop-filter") ||
        "none";
      if (backdrop !== "none") push(pseudo, "backdrop-filter", backdrop);
      for (const property of [
        "opacity",
        "fill-opacity",
        "stroke-opacity",
        "stop-opacity",
      ]) {
        const n = parseFloat(s.getPropertyValue(property));
        if (part(n)) push(pseudo, property, String(n));
      }
      if (/opacity\(|drop-shadow\(/.test(s.filter))
        push(pseudo, "filter", s.filter);
      if (s.mixBlendMode && s.mixBlendMode !== "normal")
        push(pseudo, "mix-blend-mode", s.mixBlendMode);
      const mask =
        s.maskImage || s.getPropertyValue("-webkit-mask-image") || "none";
      if (mask !== "none") {
        const stops = colours(mask).map(alphaOf);
        if (
          stops.some(part) ||
          (stops.some((a) => a === 0) && stops.some((a) => a > 0))
        )
          push(pseudo, "mask-image", mask);
      }
      read(
        "text-decoration-color",
        s.textDecorationColor,
        s.textDecorationLine !== "none",
      );
      read("caret-color", s.caretColor);
      read(
        "column-rule-color",
        s.columnRuleColor,
        parseFloat(s.columnRuleWidth) > 0 && s.columnRuleStyle !== "none",
      );
      read("accent-color", s.accentColor === "auto" ? "" : s.accentColor);
    }
    // ::marker on a list item, ::selection on any element with an author
    // rule (the engine's own selection is the user agent's).
    if (getComputedStyle(el).display === "list-item") {
      const m = getComputedStyle(el, "::marker");
      if (part(alphaOf(m.color))) push("::marker", "color", m.color);
    }
    const sel = getComputedStyle(el, "::selection");
    if (part(alphaOf(sel.backgroundColor)))
      push("::selection", "background-color", sel.backgroundColor);
    if (part(alphaOf(sel.color))) push("::selection", "color", sel.color);
  }
  return out;
}
