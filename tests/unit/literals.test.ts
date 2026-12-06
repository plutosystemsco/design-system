import { describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  itemFiles,
  itemProfiles,
  lintFiles,
  lintText,
  loadRules,
  SYNTAX_COLOUR,
} from "../../scripts/lint-literals.ts";
import * as lint from "../../scripts/lint-literals.ts";

const rules = loadRules();

// L1 to L21 are the lint's rules, numbered in scripts/lint-literals.ts. R14 is
// a row of 002's rule table.

/**
 * 031 decision 4: 375 files, as theme gains contrast.svelte.ts and
 * contrast-toggle.svelte.
 * 027b test 4: 373 files, as pagination (3), search-field (2) and tag (3) add 8.
 * 027a test 4: 359 files, as link, button-group and progress add 2 each.
 * 026 decision 1, test 40: 365 files, merged after 027a, as toast adds its six.
 * 020 decision 5: 353 files, as theme gains stored.ts.
 * 013 decisions 5 and 16: 352 files, as highlighter grows from 1 file to 29
 * (its 24 query files among them) and code-editor gains its highlighting.
 * "Frost only, no lens" (decisions.md, 2026-11-07): 323 files, as liquid-glass
 * loses glass-lens.svelte.
 * 011 decision 8: 324 files, 010's 321 plus liquid-glass (3).
 * 010 decision 1: 321 files, 009's 302 plus the nine compositions (two each)
 * and product-home's page (1).
 * 009 decision 10: 302 files, 007's 301 plus read-token (1).
 * 007 decision 7: 301 files, 006's 300 plus code-languages (1).
 * 006 decision 13: 300 files, 005's 286 plus the 14 of app-shell (9) and
 * chat (5).
 */
const FILE_COUNT = 375;

describe("the item files", () => {
  const files = itemFiles();

  // 026 test 40: the six toast files are linted.
  test("hold toast's six files", () => {
    for (const f of [
      "toast-queue.ts",
      "toast-words.ts",
      "toast.ts",
      "toaster.svelte",
      "toast.svelte",
      "index.ts",
    ])
      expect(files).toContain(`src/lib/registry/ui/toast/${f}`);
  });

  test(`are the ${FILE_COUNT} files items carry, with no repeats`, () => {
    expect(files).toHaveLength(FILE_COUNT);
    expect(new Set(files).size).toBe(FILE_COUNT);
    for (const file of files) expect(readFileSync(file, "utf8")).toBeTruthy();
  });

  // 011 criterion 7: zero violations, zero exceptions, and L24's one
  // counted allowance, in liquid-glass's pointer-light.ts; 029 T21, L27's
  // one, the readToken probe's colour.
  test("hold 0 literal colours or sizes, and 2 counted allowances (L24, L27)", () => {
    const allowances: ReturnType<typeof lintFiles> = [];
    expect(lintFiles(files, rules, undefined, undefined, allowances)).toEqual(
      [],
    );
    expect(allowances.map((a) => [a.file, a.rule])).toEqual([
      ["src/lib/registry/lib/read-token.ts", "L27"],
      ["src/lib/registry/ui/liquid-glass/pointer-light.ts", "L24"],
    ]);
  });
});

// 027b test 4: batch A's interactive items' eight files are in the lint's
// list, with 0 literals and 0 allowances.
describe("027b test 4: batch A's interactive files", () => {
  const BATCH_B_FILES = [
    "src/lib/registry/ui/pagination/pagination.svelte",
    "src/lib/registry/ui/pagination/pagination-pages.ts",
    "src/lib/registry/ui/pagination/index.ts",
    "src/lib/registry/ui/search-field/search-field.svelte",
    "src/lib/registry/ui/search-field/index.ts",
    "src/lib/registry/ui/tag/tag-group.svelte",
    "src/lib/registry/ui/tag/tag.svelte",
    "src/lib/registry/ui/tag/index.ts",
  ];

  test("are linted, with 0 literals and 0 allowances", () => {
    const files = itemFiles();
    for (const f of BATCH_B_FILES) expect(files, f).toContain(f);
    const allowances: ReturnType<typeof lintFiles> = [];
    expect(
      lintFiles(BATCH_B_FILES, rules, undefined, undefined, allowances),
    ).toEqual([]);
    expect(allowances).toEqual([]);
  });
});

// 027a test 4: batch A's six files are in the lint's list, with 0 literals
// and 0 allowances.
describe("027a test 4: batch A's files", () => {
  const BATCH_A_FILES = [
    "src/lib/registry/ui/link/link.svelte",
    "src/lib/registry/ui/link/index.ts",
    "src/lib/registry/ui/button-group/button-group.svelte",
    "src/lib/registry/ui/button-group/index.ts",
    "src/lib/registry/ui/progress/progress.svelte",
    "src/lib/registry/ui/progress/index.ts",
  ];

  test("are linted, with 0 literals and 0 allowances", () => {
    const files = itemFiles();
    for (const f of BATCH_A_FILES) expect(files, f).toContain(f);
    const allowances: ReturnType<typeof lintFiles> = [];
    expect(
      lintFiles(BATCH_A_FILES, rules, undefined, undefined, allowances),
    ).toEqual([]);
    expect(allowances).toEqual([]);
  });
});

/** A sample: raw text, or a class linted inside `<span class="…">`, with a file name. */
type Sample =
  string | { cls: string; file?: string } | { text: string; file?: string };

function lintSample(sample: Sample) {
  if (typeof sample === "string")
    return lintText(sample, "sample.svelte", rules);
  if ("text" in sample)
    return lintText(sample.text, sample.file ?? "sample.svelte", rules);
  return lintText(
    `<span class="${sample.cls}"></span>`,
    sample.file ?? "sample.svelte",
    rules,
  );
}

function label(sample: Sample): string {
  if (typeof sample === "string") return sample;
  const shown = "text" in sample ? sample.text : sample.cls;
  return sample.file ? `${shown} in ${sample.file}` : shown;
}

