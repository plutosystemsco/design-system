/**
 * 031b decision 17, tests 7 to 13: transparency signifies depth, read in
 * the browser. Only a layer above other content may be translucent: the
 * glass, the scrim, and an overlay surface's shadow through
 * `shadow-elevation`. Everything else is solid or unfilled, at rest, on
 * hover and on focus, once every finite animation has ended.
 *
 * a, d, e and g run in every project; b, c and f in the Chromium projects,
 * for the walk's cost, with at-rest coverage in every engine. None runs
 * under forced colours (decision 4).
 */
import type { Frame, Locator, Page } from "@playwright/test";
import { expect, test } from "../test.ts";
import { onlyProjects } from "./engines.ts";
import { allowed, line, outside, settled, translucent } from "./depth.ts";
import { COMPONENT_PAGES, cssColour, open, PAGES } from "./pages.ts";

const WALK = ["chromium-light", "chromium-dark"];
const WALK_REASON = "the walk's cost; at-rest coverage in every engine";

/** Every frame of the page, the page's own first. */
const frames = (page: Page): (Page | Frame)[] => [
  page,
  ...page.frames().filter((f) => f !== page.mainFrame()),
];

async function nothingOutside(page: Page, what: string) {
  await settled(page);
  const found: string[] = [];
  for (const f of frames(page)) {
    await f.waitForLoadState("load").catch(() => undefined);
    await settled(f).catch(() => undefined);
    // A child frame may go while it is read; the page's own read never
    // fails quietly (the change review's finding 7).
    found.push(
      ...(await (f === page ? outside(f) : outside(f).catch(() => []))),
    );
  }
  expect(found, what).toEqual([]);
}

const itemOf = (path: string) => /^\/components\/([^/]+)\/$/.exec(path)?.[1];
const details = (path: string) => {
  const item = itemOf(path);
  return item ? { annotation: [{ type: "item", description: item }] } : {};
};

test.describe("031b test 8, a: every page at rest", () => {
  for (const width of [1440, 390])
    for (const path of PAGES)
      test(
        `${path} at ${width}: nothing is translucent outside a layer`,
        details(path),
        async ({ page }) => {
          await page.setViewportSize({ width, height: 900 });
          await open(page, path);
          await page.mouse.move(0, 899);
          await nothingOutside(page, `${path} at ${width}`);
        },
      );
});

/** The interactive controls of the example stages, in document order. */
const CONTROLS =
  'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="tab"], [role="checkbox"], [role="switch"], [role="radio"], [role="slider"], [role="combobox"], [tabindex="0"]';

async function drive(page: Page, path: string) {
  const faults: string[] = [];
  const read = async (step: string) => {
    await settled(page);
    for (const f of frames(page))
      for (const l of await (f === page
        ? outside(f)
        : outside(f).catch(() => [])))
        faults.push(`${step}: ${l}`);
  };
  await read("at rest");
  const stages = page.locator('[data-slot="frame-stage"]');
  for (let s = 0; s < (await stages.count()); s++) {
    const controls = stages.nth(s).locator(CONTROLS);
    for (let c = 0; c < (await controls.count()); c++) {
      const control = controls.nth(c);
      if (!(await control.isVisible().catch(() => false))) continue;
      const label = `stage ${s + 1}, control ${c + 1}`;
      await control.hover({ timeout: 2000 }).catch(() => undefined);
      await read(`${label} hovered`);
      await control.focus({ timeout: 2000 }).catch(() => undefined);
      await read(`${label} focused`);
      const popup =
        (await control
          .getAttribute("aria-haspopup", { timeout: 2000 })
          .catch(() => null)) ??
        (await control
          .getAttribute("aria-controls", { timeout: 2000 })
          .catch(() => null));
      if (popup) {
        await control.click({ timeout: 2000 }).catch(() => undefined);
        await read(`${label} opened`);
        const layer = page.locator('[data-layer="surface"]').last();
        if (await layer.isVisible().catch(() => false)) {
          const inner = layer.locator(
            '[role^="menuitem"], button, a[href], [role="option"]',
          );
          for (let i = 0; i < Math.min(await inner.count(), 6); i++) {
            await inner
              .nth(i)
              .hover({ timeout: 1000 })
              .catch(() => undefined);
            await read(`${label} opened, inner ${i + 1} hovered`);
          }
        }
        await page.keyboard.press("Escape");
        await page.keyboard.press("Escape");
      }
    }
  }
  expect([...new Set(faults)], path).toEqual([]);
}

