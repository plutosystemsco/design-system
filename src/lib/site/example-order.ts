/**
 * 018 decision 13: each item's examples in the order its page renders them.
 * The item's route passes its examples in this order (a unit test holds
 * them equal); the thumbnails script and the build check read the first.
 * Blocks and compositions show views instead: `firstStage` gives the first.
 * Kept apart from `examples.ts`, which the example views load in the
 * browser, so no page carries the list.
 */
import { BLOCK_VIEWS, COMPOSITION_VIEWS } from "../preview/blocks.ts";

export const EXAMPLE_ORDER: Record<string, string[]> = {
  "kuiper-theme": [
    "colours",
    "contrast",
    "elevation",
    "type",
    "spacing",
    "radius",
    "groove",
    "code",
    "inline-code",
    "surface",
    "scopes",
    "more-contrast",
    "motion",
    "display",
    "modes",
    "fields",
    "glass",
    "spring",
    "measured",
    "expressive-motion",
  ],
  "font-geist": ["specimen"],
  "font-heading-ibm-plex-sans": ["specimen"],
  "font-jetbrains-mono": ["specimen"],
  utils: ["calls"],
  "four-dot": ["mark", "lockup", "mono", "clearspace", "geometry"],
  theme: ["variants", "contrast", "states", "script", "keyboard"],
  "read-token": ["variants", "tween", "names"],
  "liquid-glass": ["variants"],
  button: ["variants", "states", "heights", "keyboard"],
  tooltip: ["variants", "states", "keyboard"],
  kbd: ["variants", "states"],
  toggle: ["variants", "states", "keyboard"],
  "toggle-group": ["variants", "states", "keyboard"],
  card: ["variants", "states"],
  separator: ["variants", "states"],
  item: ["variants", "states", "keyboard"],
  table: ["variants"],
  tabs: ["variants", "states", "keyboard"],
  collapsible: ["variants", "states", "keyboard"],
  avatar: ["variants", "states"],
  popover: ["variants", "keyboard"],
  accordion: ["variants", "states", "keyboard"],
  alert: ["variants", "states", "roles"],
  "alert-dialog": ["variants", "keyboard"],
  badge: ["variants", "states"],
  empty: ["variants", "states"],
  skeleton: ["variants"],
  spinner: ["variants", "states", "appears"],
  status: ["variants", "states"],
  "error-summary": ["variants", "keyboard"],
  // 026 decision 22.
  toast: [
    "kinds",
    "raise",
    "action",
    "promise",
    "from-a-dialog",
    "setting",
    "keyboard",
    "route",
  ],
  label: ["variants", "states"],
  field: ["variants", "states", "wiring", "keyboard"],
  input: ["variants", "states", "keyboard"],
  textarea: ["variants", "states", "keyboard"],
  "input-group": ["variants", "states", "keyboard"],
  "native-select": ["variants", "states", "keyboard"],
  checkbox: ["variants", "states", "keyboard"],
  "radio-group": ["variants", "states", "keyboard"],
  switch: ["variants", "states", "keyboard"],
  "input-otp": ["variants", "states", "keyboard"],
  "code-block": ["variants", "states", "keyboard"],
  "code-editor": ["variants", "states", "keyboard"],
  highlighter: ["variants", "languages", "states"],
  "use-highlighted-code": ["variants", "states"],
  "code-languages": ["variants", "states"],
  chart: ["variants", "two-series", "colours"],
  meter: ["variants", "states"],
  "dropdown-menu": ["variants", "keyboard"],
  sheet: ["variants", "keyboard"],
  dialog: ["variants", "keyboard"],
  breadcrumb: ["variants", "keyboard"],
  sidebar: ["variants", "states", "cookie", "keyboard"],
  "is-mobile": ["variants"],
  "message-log": ["variants", "states", "keyboard"],
  message: ["variants"],
  marker: ["variants", "states"],
  composer: ["variants", "states", "keyboard"],
  // 027a decision 12: batch A's quiet items.
  link: ["inline", "standalone", "new-tab", "visited", "inherit"],
  "button-group": ["attached", "with-menu", "vertical", "spaced"],
  progress: ["upload", "states", "in-a-card"],
  // 027b decision 12: batch A's interactive items.
  pagination: ["links", "buttons", "in-a-footer", "ends", "narrow", "small"],
  "search-field": [
    "filter",
    "from-a-server",
    "site",
    "in-a-field",
    "in-a-dialog",
    "disabled",
  ],
  tag: ["removable", "pressable", "mixed", "fallback", "static"],
};

/** An item's example ids, in page order; empty for a block or a composition. */
export function exampleOrder(item: string): string[] {
  return EXAMPLE_ORDER[item] ?? [];
}