// 001 decision 25: 27 bad and 12 good.
const BAD_001: Sample[] = [
  "#14161C",
  "#abc",
  "oklch(0.5 0.2 264)",
  "rgb(0 0 0)",
  { cls: "bg-red-500" },
  { cls: "text-white" },
  { cls: "p-[13px]" },
  { cls: "text-[#fff]" },
  "<style>\n\tp { color: red; }\n</style>",
  '<span style="margin: 4px"></span>',
  { cls: "p-5" },
  { cls: "gap-1.5" },
  { cls: "mt-px" },
  { cls: "hover:-mx-7" },
  { cls: "font-black" },
  { cls: "leading-7" },
  { cls: "[margin:13px]" },
  { cls: "[color:red]" },
  { cls: "bg-[red]" },
  { cls: "bg-[color-mix(in_srgb,red,blue)]" },
  { cls: "bg-black/[.5]" },
  '<span {...{ style: "margin: 13px" }}></span>',
  'el.style.margin = "13px";',
  { cls: "inset-shadow-red-500" },
  { cls: "text-shadow-black" },
  { cls: "duration-300" },
  { cls: "delay-150" },
];
const GOOD_001: Sample[] = [
  { cls: "p-4" },
  { cls: "gap-(--mark-gap)" },
  { cls: "mx-auto" },
  { cls: "bg-mark-1" },
  { cls: "bg-current" },
  { cls: "size-(--mark-dot)" },
  { cls: "font-bold" },
  { cls: "leading-none" },
  { text: 'import { cn } from "#lib/utils";' },
  { text: "{#each items as item}{item}{/each}" },
  { cls: "space-x-reverse" },
  { cls: "duration-(--motion-micro)" },
];

// 002 decision 21: 32 new bad and 24 new good.
const BAD_002: Sample[] = [
  { cls: "focus-visible:ring-ring/50" },
  { cls: "bg-input/30" },
  { cls: "hover:bg-primary/80" },
  { cls: "text-foreground/60" },
  { cls: "border-destructive/50" },
  { cls: "dark:text-muted-foreground" },
  { cls: "dark:bg-destructive/10" },
  { cls: "bg-destructive/20" },
  { cls: "ring-1" },
  { cls: "ring-offset-2" },
  { cls: "outline-none" },
  { cls: "outline-hidden" },
  { cls: "shadow-2xl" },
  { cls: "shadow-sm" },
  { cls: "drop-shadow-md" },
  { cls: "supports-backdrop-filter:backdrop-blur-xs" },
  { cls: "h-9" },
  { cls: "size-3.5" },
  { cls: "min-w-36" },
  { cls: "w-px" },
  { cls: "text-lg" },
  { cls: "tracking-tight" },
  { cls: "animate-pulse" },
  { cls: "data-open:animate-in" },
  { cls: "zoom-in-95" },
  { cls: "animate-caret-blink" },
  { cls: "rounded-full", file: "card.svelte" },
  { cls: "cn-font-heading" },
  { cls: "focus-visible:focus-ring-none", file: "input.svelte" },
  { cls: "border-l-4" },
  { cls: "border-2" },
  { cls: "w-11" },
];
// 029 decision 9 retires 002's four sanctioned tints: they are BAD_029.
const GOOD_002: Sample[] = [
  // 031b decision 15, D4: a layer's paint passes only on its declared layer.
  { text: '<div data-layer="surface" class="shadow-elevation"></div>' },
  { text: '<div data-layer="scrim" class="bg-scrim"></div>' },
  { cls: "has-[:focus-visible]:focus-ring", file: "input-otp.svelte" },
  { cls: "focus-visible:focus-ring-none", file: "input-group-input.svelte" },
  { cls: "h-lh" },
  { cls: "size-4" },
  { cls: "min-h-16" },
  { cls: "max-w-xs" },
  { cls: "w-full" },
  { cls: "text-5xl" },
  { cls: "tracking-section" },
  { cls: "data-open:animate-enter" },
  { cls: "data-closed:animate-exit" },
  { cls: "animate-spin" },
  { cls: "rounded-full", file: "four-dot.svelte" },
  { cls: "aria-invalid:border-destructive" },
  { cls: "text-destructive" },
  { cls: "h-(--line-width)" },
  { cls: "border-b-(length:--focus-width)" },
  { cls: "border-0" },
];

// 5 more bad and 3 more good.
const BAD_ADDED: Sample[] = [
  { cls: "focus-visible:focus-ring", file: "button.svelte" },
  { cls: "inset-x-3.5" },
  { cls: "bg-(--color-red-500)" },
  { text: '<svg><path fill="red" /></svg>' },
  { cls: "data-open:scale-95" },
];
const GOOD_ADDED: Sample[] = [
  { cls: "active:translate-y-px" },
  { cls: "top-1/2" },
  { cls: "inset-0" },
];

// 003 decision 19: three block strings, each linted as a class.
const GOOD_003: Sample[] = [
  { cls: "Enter an email address like name@example.com" },
  { cls: "That code is not right. Check the email, or send a new code." },
  { cls: "Go to the home page" },
];

// 004 decision 15: L20, an injected stylesheet; L21, CSS values in a theme
// file; and the two allowlist additions for code-block's ring.
const BAD_004: Sample[] = [
  { text: '<svelte:element this="style" />' },
  { text: '<svelte:element this={"style"} />' },
  { text: 'const theme = { fontSize: "13px" };', file: "theme.ts" },
  { text: 'const theme = { color: "red" };', file: "theme.ts" },
  {
    cls: "has-[[data-slot=code-block-content]:focus-visible]:focus-ring",
    file: "card.svelte",
  },
  { cls: "focus-visible:focus-ring-none", file: "card.svelte" },
];
const GOOD_004: Sample[] = [
  {
    text: 'const theme = { outline: "var(--focus-width) solid var(--ring)" };',
    file: "theme.ts",
  },
  {
    text: 'const theme = { padding: "0 calc(var(--spacing) * 2)" };',
    file: "theme.ts",
  },
  {
    text: 'const theme = { textDecoration: "underline wavy" };',
    file: "theme.ts",
  },
  {
    cls: "has-[[data-slot=code-block-content]:focus-visible]:focus-ring",
    file: "code-block.svelte",
  },
  { cls: "focus-visible:focus-ring-none", file: "code-block-content.svelte" },
];

