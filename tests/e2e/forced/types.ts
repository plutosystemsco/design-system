/**
 * 028 decision 13: the shape of a forced-colours case. Data only: no
 * import, so the unit suite reads `cases.ts` without Playwright.
 */

/** 028 decision 2: the system colours an item may name. */
export type SystemColour =
  | "Highlight"
  | "HighlightText"
  | "CanvasText"
  | "ButtonText"
  | "GrayText"
  | "Canvas";

/** One step that drives a state. Selectors match the first visible element. */
export type Step =
  | { click: string }
  | { focus: string }
  | { hover: string }
  /** A key, pressed on the focused element. */
  | { press: string }
  /** Waits until an element is visible. */
  | { wait: string };

/** B: a state driven by a click on a control. */
export type Flip = {
  /** The control, in the stages: the first visible, enabled match. */
  control: string;
  /** The attribute that changes on the control. */
  attr: string;
  /** A state fill that carries text: its label must be drawn after the flip (`022b`). */
  label?: boolean;
  /** Only at this viewport width. */
  width?: number;
};

/** C: an element in a state, and a peer without it. */
export type Static = {
  on: string;
  peer: string;
  /** Read the peer as the page opens, before the case's steps: an empty submit leaves no valid peer. */
  peerFirst?: boolean;
  /** Only at this viewport width. */
  width?: number;
  /**
   * The two must differ in shape (border width or style, weight or
   * decoration), not by an edge's colour alone: a `Highlight` edge beside a
   * `CanvasText` one barely differs in Chromium's light palette (the visual
   * review, finding 6).
   */
  shape?: boolean;
  /** Steps that reach the state, run just before this pair is read. */
  before?: Step[];
};

/** D: a layer above content, opened by steps; its content must draw an edge. */
export type Layer = {
  /** What it is, for the message. */
  name: string;
  open: Step[];
  /** The layer's content element, anywhere in the document. */
  content: string;
  /** The least border width on every side, in CSS pixels. Default 2 (decision 10). */
  min?: number;
  /** Only at this viewport width. */
  width?: number;
};

/** G: a property that must compute to a system colour, or a value. */
export type Role = {
  /** What it holds, for the message. */
  name: string;
  /** The element, anywhere in the document: the first visible match. */
  at: string;
  /** A computed property, in CSS's spelling (`background-color`). */
  prop: string;
  /** A system colour, read on a probe beside the element, or a literal value. */
  is: SystemColour | (string & {});
  /** The source variant of a disabled form this role holds (`028` decision 13, G). */
  form?: string;
  /** Steps that reach the state, on a fresh page. */
  before?: Step[];
  /** Attributes set on a copy placed beside the element, which is read instead. */
  set?: Record<string, string>;
  /** The copy is placed inside a wrapper with these attributes (a `group-data-*` form). */
  within?: Record<string, string>;
  /** The copy follows a disabled `.peer` input (a `peer-disabled` form). */
  afterDisabledPeer?: boolean;
  /** Read while the pointer is over the element. */
  hover?: boolean;
  /** Read while the element shows focus (its ring is drawn only then). */
  focus?: boolean;
  /** Read this descendant of the element (or of its copy) instead. */
  read?: string;
  /** A pseudo-element to read, such as `::-webkit-progress-value`. */
  pseudo?: string;
  /** Only in these engines (a vendor pseudo-element). */
  engines?: ("chromium" | "firefox" | "webkit")[];
};

export type Case = {
  item: string;
  /** The page or view to open. */
  path: string;
  /** The stages to read. Default every `[data-slot="frame-stage"]`. */
  scope?: string;
  /** Viewport widths. Default [1280]; 390 where the item changes shape. */
  widths?: number[];
  /** Steps run after the page opens, before any reading, at every width. */
  before?: Step[];
  flips?: Flip[];
  statics?: Static[];
  /** D: controls that must draw their own edge. */
  edges?: string[];
  layers?: Layer[];
  /** D: fill graphics whose 10% and 90% pixels must differ (027 test 48). */
  fills?: string[];
  /**
   * D3: composed controls whose composite resets their edge to 0. The reset
   * must hold under the mode, against the composed item's own twins (the
   * change review's finding 1).
   */
  bare?: string[];
  /**
   * D4: elements the item hides by design (the OTP's real input): hiding
   * them outright changes no pixel, so no glyph of theirs is drawn (the
   * visual review's blocker).
   */
  unpainted?: string[];
  /** A2: a container that draws the ring for a child ends where its content ends. */
  ringFits?: { ring: string; content: string }[];
  /** D2: the switch's thumb lies inside its track's padding box. */
  geometry?: { track: string; thumb: string };
  /** E: marks inside a disabled element, each drawn in `GrayText`. */
  marks?: string[];
  /** F is not read here, and why (`chart`'s series are `038`'s). */
  noIcons?: string;
  roles?: Role[];
  /** A composite whose view reaches no state of the items it composes: why. */
  noState?: string;
};