/** What an item's page shows first: an example, or a block's or composition's first view. */
export function firstStage(
  item: string,
):
  | { kind: "example"; id: string; url: string }
  | { kind: "view"; path: string; url: string }
  | null {
  const id = exampleOrder(item)[0];
  if (id) return { kind: "example", id, url: `/example/${item}/${id}/` };
  const block = BLOCK_VIEWS[item]?.[0];
  if (block) {
    const url = `/view/${item}/${block.path ? `${block.path}/` : ""}`;
    return { kind: "view", path: url, url };
  }
  const comp = COMPOSITION_VIEWS[item]?.[0];
  if (comp) {
    const url = `/view/compositions/${comp.path}/`;
    return { kind: "view", path: url, url };
  }
  return null;
}

/**
 * 018 checkpoint 2: a better state for an item's picture than its first
 * example at rest. An overlay is photographed open: the script clicks (or
 * points at) the first match of `trigger` in the first example's stage and
 * crops to `capture`. A font item shows a large "Aa" and a short line in
 * its own face, read from `face`, a custom property of the theme.
 */
export type ThumbState =
  | {
      open: {
        trigger: string;
        capture: string;
        hover?: boolean;
        /** Keep the overlay's top where it cannot fit whole: a sheet's content is at its top. */
        top?: boolean;
        /**
         * The page's width while it is photographed, where the overlay at
         * the 1,000 px page is wider than the picture can hold whole at the
         * 9 px floor (031a's visual review, M1).
         */
        width?: number;
      };
    }
  | { face: string }
  /**
   * A view, or an example's page, photographed at another size, where at
   * its own the picture cannot hold it whole at the 9 px floor (031a's
   * visual review, M2, and its re-check, R3 and R4).
   */
  | { page: { width: number; height: number } }
  /**
   * An example cropped to one element's content, within its stage, where
   * the example's own box is mostly empty (031a's visual re-check, R3),
   * on a page of another size where the element would not fit the picture
   * at the 1,000 px page (031c).
   */
  | { crop: string; page?: { width: number; height: number } };

export const THUMB_STATE: Record<string, ThumbState> = {
  // At 800 px the chat's empty state sits past a 9 px crop; at a phone's
  // width it, the header and the composer share the first screen.
  chat: { page: { width: 360, height: 640 } },
  // On a 420 px page the dialog narrows to 388 px, inside the picture's
  // width at the 9 px floor, so no edge cuts it. It is 341 px tall against
  // 237, so the picture keeps its top: the title, the close button, the
  // description and the field; the actions lie below it (the design lead's
  // ruling on 031a's visual re-check, R3).
  dialog: {
    open: {
      trigger: "button",
      capture: '[role="dialog"]',
      width: 420,
      top: true,
    },
  },
  // The empty state's own content, not its mostly empty frame; on a
  // narrow page its sentence wraps whole (031c, p4).
  empty: { crop: '[data-slot="empty"]', page: { width: 440, height: 900 } },
  // 031c, S8: on a narrow page the sentence wraps inside the picture, so
  // its link shows.
  link: { page: { width: 440, height: 900 } },
  // 031c, S6: on a narrow page the editor is narrower than the picture, so
  // a long line is clipped by the editor's own edge, as a reader sees it,
  // and every numbered line keeps its start.
  "code-editor": { page: { width: 400, height: 900 } },
  "code-languages": { page: { width: 400, height: 900 } },
  // 031c, S7: on a narrow page each call wraps inside its card, so all
  // three rows show whole.
  utils: { page: { width: 440, height: 900 } },
  // 031c, S4: on a phone's width the heading wraps whole.
  hero: { page: { width: 360, height: 640 } },
  // 031c, p4: the composer itself, not the empty log above it, on a page
  // narrow enough that its send button shows.
  composer: {
    crop: '[data-slot="composer"]',
    page: { width: 360, height: 900 },
  },
  // On a narrow page the footer's title fits whole (R3).
  "marketing-footer": { page: { width: 360, height: 640 } },
  // The sizes wrap on a narrow page, so the largest mark shows (R4).
  "four-dot": { page: { width: 420, height: 900 } },
  "alert-dialog": {
    // Below sm the dialog is 320 px wide and its actions stack, so the
    // picture holds it whole, its title's start and its actions both.
    open: { trigger: "button", capture: '[role="alertdialog"]', width: 600 },
  },
  sheet: { open: { trigger: "button", capture: '[role="dialog"]', top: true } },
  popover: {
    open: { trigger: "button", capture: '[data-slot="popover-content"]' },
  },
  "dropdown-menu": { open: { trigger: "button", capture: '[role="menu"]' } },
  tooltip: {
    open: { trigger: "button", capture: '[role="tooltip"]', hover: true },
  },
  "font-geist": { face: "--font-sans" },
  "font-heading-ibm-plex-sans": { face: "--font-heading" },
  "font-jetbrains-mono": { face: "--font-mono" },
};