// 006 decision 4: 002's R14 list gains `mark-entrance`, a @utility of its own
// name, which the animate-* rule does not see; an animate-* spelling of the
// dock is still flagged.
const BAD_006: Sample[] = [{ cls: "animate-mark-dock" }];
const GOOD_006: Sample[] = [{ cls: "mark-entrance", file: "four-dot.svelte" }];
// 008 decision 5: `mark-reveal`, the hover reveal, joins the list.
const GOOD_008: Sample[] = [
  { cls: "mark-reveal", file: "app-shell-footer.svelte" },
];

// 007 decision 3: L19, a syntax colour in any form; the code role's class
// stays allowed. 013 decision 12 moves the samples to its own names.
const BAD_007: Sample[] = [
  { cls: "text-syntax-violet" },
  { cls: "text-(--syntax-blue)" },
  { text: 'const theme = { color: "var(--syntax-navy)" };', file: "theme.ts" },
];
const GOOD_007: Sample[] = [{ cls: "text-code-number" }];

// 014 decision 9: L19 also names the two code grounds; an item reaches them
// through the code map's classes or variables alone.
const BAD_014: Sample[] = [
  { cls: "bg-syntax-ground" },
  { cls: "bg-(--syntax-active-line)" },
  {
    text: 'const theme = { background: "var(--syntax-ground)" };',
    file: "theme.ts",
  },
];
const GOOD_014: Sample[] = [
  { cls: "bg-code-background" },
  { cls: "bg-code-active-line" },
];

// 029 T21: the four tints 002 sanctioned, now L1 and L2 like any other.
const BAD_029: Sample[] = [
  { cls: "bg-destructive/10" },
  { cls: "dark:bg-destructive/20" },
  { cls: "bg-success/10" },
  { cls: "dark:bg-success/20" },
];

const BAD = [
  ...BAD_001,
  ...BAD_002,
  ...BAD_029,
  ...BAD_ADDED,
  ...BAD_004,
  ...BAD_006,
  ...BAD_007,
  ...BAD_014,
];
const GOOD = [
  ...GOOD_001,
  ...GOOD_002,
  ...GOOD_ADDED,
  ...GOOD_003,
  ...GOOD_004,
  ...GOOD_006,
  ...GOOD_008,
  ...GOOD_007,
  ...GOOD_014,
];

describe("the lint itself", () => {
  test("reads the palette from tailwindcss/theme.css", () => {
    expect(rules.palettes).toContain("red");
    expect(rules.palettes).toContain("slate");
    expect(rules.palettes.length).toBeGreaterThanOrEqual(22);
  });

  test.each(BAD.map((s) => [label(s), s] as const))("flags %s", (_, sample) => {
    expect(lintSample(sample).length).toBeGreaterThan(0);
  });

  test.each(GOOD.map((s) => [label(s), s] as const))(
    "passes %s",
    (_, sample) => {
      expect(lintSample(sample)).toEqual([]);
    },
  );

  // 029 T21: the four tints move from good to bad: 77 and 52 become 81 and 48.
  test("81 bad samples flagged and 0 of 48 good ones", () => {
    expect(BAD).toHaveLength(81);
    expect(GOOD).toHaveLength(48);
    expect(BAD.filter((s) => lintSample(s).length > 0)).toHaveLength(81);
    expect(GOOD.filter((s) => lintSample(s).length > 0)).toHaveLength(0);
  });

  // L19's three forms each name the rule, and `bg-syntax-orange/10` is L1's.
  test("L19 names its rule on the 3 forms; the tint form is a translucent tint", () => {
    for (const sample of BAD_007)
      expect(lintSample(sample).map((v) => v.rule)).toContain("syntax colour");
    expect(
      lintSample({ cls: "bg-syntax-orange/10" }).map((v) => v.rule),
    ).toEqual(["syntax colour", "translucent tint"]);
  });

  // 013 decision 6: a query file is item source too, read by the text rules.
  test("a .scm query file is read: a syntax colour or a hex in one fails, a query of roles passes", () => {
    expect(
      lintText("; text-syntax-red\n(comment) @comment\n", "x.scm", rules).map(
        (v) => v.rule,
      ),
    ).toContain("syntax colour");
    expect(
      lintText("; #C4581B\n(comment) @comment\n", "x.scm", rules).map(
        (v) => v.rule,
      ),
    ).toContain("hex colour");
    expect(
      lintText(
        '(comment) @comment\n((identifier) @constant (#match? @constant "^[A-Z][A-Z0-9_]+$"))\n["if" "else"] @keyword\n',
        "x.scm",
        rules,
      ),
    ).toEqual([]);
  });

  // 014 decision 9: one pattern for 0.13.0, written once for 014's names and 013's.
  test("L19's pattern is 014 decision 9's, exactly, and names its rule on the 3 new samples", () => {
    expect(SYNTAX_COLOUR.source).toBe(
      "syntax-(?:orange|amber|purple|teal|cyan|violet|blue|navy|green|yellow|plum|red|grey|ink|ground|active-line)\\b",
    );
    expect(SYNTAX_COLOUR.flags).toBe("g");
    for (const sample of BAD_014)
      expect(lintSample(sample).map((v) => v.rule)).toContain("syntax colour");
  });
});

/**
 * 009 decision 9, criterion 5: L22, expressive volume. Its class tokens and
 * the attribute fail in a file of any item whose `meta.modes` is not exactly
 * ["expressive"], and pass in one that is. 012 decision 1 removes the stage
 * and its light from the list: `bloom`, `rim`, `energized`, `veil` and
 * `surface-stage` are no longer utilities.
 */
const L22_CLASSES = [
  "type-display",
  "type-section",
  "type-proof",
  "action-press",
  // 011 decisions 6, 8 and 9: the brand's expressive tools.
  "type-poster",
  "field-1",
  "field-2",
  "field-3",
  "field-4",
  // 031b decision 11: surface-plain leaves the list; it paints nothing.
  "glass",
  // 012 decision 5: the busy edge is expressive volume.
  "busy-edge",
];
const L22_SAMPLES: Sample[] = [
  ...L22_CLASSES.map((cls) => ({ cls })),
  { text: '<section data-mode="expressive"></section>' },
];