test.describe("031b test 9, b: each item's examples, driven", () => {
  onlyProjects(WALK, WALK_REASON);
  test.describe.configure({ timeout: 240_000 });
  for (const path of COMPONENT_PAGES)
    test(
      `${itemOf(path)}: its examples, driven`,
      details(path),
      async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await open(page, path);
        await drive(page, path);
      },
    );
});

test.describe("031b test 10, c: the charts", () => {
  onlyProjects(WALK, WALK_REASON);
  test(
    "each chart's plot, hovered at its middle, draws its highlight solid",
    details("/components/chart/"),
    async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, "/components/chart/");
      const plots = page.locator('[data-slot="chart"] svg');
      const n = await plots.count();
      expect(n).toBeGreaterThan(0);
      const faults: string[] = [];
      for (let i = 0; i < n; i++) {
        const plot = plots.nth(i);
        if (!(await plot.isVisible())) continue;
        await plot.scrollIntoViewIfNeeded();
        const box = (await plot.boundingBox())!;
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.waitForTimeout(200);
        await settled(page);
        faults.push(
          ...(await outside(page)).map((l) => `chart ${i + 1}: ${l}`),
        );
      }
      expect(faults).toEqual([]);
    },
  );
});

/**
 * Decision 2: a declared root is out of flow, or its nearest positioned
 * ancestor other than itself is out of flow, paints nothing, and is the
 * item's own wrapper.
 */
const WRAPPERS = [
  "[data-bits-floating-content-wrapper]",
  '[data-slot="dialog-positioner"]',
  '[data-slot="sheet-positioner"]',
  '[data-slot="alert-dialog-positioner"]',
  // The toaster's fixed region, which holds each toast and the more-line.
  '[data-slot="toaster"]',
  // LayerChart's tooltip container, which positions `chart-tooltip`.
  ".lc-tooltip-root",
  '[data-slot="tooltip-root"]',
];

function layerFaults(target: Page | Frame, wrappers: string[]) {
  return target.evaluate((wrappers) => {
    const clear = (c: string) =>
      c === "transparent" || /,\s*0\)$|\/\s*0\)$/.test(c);
    const out: string[] = [];
    for (const el of document.querySelectorAll("[data-layer]")) {
      const kind = el.getAttribute("data-layer");
      const name = `${el.tagName.toLowerCase()}[${el.getAttribute("data-slot") ?? ""}][data-layer=${kind}]`;
      if (kind !== "scrim" && kind !== "surface") {
        out.push(`${name}: not scrim or surface`);
        continue;
      }
      const own = getComputedStyle(el).position;
      if (own === "fixed" || own === "absolute" || own === "sticky") continue;
      let p: Element | null = el.parentElement;
      while (p && getComputedStyle(p).position === "static")
        p = p.parentElement;
      if (!p) {
        out.push(`${name}: in flow, under no positioned ancestor`);
        continue;
      }
      const s = getComputedStyle(p);
      const pos = s.position;
      const wrapper = wrappers.some((w) => p!.matches(w));
      const paints =
        !clear(s.backgroundColor) ||
        s.backgroundImage !== "none" ||
        (s.boxShadow !== "none" && s.boxShadow !== "") ||
        ["top", "right", "bottom", "left"].some(
          (side) =>
            parseFloat(s.getPropertyValue(`border-${side}-width`)) > 0 &&
            !clear(s.getPropertyValue(`border-${side}-color`)),
        );
      if (
        !(pos === "fixed" || pos === "absolute" || pos === "sticky") ||
        paints ||
        !wrapper
      )
        out.push(
          `${name}: in flow (${own}); its positioned ancestor ${p.tagName.toLowerCase()}[${p.getAttribute("data-slot") ?? p.getAttribute("class")?.slice(0, 30) ?? ""}] is ${pos}${paints ? ", painted" : ""}${wrapper ? "" : ", not the item's wrapper"}`,
        );
    }
    return out;
  }, wrappers);
}

