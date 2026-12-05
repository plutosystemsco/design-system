# An error summary every reader reads once

- **Status:** complete. Its probes have not run yet. They run in CI before any build (§8).
- **Date:** 2026-12-04
- **Author:** a researcher
- **Question:** Which error-summary markup do all four pairs read once? That means the title once and each message once, under NVDA with Firefox and with Chromium, and under VoiceOver with Chrome and with WebKit. It must keep `019` decision 1 (the focus move and the alert on one submit) and `022t`'s `attempt`. Which faults can Kuiper's markup fix, and which are a reader's own, shown with evidence (roadmap §6 Q7)?
- **Stands on:** [the list double read](2026-11-17-the-error-summary-list-double-read.md), cited as *the list memo*; [the seventh matrix run](2026-11-17-the-seventh-matrix-run.md) and [the eighth](2026-11-17-the-eighth-matrix-run.md), cited as *run 7's memo* and *run 8's memo*; [the re-announcement memo](2026-11-16-error-summary-re-announcement.md); the specifications [`019`](../specifications/019-the-error-summary-alert-inside-and-the-label-in-view.md), [`019b`](../specifications/019b-the-error-summarys-messages-are-read-once.md), [`019e`](../specifications/019e-the-error-summarys-list-returns.md), [`019d`](../specifications/019d-a-long-error-message-wraps-at-320-px.md), [`022t`](../specifications/022t-the-error-summary-speaks-again-on-an-unchanged-submit.md) and [`022z`](../specifications/022z-l3-learns-voiceovers-doubled-phrase.md); the `019c`, `019f`, `022ac` and `022af` rows of [`roadmap.md`](../roadmap.md) §2, and its §6 Q7.
- **What it blocks:** `019f`'s specification. It also shapes `019c` (folded in, §10), `022af`'s first reader lines, and `019d`'s order.
- **Evidence folder:** [`2026-12-04-an-error-summary-every-reader-reads-once/`](2026-12-04-an-error-summary-every-reader-reads-once/), seven bare-HTML probe pages (§8).

## How to read this memo

Every claim carries a label.

- **READ:** a source says so, read on 2026-12-04. Kuiper's files are read at `db36482` on `release/0.13.0`. Sources outside Kuiper are below. Those not in `context/prior_art/` were fetched into this session's scratchpad, outside the repository. Their licences are recorded here, as `prior_art/README.md` would record them. That file is not edited by this memo.
- **EXECUTED:** run in this session, on macOS, by scratch scripts outside the repository. Playwright 1.64.1 with its Chromium, Firefox and WebKit builds (`chromium-1248`, `firefox-1555`, `webkit-2370`), and axe-core 4.14.0, all from the main checkout's `node_modules`. The scripts loaded the probe pages from disk, pressed the submit button, and read Chromium's tree over CDP (`Accessibility.getFullAXTree`) and axe's verdict in all three engines. This Playwright has no way to read Firefox's or WebKit's own tree.
- **INFERRED:** our reasoning.
- **No screen reader ran here.** Every claim about speech is READ from a run's log or a reader's source, or INFERRED. The probes in §8 are how it becomes EXECUTED.

**Sources outside Kuiper, and their licences.**

| Source | Commit or version read | Licence | Used for |
|---|---|---|---|
| NVDA, `nvaccess/nvda` | `d0891ff` (`master`, 2026-12-03), sparse clone | GPL v2 or later, with two exceptions (`copying.txt`) | `source/NVDAObjects/IAccessible/__init__.py`, `ia2Web.py`, `behaviors.py`, `controlTypes/role.py`, `speech/speech.py` |
| Chromium, `chromium/chromium` | `main`, raw files read 2026-12-04; the manager's last commit `4f7467d` (2026-12-01) | BSD-3-Clause | `ui/accessibility/platform/browser_accessibility_manager_mac.mm`, `ax_platform_node_cocoa.mm`, `ax_platform_node_mac.mm` |
| Firefox, through the `mozilla/gecko-dev` mirror | `f3ad75c` (2025-06-18). The mirror lags. `mozilla-firefox/firefox`'s raw file returned 404 here | MPL 2.0 | `accessible/base/RoleMap.h` |
| GOV.UK Frontend | `context/prior_art/alphagov-govuk-frontend` at `a11bd33` | MIT | The error summary's template |
| Primer's guidance | `context/prior_art/primer-design` at `87f799f` | MIT | `ui-patterns/forms/overview.mdx`, `components/banner.mdx` |
| Carbon | `context/prior_art/carbon-design-system-carbon` at `fa75d78`; `carbon-website` at `5e9cd1d` | Apache-2.0 | `Notification.tsx`; the forms pattern page |
| React Aria, Spectrum's headless layer, `adobe/react-spectrum` | `main`, raw file read 2026-12-04 | Apache-2.0 (the file's header) | `packages/react-aria/src/form/useFormValidation.ts`; the React Spectrum and React Aria forms pages |
| Atlassian, `@atlaskit/form` 18.3.5 | the Bitbucket mirror's `master`, raw files read 2026-12-04 | Apache-2.0 (`package.json`) | `design-system/form/src/message-wrapper.tsx`; the form examples page |
| WAI-ARIA 1.2 | w3.org/TR/wai-aria-1.2, §5.2.8 | W3C document licence | Which roles take a name from content |

