import type { Handle } from "@sveltejs/kit/hooks";
import { preloadFor } from "#lib/site/page/text-face";

/**
 * 024c, 024j: a page whose lines re-wrap when a face arrives preloads that
 * face ahead of its scripts (`text-face.ts`). A second `handle` composes
 * with this one through `sequence`, from `@sveltejs/kit/hooks`.
 */
export const handle: Handle = ({ event, resolve }) =>
  resolve(event, { preload: preloadFor(event.route.id) });