/** The overlays, each opened from its page's first example: its scrim and surface. */
const OVERLAYS: { item: string; trigger: string; scrim: boolean }[] = [
  { item: "dialog", trigger: "button", scrim: true },
  { item: "sheet", trigger: "button", scrim: true },
  { item: "alert-dialog", trigger: "button", scrim: true },
  { item: "popover", trigger: "button", scrim: false },
  { item: "dropdown-menu", trigger: "button", scrim: false },
];

test.describe("031b test 11, d: every layer declares itself, and every declared root is a layer", () => {
  for (const { item, trigger, scrim } of OVERLAYS)
    test(
      `${item}: opened, its surface declares itself${scrim ? ", and its scrim" : ""}`,
      details(`/components/${item}/`),
      async ({ page }) => {
        await open(page, `/components/${item}/`);
        await page
          .locator('[data-slot="frame-stage"]')
          .first()
          .locator(trigger)
          .first()
          .click();
        const content = page.locator(`[data-slot="${item}-content"]`).first();
        await expect(content).toBeVisible();
        await expect(content).toHaveAttribute("data-layer", "surface");
        if (scrim)
          await expect(
            page.locator(`[data-slot="${item}-overlay"]`).first(),
          ).toHaveAttribute("data-layer", "scrim");
        await settled(page);
        expect(await layerFaults(page, WRAPPERS)).toEqual([]);
      },
    );

  test(
    "tooltip: opened, its surface declares itself",
    details("/components/tooltip/"),
    async ({ page }) => {
      await open(page, "/components/tooltip/");
      await page
        .locator('[data-slot="frame-stage"]')
        .first()
        .locator('[data-slot="tooltip-trigger"]')
        .first()
        .focus();
      const content = page.locator('[data-slot="tooltip-content"]').first();
      await expect(content).toBeVisible();
      await expect(content).toHaveAttribute("data-layer", "surface");
      expect(await layerFaults(page, WRAPPERS)).toEqual([]);
    },
  );

  test(
    "chart: its tooltip declares itself",
    details("/components/chart/"),
    async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await open(page, "/components/chart/");
      const plot = page.locator('[data-slot="chart"] svg').first();
      await plot.scrollIntoViewIfNeeded();
      const box = (await plot.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      const tip = page.locator('[data-slot="chart-tooltip"]').first();
      await expect(tip).toBeVisible();
      await expect(tip).toHaveAttribute("data-layer", "surface");
      expect(await layerFaults(page, WRAPPERS)).toEqual([]);
    },
  );

  test(
    "toast: each kind's root declares itself, in the toaster; a specimen declares none",
    details("/components/toast/"),
    async ({ page }) => {
      await open(page, "/components/toast/");
      const raise = page.locator(
        '[data-slot="frame"][data-example="raise"] [data-slot="frame-stage"] button',
      );
      const n = await raise.count();
      expect(n).toBeGreaterThan(2);
      for (let i = 0; i < n; i++) await raise.nth(i).click();
      const drawn = page.locator('[data-slot="toaster"] [data-slot="toast"]');
      await expect(drawn.first()).toBeVisible();
      // Read in one pass: a success or info toast leaves after 6 s, so one
      // read per toast can lose a toast between the list and the read.
      const layers = await drawn.evaluateAll((roots) =>
        roots.map((root) => root.getAttribute("data-layer")),
      );
      expect(layers.length).toBeGreaterThan(0);
      expect(
        layers.every((layer) => layer === "surface"),
        `${layers}`,
      ).toBe(true);
      // The kinds example's specimens are pictures on the page: no layer.
      const specimens = page.locator(
        '[data-slot="frame"][data-example="kinds"] [data-slot="toast"]',
      );
      expect(await specimens.count()).toBe(5);
      for (const root of await specimens.all())
        await expect(root).not.toHaveAttribute("data-layer");
      await settled(page);
      expect(await layerFaults(page, WRAPPERS)).toEqual([]);
    },
  );

  for (const path of PAGES)
    test(
      `${path}: every declared root is above something`,
      details(path),
      async ({ page }) => {
        await open(page, path);
        const faults: string[] = [];
        for (const f of frames(page))
          faults.push(...(await layerFaults(f, WRAPPERS).catch(() => [])));
        expect(faults).toEqual([]);
      },
    );

  // The out-of-flow half, proven: each scratch root fails it.
  test("an in-flow root, and a relative root in a page-level transparent box, fail", async ({
    page,
  }) => {
    await open(page, "/components/button/");
    await page.evaluate(() => {
      const a = document.createElement("div");
      a.setAttribute("data-slot", "probe-in-flow");
      a.setAttribute("data-layer", "scrim");
      document.querySelector("main")!.append(a);
      const box = document.createElement("div");
      box.style.cssText = "position:absolute;inset:0";
      const b = document.createElement("div");
      b.setAttribute("data-slot", "probe-relative");
      b.setAttribute("data-layer", "surface");
      b.style.position = "relative";
      box.append(b);
      document.querySelector("main")!.append(box);
    });
    const faults = await layerFaults(page, WRAPPERS);
    expect(faults.some((f) => f.startsWith("div[probe-in-flow]"))).toBe(true);
    expect(faults.some((f) => f.startsWith("div[probe-relative]"))).toBe(true);
  });
});