describe("L22, expressive volume", () => {
  const lint = (sample: Sample, modes: ("productive" | "expressive")[]) => {
    const [text, file] =
      typeof sample === "string"
        ? [sample, "sample.svelte"]
        : "text" in sample
          ? [sample.text, sample.file ?? "sample.svelte"]
          : [`<span class="${sample.cls}"></span>`, "sample.svelte"];
    return lintText(text, file, rules, modes);
  };

  test("11 class tokens and 1 attribute", () => {
    expect(L22_CLASSES).toHaveLength(11);
    expect(L22_SAMPLES).toHaveLength(12);
  });

  // 012 decision 1: the five removed names are plain words to the lint now.
  test.each(["bloom", "rim", "energized", "veil", "surface-stage"])(
    "passes %s in a productive item: it is no longer L22's",
    (cls) => {
      expect(lint({ cls }, ["productive"])).toEqual([]);
    },
  );

  test.each(L22_SAMPLES.map((s) => [label(s), s] as const))(
    "fails %s in a productive item",
    (_, sample) => {
      expect(lint(sample, ["productive"]).map((v) => v.rule)).toEqual([
        "expressive volume",
      ]);
    },
  );

  test.each(L22_SAMPLES.map((s) => [label(s), s] as const))(
    "fails %s in an item of both modes",
    (_, sample) => {
      expect(
        lint(sample, ["productive", "expressive"]).map((v) => v.rule),
      ).toEqual(["expressive volume"]);
    },
  );

  test.each(L22_SAMPLES.map((s) => [label(s), s] as const))(
    "passes %s in an expressive-only item",
    (_, sample) => {
      expect(lint(sample, ["expressive"])).toEqual([]);
    },
  );

  // Review finding 3: the ordinary ways round the rule. Each is a count of
  // L22 violations in a productive item, in an item of both modes, and none
  // in an expressive-only one.
  const BYPASSES: [string, string, number][] = [
    [
      "five names as keys of a class object; surface-plain is not one (031b)",
      '<div class={{ glass: lit, "field-1": true, "surface-plain": open, "type-poster": busy, "type-display": big, \'action-press\': p }}></div>',
      5,
    ],
    ["an unquoted attribute", "<section data-mode=expressive></section>", 1],
    ["a spread object", '<div {...{ "data-mode": "expressive" }}></div>', 1],
    ["a braced string", '<div data-mode={"expressive"}></div>', 1],
    [
      "a setAttribute call",
      '<script>el.setAttribute("data-mode", mode);</script>',
      1,
    ],
    [
      "a dataset.mode assignment",
      '<script>el.dataset.mode = "expressive";</script>',
      1,
    ],
    [
      "a dataset.mode assignment from a variable",
      "<script>node.dataset.mode = mode;</script>",
      1,
    ],
  ];

  test.each(BYPASSES)("fails %s", (_, text, count) => {
    for (const modes of [
      ["productive"],
      ["productive", "expressive"],
    ] as const) {
      const rules = lint({ text }, [...modes]).map((v) => v.rule);
      expect(rules).toEqual(Array(count).fill("expressive volume"));
    }
    expect(lint({ text }, ["expressive"])).toEqual([]);
  });

  test("reading the mode, or setting it productive, passes", () => {
    for (const text of [
      '<script>const m = el.dataset.mode === "expressive";</script>',
      '<script>el.getAttribute("data-mode");</script>',
      '<div {...{ "data-mode": "productive" }}></div>',
      "<section data-mode=productive></section>",
      "<div class={{ hidden: !open }}></div>",
    ])
      expect(lint({ text }, ["productive"])).toEqual([]);
  });

  test("a variant does not hide a token: md:type-display and hover:glass fail", () => {
    for (const cls of ["md:type-display", "hover:glass", "!field-2"])
      expect(lint({ cls }, ["productive"]).map((v) => v.rule)).toEqual([
        "expressive volume",
      ]);
  });

  test("the default profile is productive, and the mode's own utility and the variable forms pass", () => {
    expect(lintText('<span class="glass"></span>', "x.svelte", rules)).toEqual([
      expect.objectContaining({ rule: "expressive volume", text: "glass" }),
    ] as never);
    for (const cls of [
      "rounded-action",
      // button's radius (review finding 1): neither L7 nor L22 reads it.
      "rounded-[var(--radius-action,var(--radius))]",
      "h-(--size-bar)",
      "duration-(--motion-press)",
      "px-(--gutter-stage)",
    ])
      expect(lint({ cls }, ["productive"])).toEqual([]);
    expect(
      lint({ text: '<div data-mode="productive"></div>' }, ["productive"]),
    ).toEqual([]);
  });

  test("the registry's profiles: every item file is linted with its item's modes", () => {
    const profiles = itemProfiles();
    expect(profiles.size).toBe(itemFiles().length);
    expect(profiles.get("src/lib/registry/ui/button/button.svelte")).toEqual([
      "productive",
      "expressive",
    ]);
    expect(
      profiles.get("src/lib/registry/ui/sidebar/sidebar-trigger.svelte"),
    ).toEqual(["productive"]);
  });
});

// 009 decision 9: an installed app has no registry.json; its files take the
// productive profile, so the smoke tests' lint of an app holds L22.
test("itemProfiles of a folder with no registry.json is empty, and lintFiles there holds L22", () => {
  const app = mkdtempSync(path.join(tmpdir(), "kuiper-l22-"));
  try {
    writeFileSync(path.join(app, "card.svelte"), '<div class="glass"></div>');
    expect(itemProfiles(app).size).toBe(0);
    expect(lintFiles(["card.svelte"], rules, app).map((v) => v.rule)).toEqual([
      "expressive volume",
    ]);
  } finally {
    rmSync(app, { recursive: true, force: true });
  }
});

