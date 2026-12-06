/**
 * 024c, 024j: a page whose lines re-wrap when a face arrives fetches that
 * face first.
 *
 * Text shows in the fallback until its face arrives (`font-display: swap`).
 * Where a line fits in one face and not the other, it re-wraps when the
 * face arrives, and everything under it moves.
 *
 * `018` preloaded Geist from the component page's `<svelte:head>`.
 * SvelteKit puts that after its own module preloads, 70 on a component
 * page, so under the perf profile the font waited for a connection behind
 * them and came at about 2.9 s, long after the first paint. SvelteKit's own
 * font preload is written before the module preloads, so the face arrives
 * before the first paint and nothing re-wraps. `024c` did that for Geist on
 * component pages.
 *
 * `024j`: on Linux the fallbacks are DejaVu Sans and DejaVu Sans Mono, wider
 * than macOS's, so lines that fit there wrap here. The perf job runs on
 * Linux. There Geist re-wrapped `/start/` and `/changelog/`, which did not
 * preload it, and JetBrains Mono re-wrapped `native-select`'s facts line
 * (its `<code>`) and a `/changelog/` list: CLS 0.048, 0.089 and 0.078 to
 * 0.1. Those pages preload the face that moved them (`FACES_BY_ROUTE`).
 * Every page sets text in all three faces, so a preload adds no byte, but it
 * shares the line with the stylesheet, so it costs first-paint time. Hence
 * only where a face moved a page. Other pages shift on Linux too (024j
 * landing notes); a fallback face matched to each face's metrics holds all
 * of them still at no cost, and is `024g`'s. A page added to this table was
 * measured in the Linux replica (024j landing notes); a page that wraps
 * there and is not listed shifts on Linux until `024g`, and `024k`'s sweep
 * finds it. The heading face (IBM Plex
 * Sans) is not here: its swap moves a title by a few pixels, and its preload
 * on the landings is `024h`'s.
 *
 * The 2.9 s is the perf harness's: `Bun.serve` speaks HTTP/1.1, six
 * connections a host, and the font queued for one. The host serves HTTP/2
 * and HTTP/3, which do not queue so, so a real reader's swap was likely
 * earlier and smaller. SvelteKit's order is right on every protocol.
 */
import type { ResolveOptions } from "@sveltejs/kit/hooks";

/** Geist's latin file, as SvelteKit names a font: its source path from the root. */
export const TEXT_FACE =
  "node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2";

/** JetBrains Mono's latin file, named the same way. */
export const CODE_FACE =
  "node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2";

/**
 * The faces a route preloads: only the ones whose late swap moved it, since
 * each preload shares the line with the stylesheet and delays the first
 * paint (about 120 ms for Geist and 130 to 200 ms for JetBrains Mono under
 * the profile, 024j landing notes). The first row that matches wins. A
 * route not listed preloads none.
 */
export const FACES_BY_ROUTE: { route: RegExp; faces: readonly string[] }[] = [
  // 024j: JetBrains Mono re-wrapped the facts line's `<code>` on the two
  // component pages whose facts line sits within 2 px of a row in DejaVu
  // Sans Mono (024j's Linux sweep).
  {
    route: /^\/\(site\)\/components\/(native-select|dropdown-menu)$/,
    faces: [TEXT_FACE, CODE_FACE],
  },
  // 024c: Geist re-wrapped `label`'s frame header and `native-select`'s
  // facts line. One route a component page, `/(site)/components/<name>`.
  { route: /^\/\(site\)\/components\/[^/]+$/, faces: [TEXT_FACE] },
  // 024j: Geist re-wrapped the start page's intro.
  { route: /^\/\(site\)\/start$/, faces: [TEXT_FACE] },
  // 024j: Geist re-wrapped the changelog's paragraphs, then JetBrains Mono
  // its list of interface changes.
  { route: /^\/\(site\)\/changelog$/, faces: [TEXT_FACE, CODE_FACE] },
];

/** The faces a route preloads: the first matching row's. */
export function facesFor(routeId: string | null): readonly string[] {
  if (routeId === null) return [];
  return FACES_BY_ROUTE.find((r) => r.route.test(routeId))?.faces ?? [];
}

/** What SvelteKit passes `preload`: taken from its type, so a change shows in `check`. */
export type PreloadInput = Parameters<
  NonNullable<ResolveOptions["preload"]>
>[0];

/**
 * `resolve`'s `preload` for a route: SvelteKit's default (scripts and
 * styles), and the route's faces from `FACES_BY_ROUTE`.
 */
export function preloadFor(
  routeId: string | null,
): (input: PreloadInput) => boolean {
  const faces = facesFor(routeId);
  return (input) =>
    input.type === "js" ||
    input.type === "css" ||
    (input.type === "font" && faces.includes(input.filename));
}