test.describe("031b test 12, e: placeholders", () => {
  for (const path of COMPONENT_PAGES)
    test(
      `${path}: every placeholder in a stage is solid`,
      details(path),
      async ({ page }) => {
        await open(page, path);
        const faults = await page.evaluate(() => {
          const out: string[] = [];
          for (const el of document.querySelectorAll(
            '[data-slot="frame-stage"] input[placeholder], [data-slot="frame-stage"] textarea[placeholder]',
          )) {
            const c = getComputedStyle(el, "::placeholder").color;
            const slash = /\/\s*([\d.]+%?)\)$/.exec(c)?.[1];
            const parts = /^rgba\(([^)]*)\)$/.exec(c)?.[1]?.split(",");
            const a = slash
              ? slash.endsWith("%")
                ? parseFloat(slash) / 100
                : parseFloat(slash)
              : parts?.length === 4
                ? parseFloat(parts[3]!)
                : 1;
            if (a !== 1)
              out.push(
                `${el.getAttribute("data-slot") ?? el.tagName}[${el.getAttribute("placeholder")}] ${c}`,
              );
          }
          return out;
        });
        expect(faults).toEqual([]);
      },
    );
});

/** The disabled controls of the stages, as 028's assertion E finds them. */
const DISABLED =
  'button:disabled, input:disabled, select:disabled, textarea:disabled, [aria-disabled="true"], :is([role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="tab"], [role="radio"], [role="checkbox"], [role="switch"], [role="button"], [role="link"], a)[data-disabled]:not([data-disabled="false"])';

/** A control's drawn colours, each as hex: text, each drawn edge, and its fill. */
async function drawn(el: Locator) {
  return el.evaluate((e) => {
    const s = getComputedStyle(e);
    const edges = ["top", "right", "bottom", "left"]
      .filter(
        (side) =>
          parseFloat(s.getPropertyValue(`border-${side}-width`)) > 0 &&
          s.getPropertyValue(`border-${side}-style`) !== "none",
      )
      .map((side) => s.getPropertyValue(`border-${side}-color`));
    return { color: s.color, edges, fill: s.backgroundColor };
  });
}