/** 011 decision 10, L23: springs are for dots. */
describe("L23, the spring outside the dots", () => {
  const SAMPLES = [
    '<span class="ease-(--ease-spring)"></span>',
    "const curve = readToken('ease-spring');",
    "transition: transform 1s var(--ease-spring);",
  ];

  test.each(SAMPLES)("fails %s in a productive item's file", (text) => {
    expect(
      lintText(text, "sample.svelte", rules, ["productive"], ["card"]).map(
        (v) => v.rule,
      ),
    ).toEqual(["spring outside the dots"]);
  });

  test.each(SAMPLES)(
    "fails %s in an expressive-only item's file too",
    (text) => {
      expect(
        lintText(text, "sample.svelte", rules, ["expressive"], ["stage"]).map(
          (v) => v.rule,
        ),
      ).toEqual(["spring outside the dots"]);
    },
  );

  test.each(SAMPLES)("passes %s in four-dot and in kuiper-theme", (text) => {
    for (const item of ["four-dot", "kuiper-theme"])
      expect(
        lintText(text, "sample.svelte", rules, ["productive"], [item]),
      ).toEqual([]);
  });

  test("a file outside every item, or listed by four-dot and another item, fails", () => {
    const text = SAMPLES[0];
    expect(lintText(text, "x.svelte", rules).map((v) => v.rule)).toEqual([
      "spring outside the dots",
    ]);
    expect(
      lintText(
        text,
        "x.svelte",
        rules,
        ["productive"],
        ["four-dot", "card"],
      ).map((v) => v.rule),
    ).toEqual(["spring outside the dots"]);
  });
});

/** 011 decision 8, L24: the one style write, the glass's pointer light. */
describe("L24, the one style write", () => {
  const FILE = "src/lib/registry/ui/liquid-glass/pointer-light.ts";
  const CALL =
    'element.style.setProperty(`--glass-${name}`, value);\nnode.style.setProperty("--glass-lit", "0");';

  test("passes in liquid-glass's pointer-light.ts, counting each call as an allowance", () => {
    const allowances: ReturnType<typeof lintText> = [];
    expect(
      lintText(CALL, FILE, rules, ["expressive"], ["liquid-glass"], allowances),
    ).toEqual([]);
    expect(allowances.map((a) => [a.rule, a.line])).toEqual([
      ["L24", 1],
      ["L24", 2],
    ]);
  });

  test("fails the same call in any other file, or in a file of that name in another item", () => {
    for (const [file, items] of [
      ["src/lib/registry/ui/stage/light.ts", ["stage"]],
      ["src/lib/registry/ui/liquid-glass/index.ts", ["liquid-glass"]],
      ["src/lib/registry/ui/stage/pointer-light.ts", ["stage"]],
    ] as const)
      expect(
        lintText(CALL, file, rules, ["expressive"], items).map((v) => v.rule),
        file,
      ).toEqual(["style property", "style property"]);
  });

  test("allows no other style write in pointer-light.ts", () => {
    for (const text of [
      'element.style.setProperty("--x", "1");',
      'element.style.opacity = "1";',
      'element.style.removeProperty("--glass-lit");',
    ])
      expect(
        lintText(text, FILE, rules, ["expressive"], ["liquid-glass"]).map(
          (v) => v.rule,
        ),
        text,
      ).toEqual(["style property"]);
  });
});

// 028 decision 12, test 2: a system colour only under forced colours, and
// only one of decision 2's six.
describe("L25: a system colour only under forced colours, and only from the role list", () => {
  const FILE = "src/lib/registry/ui/switch/switch.svelte";
  const rulesOf = (cls: string) =>
    lintText(`<div class="${cls}"></div>`, FILE, rules).map((v) => v.rule);

  test.each([
    "forced-colors:bg-[Highlight]",
    "forced-colors:data-unchecked:bg-[ButtonText]",
    "forced-colors:disabled:text-[GrayText]",
    "forced-colors:data-[state=on]:text-[Canvas]",
    "forced-colors:aria-[current=page]:border-s-[Highlight]",
    "forced-colors:data-[state=on]:[--ring:CanvasText]",
    "forced-colors:[&::-moz-meter-bar]:bg-[CanvasText]",
    "forced-colors:data-checked:text-[HighlightText]",
  ])("passes %s", (cls) => {
    expect(rulesOf(cls)).toEqual([]);
  });

  test.each([
    "bg-[Canvas]",
    "hover:text-[CanvasText]",
    "forced-colors:bg-[SelectedItem]",
    "forced-colors:text-[WindowText]",
    "forced-colors:bg-[Mark]",
    "bg-[highlight]",
    "[--ring:CanvasText]",
    "forced-colors:[--ring:ButtonFace]",
  ])("fails %s", (cls) => {
    expect(rulesOf(cls)).toEqual(["system colour"]);
  });

  test("a word that names a system colour in a variant is not a colour", () => {
    // 031b decision 15: an opacity between 0 and 100 is L30's; the word in
    // the variant is still no colour, so L25 says nothing.
    expect(rulesOf("group-data-[slot=field]:opacity-50")).toEqual([
      "L30 opacity or fade",
    ]);
    expect(rulesOf("has-[[data-slot=menu]]:gap-2")).toEqual([]);
  });
});

// 028 decision 12, test 3; the design lead's ruling at the build's
// checkpoint (028's Landing notes): option A's state fill takes
// `forced-color-adjust-none` under forced colours and its state only.
describe("L26: no forced-color-adjust-none in an item", () => {
  const FILE = "src/lib/registry/ui/progress/progress.svelte";
  const rulesOf = (cls: string) =>
    lintText(`<div class="${cls}"></div>`, FILE, rules).map((v) => v.rule);

  test.each([
    "forced-color-adjust-none",
    "md:forced-color-adjust-none",
    "forced-colors:forced-color-adjust-none",
    "[forced-color-adjust:none]",
    // The change review's finding 3: a second variant that is not a state.
    "forced-colors:md:forced-color-adjust-none",
    "forced-colors:hover:forced-color-adjust-none",
    "forced-colors:before:forced-color-adjust-none",
    "md:forced-colors:forced-color-adjust-none",
    // The change re-check's R3: a part or an ancestor is not a state.
    "forced-colors:**:data-[slot=x]:forced-color-adjust-none",
    "forced-colors:in-[.x]:forced-color-adjust-none",
  ])("fails %s in an item file", (cls) => {
    expect(rulesOf(cls)).toEqual(["forced-color-adjust-none"]);
  });

  test("passes under forced colours on a state, option A's inverted pair", () => {
    expect(
      rulesOf("forced-colors:data-[state=on]:forced-color-adjust-none"),
    ).toEqual([]);
    expect(
      rulesOf("forced-colors:data-active:forced-color-adjust-none"),
    ).toEqual([]);
  });

  test("the site's swatches keep theirs: no site file is linted", () => {
    const site = "src/lib/site/foundations/swatch.svelte";
    expect(readFileSync(site, "utf8")).toContain("forced-color-adjust-none");
    expect(itemFiles()).not.toContain(site);
  });
});