Nothing is copied from any of them. Each is described in our own words.

**Terms.**

- A **pair** is one reader with one browser: N-chr (NVDA with Chrome), N-ff (NVDA with Firefox), VO chr (VoiceOver with Chrome), VO wk (VoiceOver with WebKit).
- The **root** is `data-slot="error-summary"`: `tabindex="-1"`, no role, the element apps focus. The **content node** is `data-slot="error-summary-content"`, with `role="alert"`. It holds the title, the message and the links (`022t`'s terms).
- The **list markup** is today's: `ul > li > a`. The **box markup** is `019b`'s: the links straight in a `div`.
- NVDA's **alert walk** is what NVDA does on a browser's alert event (`event_alert`).
- NVDA's **dialog text** is a text NVDA gathers from an alert's children and uses as the alert's description when the page gives none (§2.3).
- A **text child** is the static-text node a browser puts under a link that takes its name from its own text.
- A **probe page** is a bare-HTML page that copies one markup's structure, with no Kuiper code, for a screen-reader job to load (§8).

## 1. What the runs heard

| Markup | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| List (runs 5 to 7, and today) | Once: "alert. There is a problem, heading, level 2. list. list item, 1 of 3. Enter a project name, link, same page …" | Each message twice: "list. Enter a project name, 1 of 3. Enter a project name, link, same page …" | Each message twice, side by side: "There is a problem Enter a project name Enter a project name …" | Passes; phrases unseen |
| Box (`019b`, run 8) | No title; each message three times: "section. alert, Enter a project name Enter a project name … . Enter a project name, link, same page …" | The same | Each message twice, word for word as on the list | Passes; phrases unseen |

- **READ:** the cells are *run 7's memo* §3.2 and §3.3, and *run 8's memo* §2.1 to §2.4. N-chr's list phrase is *the list memo* §1, from run 5.
- **READ, `019c`:** under VO chr the title also faults, in some attempts. The phrase is "There is a problem and 1 more item group. There is a problem Enter …" on the list (4 of 15 attempts in run 7), and "… and 3 more items group" on the box (1 of 15 in run 8).
- **READ:** VO wk passed every summary test on both markups. Passing tests print no phrases, and the artifacts that hold them were never downloaded (*run 8's memo* §2.4).

## 2. NVDA, read in its source

### 2.1 An alert is NVDA's `Dialog`

- **READ,** `ia2Web.py` lines 474–537: for a web object in Chromium or Firefox (IAccessible2), an object whose role is alert gets the `Dialog` behaviour. The same file removes `Dialog` from ARIA dialogs and tab panels, "Don't try to calculate text for ARIA dialogs" (#2390). It does not remove it from alerts. `IAccessible/__init__.py` line 2848 maps alerts to `Dialog` again, for every window class.
- **READ,** `behaviors.py` lines 188–193: `Dialog`'s description is the object's own description if it has one. Only if it has none is it the dialog text.

### 2.2 The description decides the walk

**READ,** `IAccessible/__init__.py` lines 2025–2066, NVDA's alert walk:

1. If the alert has no name, no description and no children, stop.
2. Handle any pending focus event first. If the alert is an ancestor of the focus, stop.
3. Speak the alert itself, as for focus: its name, its role ("alert") and its description.
4. Visit every descendant. **If the alert has a description, speak only the focusable ones.** If it has none, speak the focusable ones, and also every heading, list and list item, and static text whose parent is a paragraph.

- **READ,** `speech.py` lines 939–1010 and 2040–2075: as for focus, a list item's role is not said when it has a name ("list item" is in `silentRolesOnFocus`, `role.py` line 545). A list item with no name is said by its role.
- **READ,** `NVDAObjects/__init__.py` lines 1590–1603: an alert is not navigable text, so no line of its text is spoken in step 3.

### 2.3 The dialog text

**READ,** `behaviors.py` lines 92–186, `getDialogText`:

- It walks the alert's children. It descends into sections, paragraphs, groupings, panes and unknown roles.
- It takes text only from static text, labels, links and read-only edits. **It skips headings and lists,** and does not descend into a list.
- **For a link, it adds the link's name, then the link's text.** In a browser's IAccessible2 tree, a link's text does not count as already holding its name (`isNameIncluded` is false unless the text is NVDA's own object text). So the same words go in twice.

### 2.4 The three phrases, explained

- **The list, N-chr.** INFERRED from §2.2 and §2.3: the dialog text is empty (the heading and the list are skipped). So the alert has no description. The walk speaks the heading, the list, each nameless list item ("list item, 1 of 3"), and each link. That is the phrase run 5 printed, word for word.
- **The list, N-ff.** The same walk. But Firefox names each list item with the text inside it (§4). So NVDA says the list item's name, "Enter a project name, 1 of 3", then the link. That is the double.
- **The box, both browsers.** The dialog text now finds the links, through the section `div`s, and adds each one's name and text: "Enter a project name Enter a project name …". So the alert has a description. The walk then speaks only focusable descendants. The heading is not one, so **the title is never spoken.** Each link is spoken once more. Three times in all, and no title: run 8's phrase, word for word.
- **INFERRED:** this confirms *run 8's memo* §2.2's recollection of `getDialogText`, now READ. It also explains why the title vanished, which that memo did not: a non-empty dialog text switches the walk to focusable descendants only.

### 2.5 A fault no test has heard: a message drops the title

- **READ,** `getDialogText`: a paragraph is descended into, and its static text is taken.
- **INFERRED:** so on today's list markup, a summary with a `message` has a non-empty dialog text, the message. The walk then speaks only the links. NVDA would say "alert, We could not create your account. Try again." and the links, **with no title**. A summary with only a message, as a block's server failure renders it (`formError` passed as `message`), would say the message alone.
- **READ:** no speech test renders a `message`. The five tests that judge the title pass only `errors` (`error-summary.sr.ts`, `settings.sr.ts`, `sign-in.sr.ts`, `sign-up.sr.ts`).
- Whether Chromium and Firefox expose the paragraph's text as a child NVDA reads here is not READ. The probes' `?message` mode decides it (§8).

### 2.6 What follows for NVDA

**INFERRED,** from §2.2 to §2.4:

- NVDA's alert speech is decided by one thing: whether the alert has a description.
- With no description, NVDA reads list items, and Firefox's named list items double each message.
- With the dialog text as the description, NVDA drops the title and doubles each link.
- **With a description the page gives,** NVDA uses it as it stands (§2.1), speaks it once with the alert, and then speaks only the links, each once. That holds whatever the browser does to list items, since list items are no longer spoken. **This is the lever:** `aria-describedby` on the content node, naming the title and the message.

## 3. VoiceOver

### 3.1 What can be read

- **READ:** VoiceOver's source is not public. Apple's documentation does not say how VoiceOver reads a live region.
- **READ,** `browser_accessibility_manager_mac.mm` lines 175–180 and 228–282: on an alert, Chromium posts macOS's "live region created" notification, then a "live region changed" one, 20 ms later. VoiceOver then reads the region itself, from the tree. Chromium supplies no text of its own, except in an installed web app's window.
- **READ,** `ax_platform_node_cocoa.mm` lines 2945–2973: Chromium gives a link that takes its name from its own text that name as its title (`AXTitle`). The link's text child carries the same words as its value. A list item's or a cell's title is left empty when it comes from content, so the list item adds no words.
- **EXECUTED,** Chromium's tree for every probe page: on the list and the box, each link has a name "from contents" and a `StaticText` child with the same words. With `aria-label` and its visible text `aria-hidden` (page D), the link's name is "from attribute" and it has no child.
- **READ,** `ax_platform_node_cocoa.mm` lines 2417–2436: a description that does not come from `aria-description` is exposed as help (`AXHelp`); one from `aria-description` goes to custom content instead (lines 3930–3946). INFERRED: `aria-describedby`'s description is of the first kind, so it is help. VoiceOver speaks help as a hint, after a pause, for the element its cursor is on (INFERRED from VoiceOver's settings, not READ).

### 3.2 Why VoiceOver with Chrome doubles each message

Three hypotheses, none READ.

- **H1, the text child.** VoiceOver reads a link's title, then its text child. Chromium supplies both. The title, a heading, is not doubled, so VoiceOver would treat links in a live region differently from headings. INFERRED; WebKit's exposure of the same link was not read.
- **H2, the focus move.** The root takes focus as the alert appears. VoiceOver may read the focused group and the region together. The hint that follows, "You are currently on a heading level 2", says its cursor went into the root (READ, *run 8's memo* §2.3).
- **H3, something else** in VoiceOver's reading of Chromium's tree.

What the runs already say:

- **READ:** removing the list changed nothing under VO chr (*run 8's memo* §2.3). So the list item is not the cause.
- **READ:** VO wk passes on the same markup. So the same DOM is read once by VoiceOver when WebKit builds the tree. INFERRED: the cause lies in the pairing of VoiceOver with Chromium's tree.
- The probes separate H1 from H2 (pages D and E, and the `?nofocus` mode, §8).

### 3.3 The title in the focus phrase (`019c`)

- **READ:** "There is a problem and 3 more items group" is how VoiceOver speaks the focused root: a group with no name, summarised by its first item and a count.
- **INFERRED:** the phrase holds the title because the root has no name. When it lands in the same entry as the alert's phrase, the title is said twice. Naming the root would replace the summary with the name. `019` decision 2 keeps the root nameless, after GOV.UK's JAWS finding, which was about a named alert. A name on the root, outside the alert, is a different case, but it adds words every reader says.
- **READ:** VO wk does not fault the title in any run.

### 3.4 Known bug reports

- **READ,** a web search on 2026-12-04 ("VoiceOver Chrome live region link text read twice role alert duplicate"): no report matches a link inside an alert read twice under Chrome and VoiceOver. An AppleVis thread reports live content read twice in that pairing, but only inside an iframe, and not in Safari. A Mozilla bug reports double speech under NVDA when `aria-live="assertive"` is added to `role="alert"`; Kuiper adds no `aria-live`.
- **INFERRED:** no public report proves VO chr's double to be the reader's own. The evidence has to come from our probes.

## 4. Firefox names a list item

- **READ,** the gecko-dev mirror's `RoleMap.h` lines 319–330: `LISTITEM` takes its name from its subtree (`eNameFromSubtreeRule`). `ALERT` takes one only if required (lines 50–61). *The list memo* §1 read the same line at an older commit.
- **READ,** WAI-ARIA 1.2 §5.2.8: `listitem` is a role named from author only. It is not among the roles named from content. `link` and `heading` are.
- **INFERRED:** so Firefox's name on a list item goes beyond ARIA 1.2, and NVDA then speaks it. It is a fault of that pairing. But §2.6's description makes NVDA skip list items, so it costs Kuiper nothing to avoid. It is fixed, not ledgered.

## 5. How five systems build an error summary

Studied, not copied.

- **GOV.UK** (READ, `template.njk`): the root holds a child with `role="alert"`, which holds an `h2` title, an optional paragraph and a list of links. The list items hold only links. No `aria-describedby`. The summary is rendered with the page and focused on load, so its alert is not raised on insertion (*the list memo* §3, INFERRED there). Kuiper's structure is this one; its timing is not (`019` decision 1).
- **Carbon** (READ, `Notification.tsx` lines 667–760; the forms pattern page, lines 566–634): no error summary. A server failure shows an inline notification. Its root carries `role` (default `status`, or `alert`), and holds a title and a subtitle as `div`s, with no heading and no links. Field errors are inline.
- **Primer** (READ, `overview.mdx` lines 398–433; `banner.mdx` lines 295–325): an "interactive summary of errors" in a critical banner, with each invalid field as a link. **No live region:** focus moves into the banner, to its first link or its heading. The guidance says live regions should not be used for form validation.
- **Spectrum** (READ, the React Spectrum and React Aria forms pages; `useFormValidation.ts` lines 74–79): no error summary. On a failed submit the first invalid field takes focus. Errors are shown in each field's help text.
- **Atlassian** (READ, the form examples page; `message-wrapper.tsx`): no error summary. Each field's message sits in a wrapper with `aria-live="polite"`, which must be in the page before the message appears.

INFERRED, what this says:

- Only GOV.UK has Kuiper's shape, and its timing avoids NVDA's alert walk. Primer avoids live regions altogether. Carbon's alert holds no links. Spectrum and Atlassian send focus to fields or speak field messages.
- So no reference system has met this problem: a summary inserted with an alert that holds links, read under four pairs. None has a fix to study. Kuiper's evidence must be its own.

## 6. The candidates

Each keeps `019` decision 1 (the alert on the content node, focus on the root) and `022t` (the content node keyed on `attempt`), unless marked. NVDA's column is predicted from its source (§2), so it is INFERRED. VoiceOver's is unknown until the probes run, unless READ from a run.

| # | Markup | N-chr | N-ff | VO chr | VO wk | Cost |
|---|---|---|---|---|---|---|
| A | Today: the list | once (READ) | twice (READ) | twice (READ) | passes (READ) | none; it fails |
| B | The box (`019b`) | no title, three times (READ) | the same (READ) | twice (READ) | passes (READ) | refuted by run 8 |
| **C** | **The list, with `aria-describedby` on the content node naming the title and the message** | **once** | **once** | unknown: risk of the title twice | unknown | an id per part; NVDA's "1 of 3" leaves the announcement |
| D | C, with each link named by `aria-label` and its visible text `aria-hidden` | once | once | tests H1 | unknown | translation (below); a label that must equal the text |
| G | The list, with the root a group named "Error summary" | once, "Error summary, grouping" first | twice | tests `019c` | unknown | new words; breaks `019` decision 2 |
| H | C, D and G together | once | once | the full target | unknown | all of the above |

**C, the lead candidate.**

- **INFERRED, NVDA, both browsers:** "section. alert, There is a problem. Enter a project name, link, same page. Enter the owner's email address, link, same page. Choose who can see the project, link, same page." With a message: "alert, There is a problem We could not create … Try again." then the links. The title and every message once. It also fixes §2.5.
- **EXECUTED, Chromium:** the alert's description is "There is a problem", or "There is a problem We could not create your project. Try again." with `?message`. The tree is otherwise today's. axe finds 0 violations in all three engines.
- **The list stays.** In browse mode a reader still hears "list, 3 items". The item's class names and structure do not change, so no app's selector breaks.
- **The cost:** NVDA's alert walk no longer says "1 of 3". The count leaves the announcement, as it would under every markup that reads once (*the list memo* §4).
- **Ids.** Each part named needs an id unique per instance. Svelte 5's `$props.id()` gives one (INFERRED; the builder checks the pinned Svelte). The ids live inside the `{#key attempt}` block, so a new content node keeps the same ids.
- **`announce={false}`:** the attribute goes with the role. Without an alert, a description changes nothing NVDA does on focus of the root.
- **The VoiceOver risk.** VoiceOver may speak the description and then the content, saying the title twice. Chromium exposes the description as help (§3.1), which VoiceOver speaks as a hint for its cursor's element, and the cursor lands on the heading, not the alert. So the risk looks small (INFERRED). The probe decides.
- **Browse mode under NVDA.** NVDA reports a container's description when it is moved to by focus or quick navigation (READ, `speech.py` lines 2340–2370), unless its back end marks the description as the element's own content (`descriptionIsContent`, set in NVDA's C++ back ends, not READ). So a reader moving into the alert by quick navigation may hear "alert, There is a problem" before the heading. That is orientation, not an announcement, and no rule judges it. The probe records it (K5).
- **JAWS** is not tested in this project. GOV.UK removed a name from its alert for JAWS (`019` decision 2). A description is not a name, but JAWS might read it before the content. INFERRED risk, unproven either way.

**D, for VoiceOver with Chrome, if H1 holds.**

- **EXECUTED, Chromium:** each link is named "from attribute" and has no text child. axe finds 0 violations.
- **INFERRED, NVDA:** the link is named and read once. Under C the list items are not spoken.
- **The cost:** a page translator such as a browser's built-in one may translate the visible text and leave `aria-label` in the source language. A reader then hears the untranslated message, and a voice-control user's spoken words no longer match the name (WCAG 2.5.3). The message is the app's own text, usually already in the page's language, so the risk is confined to machine translation. INFERRED. The label must always equal the visible text; the item sets both from one string.

**G, for `019c`.** A diagnostic first. If naming the root removes the title from VoiceOver's focus phrase, the words and their translation are a question for the owner (§9), since the item would add text of its own.

**Rejected, with the reason.**

- **B, the box:** run 8 (READ). §2.4 explains it from NVDA's source.
- **`role="none"` on the list and its items:** INFERRED from §2.3 and *the list memo* §4's EXECUTED tree (the links straight under the alert). NVDA's dialog text then finds the links as it does on the box: no title, each message three times.
- **A named alert** (`aria-labelledby` the title): INFERRED from §2.2. The dialog text stays empty, so NVDA says "There is a problem, alert", then the heading again in its walk. The title twice.
- **Focus inside the alert** (the heading or the first link), as Primer focuses its banner's first link: READ, §2.2 step 2. NVDA drops the whole alert when the focus is inside it.
- **No alert, focus only** (Primer's way): it breaks `019` decision 1, which this memo must keep. NVDA says "section" on a root with no role (*the re-announcement memo* §1.3).
- **The count in words:** a separate question for the owner (`019b` open question 2). No candidate needs it.

## 7. What Kuiper can fix, and what is a reader's own

The owner's rule (roadmap §6 Q7): a failure shown, with evidence, to be the screen reader's own, or its browser pairing's, may take a fault-ledger line with a review date. The evidence kinds are the reader's own source, a bare-HTML probe, or a second reader passing (`022af`'s row).

| Fault | Whose | Evidence | Ledger? |
|---|---|---|---|
| NVDA doubles a link in its dialog text, and then drops the title (the box) | NVDA's: it adds a link's name and its text, which are the same words | NVDA's source, READ (§2.3) | **No.** Avoidable in markup at no cost (C). |
| NVDA with Firefox reads a list item and its link | The pairing's: Firefox names list items beyond ARIA 1.2; NVDA speaks list items | Firefox's source and ARIA 1.2, READ (§4); NVDA's source, READ (§2.2); N-chr reads once, READ | **No.** C stops it. |
| NVDA drops the title when a message is present | NVDA's dialog text, as above | NVDA's source, READ (§2.5); the `?message` probe will show it | **No.** C fixes it. |
| VO chr doubles each message | Unknown until the probes run. INFERRED: the pairing's, since VO wk reads the same DOM once | VO wk passing, READ (runs 7, 8); Chromium's link exposure, READ (§3.1); probes A to E to come | **Only if** D also doubles, or the owner rules D's cost too high. The line's evidence: the probe phrases of A, C and D under VO chr and VO wk, E's phrase, and Chromium's source. |
| VO chr says the title in its focus phrase (`019c`) | VoiceOver's summary of an unnamed group | the phrase, READ; VO wk passing, READ; probe G to come | **Only if** G does not remove it, or the owner declines new words. |

**INFERRED:** every NVDA fault has a markup fix, so none is ledgered. Only VoiceOver with Chrome may leave a residue, and only after the probes show it.

## 8. The probes

### 8.1 The pages

Seven pages in the evidence folder, each self-contained: no framework, no Kuiper code, no network.

| Page | What it is |
|---|---|
| `a-list.html` | Today's list markup. The baseline. |
| `b-box.html` | `019b`'s box. Calibration: it must reproduce run 8. |
| `c-list-described.html` | Candidate C. |
| `d-list-described-labelled-links.html` | Candidate D (C plus labelled links). |
| `e-list-text-only.html` | Diagnostic: the list with plain text, no links. |
| `g-list-named-root.html` | Diagnostic for `019c`: the root a group named "Error summary". |
| `h-combined.html` | C, D and G together. |

- **Each page copies the item's structure** (READ, `error-summary.svelte`): a root with `tabindex="-1"` and no role holds a content node with `role="alert"`, then an `h2`, then the body. The first submit inserts the root and the content node in one task, then focuses the root (`019` decision 1). Each later submit replaces only the content node, as `{#key attempt}` does (`022t` decision 2).
- **The form** has the keyboard example's three fields and texts: "Project name", "Owner email", a radio set "Who can see the project" with "Only me", and the button "Create project". Each link focuses its field with no hash. The page sets `body[data-view-ready]`, the suite's ready mark (`tests/sr/sr.ts`).
- **Two query modes.** `?message` adds the paragraph "We could not create your project. Try again." `?nofocus` skips the focus move; it is the diagnostic for H2, not a candidate.
- **Not copied:** the inline field errors, the item's scrolling rules and its styles. INFERRED: none of them is inside the alert, so none should change what the alert says. B's calibration tests that.
- **EXECUTED:** every page, with and without `?message`, gives 0 axe violations (six tags: WCAG 2.0 to 2.2 A and AA, and best practice) in Chromium, Firefox and WebKit, after a submit. Focus is on the root in all three. Chromium's trees are as §3.1 and §6 describe.

### 8.2 The harness

These are proposals for a build. Nothing in `tests/` or CI is changed by this memo.

- **One file,** `tests/sr/probe-019f.sr.ts`, skipped unless `SR_PROBE=019f`. It serves the pages with `page.route("**/probe/019f/*", …)` from this evidence folder, so the site and its build do not change. Each test calls `sr.open("/probe/019f/<page><mode>")`.
- **A dispatch input,** `probe`, on the `matrix` workflow, that sets `SR_PROBE` for the four reader jobs and runs only that file. That is a lane-E change, a small change of its own (§10).
- **Every window is printed** to the job log, as JSON with the page, the mode, the step and the phrases, **whether the test passes or fails.** Passing tests print nothing today, and the artifacts cannot be read from here (*run 8's memo*, "How to read").
- **Each check runs three times** (`--repeat-each=3`, no retries), so timing noise shows as a split, not as a pass.

### 8.3 The checks

The rules are `tests/sr/rules.ts`'s. `M` is the three messages, plus the paragraph in `?message` mode.

- **K1, the insertion.** Focus "Create project"; take the before window; press Enter; take the after window. Judge L1 and L3 for the title and each of `M`, and L2 for the title. Pages A to H, both modes.
- **K2, the unchanged second submit.** K1, then Enter again from the button. Check that the old content node is gone and the root is focused. Judge as K1. Pages A, C, D, H, both modes.
- **K3, the links.** After K1, focus each link and press Enter. Judge F1 for "Project name", "Owner email" and "Only me". Pages A (control), D and H.
- **K4, the alert alone.** K1 in `?nofocus` mode. Judge L1 and L3. Pages A and C. If VO chr reads once here and twice in K1, H2 holds.
- **K5, the walk.** After K1, under NVDA in browse mode and VoiceOver, take eight steps from the heading with `sr.steps`. Record only. It shows whether C's description is heard again when moving through the summary.

### 8.4 What each pair should say, stated in advance

| Page | N-chr | N-ff | VO chr | VO wk |
|---|---|---|---|---|
| A | pass | L3 each message | L3 each message; the title sometimes | pass |
| A `?message` | **L1 title** (§2.5) | **L1 title** | unknown | unknown |
| B | L1 title; L3 each message | the same | L3 each message | pass |
| C, both modes | pass | pass | unknown | unknown |
| D | pass | pass | pass if H1 | unknown |
| E | messages not spoken (nameless list items; text not in a paragraph) | each message once, as a list item's name | once if H1 | unknown |
| G | pass; "Error summary, grouping" first | L3 each message | title fault gone if the name replaces the summary | unknown |
| H | pass | pass | pass if H1 and G | unknown |

- A's and B's rows are READ from runs 5 to 8, except A `?message`. The other NVDA cells are INFERRED from §2. E is a diagnostic: its NVDA cells are expected to fail L1 and do not count.

### 8.5 How the results decide

- **R1, calibration.** If B does not reproduce run 8 in all four pairs, the probe pages differ from the item in a way that matters. Fix the pages before reading anything else.
- **R2, NVDA.** If C passes K1 and K2 in both NVDA pairs, in both modes, C is the NVDA fix. If it does not, §2's reading is wrong for the CI's NVDA build, and a new memo opens with the phrases. If A `?message` keeps the title, §2.5 is refuted; C is still needed for N-ff.
- **R3, VO chr's double.**
  - D once and C twice: H1 holds. The text child is the cause, and D fixes it in markup. The specification weighs D's cost (§6) and decides.
  - D twice and E once: links double under VO chr whatever their name's source. No markup that keeps links reads once. That is the pairing's own fault: ledger it, with A, C, D and E's phrases, VO wk's, and Chromium's source as the evidence.
  - E twice as well: VO chr doubles plain list text in an alert too. Ledger it the same way.
  - A `?nofocus` once and A twice: H2 holds. The double comes from the focus move and the alert together. Then research the focus's timing before any markup.
- **R4, VO chr's title (`019c`).** If G removes "There is a problem and N more items group" and the title's L3, naming the root fixes it; the words go to the owner. If not, ledger it, with G's phrase and VO wk's.
- **R5, VO wk.** Every candidate must keep VO wk passing. A candidate that breaks it is out.
- **R6, the second submit.** K2 must hold wherever K1 does. If it does not, `022t`'s mechanism has met the new markup, and that is a finding for its spec.

## 9. Ranking and recommendation

1. **C: keep the list; describe the alert by its title and its message.** NVDA's source says it reads each message once, and the title once, in both browsers. It also fixes the message case no test has heard. It changes no structure and no class. It costs NVDA's "1 of 3" in the announcement, which every markup that reads once costs.
2. **D on top of C, if R3 says H1.** It removes the text child VoiceOver with Chrome may read twice. Its cost is translation and one rule (the label equals the text).
3. **G, if R4 says it works, and the owner accepts new words.** The question for the owner, recommended first: (a) the root takes no name, and `019c`'s residue is ledgered with its evidence; (b) the root is a group named by a new optional prop, empty by default; (c) the root is named "Error summary" in English, with a prop to change it.
4. **A ledger line for whatever VoiceOver with Chrome still doubles** after the above, with R3's evidence, through `022af`.

**Recommendation:** run the probes first. Build C if R1 and R2 hold. Add D, G or ledger lines as R3 and R4 decide, all in one specification, so the item changes once. Do not change the markup before the probe run: `019b`'s criterion 11 rule stands ("the markup is not changed again by guess").

## 10. What follows

- **A lane-E small change first: the probe job** (provisionally `022ag`). The dispatch input, the skip guard, `page.route` serving this folder, and the printing of every window (§8.2). Its check: a dry run (`SR_DRY=1`) drives all seven pages; a dispatch prints B's phrases.
- **Then `019f`'s specification, in lane I,** written from the probe run's phrases. Its decisions follow R1 to R6. It states C's ids, the attribute's presence only with `announce`, the page's and changelog's wording, and the speech criteria: the five summary tests pass L1 and L3 for the title and every message under every pair, or carry a reader line with its evidence. It adds a speech test with a `message`, since none exists (§2.5).
  - It changes the item's page line "Heard with VoiceOver on macOS. NVDA and JAWS are not tested." only as `030` allows; that line is held by `registry.test.ts` (`019b` decision 7).
  - **Kind:** a specification, not a small change. C adds no prop, but D and G change what an app's tests may find by name or role, and the owner may be asked about G's words.
- **`019c` folds into `019f`.** Its question is §3.3; its probe is G; its outcome is R4. Its roadmap row is closed into `019f`'s.
- **`022ac` does not fold in.** It is the search field's polite count under VO chr, another item and another kind of region (*run 7's memo* §3.5). INFERRED: it shares only the pairing. It can use the same probe job, with a page per hypothesis, in a memo of its own.
- **`019d` does not wait.** Its one class, `wrap-anywhere`, goes on the content node, which every candidate keeps (`019d`, "The fix"). It can be rebuilt on the list now. It shares lane I with `019f`, so the two build one after the other; `019d` first, since it is ready.
- **`022af`** (lane E) must land before any reader line this work needs.
- **The scorecard** is not re-run for this memo. It is re-run when `019f` lands (AGENTS.md).

## 11. What this memo did not see

- Any reader's speech. §1 is READ from logs; the rest of the speech claims are INFERRED.
- Firefox's and WebKit's trees for the probe pages. This Playwright cannot read them. Firefox's list-item rule is READ from a mirror that lags by eighteen months.
- NVDA's C++ back ends (`descriptionIsContent`), and the NVDA build CI runs. The source read is `master` of 2026-12-03.
- VoiceOver's own logic, which is not public.
- VO wk's phrases on any markup.
- JAWS and Narrator.