test.describe("031b test 13, f: disabled colours hold", () => {
  onlyProjects(WALK, WALK_REASON);
  // The items whose example stages hold a disabled control at rest, and
  // dropdown-menu, whose menus are opened to read their disabled items. The
  // other disabled items (field, input-group, sidebar) show none on their
  // pages; they share these items' classes, and 028's forced cases and test
  // 16 read their source.
  const ITEMS = [
    "accordion",
    "button",
    "checkbox",
    "input",
    "input-otp",
    "label",
    "native-select",
    "radio-group",
    "switch",
    "tabs",
    "textarea",
    "toggle",
    "toggle-group",
    "search-field",
    "dropdown-menu",
  ];
  for (const item of ITEMS)
    test(
      `${item}: a disabled control draws in the disabled roles, at rest and hovered`,
      details(`/components/${item}/`),
      async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 });
        await open(page, `/components/${item}/`);
        const hex = await import("./pages.ts").then((m) => m.colourToHex);
        const stage = page.locator('[data-slot="frame-stage"]');
        const controls = stage.locator(DISABLED);
        const n = await controls.count();
        const faults: string[] = [];
        let read = 0;
        const readOne = async (el: Locator, i: number) => {
          if (!(await el.isVisible())) return;
          const group = el.locator(
            'xpath=ancestor::*[@data-slot="input-group"][1]',
          );
          const role = async (name: string) => cssColour(el, `--${name}`);
          const [fg, edge, fill, card, ground] = await Promise.all(
            [
              "disabled-foreground",
              "disabled-edge",
              "disabled",
              "card",
              "background",
            ].map(role),
          );
          const name = `${item} ${i + 1} (${await el.evaluate((e) => e.getAttribute("data-slot") ?? e.tagName.toLowerCase())})`;
          const check = async (when: string) => {
            const d = await drawn(el);
            const color = hex(d.color);
            const text = await el.evaluate(
              (e) =>
                (e.textContent ?? "").trim().length > 0 ||
                !!e.querySelector("svg"),
            );
            if (text && ![fg, ground].includes(color))
              faults.push(
                `${name} ${when}: text ${color}, not disabled-foreground ${fg}`,
              );
            // The visual review's M2: a child that sets its own colour, such
            // as a menu item's shortcut, is drawn disabled too.
            const kids = await el.evaluate((e) =>
              [...e.querySelectorAll("*")]
                .filter(
                  (k) =>
                    k.getBoundingClientRect().width > 0 &&
                    [...k.childNodes].some(
                      (c) => c.nodeType === 3 && (c.textContent ?? "").trim(),
                    ),
                )
                .map((k) => ({
                  what: k.getAttribute("data-slot") ?? k.tagName.toLowerCase(),
                  color: getComputedStyle(k).color,
                })),
            );
            for (const k of kids)
              if (![fg, ground].includes(hex(k.color)))
                faults.push(
                  `${name} ${when}: ${k.what} text ${hex(k.color)}, not disabled-foreground ${fg}`,
                );
            for (const c of d.edges.map(hex))
              if (!c.endsWith("00") || c.length !== 9)
                if (![edge, fg].includes(c))
                  faults.push(
                    `${name} ${when}: edge ${c}, not disabled-edge ${edge}`,
                  );
            const f = hex(d.fill);
            const clear = f.length === 9 && f.endsWith("00");
            if (!clear && ![fill, fg, edge, card, ground].includes(f))
              faults.push(`${name} ${when}: fill ${f}, not disabled ${fill}`);
            // The visual review's M3, the design lead's ruling: an on,
            // disabled switch is drawn as a disabled checked checkbox is: a
            // disabled track, the disabled edge, a disabled-foreground thumb.
            const on = await el.evaluate((e) => {
              if (
                e.getAttribute("data-slot") !== "switch" ||
                e.getAttribute("data-state") !== "checked"
              )
                return null;
              const thumb = e.querySelector('[data-slot="switch-thumb"]');
              return {
                thumb: thumb ? getComputedStyle(thumb).backgroundColor : "",
              };
            });
            if (on) {
              if (f !== fill)
                faults.push(
                  `${name} ${when}: on, its track ${f}, not disabled ${fill}`,
                );
              const de = d.edges.map(hex);
              if (de.length !== 4 || de.some((c) => c !== edge))
                faults.push(
                  `${name} ${when}: on, its edge ${de.join(", ") || "none"}, not disabled-edge ${edge} all round`,
                );
              if (hex(on.thumb) !== fg)
                faults.push(
                  `${name} ${when}: on, its thumb ${hex(on.thumb)}, not disabled-foreground ${fg}`,
                );
            }
            // The change review's finding 1: inside an input-group the group
            // draws the control's box, so the group takes the disabled fill
            // and edge, and the control paints nothing of its own.
            if (await group.count()) {
              if (!clear)
                faults.push(
                  `${name} ${when}: fill ${f} inside its group; the group draws the fill`,
                );
              const g = await drawn(group);
              const gf = hex(g.fill);
              if (gf !== fill)
                faults.push(
                  `${name} ${when}: its group's fill ${gf}, not disabled ${fill}`,
                );
              const ge = g.edges.map(hex).filter((c) => c !== edge);
              if (!g.edges.length || ge.length)
                faults.push(
                  `${name} ${when}: its group's edge ${ge.join(", ") || "none"}, not disabled-edge ${edge}`,
                );
            }
          };
          await check("at rest");
          await el.hover({ force: true, timeout: 2000 }).catch(() => undefined);
          await page.waitForTimeout(250);
          await settled(page);
          await check("hovered");
          read++;
        };
        for (let i = 0; i < n; i++) await readOne(controls.nth(i), i);
        // The visual review's M2: a menu's disabled items, each opened from
        // its trigger on the stage.
        const triggers = stage.locator('[data-slot="dropdown-menu-trigger"]');
        for (let t = 0; t < (await triggers.count()); t++) {
          await triggers.nth(t).click();
          const menu = page.locator('[data-slot="dropdown-menu-content"]');
          await menu.waitFor();
          await settled(page);
          const items = menu.locator(DISABLED);
          for (let i = 0; i < (await items.count()); i++)
            await readOne(items.nth(i), i);
          await page.keyboard.press("Escape");
          await menu.waitFor({ state: "detached" });
        }
        // A label the items draw disabled: after a disabled `peer` control
        // (`peer-disabled:`), or in a disabled field (`group-data-[disabled=true]`).
        const labels = await stage
          .locator("label")
          .evaluateAll((els) =>
            els
              .map((l, i) =>
                l.matches('.peer:disabled ~ *, [data-disabled="true"] *')
                  ? i
                  : -1,
              )
              .filter((i) => i >= 0),
          );
        for (const i of labels) {
          const l = stage.locator("label").nth(i);
          if (!(await l.isVisible())) continue;
          const fg = await cssColour(l, "--disabled-foreground");
          const color = hex(await l.evaluate((e) => getComputedStyle(e).color));
          if (color !== fg)
            faults.push(
              `${item} label ${i + 1}: text ${color}, not disabled-foreground ${fg}`,
            );
        }
        expect(
          read,
          `${item}: its stages hold a disabled control`,
        ).toBeGreaterThan(0);
        expect(faults).toEqual([]);
      },
    );
});

