/**
 * 028 decision 13: the forced-colours check's table. One case per checked
 * item (`FORCED_CHECKED`, `tests/status/interactive.ts`), and `EXCLUDED`,
 * every other listed item with its reason. `tests/unit/forced-items.test.ts`
 * holds the two in step with the tree.
 *
 * Selectors in a case are read inside its stages (`[data-slot="frame-stage"]`
 * on a component page, `body` on a view), except a layer's content and a
 * role's element, which may be portalled to the document's end.
 */
import { readFileSync } from "node:fs";
import type { Case, Layer, Role, Step } from "./types.ts";

export type { Case } from "./types.ts";

const slot = (name: string) => `[data-slot="${name}"]`;
const BODY = "body";

/** Disabled-form roles, shared by the items whose source fades a disabled control. */
const disabled = (
  at: string,
  form: string,
  set?: Record<string, string>,
): Role[] => [
  { name: `${form}: full opacity`, at, prop: "opacity", is: "1", form, set },
  {
    name: `${form}: GrayText text`,
    at,
    prop: "color",
    is: "GrayText",
    form,
    set,
  },
];

/** Option A (`022b`'s finding): a state fill that carries text, inverted, out of the forced palette. */
const inverted = (at: string, before?: Step[]): Role[] => [
  {
    name: "the state's fill",
    at,
    prop: "background-color",
    is: "CanvasText",
    before,
  },
  { name: "the state's text", at, prop: "color", is: "Canvas", before },
  // WebKit has no forced-color-adjust property.
  {
    name: "out of the forced palette, so no backplate",
    at,
    prop: "forced-color-adjust",
    is: "none",
    before,
    engines: ["chromium", "firefox"],
  },
  {
    name: "the state's ring",
    at,
    prop: "outline-color",
    is: "CanvasText",
    focus: true,
    before,
  },
  {
    name: "the state's fill, hovered",
    at,
    prop: "background-color",
    is: "CanvasText",
    hover: true,
    before,
  },
  {
    name: "the state's text, hovered",
    at,
    prop: "color",
    is: "Canvas",
    hover: true,
    before,
  },
];

const overlay = (
  name: string,
  trigger: string,
  content: string,
  how: "click" | "focus" = "click",
): Layer => ({
  name,
  open: [
    how === "click" ? { click: trigger } : { focus: trigger },
    { wait: content },
  ],
  content,
});

const overlayRole = (
  name: string,
  trigger: string,
  content: string,
  how: "click" | "focus" = "click",
): Role => ({
  name: `${name}: a 2 px edge`,
  at: content,
  prop: "border-top-width",
  is: "2px",
  before: [
    how === "click" ? { click: trigger } : { focus: trigger },
    { wait: content },
  ],
});

