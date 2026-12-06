/**
 * 020 decision 12: the "Upgrade to 0.13.0" guide's data. The page at
 * `/changelog/0.13.0/upgrade/` renders it. A ledger file (`roadmap.md` §2):
 * each later 0.13.0 specification with an interface change appends its
 * section to `SECTIONS`, in the same shape: what changed, who sees it, what
 * to do, until when. Text is the changelog's small Markdown: `code` and
 * **bold**.
 */
import { addCommand, SITE_REGISTRY } from "../site.ts";
import { RENAMES, type Rename } from "./renames.ts";

export const VERSION = "0.13.0";
export const GUIDE_PATH = `/changelog/${VERSION}/upgrade/`;

export type UpgradeStep = {
  /** What to do, in one or two sentences. */
  text: string;
  /** A command to run, shown as code with a copy button. */
  command?: string;
  /** The command's language, for the highlighter. */
  language?: "bash";
};

export type UpgradeSection = {
  /** The specification that made the change. */
  spec: string;
  /** The section's anchor. */
  id: string;
  title: string;
  /** What changed, in one paragraph. */
  summary: string;
  /** The rename table's rows the section covers. */
  renames: readonly Rename[];
  /** In order. */
  steps: readonly UpgradeStep[];
};

/** 1. Who this is for. */
export const WHO = [
  "An app that installed from this registry before 0.13.0.",
  // 020d decision 8: the only earlier release an app can be on is 0.11.0.
  "Coming from 0.11.0, as every app is: 0.12.0 was never released. This page is the whole path from 0.11.0, and the changelog's [0.13.0 entry](/changelog/#v0-13-0) lists every change.",
];

/**
 * 2. Before you start. The registry's address only: no command here adds
 * anything, since nothing may be updated before step 1 (020 review,
 * finding 1).
 */
export const BEFORE: UpgradeStep = {
  text: "Commit your app, so every change below can be read and undone. The commands in step 2 install from this release, `v0.13.0`, at this address:",
  command: SITE_REGISTRY,
  language: "bash",
};