/**
 * Test 7, g: the probes. Each translucent child injected into an example
 * stage is found exactly once; a scrim's own fill is not; a translucent
 * child inside a scrim is.
 */
test.describe("031b test 7, g: the probes", () => {
  const PROBES: [string, string][] = [
    [
      "a bg-foreground/50 fill",
      "background-color: color-mix(in oklab, var(--foreground) 50%, transparent)",
    ],
    ["opacity 0.5", "opacity: 0.5"],
    [
      "a backdrop filter",
      "backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px)",
    ],
    ["a shadow", "box-shadow: 0 2px 4px rgb(0 0 0 / 0.2)"],
    ["a 10% border", "border: 1px solid rgb(11 15 23 / 0.1)"],
  ];
  for (const [what, css] of PROBES)
    test(`${what} is found exactly once`, async ({ page }) => {
      await open(page, "/components/button/");
      await settled(page);
      expect(await outside(page), "before the probe").toEqual([]);
      await page.evaluate((css) => {
        const probe = document.createElement("span");
        probe.setAttribute("data-slot", "probe");
        probe.setAttribute("style", `display: inline-block; ${css}`);
        probe.textContent = "probe";
        document.querySelector('[data-slot="frame-stage"]')!.append(probe);
      }, css);
      const found = (await translucent(page)).filter(
        (f) => !allowed(f) && f.element === "span[probe]",
      );
      // A border is one thing, drawn on four sides.
      const things = new Set(
        found.map((f) => f.property.replace(/^border-\w+-color$/, "border")),
      );
      expect([...things], found.map(line).join("\n")).toHaveLength(1);
    });

  test("a scrim's own fill is allowed; a translucent child inside it is found", async ({
    page,
  }) => {
    await open(page, "/components/button/");
    await page.evaluate(() => {
      const scrim = document.createElement("div");
      scrim.setAttribute("data-slot", "probe-scrim");
      scrim.setAttribute("data-layer", "scrim");
      scrim.setAttribute(
        "style",
        "position: absolute; inset: 0; background-color: rgb(0 0 0 / 0.4)",
      );
      const child = document.createElement("span");
      child.setAttribute("data-slot", "probe-child");
      child.setAttribute("style", "background-color: rgb(0 0 0 / 0.4)");
      child.textContent = "child";
      scrim.append(child);
      document.querySelector('[data-slot="frame-stage"]')!.append(scrim);
    });
    const all = await translucent(page);
    const scrim = all.filter((f) => f.element === "div[probe-scrim]");
    expect(scrim.length).toBe(1);
    expect(allowed(scrim[0]!)).toBe(true);
    const child = all.filter(
      (f) => f.element === "span[probe-child]" && !allowed(f),
    );
    expect(child.length).toBe(1);
  });
});