export const CASES: Case[] = [
  { item: "four-dot", path: "/components/four-dot/" },
  {
    item: "theme",
    path: "/components/theme/",
    layers: [
      overlay(
        "the theme menu",
        `${slot("dropdown-menu-trigger")}`,
        slot("dropdown-menu-content"),
      ),
    ],
  },
  {
    item: "button",
    path: "/components/button/",
    roles: [
      ...disabled(`${slot("button")}:disabled`, "disabled"),
      {
        name: "disabled: GrayText edge",
        at: `${slot("button")}:disabled`,
        prop: "border-top-color",
        is: "GrayText",
        form: "disabled",
      },
      ...disabled(`${slot("button")}:not(:disabled)`, "aria-disabled", {
        "aria-disabled": "true",
      }),
      {
        name: "invalid: a wider edge",
        at: `${slot("button")}:not(:disabled)`,
        prop: "border-top-width",
        is: "2px",
        set: { "aria-invalid": "true" },
      },
      // 028b: the link variant's edge only holds space, so it takes Canvas
      // (decision 6); the underline is the link's sign.
      {
        name: "the link variant's reserved edge",
        at: `${slot("button")}.underline-offset-4:not(:disabled):not([aria-disabled="true"])`,
        prop: "border-top-color",
        is: "Canvas",
      },
    ],
  },
  {
    item: "tooltip",
    path: "/components/tooltip/",
    layers: [
      overlay(
        "the tooltip",
        slot("tooltip-trigger"),
        slot("tooltip-content"),
        "focus",
      ),
    ],
    roles: [
      overlayRole(
        "the tooltip",
        slot("tooltip-trigger"),
        slot("tooltip-content"),
        "focus",
      ),
    ],
  },
  {
    item: "toggle",
    path: "/components/toggle/",
    flips: [
      {
        control: `${slot("toggle")}[data-state="off"]`,
        attr: "data-state",
        label: true,
      },
    ],
    roles: [
      ...inverted(`${slot("toggle")}[data-state="on"]:not(:disabled)`),
      ...disabled(`${slot("toggle")}[data-state="off"]:disabled`, "disabled"),
      // 031b test 17: a pressed, disabled toggle keeps its state under the
      // mode, a GrayText fill under a Canvas label, through its own stacked
      // twins (031b decision 10).
      {
        name: "disabled and on: a GrayText fill",
        at: `${slot("toggle")}[data-state="on"]:disabled`,
        prop: "background-color",
        is: "GrayText",
        form: "disabled",
      },
      {
        name: "disabled and on: a Canvas label",
        at: `${slot("toggle")}[data-state="on"]:disabled`,
        prop: "color",
        is: "Canvas",
        form: "disabled",
      },
    ],
  },
  {
    item: "toggle-group",
    path: "/components/toggle-group/",
    flips: [
      {
        control: `${slot("toggle-group-item")}[data-state="off"]`,
        attr: "data-state",
        label: true,
      },
    ],
    roles: [
      ...inverted(
        `${slot("toggle-group-item")}[data-state="on"]:not(:disabled)`,
      ),
      ...disabled(
        `${slot("toggle-group-item")}[data-state="off"]:disabled`,
        "disabled",
      ),
    ],
  },
  {
    item: "button-group",
    path: "/components/button-group/",
    noState:
      "its examples hold no disabled or invalid button; button's own case drives those",
  },
  {
    item: "tag",
    path: "/components/tag/",
    flips: [
      {
        control: `${slot("tag-toggle")}[aria-pressed="false"]`,
        attr: "aria-pressed",
        label: true,
      },
    ],
    roles: inverted(`${slot("tag-toggle")}[aria-pressed="true"]`, [
      { click: `${slot("tag-toggle")}[aria-pressed="false"]` },
    ]),
  },
  { item: "item", path: "/components/item/" },
  {
    item: "table",
    path: "/components/table/",
    statics: [
      {
        on: `${slot("table-row")}[data-state="selected"]`,
        peer: `${slot("table-body")} ${slot("table-row")}:not([data-state])`,
      },
    ],
  },
  {
    item: "tabs",
    path: "/components/tabs/",
    flips: [
      {
        control: `${slot("tabs-trigger")}[data-state="inactive"]:not(:disabled)`,
        attr: "data-state",
        label: true,
      },
    ],
    statics: [
      {
        on: `${slot("tabs-trigger")}[data-state="active"]`,
        peer: `${slot("tabs-trigger")}[data-state="inactive"]:not(:disabled)`,
      },
    ],
    roles: [
      ...inverted(
        `${slot("tabs-list")}[data-variant="default"] ${slot("tabs-trigger")}[data-state="active"]`,
      ),
      ...inverted(
        `${slot("tabs-list")}[data-variant="line"] ${slot("tabs-trigger")}[data-state="active"]`,
      ),
      {
        name: "an inactive trigger's reserved edge",
        at: `${slot("tabs-trigger")}[data-state="inactive"]:not(:disabled)`,
        prop: "border-top-color",
        is: "Canvas",
      },
      ...disabled(`${slot("tabs-trigger")}:disabled`, "disabled"),
    ],
  },
  { item: "collapsible", path: "/components/collapsible/" },
  {
    item: "popover",
    path: "/components/popover/",
    layers: [
      overlay("the popover", slot("popover-trigger"), slot("popover-content")),
    ],
    roles: [
      overlayRole(
        "the popover",
        slot("popover-trigger"),
        slot("popover-content"),
      ),
    ],
  },
  {
    item: "accordion",
    path: "/components/accordion/",
    roles: disabled(`${slot("accordion-trigger")}:disabled`, "disabled"),
  },
  {
    item: "alert-dialog",
    path: "/components/alert-dialog/",
    layers: [
      overlay(
        "the alert dialog",
        slot("alert-dialog-trigger"),
        slot("alert-dialog-content"),
      ),
    ],
    roles: [
      overlayRole(
        "the alert dialog",
        slot("alert-dialog-trigger"),
        slot("alert-dialog-content"),
      ),
    ],
  },
  {
    item: "error-summary",
    path: "/components/error-summary/",
    statics: [
      {
        on: `${slot("input")}[aria-invalid="true"]`,
        peer: `${slot("input")}:not([aria-invalid])`,
      },
    ],
  },
  {
    item: "toast",
    path: "/components/toast/",
    layers: [{ name: "a toast", open: [], content: slot("toast") }],
    roles: [
      {
        name: "a toast: a 2 px edge",
        at: slot("toast"),
        prop: "border-top-width",
        is: "2px",
      },
    ],
  },
  {
    item: "input",
    path: "/components/input/",
    statics: [
      {
        on: `${slot("input")}[aria-invalid="true"]`,
        peer: `${slot("input")}:not([aria-invalid]):not(:disabled)`,
      },
    ],
    roles: [
      {
        name: "invalid: a wider edge",
        at: `${slot("input")}[aria-invalid="true"]`,
        prop: "border-top-width",
        is: "2px",
      },
      ...disabled(`${slot("input")}:disabled`, "disabled"),
      {
        name: "disabled: GrayText edge",
        at: `${slot("input")}:disabled`,
        prop: "border-top-color",
        is: "GrayText",
        form: "disabled",
      },
      // field's and label's twins (decision 9), on the disabled field's label.
      ...disabled(
        `${slot("field-label")}`,
        "group-data-[disabled=true]/field",
      ).map((r) => ({
        ...r,
        within: { class: "group/field", "data-disabled": "true" },
      })),
      ...disabled(
        `${slot("field-label")}`,
        "group-data-[disabled=true]",
        undefined,
      ).map((r) => ({
        ...r,
        within: { class: "group", "data-disabled": "true" },
      })),
      ...disabled(`${slot("field-label")}`, "peer-disabled", undefined).map(
        (r) => ({ ...r, afterDisabledPeer: true }),
      ),
    ],
  },
  {
    item: "textarea",
    path: "/components/textarea/",
    statics: [
      {
        on: `${slot("textarea")}[aria-invalid="true"]`,
        peer: `${slot("textarea")}:not([aria-invalid]):not(:disabled)`,
      },
    ],
    roles: [
      {
        name: "invalid: a wider edge",
        at: `${slot("textarea")}[aria-invalid="true"]`,
        prop: "border-top-width",
        is: "2px",
      },
      ...disabled(`${slot("textarea")}:disabled`, "disabled"),
    ],
  },
  {
    item: "input-group",
    path: "/components/input-group/",
    bare: [slot("input-group-control")],
    statics: [
      {
        on: `${slot("input-group")}:has([aria-invalid="true"])`,
        peer: `${slot("input-group")}:not(:has([aria-invalid="true"])):not(:has(:disabled))`,
      },
    ],
    roles: [
      {
        name: "invalid: a wider edge",
        at: `${slot("input-group")}:has([aria-invalid="true"])`,
        prop: "border-top-width",
        is: "2px",
      },
      ...disabled(
        `${slot("input-group-addon")}`,
        "group-data-[disabled=true]/input-group",
        undefined,
      ).map((r) => ({
        ...r,
        within: { class: "group/input-group", "data-disabled": "true" },
      })),
    ],
  },
  {
    item: "native-select",
    path: "/components/native-select/",
    statics: [
      {
        on: `${slot("native-select")}[aria-invalid="true"]`,
        peer: `${slot("native-select")}:not([aria-invalid]):not(:disabled)`,
      },
    ],
    roles: [
      {
        name: "invalid: a wider edge",
        at: `${slot("native-select")}[aria-invalid="true"]`,
        prop: "border-top-width",
        is: "2px",
      },
      {
        name: "has-[select:disabled]: full opacity",
        at: `${slot("native-select-wrapper")}:has(select:disabled)`,
        prop: "opacity",
        is: "1",
        form: "has-[select:disabled]",
      },
      {
        name: "disabled: GrayText text",
        at: `${slot("native-select")}:disabled`,
        prop: "color",
        is: "GrayText",
        form: "disabled",
      },
      // The visual review, finding 5: the caret follows the select's text.
      {
        name: "disabled: a GrayText caret",
        at: `${slot("native-select-wrapper")}:has(select:disabled) ${slot("native-select-icon")}`,
        prop: "color",
        is: "GrayText",
      },
    ],
  },
  {
    item: "checkbox",
    path: "/components/checkbox/",
    flips: [
      {
        control: `${slot("checkbox")}[data-state="unchecked"]:not([aria-invalid])`,
        attr: "data-state",
      },
    ],
    statics: [
      {
        on: `${slot("checkbox")}[aria-invalid="true"]`,
        peer: `${slot("checkbox")}[data-state="unchecked"]:not([aria-invalid]):not(:disabled)`,
      },
    ],
    roles: [
      {
        name: "checked: a Highlight fill",
        at: `${slot("checkbox")}[data-state="checked"]:not(:disabled)`,
        prop: "background-color",
        is: "Highlight",
      },
      {
        name: "checked: a HighlightText mark",
        at: `${slot("checkbox")}[data-state="checked"]:not(:disabled)`,
        read: slot("checkbox-indicator"),
        prop: "color",
        is: "HighlightText",
      },
      {
        name: "checked: the box keeps its text colour, so Firefox's forced ring is drawn",
        at: `${slot("checkbox")}[data-state="checked"]:not(:disabled)`,
        prop: "outline-style",
        is: "solid",
        focus: true,
      },
      {
        name: "mixed: a Highlight fill",
        at: `${slot("checkbox")}[data-state="indeterminate"]`,
        prop: "background-color",
        is: "Highlight",
      },
      {
        name: "invalid: a wider edge",
        at: `${slot("checkbox")}[aria-invalid="true"]`,
        prop: "border-top-width",
        is: "2px",
      },
      ...disabled(`${slot("checkbox")}:disabled`, "disabled"),
      // 031b test 17 (decision 10): a disabled, checked box keeps its
      // state, a GrayText fill under a Canvas mark, where 028 drew Canvas.
      {
        name: "disabled and checked: a GrayText fill",
        at: `${slot("checkbox")}[data-state="checked"]:disabled`,
        prop: "background-color",
        is: "GrayText",
        form: "disabled",
      },
      {
        name: "disabled and checked: a Canvas mark",
        at: `${slot("checkbox")}[data-state="checked"]:disabled`,
        read: slot("checkbox-indicator"),
        prop: "color",
        is: "Canvas",
        form: "disabled",
      },
      {
        name: "group-has-disabled/field: full opacity",
        at: `${slot("field")}:has(${slot("checkbox")}:disabled) ${slot("checkbox")}`,
        prop: "opacity",
        is: "1",
        form: "group-has-disabled/field",
      },
    ],
  },
  {
    item: "radio-group",
    path: "/components/radio-group/",
    flips: [
      {
        control: `${slot("radio-group-item")}[data-state="unchecked"]:not(:disabled)`,
        attr: "data-state",
      },
    ],
    statics: [
      {
        on: `${slot("radio-group")}[aria-invalid="true"] ${slot("radio-group-item")}`,
        peer: `${slot("radio-group")}:not([aria-invalid="true"]) ${slot("radio-group-item")}:not(:disabled)`,
      },
    ],
    marks: [slot("radio-group-indicator")],
    roles: [
      {
        name: "the dot",
        at: slot("radio-group-indicator"),
        prop: "background-color",
        is: "Highlight",
      },
      {
        name: "invalid: a wider edge",
        at: `${slot("radio-group")}[aria-invalid="true"] ${slot("radio-group-item")}`,
        prop: "border-top-width",
        is: "2px",
      },
      ...disabled(`${slot("radio-group-item")}:disabled`, "disabled"),
      {
        name: "disabled: GrayText edge",
        at: `${slot("radio-group-item")}:disabled`,
        prop: "border-top-color",
        is: "GrayText",
        form: "disabled",
      },
      {
        name: "disabled: a GrayText dot",
        at: `${slot("radio-group-item")}[data-state="checked"]`,
        read: slot("radio-group-indicator"),
        prop: "background-color",
        is: "GrayText",
        form: "disabled",
        set: { disabled: "" },
      },
    ],
  },
  {
    item: "switch",
    path: "/components/switch/",
    flips: [
      { control: `${slot("switch")}:not(:disabled)`, attr: "data-state" },
    ],
    edges: [slot("switch")],
    geometry: { track: slot("switch"), thumb: slot("switch-thumb") },
    marks: [slot("switch-thumb")],
    roles: [
      {
        name: "on: a Highlight track",
        at: `${slot("switch")}[data-state="checked"]:not(:disabled)`,
        prop: "background-color",
        is: "Highlight",
      },
      {
        name: "off: a Canvas track",
        at: `${slot("switch")}[data-state="unchecked"]:not(:disabled)`,
        prop: "background-color",
        is: "Canvas",
      },
      {
        name: "an edge",
        at: `${slot("switch")}:not(:disabled)`,
        prop: "border-top-width",
        is: "1px",
      },
      {
        name: "the thumb at rest",
        at: `${slot("switch")}[data-state="unchecked"]:not(:disabled) ${slot("switch-thumb")}`,
        prop: "background-color",
        is: "ButtonText",
      },
      {
        name: "the thumb on",
        at: `${slot("switch")}[data-state="checked"]:not(:disabled) ${slot("switch-thumb")}`,
        prop: "background-color",
        is: "HighlightText",
      },
      {
        name: "data-disabled: full opacity",
        at: `${slot("switch")}:disabled`,
        prop: "opacity",
        is: "1",
        form: "data-disabled",
      },
      {
        name: "data-disabled: a GrayText edge",
        at: `${slot("switch")}:disabled`,
        prop: "border-top-color",
        is: "GrayText",
        form: "data-disabled",
      },
      // 031b test 17 (decision 10, R2): an on, disabled switch keeps its
      // state, a GrayText track under a Canvas thumb, where 028 drew a
      // Canvas track under a GrayText thumb.
      {
        name: "data-disabled and on: a GrayText track",
        at: `${slot("switch")}[data-state="checked"]:disabled`,
        prop: "background-color",
        is: "GrayText",
        form: "data-disabled",
      },
      {
        name: "data-disabled and on: a Canvas thumb",
        at: `${slot("switch")}[data-state="checked"]:disabled ${slot("switch-thumb")}`,
        prop: "background-color",
        is: "Canvas",
        form: "data-disabled",
      },
    ],
  },
  {
    item: "input-otp",
    path: "/components/input-otp/",
    // The visual review's blocker: the real input's digits must not paint.
    unpainted: [slot("input-otp-input")],
    // Its finding 15: the ring ends at the last slot.
    ringFits: [{ ring: slot("input-otp"), content: "[data-pin-input-root]" }],
    statics: [
      {
        on: `${slot("input-otp")}:has(input[aria-invalid="true"]) ${slot("input-otp-slot")}`,
        peer: `${slot("input-otp")}:not(:has(input[aria-invalid="true"])):not(:has(:disabled)) ${slot("input-otp-slot")}`,
      },
      // Its finding 6: where the next digit goes differs in shape, not only
      // by Highlight beside CanvasText.
      {
        on: `${slot("input-otp-slot")}[data-active="true"]`,
        // The first slot of the other group: the active one is a first slot
        // too, so both carry the group's start edge.
        peer: `${slot("input-otp")}:has([data-active="true"]) ${slot("input-otp-slot")}[data-active="false"]:first-child`,
        shape: true,
        before: [
          {
            focus: `${slot("input-otp")}:not(:has(:disabled)):not(:has([aria-invalid="true"])) input`,
          },
        ],
      },
    ],
    roles: [
      {
        name: "invalid: a wider edge",
        at: `${slot("input-otp")}:has(input[aria-invalid="true"]) ${slot("input-otp-slot")}`,
        prop: "border-top-width",
        is: "2px",
      },
      {
        name: "has-disabled: full opacity",
        at: `${slot("input-otp")}:has(input:disabled)`,
        prop: "opacity",
        is: "1",
        form: "has-disabled",
      },
      {
        name: "has-disabled: GrayText digits",
        at: `${slot("input-otp")}:has(input:disabled) ${slot("input-otp-slot")}`,
        prop: "color",
        is: "GrayText",
        form: "has-disabled",
      },
      {
        name: "the active slot: a Highlight edge",
        at: `${slot("input-otp-slot")}[data-active="true"]`,
        prop: "border-top-color",
        is: "Highlight",
        before: [
          {
            focus: `${slot("input-otp")}:not(:has(:disabled)):not(:has([aria-invalid="true"])) input`,
          },
        ],
      },
      {
        name: "the fake caret",
        at: `${slot("input-otp-slot")}[data-active="true"] div > div`,
        prop: "background-color",
        is: "CanvasText",
        before: [
          {
            focus: `${slot("input-otp")}:not(:has(:disabled)):not(:has([aria-invalid="true"])) input`,
          },
        ],
      },
    ],
  },
  {
    item: "search-field",
    path: "/components/search-field/",
    bare: [slot("input-group-control")],
    noState:
      "its examples hold no invalid field; a disabled one is read by E, and input-group's case holds the rules",
    // 028c: a disabled field's edge and magnifier are GrayText, as its value.
    roles: [
      {
        name: "disabled: the group's GrayText edge",
        at: `${slot("input-group")}:has(${slot("input-group-control")}:disabled)`,
        prop: "border-top-color",
        is: "GrayText",
      },
      {
        name: "disabled: the GrayText magnifier",
        at: `${slot("input-group")}:has(${slot("input-group-control")}:disabled) ${slot("search-field-icon")}`,
        prop: "color",
        is: "GrayText",
      },
    ],
  },
  {
    item: "code-block",
    path: "/components/code-block/",
    statics: [
      {
        on: `${slot("code-block-line")}[data-variant="highlighted"]`,
        peer: `${slot("code-block-line")}[data-variant="default"]`,
      },
      {
        on: `${slot("code-block-line")}[data-variant="added"]`,
        peer: `${slot("code-block-line")}[data-variant="default"]`,
      },
    ],
    roles: [
      {
        name: "a line's reserved edge",
        at: `${slot("code-block-line")}[data-variant="default"]`,
        prop: "border-left-color",
        is: "Canvas",
      },
      {
        name: "a highlighted line's edge",
        at: `${slot("code-block-line")}[data-variant="highlighted"]`,
        prop: "border-left-color",
        is: "Highlight",
      },
      {
        name: "an added line's edge",
        at: `${slot("code-block-line")}[data-variant="added"]`,
        prop: "border-left-color",
        is: "Highlight",
      },
      {
        name: "a removed line's edge",
        at: `${slot("code-block-line")}[data-variant="removed"]`,
        prop: "border-left-color",
        is: "Highlight",
      },
    ],
  },
  { item: "code-editor", path: "/components/code-editor/" },
  {
    item: "chart",
    path: "/components/chart/",
    noIcons:
      "its series are explicit SVG fills, told apart without colour by 038; only its one control, Show as table, is checked here (028 decision 11)",
  },
  {
    item: "dropdown-menu",
    path: "/components/dropdown-menu/",
    layers: [
      overlay(
        "the menu",
        slot("dropdown-menu-trigger"),
        slot("dropdown-menu-content"),
      ),
    ],
    roles: [
      overlayRole(
        "the menu",
        slot("dropdown-menu-trigger"),
        slot("dropdown-menu-content"),
      ),
      ...disabled(`${slot("dropdown-menu-item")}`, "data-disabled", {
        "data-disabled": "",
      }).map((r) => ({
        ...r,
        before: [
          { click: slot("dropdown-menu-trigger") },
          { wait: slot("dropdown-menu-content") },
        ],
      })),
    ],
  },
  {
    item: "sheet",
    path: "/components/sheet/",
    layers: [
      overlay("the sheet", slot("sheet-trigger"), slot("sheet-content")),
    ],
    roles: [
      overlayRole("the sheet", slot("sheet-trigger"), slot("sheet-content")),
    ],
  },
  {
    item: "dialog",
    path: "/components/dialog/",
    layers: [
      overlay("the dialog", slot("dialog-trigger"), slot("dialog-content")),
    ],
    roles: [
      overlayRole("the dialog", slot("dialog-trigger"), slot("dialog-content")),
    ],
  },
  {
    item: "breadcrumb",
    path: "/components/breadcrumb/",
    layers: [
      overlay(
        "the hidden pages' menu",
        slot("dropdown-menu-trigger"),
        slot("dropdown-menu-content"),
      ),
    ],
  },
  {
    item: "sidebar",
    path: "/components/sidebar/",
    statics: [
      {
        on: `${slot("sidebar-menu-button")}[aria-current="page"]`,
        peer: `${slot("sidebar-menu-button")}:not([aria-current])`,
      },
    ],
    roles: [
      // The outline variant draws its start edge; the default reserves it.
      {
        name: "a row's reserved edge",
        at: `${slot("sidebar-menu-button")}:not([aria-current]):not([class*="border-input"])`,
        prop: "border-left-color",
        is: "Canvas",
      },
      {
        name: "the current row's edge",
        at: `${slot("sidebar-menu-button")}[aria-current="page"]`,
        prop: "border-left-color",
        is: "Highlight",
      },
      {
        name: "the current row's weight",
        at: `${slot("sidebar-menu-button")}[aria-current="page"]`,
        prop: "font-weight",
        is: "700",
      },
      ...disabled(`button${slot("sidebar-menu-button")}`, "disabled", {
        disabled: "",
      }),
      ...disabled(
        `a${slot("sidebar-menu-button")}:not([aria-current])`,
        "aria-disabled",
        { "aria-disabled": "true" },
      ),
    ],
  },
  { item: "link", path: "/components/link/" },
  {
    item: "pagination",
    path: "/components/pagination/",
    statics: [
      {
        on: `${slot("pagination-page")} [aria-current="page"]`,
        peer: `${slot("pagination-page")} :is(a, button):not([aria-current])`,
      },
    ],
    // 028d: another page's edge only holds space, so it takes Canvas
    // (decision 6); only the current page draws a box.
    roles: [
      {
        name: "another page's reserved edge",
        at: `${slot("pagination-page")} :is(a, button):not([aria-current])`,
        prop: "border-top-color",
        is: "Canvas",
      },
    ],
  },
  {
    item: "message-log",
    path: "/components/message-log/",
    noState:
      "its jump button is never disabled; button's case holds the disabled rules",
  },
  {
    item: "composer",
    path: "/components/composer/",
    noState:
      "its view holds no invalid or disabled control; input-group's and button's cases hold those",
  },
  // Compositions (010) and blocks: their views, read whole.
  {
    item: "stage-card",
    path: "/view/compositions/stage-card/",
    scope: BODY,
    noState:
      "its view holds no disabled or invalid control; code-block's case holds the line marks",
  },
  {
    item: "marketing-bar",
    path: "/view/compositions/marketing-bar/",
    scope: BODY,
    widths: [1280, 390],
    layers: [
      {
        ...overlay(
          "the bar's sheet",
          slot("sheet-trigger"),
          slot("sheet-content"),
        ),
        width: 390,
      },
    ],
  },
  {
    item: "stage-hero",
    path: "/view/compositions/stage-hero/",
    scope: BODY,
    noState: "its view holds only links and a button, never disabled",
  },
  {
    item: "live-console",
    path: "/view/compositions/live-console/",
    scope: BODY,
    statics: [
      {
        on: `${slot("tabs-trigger")}[data-state="active"]`,
        peer: `${slot("tabs-trigger")}[data-state="inactive"]`,
      },
    ],
    flips: [
      {
        control: `${slot("tabs-trigger")}[data-state="inactive"]`,
        attr: "data-state",
        label: true,
      },
    ],
  },
  {
    item: "cta-band",
    path: "/view/compositions/cta-band/",
    scope: BODY,
    noState: "its view holds one link and one button, never disabled",
  },
  {
    item: "marketing-footer",
    path: "/view/compositions/marketing-footer/",
    scope: BODY,
  },
  {
    item: "hero",
    path: "/view/hero/",
    scope: BODY,
    noState: "its view holds two links, never disabled",
  },
  {
    item: "sign-in",
    path: "/view/sign-in/",
    scope: BODY,
    bare: [slot("input-group-control")],
    before: [{ click: 'button[type="submit"]' }],
    statics: [
      {
        on: `${slot("input")}[aria-invalid="true"]`,
        peer: slot("input"),
        peerFirst: true,
      },
      {
        on: `${slot("input-group")}:has([aria-invalid="true"])`,
        peer: slot("input-group"),
        peerFirst: true,
      },
    ],
  },
  {
    item: "sign-up",
    path: "/view/sign-up/",
    scope: BODY,
    bare: [slot("input-group-control")],
    before: [{ click: 'button[type="submit"]' }],
    statics: [
      {
        on: `${slot("input")}[aria-invalid="true"]`,
        peer: slot("input"),
        peerFirst: true,
      },
      {
        on: `${slot("input-group")}:has([aria-invalid="true"])`,
        peer: slot("input-group"),
        peerFirst: true,
      },
    ],
  },
  {
    item: "page-states",
    path: "/view/page-states/error/",
    scope: BODY,
    noState:
      "its views hold buttons and a disclosure, never disabled or invalid",
  },
  {
    item: "settings",
    // The ready view's fields are filled, so an empty submit finds no fault;
    // the errors view is the same form after a submit that failed.
    path: "/view/settings/errors/",
    scope: BODY,
    // Both of the view's inputs are invalid; its select is the valid field.
    statics: [
      {
        on: `${slot("input")}[aria-invalid="true"]`,
        peer: slot("native-select"),
      },
    ],
    layers: [
      overlay(
        "the delete dialog",
        `button:text-is("Delete account")`,
        slot("alert-dialog-content"),
      ),
    ],
  },
  {
    item: "app-shell",
    path: "/view/app-shell/sidebar/",
    scope: BODY,
    widths: [1280, 390],
    // The view's own URL is none of the shell's links, so no row is current;
    // sidebar's case reads the current row.
    layers: [
      {
        ...overlay(
          "the account menu",
          `${slot("sidebar")} ${slot("dropdown-menu-trigger")}`,
          slot("dropdown-menu-content"),
        ),
        width: 1280,
      },
      {
        ...overlay(
          "the shell's sheet",
          slot("sidebar-trigger"),
          slot("sheet-content"),
        ),
        width: 390,
      },
    ],
  },
  {
    item: "chat",
    path: "/view/chat/thread/",
    scope: BODY,
    noState: "its views hold no disabled or invalid control",
  },
  {
    item: "product-home",
    path: "/view/product-home/",
    scope: BODY,
    statics: [
      {
        on: `${slot("tabs-trigger")}[data-state="active"]`,
        peer: `${slot("tabs-trigger")}[data-state="inactive"]`,
      },
    ],
    flips: [
      {
        control: `${slot("tabs-trigger")}[data-state="inactive"]`,
        attr: "data-state",
        label: true,
      },
    ],
  },
  // 028 decision 1: the two fill graphics.
  {
    item: "meter",
    path: "/components/meter/",
    edges: [slot("meter")],
    fills: [slot("meter")],
    roles: [
      {
        name: "the track",
        at: slot("meter"),
        prop: "background-color",
        is: "Canvas",
      },
      {
        name: "an edge",
        at: slot("meter"),
        prop: "border-top-width",
        is: "1px",
      },
      {
        name: "the fill",
        at: slot("meter"),
        prop: "background-color",
        is: "CanvasText",
        pseudo: "::-webkit-meter-optimum-value",
        engines: ["chromium", "webkit"],
      },
      {
        name: "the fill",
        at: slot("meter"),
        prop: "background-color",
        is: "CanvasText",
        pseudo: "::-moz-meter-bar",
        engines: ["firefox"],
      },
    ],
  },
  {
    item: "progress",
    path: "/components/progress/",
    edges: [slot("progress")],
    fills: [slot("progress")],
    roles: [
      {
        name: "the track",
        at: slot("progress"),
        prop: "background-color",
        is: "Canvas",
      },
      {
        name: "an edge",
        at: slot("progress"),
        prop: "border-top-width",
        is: "1px",
      },
      {
        name: "in the forced palette",
        at: slot("progress"),
        prop: "forced-color-adjust",
        is: "auto",
        engines: ["chromium", "firefox"],
      },
      {
        name: "the fill",
        at: slot("progress"),
        prop: "background-color",
        is: "CanvasText",
        pseudo: "::-webkit-progress-value",
        engines: ["chromium", "webkit"],
      },
      {
        name: "the fill",
        at: slot("progress"),
        prop: "background-color",
        is: "CanvasText",
        pseudo: "::-moz-progress-bar",
        engines: ["firefox"],
      },
    ],
  },
];