/** 3 on: one section per specification with an interface change. */
export const SECTIONS: readonly UpgradeSection[] = [
  {
    spec: "020",
    id: "020",
    title: "020: Pluto is now Kuiper in code",
    summary:
      "The system is the Kuiper Design System, and its code names now say so. The company, its mark and the site's address keep the Pluto name. Most old names keep working until 0.14.0; the four keyframe names do not.",
    renames: RENAMES,
    steps: [
      {
        text: "**Before you update anything, rename your own uses of the four keyframes:** `pluto-enter` to `kuiper-enter`, `pluto-exit` to `kuiper-exit`, `pluto-mark-dock` to `kuiper-mark-dock` and `pluto-mark-fade` to `kuiper-mark-fade`. Look in `app.css`, in components' `<style>` blocks, in inline `style` attributes, in `animation-name` declarations and in scripts. The old names leave your built CSS the moment the theme updates, and nothing warns you. This finds them. Matches inside the theme's block in `app.css` (its four `@keyframes pluto-…` rules, `--animate-enter`, `--animate-exit` and the lockup's `animation`) are the theme's own: the update in step 2 rewrites them, and step 4 deletes what is left. If you have a class of your own named `scrollbar-code`, rename it too: the theme now defines one, and its rule would apply to your elements. The command finds it as well.",
        command:
          "grep -rn -e pluto-enter -e pluto-exit -e pluto-mark- -e scrollbar-code src",
        language: "bash",
      },
      {
        text: "Update the theme with `add kuiper-theme`. Then, on the second line, update only the parts your app has: `theme` if it has it, and `field` with the field controls it uses (`input`, `textarea`, `checkbox`, `switch`, `native-select`, `input-otp`, `input-group`, `radio-group`). If your app has any of the code items, `highlighter`, `use-highlighted-code`, `code-block`, `code-editor` and `code-languages`, or `kbd` or `error-summary`, name those on the same line too: the theme updated alone paints code half in the old palette and half in the new. Name only what you have, since an `add` installs an item your app lacks. `ls src/lib/components/ui` lists the parts you have. The second line is an example for an app with `field` and `input`; name yours instead. `-o` lets the theme update `app.css` without asking; left off the second line, the command asks before it overwrites each file you have, since an update replaces your own edits to them. Update `field` before your own control that imports `FIELD_CONTEXT_KEY` or `FIELD_SET_CONTEXT_KEY`.",
        command: `${addCommand("kuiper-theme")} -o\n${addCommand("field input")}`,
        language: "bash",
      },
      {
        text: "Find the other old names in your own code. They keep working until 0.14.0; replace each with its new name from the table. This finds them:",
        command: "grep -rn -e pluto-theme -e pluto: -e pluto-code src",
        language: "bash",
      },
      {
        text: "Delete the four dead `@keyframes pluto-…` rules from `app.css`. The command adds the new rules and never deletes the old ones, and nothing uses them now.",
      },
      {
        text: "If your app allows the theme's head script by a Content Security Policy hash, update the hash once, for the whole release: `THEME_SCRIPT` changed three times, for the rename, for `data-scheme` (029) and for `data-contrast` (031). An app that passes `nonce` to `ThemeScript` has nothing to do.",
      },
      {
        text: "If a tool reads the token file from `main`, read `tokens/kuiper.tokens.json`. A URL at a release tag keeps the old path.",
      },
    ],
  },
  // 020d decision 8: the interface changes an app on 0.11.0 has not seen, from
  // 013, 014, 016, 019 and 019a. Its steps follow the update in 020's step
  // 2, each in the changelog's words, and each deletion follows its grep.
  {
    spec: "013",
    id: "from-0-11-0",
    title: "From 0.11.0: code, the yellow and the sticky bar",
    summary:
      "Since 0.11.0, code is highlighted by tree-sitter and coloured in the Tombaugh palette, on a white ground in light mode; twelve code variables are removed, and the code items' exports change. The brand's yellow is yellower. Every letter spacing is the font's default. The sticky bar's scroll padding is a default your own value wins over. `kbd` sits on the code ground, and `error-summary`'s alert moves inside it. Who sees it: every app coming from 0.11.0. Nothing is renamed with an alias. The update itself is step 2 above; these steps follow it.",
    renames: [],
    steps: [
      {
        text: "Install the highlighter's packages: `highlighter` now depends on `web-tree-sitter` and 19 grammar packages.",
        command: "bun install",
        language: "bash",
      },
      {
        text: "**Before step 3 deletes them, find and replace your own uses of the twelve removed names:** `--code-foreground`, `--code-escape`, `--code-builtin`, `--code-tag`, `--code-property`, `--code-decorator`, `--code-self`, `--code-invalid`, `--syntax-amber`, `--syntax-purple`, `--syntax-teal` and `--syntax-cyan`. That covers their `text-code-*`, `--color-` and `syntax-*` forms, and a `var()` of any of them. Until step 3 they still compile, in their old colours; once their lines are gone, a use not replaced leaves your built CSS, and nothing warns you. This finds them. Matches inside the theme's own block in `app.css` are the lines step 3 deletes. Replace `--code-foreground` with `--code-text`. Give each other use one of the roles that are left: the changelog's code-map `kuiper-theme` bullet lists them.",
        command:
          "grep -rn -e code-foreground -e code-escape -e code-builtin -e code-tag -e code-property -e code-decorator -e code-self -e code-invalid -e syntax-amber -e syntax-purple -e syntax-teal -e syntax-cyan src",
        language: "bash",
      },
      {
        text: "Delete the stale lines from `app.css`: the twelve variables in `:root` and in `.dark`, the `--color-` form of each in `@theme inline`, and the CLI's derived `--code-…: var(--code-…)` line for each removed `--code-*` name. The CLI never deletes a variable the new theme lacks.",
      },
      {
        text: "Delete the old unlayered `html:has([data-sticky-bar]) { scroll-padding-top: var(--size-bar); }` rule from your stylesheet: the CLI does not remove it, and while it stays it overrides your own value. With a sticky header of your own, set `scroll-padding-top` on `html` to its height.",
      },
      {
        text: 'Replace the removed and renamed exports. From `code-editor`: in place of `codeHighlight`, add `codeHighlighting(language)` for the editor\'s language; in place of `pythonLanguageConfigured`, use `pythonLanguage` from `@codemirror/lang-python` with `codeHighlighting("python")`; drop `pythonRoles`. From `highlighter`: `codeTheme` is now `shikiTheme`, and `tokenClasses` is now `roleClasses`.',
      },
      {
        text: '`error-summary`: `role="alert"` moved from the root to a new inner element. Code or tests that found the alert on the root, or expected `getByRole("alert")` to be the focused element, look for `[data-slot="error-summary-content"]`. A class on the root that targeted its children targets that element. The root is now a group named "Error summary", with the new `label` prop. A test that asserted the root has no role finds `role="group"`. A test that finds a group by a partial name or none should pass `exact: true`. Pass `label` to translate the name.',
      },
      {
        text: '`kbd`: a key now sits on the code ground, and its text can be selected. Pass `class="bg-muted"` to keep the old ground, and `class="select-none"` to keep a key unselectable.',
      },
      {
        text: "If your app sets a strict Content Security Policy, add `'wasm-unsafe-eval'` to its `script-src`: the highlighter runs tree-sitter as WebAssembly.",
      },
    ],
  },
  // 026 decision 26: the toast. Nothing is renamed or deprecated; the
  // section is for apps that use `app-shell`, which mounts the toaster
  // (026 D1), and apps that installed shadcn-svelte's `sonner`.
  {
    spec: "026",
    id: "026",
    title: "026: a toast of Kuiper's own",
    summary:
      "Kuiper has a `toast` of its own, on `status`, and `app-shell` now mounts it. Who sees it: an app that uses `app-shell`, and an app that installed shadcn-svelte's `sonner`. Nothing is deprecated.",
    renames: [],
    steps: [
      {
        text: "With `app-shell`: `add app-shell`. If you moved the layout into your routes, add the two imports, the two navigation lines and `<Toaster />` after `<AppShellSkipLink />` by hand, as the layout's comment shows.",
        command: addCommand("app-shell"),
        language: "bash",
      },
      {
        text: "Coming from `sonner`: add the toast. Mount `<Toaster />` where `sonner`'s toaster was, in your root layout (`app-shell` mounts it already), and remove that one, so two corners do not compete.",
        command: addCommand("toast"),
        language: "bash",
      },
      {
        text: "Map the calls. `toast.warning` becomes `toast.caution`. `duration: Infinity` keeps the toast, as in `sonner`. A finite `duration` below 6000 is raised to 6000, and is ignored on errors, cautions, loading and action toasts. `toast.promise` takes the same three messages. Two `sonner` toasts with the same text and an action stay two toasts. `toast.custom`, rich colours, `position`, `expand` and swipe have no equivalent.",
      },
      {
        text: 'To meet WCAG 2.2.1, bind the toaster\'s `timers` to a setting the person can reach before the first toast, `<Toaster timers={keep ? "off" : "on"} />`, or keep every timed message on the page too. Call `toast.navigating()` in `beforeNavigate` and `toast.navigated()` in `afterNavigate`, in your root layout, if you do not use `app-shell`.',
      },
      {
        text: "Once nothing imports them, remove `svelte-sonner`, and `mode-watcher` if nothing else uses it.",
        command: "bun remove svelte-sonner",
        language: "bash",
      },
    ],
  },
  // 029 decision 18: light and dark on any element. Who sees it: every app
  // with `kuiper-theme`. Its two lists, what keeps working until 0.15.0 and
  // what did not change, close the summary, since the section's shape has
  // steps only.
  {
    spec: "029",
    id: "029",
    title: "029: light and dark on any element",
    summary:
      'Every colour variable now holds both schemes in one `light-dark()`, and `data-scheme="light"` or `"dark"` on any element gives its part of the page that scheme, nested to any depth. With scripts off, a page follows the reader\'s system. Who sees it: every app with `kuiper-theme`. What keeps working until 0.15.0: `.dark`, which now paints; `class="dark surface-ink"`; your own `dark:` classes. What did not change: every variable\'s name, every utility, `THEME_KEY`, `ThemeToggle`, and the theme store\'s interface.',
    renames: [],
    steps: [
      {
        text: "Update `kuiper-theme` and `theme` together, then `alert` and `read-token` if your app has them. An old head script writes no `data-scheme`, and under the new root's `light dark` a light choice would follow a dark system.",
        command: `${addCommand("kuiper-theme theme")} -o\n${addCommand("alert read-token")} -o`,
        language: "bash",
      },
      {
        text: 'On Vite 8, keep `light-dark()` in your production build. Add `lightningcss` as a devDependency at the version your Vite uses (Vite 8.3.5 resolves 1.33.0): `bun add -d lightningcss@1.33.0`, `npm i -D lightningcss@1.33.0` or `pnpm add -D lightningcss@1.33.0`. Then set `css: { lightningcss: { exclude: Features.LightDark } }` in `vite.config.ts`, with `import { Features } from "lightningcss"`, or the number `1048576` if you cannot add it. **Without this, scopes work in development and do nothing in production, and nothing warns you.** Another tool that lowers `light-dark()` needs the same.',
        command: "bun add -d lightningcss@1.33.0",
        language: "bash",
      },
      {
        text: 'If your app sets `.dark` itself, without the `theme` item, also set `data-scheme` on `<html>`, `"light"` or `"dark"`, every time you set or clear the class.',
      },
      {
        text: "If your app allows the head script by a Content Security Policy hash, update it once, with 020's step: `THEME_SCRIPT` changed for both.",
      },
      {
        text: 'Nothing this release adds to your CSS needs deleting yet. The update overwrites every stale colour in your `.dark` block and in three old `.dark …` rules; they go in 0.15.0. Make the deletions "From 0.11.0" lists now, if you have not, in 020\'s order: the removed `--code-*` names and their `@theme inline` lines. A kept `--code-*` name reads the light colour inside a dark `data-scheme` part.',
      },
      {
        text: 'Make a part of the page light or dark with `data-scheme`. Replace `class="dark"` on a subtree with `data-scheme="dark"`, and `class="dark surface-ink"` with `class="surface-ink"`. Both old forms work until 0.15.0. Inside an expressive stage, a part you move from `.dark` to `data-scheme` or `surface-ink` shows the lifted dots, as the stage does; `.dark` showed paper. This finds them:',
        command: "grep -rn -e 'class=\"dark' -e 'dark surface-ink' src",
        language: "bash",
      },
      // 029d decision 6: the `initial` lines, one step here, not a section.
      {
        text: "Nothing to do here. The update also replaces the `--code-…: var(--code-…)` line of each code colour the theme still has with `--code-…: initial`, in `@theme inline`, and adds one `initial` line for every other colour. The removed names' lines go with the deletions in step 5. Tailwind drops the `initial` lines. They keep the colours working inside a shadow root that loads your stylesheet: there the colours follow the page around the host. A `data-scheme` or `.dark` inside the shadow root does not switch the scheme there: set it on the host or around it.",
      },
      {
        text: "A `.dark` or `data-scheme` element now paints its scheme's ground and text colour. A `.dark` wrapper painted nothing before. Add `bg-transparent` where it must not paint, such as a wrapper over an image or around an overlay.",
      },
      {
        text: "Your own `dark:` classes keep working until 0.15.0. They follow the page, not a part: inside a light part of a dark page they still apply. For a colour that differs by scheme, use a token. The 0.15.0 guide gives the new `@custom-variant dark` line.",
      },
      {
        text: "Overlays opened inside a scoped part open in the page's scheme unless routed: pass `portalProps={{ to }}` naming an element inside the part, or wrap the part in `BitsConfig` with `defaultPortalTo`.",
      },
      {
        text: 'Scripts that read colours: use `readToken`, which resolves the colour where it is read and returns lower-case hex, where it returned the hex as written (upper case in an installed app). Your own `getPropertyValue("--x")` now returns `light-dark(…)`.',
      },
      {
        text: "An override of `--foreground`, `--muted-foreground`, `--card-foreground`, `--primary`, `--ring`, `--primary-foreground`, `--border` or `--background` on a wrapper does not reach inside a nested `data-scheme` or `.dark` element. Set it on the scope, or inside it.",
      },
      {
        text: 'With scripts off, pages now follow the reader\'s system. A page that must stay light sets `data-scheme="light"` on `<html>` in its markup.',
      },
    ],
  },
  // 031b decision 20: the owner's rule, "transparency always signifies
  // depth". After 029's section, since it updates the same theme.
  {
    spec: "031b",
    id: "031b",
    title: "031b: transparency signifies depth",
    summary:
      "Only a layer above other content lets what is below show through: the bar, an overlay, the scrim, and glass. Everything on the page's level, and everything inside a layer, is solid. So the hairline and the field borders are solid; a disabled control is drawn in three solid roles at full opacity, not faded to 50%; and an overlay's root says it is a layer with `data-layer`. Who sees it: every app with `kuiper-theme`, and every app with a disabled control or an overlay. What did not change: every role's name, and every utility you use: `border-border` and the grooves now draw a solid line.",
    renames: [],
    steps: [
      {
        text: "Add `kuiper-theme` again. The hairline and the field borders become solid, and four roles arrive: `disabled`, `disabled-foreground`, `disabled-edge` and `sunken-line`.",
        command: `${addCommand("kuiper-theme")} -o`,
        language: "bash",
      },
      {
        text: "If you drew `border-border` over a photo or a coloured ground and relied on it tinting that ground, use a solid colour of your own there.",
      },
      {
        text: "Add the updated items your app has: `accordion`, `button`, `checkbox`, `dropdown-menu`, `field`, `input`, `input-group`, `input-otp`, `label`, `native-select`, `radio-group`, `sidebar`, `switch`, `tabs`, `textarea`, `toggle` and `toggle-group`; the overlays, `dialog`, `sheet`, `alert-dialog`, `popover`, `tooltip`, `chart` and `toast`; and `card`. A disabled control now draws in `disabled-foreground`, `disabled-edge` and `disabled`.",
      },
      {
        text: "In your own components, replace `disabled:opacity-50` with the same three roles: text and icons `text-disabled-foreground`, edges `border-disabled-edge`, coloured fills `bg-disabled` with `border-disabled-edge`. If you write forced-colours rules, give each stacked disabled class a twin on the same stack, as Kuiper's items do.",
      },
      {
        text: 'If you built your own overlay on Kuiper\'s tokens, put `data-layer="surface"` on its root and `data-layer="scrim"` on its veil. Kuiper\'s lint then allows its shadow and its scrim.',
      },
      {
        text: "Inside glass over a field, draw a rule on a filled element, not on the glass itself. A line on the glass shows almost nothing.",
      },
      {
        text: "Paint a well with `surface-sunken`, not `bg-sunken`, so its dividers use `sunken-line` and its `bg-background` parts match the well. Set controls and status messages on a `surface-plain` card inside it, so they draw the page's lines and ground. Kuiper's `card` carries `surface-plain`.",
      },
      {
        text: "If you run Kuiper's literal lint over your code, it now fails translucent colours, an opacity between 0 and 100, fades, shadows other than `shadow-elevation`, and a scrim or an elevation outside a declared layer.",
      },
    ],
  },
  // 031 decision 18: high contrast. After 031b's section, since it updates
  // the same two items; its hash step is 020's.
  {
    spec: "031",
    id: "031",
    title: "031: more contrast",
    summary:
      'Each scheme has a high-contrast form. A reader who asks their system for more contrast, `prefers-contrast: more`, now gets text at 7:1 on every ground and lines, edges and focus at 4.5:1, and solid glass; `data-contrast="more"` on `<html>` sets it by hand. Who sees it: every app with `kuiper-theme`, for readers who ask for more. What did not change: every colour at standard contrast, every name, and the theme store\'s interface.',
    renames: [],
    steps: [
      {
        text: "Update `kuiper-theme` and `theme` together. If you allow the head script by a Content Security Policy hash, see 020's step: update it once for this release.",
        command: `${addCommand("kuiper-theme theme")} -o`,
        language: "bash",
      },
      {
        text: "Readers who ask for more contrast now get it. With the theme item alone, the page follows `prefers-contrast: more`. Nothing else is needed.",
      },
      {
        text: "To let readers choose, add `<ContrastToggle />` beside `<ThemeToggle />`, or build a menu from `contrast.set`.",
      },
      {
        text: 'To hold a page at standard contrast, do it only for a reason, such as a brand screenshot: a reader asked for more. With the `theme` item, call `contrast.set("standard")`; markup is overwritten. For a capture, set the tool\'s emulation (Playwright: `contrast: "no-preference"`). Without the `theme` item, set `data-contrast="standard"` on `<html>` in the markup.',
      },
      {
        text: "Your own colours do not follow. A colour from a role does. A literal colour, or an app's own token, stays as it was. Use roles.",
      },
      {
        text: "Set `data-contrast` on `<html>` only. A subtree with it changes nothing.",
      },
    ],
  },
];