/**
 * 029 T21, decision 11: L27, the one style write `readToken` makes: its
 * probe's `color`, set to the token it reads. (028 took L25 and L26.)
 */
/**
 * 031a test 12 (decisions 1a and 1b), L28: an item paints `sunken` only
 * through `surface-sunken`, and puts nothing restricted in a well. The
 * restricted classes come from the contrast file's `restricted` block; the
 * restricted items from the registry, through dependencies.
 */
describe("031a test 12, L28: sunken only through surface-sunken, and nothing restricted in a well", () => {
  const DIR = "tests/unit/fixtures/031a-sunken";
  const lint = (file: string, items: readonly string[] = ["fixture"]) =>
    lintText(
      readFileSync(path.join(DIR, file), "utf8"),
      path.join(DIR, file),
      rules,
      ["productive"],
      items,
    ).filter((v) => v.rule.startsWith("L28"));
  const found = (file: string) =>
    lint(file).map((v) => [v.rule, v.text] as const);
  const OUTSIDE = "L28 sunken outside surface-sunken";
  const INSIDE = "L28 restricted in a well";

  test("bg-sunken fails under any variant prefix", () => {
    expect(found("form-bg-variants.svelte")).toEqual([
      [OUTSIDE, "bg-sunken"],
      [OUTSIDE, "hover:bg-sunken"],
      [OUTSIDE, "dark:md:bg-sunken"],
      [OUTSIDE, "data-[state=open]:bg-sunken/80"],
    ]);
  });

  test("a gradient stop in sunken fails", () => {
    expect(found("form-gradient.svelte")).toEqual([
      [OUTSIDE, "from-sunken"],
      [OUTSIDE, "via-sunken"],
      [OUTSIDE, "to-sunken"],
    ]);
  });

  test("sunken as any other paint fails", () => {
    expect(found("form-paint.svelte").map(([, t]) => t)).toEqual([
      "fill-sunken",
      "stroke-sunken",
      "border-sunken",
      "border-t-sunken",
      "text-sunken",
      "ring-sunken",
      "outline-sunken",
      "shadow-sunken",
    ]);
  });

  test("the variable forms fail", () => {
    expect(found("form-variable.svelte")).toEqual([
      [OUTSIDE, "bg-(--sunken)"],
      [OUTSIDE, "bg-[var(--sunken)]"],
      [OUTSIDE, "bg-(--color-sunken)"],
    ]);
  });

  test("var(--sunken) in a quoted string of a .ts file fails", () => {
    expect(found("form-string.ts")).toEqual([
      [OUTSIDE, '"var(--sunken)"'],
      [OUTSIDE, '"var(--color-sunken)"'],
    ]);
  });

  test("kuiper-theme's own files are exempt; surface-sunken itself passes", () => {
    expect(lint("form-bg-variants.svelte", ["kuiper-theme"])).toEqual([]);
    expect(
      lintText('<div class="surface-sunken"></div>', "x.svelte", rules),
    ).toEqual([]);
  });

  test("status text in a well fails, naming the class", () => {
    expect(found("well-status-text.svelte")).toEqual([
      [INSIDE, "text-destructive"],
    ]);
  });

  test("a status fill and a chart colour in a well fail", () => {
    expect(found("well-fill.svelte")).toEqual([
      [INSIDE, "bg-caution"],
      [INSIDE, "fill-chart-3"],
    ]);
  });

  test("a restricted item's component in a well fails, naming the item", () => {
    expect(found("well-badge.svelte")).toEqual([[INSIDE, "<Badge> (badge)"]]);
    expect(found("well-control.svelte")).toEqual([
      [INSIDE, "<InputGroup.Root> (input-group)"],
      [INSIDE, "<InputGroup.Input> (input-group)"],
    ]);
  });

  test("what a well may hold passes, and restricted parts outside it pass", () => {
    expect(found("well-allowed.svelte")).toEqual([]);
  });

  // The change review, Medium 2: the role's words set status messages,
  // controls and badges on a surface-plain card inside the well, and a
  // well's region ends at such a card, or at a Card.
  test("restricted parts on a surface-plain card, or in a Card, inside a well pass", () => {
    expect(found("well-card.svelte")).toEqual([]);
  });

  // The change review's re-check, R1: surface-plain paints no ground, so
  // it is a card only with an opaque ground of its own, read from class.
  test("a surface-plain with no ground of its own, or named outside class, is not a card", () => {
    expect(found("well-plain-bare.svelte")).toEqual([
      [INSIDE, "text-destructive"],
    ]);
    expect(found("well-plain-title.svelte")).toEqual([
      [INSIDE, "text-destructive"],
    ]);
  });

  test("a restricted item directly in a well still fails, beside a card", () => {
    const text =
      '<script>import { Badge } from "#lib/registry/ui/badge";</script>\n' +
      '<div class="surface-sunken"><div class="surface-plain bg-card"></div><Badge>x</Badge></div>';
    expect(
      lintText(text, "x.svelte", rules, ["productive"], ["fixture"])
        .filter((v) => v.rule.startsWith("L28"))
        .map((v) => [v.rule, v.text]),
    ).toEqual([[INSIDE, "<Badge> (badge)"]]);
  });

  // The change review, Low 4: the forms the first rule missed.
  test("sunken through a style attribute, a style: directive, a script or an arbitrary property fails", () => {
    expect(found("form-style.svelte")).toEqual([
      [OUTSIDE, "var(--sunken)"],
      [OUTSIDE, "var(--sunken)"],
      [OUTSIDE, "var(--color-sunken)"],
      [OUTSIDE, "[background-color:var(--sunken)]"],
    ]);
    // A <style> block already fails as a style block; it names sunken too.
    expect(
      lintText(
        "<style>.x { background: var(--sunken); }</style>",
        "x.svelte",
        rules,
      )
        .filter((v) => v.rule.startsWith("L28"))
        .map((v) => [v.rule, v.text]),
    ).toEqual([[OUTSIDE, "var(--sunken)"]]);
  });

  test("a well whose opening tag holds an arrow is still a well", () => {
    expect(found("well-arrow.svelte")).toEqual([[INSIDE, "text-destructive"]]);
  });

  test("a restricted role through var() in a well fails", () => {
    expect(found("well-var.svelte")).toEqual([[INSIDE, "var(--destructive)"]]);
  });

  test("the restricted classes come from the restricted block", () => {
    const roles = rules.sunken.restrictedRoles;
    expect(roles).toEqual([
      "destructive",
      "success",
      "caution-text",
      "input",
      "caution",
      "destructive-fill",
      "success-fill",
      "chart-1",
      "chart-2",
      "chart-3",
      "chart-4",
      "chart-5",
      // 031b decision 11 (R3): a disabled control's text and edge.
      "disabled-foreground",
      "disabled-edge",
    ]);
    // The role's own forms only: a neighbour's name is not the role.
    for (const ok of [
      "text-destructive-foreground",
      "bg-destructive-tint",
      "bg-success-tint",
      "text-caution-foreground",
      "bg-primary",
      "text-muted-foreground",
    ])
      expect(
        lintText(`<div class="surface-sunken ${ok}"></div>`, "x.svelte", rules),
        ok,
      ).toEqual([]);
  });

  test("the restricted items are derived from the registry, through dependencies", () => {
    const restricted = rules.sunken.restrictedItems;
    for (const name of [
      "badge",
      "button",
      "toggle",
      "tabs",
      "input-group",
      "code-block",
      "live-console",
      "sidebar",
      "stage-card",
      "chart",
      // every form control
      "input",
      "textarea",
      "checkbox",
      "radio-group",
      "switch",
      "native-select",
      "input-otp",
      "search-field",
    ])
      expect(restricted, name).toContain(name);
    // The theme's own files never make an item restricted.
    expect(restricted).not.toContain("kuiper-theme");
    expect(restricted).not.toContain("utils");
  });

  test("no item paints sunken but through surface-sunken, or puts anything restricted in a well", () => {
    expect(
      lintFiles(itemFiles(), rules).filter((v) => v.rule.startsWith("L28")),
    ).toEqual([]);
  });
});