/** 028 decision 1: every listed item the check does not cover, with its reason. */
export const EXCLUDED: Record<string, string> = {
  "kuiper-theme":
    "the theme: no element of its own; its focus outline is read through every case (decision 3)",
  "font-geist": "a font: renders nothing",
  "font-heading-ibm-plex-sans": "a font: renders nothing",
  "font-jetbrains-mono": "a font: renders nothing",
  utils: "a library: renders nothing",
  "read-token": "a library: renders nothing",
  highlighter: "a library: renders nothing",
  "use-highlighted-code": "a hook: renders nothing",
  "code-languages": "a library: renders nothing",
  "is-mobile": "a hook: renders nothing",
  "liquid-glass":
    "display: a surface; its forced rule is the theme's .glass, unchanged (decision 10)",
  kbd: "display: words in a box, legible in the mode",
  card: "display: a surface whose content carries the meaning",
  separator: "display: a hairline, decorative",
  avatar: "display: an image or initials, legible",
  alert: "display: words and an icon shape carry its kind (memo §4.2)",
  badge: "display: words carry its meaning",
  empty: "display: words and an icon",
  skeleton: "display: decorative bars; status announces the wait (decision 1)",
  spinner: "display: a shape drawn in currentColor",
  status: "display: words, and a live region",
  label:
    "display: its disabled twins are read through input's and checkbox's cases (decision 9)",
  field:
    "display: its disabled twins are read through input's and checkbox's cases (decision 9)",
  message: "display: words in a bubble",
  marker: "display: words and a hairline",
  stage: "display: an expressive ground, words on it",
  "proof-band": "display: figures in words",
  "name-strip": "display: names in words",
};