/** 4. What keeps working until 0.14.0, and what does not. */
export const UNTIL = {
  release: "0.14.0",
  keeps: [
    "`add pluto-theme`, which installs `kuiper-theme`.",
    "A visitor's stored choice under `pluto-theme`, carried over on their first visit.",
    "The old context keys, set beside the new ones, and read by the eight field controls.",
  ],
  stops: "The four old keyframe names stop now: rename them first (step 1).",
};

/** 5. What did not change. */
export const UNCHANGED = {
  names:
    "Every CSS variable, class, utility, prop, slot and export name the sections above do not name. The brand: Pluto Systems, its mark and the lockup. The site's address.",
  /** 020 decision 18: the exported constants that keep their names and change their values. */
  values: [
    ["THEME_KEY", "`kuiper-theme`"],
    [
      "THEME_SCRIPT",
      "the head script, which carries the old key over and writes `data-scheme` and `data-contrast`",
    ],
    ["FIELD_CONTEXT_KEY", "`kuiper:field`"],
    ["FIELD_SET_CONTEXT_KEY", "`kuiper:field-set`"],
    [
      "shikiTheme.name",
      '`kuiper-code`. In 0.11.0 the export was `codeTheme`; "From 0.11.0", step 5, renames it.',
    ],
  ] as const,
};