describe("L27, the readToken probe's colour", () => {
  const FILE = "src/lib/registry/lib/read-token.ts";
  const CALL =
    "probe.style.cssText = `color: var(--${name}); forced-color-adjust: none`;";

  test("passes in read-token.ts, counted as an allowance", () => {
    const allowances: ReturnType<typeof lintText> = [];
    expect(
      lintText(CALL, FILE, rules, ["productive"], ["read-token"], allowances),
    ).toEqual([]);
    expect(allowances.map((a) => [a.rule, a.line])).toEqual([["L27", 1]]);
  });

  test("fails the same call in another file, or in that file under another item", () => {
    for (const [file, items] of [
      ["src/lib/registry/lib/utils.ts", ["utils"]],
      ["src/lib/registry/lib/read-token.ts", ["chart"]],
    ] as const)
      expect(
        lintText(CALL, file, rules, ["productive"], items).map((v) => v.rule),
        file,
      ).toEqual(["style property"]);
  });

  test("allows no other style write in read-token.ts", () => {
    for (const text of [
      'probe.style.setProperty("color", `var(--${name})`);',
      "probe.style.cssText = `background-color: var(--${name})`;",
      'probe.style.cssText = "color: red; forced-color-adjust: none";',
      'probe.style.color = "var(--x)";',
    ])
      expect(
        lintText(text, FILE, rules, ["productive"], ["read-token"]).map(
          (v) => v.rule,
        ),
        text,
      ).toContain("style property");
  });
});

/**
 * 031b test 5 (decision 15): D1 to D5, the depth rules, numbered L29 to L33.
 * An item file gets every rule; a site file (`src/lib/site`,
 * `src/routes/(site)`, `src/routes/(example)`) gets D1 to D5 only, read from
 * its markup's tags and its scripts, not its prose. In an item, D3 and D5
 * are L6 and L5, as before.
 */