/**
 * 022az, from 029's change re-check, R3: whether a source draws under
 * forced colours by a Tailwind `forced-colors:` variant in a class string.
 * Comments (`/* … *\/`, `//` to the line's end, `<!-- … -->`) are left out
 * first, so prose about the media query does not count. The variant must
 * stand where a class starts (after a space, a quote, a backtick, or
 * another variant's colon) and be followed by its utility, so
 * `(forced-colors: active)`, a media query, does not count either.
 */
export function namesForcedColours(source: string): boolean {
  const code = source
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    // A `//` after a colon (a URL's) or inside quotes' first character is not a comment.
    .replace(/(^|[^:"'`\\])\/\/.*$/gm, "$1");
  return /(?:^|[\s"'`:])forced-colors:(?=[^\s:])/m.test(code);
}

/**
 * Test 6's second check runs on the items whose source draws with a
 * `forced-colors:` class (the items `028` changes), derived from their
 * files (022az: classes, not comments).
 */
export const CHANGED_ITEMS: string[] = (() => {
  const registry = JSON.parse(readFileSync("registry.json", "utf8")) as {
    items: { name: string; files?: { path: string }[] }[];
  };
  return registry.items
    .filter((i) =>
      (i.files ?? []).some((f) =>
        namesForcedColours(readFileSync(f.path, "utf8")),
      ),
    )
    .map((i) => i.name);
})();