describe("031b test 5: D1 to D5", () => {
  const ITEM = "src/lib/registry/ui/sample/sample.svelte";
  const SITE = "src/lib/site/examples/sample/sample.svelte";
  const lintSite = (
    lint as unknown as {
      lintSiteText?: (text: string, file: string, r: typeof rules) => unknown[];
    }
  ).lintSiteText;
  const item = (text: string) =>
    lintText(text, ITEM, rules, ["productive"], ["sample"]).map((v) => v.rule);
  const site = (text: string) =>
    ((lintSite?.(text, SITE, rules) ?? []) as { rule: string }[]).map(
      (v) => v.rule,
    );
  const cls = (c: string) => `<span class="${c}"></span>`;

  test("the site lint exists, and the site files are listed", () => {
    expect(typeof lintSite).toBe("function");
    const files = (
      lint as unknown as { siteFiles?: () => string[] }
    ).siteFiles?.();
    expect(files?.length ?? 0).toBeGreaterThan(10);
    expect(files).toContain(
      "src/lib/site/examples/kuiper-theme/elevation.svelte",
    );
    expect(
      files?.filter(
        (f) => !/^src\/(?:lib\/site|routes\/\((?:site|example)\))\//.test(f),
      ),
    ).toEqual([]);
  });

  test.each([
    "bg-foreground/50",
    "border-(--x)/20",
    "text-sky-300/15",
    "bg-foreground/[.5]",
    "bg-foreground/(--a)",
  ])("D1: %s fails in an item", (c) => {
    expect(item(cls(c)).length).toBeGreaterThan(0);
  });

  // `text-[13px]` is an arbitrary length, which the lint's own rule fails in
  // an item; D1 does not read its `/5`, a line height, as an alpha.
  test.each(["bg-accent/0", "bg-accent/100", "text-sm/6", "text-[13px]/5"])(
    "D1: %s is no translucent colour, in an item or a site file",
    (c) => {
      const tint = (rules: string[]) =>
        rules.filter((r) => /^L29|translucent/.test(r));
      expect(tint(item(cls(c)))).toEqual([]);
      expect(site(cls(c))).toEqual([]);
    },
  );

  test.each(["bg-foreground/50", "hover:border-border/50"])(
    "D1: %s fails in a site file",
    (c) => {
      expect(site(cls(c))).toEqual(["L29 translucent colour"]);
    },
  );

  test.each([
    "disabled:opacity-50",
    "opacity-[.4]",
    "[opacity:0.5]",
    "scroll-fade-y",
    "mask-b-from-50%",
  ])("D2: %s fails in an item and in a site file", (c) => {
    expect(item(cls(c))).toEqual(["L30 opacity or fade"]);
    expect(site(cls(c))).toEqual(["L30 opacity or fade"]);
  });

  test.each([
    "opacity-0",
    "md:opacity-100",
    "transition-opacity",
    "transition-[margin,opacity]",
  ])("D2: %s passes in an item and in a site file", (c) => {
    expect(item(cls(c))).toEqual([]);
    expect(site(cls(c))).toEqual([]);
  });

  test("D3: backdrop-blur-sm fails in a site file", () => {
    expect(site(cls("backdrop-blur-sm"))).toEqual(["L31 backdrop"]);
  });

  test("D4: a scrim or an elevation passes only on its declared layer", () => {
    for (const run of [item, site]) {
      expect(run(cls("bg-scrim"))).toEqual(["L32 layer paint off its layer"]);
      expect(run('<div data-layer="scrim" class="bg-scrim"></div>')).toEqual(
        [],
      );
      expect(run(cls("shadow-elevation"))).toEqual([
        "L32 layer paint off its layer",
      ]);
      expect(
        run('<div data-layer="surface" class="shadow-elevation"></div>'),
      ).toEqual([]);
      expect(run('<div data-layer="surface" class="bg-scrim"></div>')).toEqual([
        "L32 layer paint off its layer",
      ]);
      // A braced value declares the layers its literals name.
      expect(
        run(
          '<div data-layer={drawn ? "surface" : undefined} class="shadow-elevation"></div>',
        ),
      ).toEqual([]);
      expect(run("<div data-layer={kind}></div>")).toEqual([
        "L32 layer paint off its layer",
      ]);
      // In an item, `glass` is also L22's word.
      expect(run('<div data-layer="glass"></div>')).toContain(
        "L32 layer paint off its layer",
      );
    }
  });

  test("D5: shadow-md and drop-shadow-sm fail in a site file; shadow-elevation on a surface passes", () => {
    expect(site(cls("shadow-md"))).toEqual(["L33 shadow"]);
    expect(site(cls("drop-shadow-sm"))).toEqual(["L33 shadow"]);
    expect(
      site('<div data-layer="surface" class="shadow-elevation"></div>'),
    ).toEqual([]);
  });

  test("prose in a site file is not linted: a word in a code chip is not a class", () => {
    expect(
      site(
        "<p>Mount it outside any <code>backdrop-filter</code>; <code>shadow-elevation</code> is a hairline.</p>",
      ),
    ).toEqual([]);
  });

  // The change review's finding 2: a class string is read whatever its case;
  // only other strings are skipped as prose.
  test("M2: a class string with a capital is read; a prose string is not", () => {
    expect(
      site('<span class="opacity-50 forced-colors:text-[CanvasText]"></span>'),
    ).toEqual(["L30 opacity or fade"]);
    expect(
      site(
        '<script lang="ts">const k = cn("bg-foreground/50", "forced-colors:text-[CanvasText]");</script>',
      ),
    ).toEqual(["L29 translucent colour"]);
    expect(
      site(
        '<script lang="ts">const v = tv({ base: "opacity-50 text-[GrayText]" });</script>',
      ),
    ).toEqual(["L30 opacity or fade"]);
    expect(
      site(
        '<script lang="ts">const intro = "Lies on the field. opacity-50 is gone.";</script>',
      ),
    ).toEqual([]);
  });

  // The change review's finding 3: arbitrary colour values and properties.
  test.each([
    [
      "bg-[color-mix(in_srgb,var(--foreground)_50%,transparent)]",
      "L29 translucent colour",
    ],
    ["bg-[oklab(0.5_0.1_0.1/0.5)]", "L29 translucent colour"],
    ["bg-[color(srgb_0_0_0/0.5)]", "L29 translucent colour"],
    ["text-[#00000080]", "L29 translucent colour"],
    ["[background-color:rgb(0_0_0/40%)]", "L29 translucent colour"],
    ["[backdrop-filter:blur(2px)]", "L31 backdrop"],
    ["[box-shadow:0_1px_2px_black]", "L33 shadow"],
    ["[filter:drop-shadow(0_1px_1px_black)]", "L33 shadow"],
    ["[mask-image:linear-gradient(black,transparent)]", "L30 opacity or fade"],
  ])("M3: %s fails in a site file", (c, rule) => {
    expect(site(cls(c))).toEqual([rule]);
  });

  test.each([
    "bg-[oklch(0.5_0.1_200)]",
    "bg-[oklch(0.5_0.1_200/1)]",
    "bg-[color-mix(in_oklab,var(--card)_50%,var(--muted))]",
    "bg-[transparent]",
    "[filter:grayscale(1)]",
  ])("M3: %s is not translucent, in a site file", (c) => {
    expect(site(cls(c))).toEqual([]);
  });

  // The change review's finding 5: a layer is declared on a tag, for that
  // tag and what it holds; a comment or a sibling declares nothing.
  test("Low 5: a layer is declared by its tag, for the tag and its content", () => {
    for (const run of [item, site]) {
      expect(
        run(
          '<script lang="ts">// data-layer="surface"</script><div class="shadow-elevation"></div>',
        ),
      ).toEqual(["L32 layer paint off its layer"]);
      expect(
        run('<div data-layer="scrim"></div><div class="bg-scrim"></div>'),
      ).toEqual(["L32 layer paint off its layer"]);
      expect(
        run('<div data-layer="scrim"><span class="bg-scrim"></span></div>'),
      ).toEqual([]);
    }
  });

  // The change review's finding 6: Tailwind emits fractional steps.
  test.each(["opacity-2.5", "hover:opacity-87.5"])(
    "Low 6: %s fails in an item and in a site file",
    (c) => {
      expect(item(cls(c))).toEqual(["L30 opacity or fade"]);
      expect(site(cls(c))).toEqual(["L30 opacity or fade"]);
    },
  );

  test("L22: surface-plain passes in a productive item; glass and field-1 still fail", () => {
    expect(item(cls("surface-plain bg-card"))).toEqual([]);
    expect(item(cls("glass"))).toEqual(["expressive volume"]);
    expect(item(cls("field-1"))).toEqual(["expressive volume"]);
  });
});
