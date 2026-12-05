# Chromium's part in VoiceOver with Chrome

- **Status:** complete. Its probes are proposed for `022ak`; none has run under a reader.
- **Date:** 2026-12-04
- **Author:** a researcher
- **Question:** Four rows of run 9 fail only under VoiceOver with Chrome: row 2 (each error-summary message read twice), rows 18 and 20 (identical status text not spoken again: search S2, toast S4) and row 21 (the spinner). VoiceOver has no public source and Apple's tracker is private. So a `022af` reader line for these rows can only name Chromium, from its public source at the pinned version or from an issue its maintainers confirm (`022af` decision 3). For each row: is Chromium the culprit, shown strongly; implicated but not strongly shown; or is the fault Kuiper's, because conforming markup reads right in every pair?
- **Stands on:** [the ninth matrix run](2026-12-04-the-ninth-matrix-run.md), cited as *run 9's memo* (its §4.2, §4.7, §4.8 and proposal 9); [the `019f` memo](2026-12-04-an-error-summary-every-reader-reads-once.md), cited as *the 019f memo* (its §3); the specifications [`022af`](../specifications/022af-a-readers-own-fault-is-ledgered.md) (decision 3, the evidence bar; decision 4, upstream reports) and [`022ag`](../specifications/022ag-the-screen-reader-probe-job.md) (the probe job); `roadmap.md` §6 Q7 and Q10.
- **What it blocks:** whether rows 2, 18, 20 and 21 may ever take a `022af` line; the scope of `022ak` (§5) and `022ac` (§6); the owner's upstream report (§7).
- **Evidence beside it:** [`2026-12-04-chromiums-part-in-voiceover-with-chrome/`](2026-12-04-chromiums-part-in-voiceover-with-chrome/):
  - `live-probe.mjs`, `live-probe.txt`: Chromium's own tree for a status region emptied and refilled (CDP).
  - `native-tree.mjs`: Chromium's macOS tree and the macOS notifications it posts, through `chrome://accessibility`. Its outputs: `native-status-repeat.txt`, `native-spinner.txt`, `native-error-summary-a.txt`, `native-alert-names.txt`.
  - `status-repeat.html`, `spinner-label.html`, `alert-names.html`: the bare pages those read. `alert-names.html` is also proposed as a `022ak` page (§5).
  - `space-probe.mjs`, `space-probe.txt`: what a trailing space does to a status's text in Chromium's tree.
  - `tracker.txt`: every Chromium issue read, its status and its maintainers' words. `searches.txt`: every query run. `tracker-search.py`, `tracker-updates.py`: the scripts that read them.

## How to read this memo

- **READ:** a source says so, read on 2026-12-04. Kuiper's files at `52b6f41` (`release/0.13.0`). Chromium at the tag `156.0.8078.4`, raw files from the GitHub mirror `chromium/chromium` (the tag's commit `f842f52ef39f`; its `chrome/VERSION` says 156.0.8078.4). Commits and their ancestry from the mirror's API. The tracker from `issues.chromium.org`'s public JSON (`tracker.txt`). WebKit at `main`, commit `d193698ca8` (2026-12-05 UTC), for contrast only.
- **EXECUTED:** run here on 2026-12-04, on macOS 26.5 (Darwin 25.5.0), Node 22.14, with Playwright 1.64.1 and its `chromium-1248` from the main checkout's `node_modules` and browser cache. That is the build CI runs (§1). The CDP probes use the headless shell. `native-tree.mjs` uses the full "Chrome for Testing" build in new headless mode, since the shell has no `chrome://` pages.
- **INFERRED:** our reasoning.
- **No screen reader ran here.** This machine refuses assistive access to scripts (EXECUTED: `AXIsProcessTrusted()` is 0, and System Events answers "osascript is not allowed assistive access. (-1719)"). Every claim about what VoiceOver says is READ from a run's log or a tracker, or INFERRED.

**Sources outside Kuiper, and their licences.** Nothing is copied from them; each is described in our own words.

| Source | Version read | Licence | Used for |
|---|---|---|---|
| Chromium, `chromium/chromium` | tag `156.0.8078.4` (`f842f52ef39f`) | BSD-3-Clause (`LICENSE`) | `ui/accessibility/ax_event_generator.cc`; `ui/accessibility/platform/browser_accessibility_manager_mac.mm`, `ax_platform_node_cocoa.mm`, `ax_platform_node_mac.mm`; commits `c2df1254`, `af67165d`, `c96f02a2` |
| WebKit, `WebKit/WebKit` | `main`, `d193698ca8` | BSD-2-Clause (each file's header) | `Source/WebCore/accessibility/AXCoreObject.cpp`, `AXLiveRegionManager.cpp`, `AXObjectCache.cpp`; `UnifiedWebPreferences.yaml` |
| Svelte | 5.57.3, pinned by `bun.lock` | MIT | `src/internal/client/render.js`, `set_text` |
| The Chromium tracker | issues as of 2026-12-04 | — | `tracker.txt` |
| WAI-ARIA 1.2 | w3.org/TR/wai-aria-1.2, `aria-relevant` | W3C document licence | the note on removals (§2.7) |

**Terms.**

- A **pair** is one reader with one browser: N-chr, N-ff, VO chr, VO wk (*run 9's memo*).
- A **live region** is an element whose changes a reader announces without moving focus (`role="status"`, `role="alert"`, `aria-live`). Its **root** is the element that carries the role or attribute.
- To **empty** a region is to remove its text. To **refill** it is to write text into it again.
- **`AXLiveRegionChanged`** is the macOS notification a browser posts on a live region's root to tell VoiceOver the region changed. VoiceOver then reads the region from the tree. **`AXTitle`**, **`AXDescription`** and **`AXValue`** are the macOS attributes that carry an element's name and text.
- The **event generator** is Chromium's code that turns changes in its accessibility tree into events (`ax_event_generator.cc`). The **mac manager** turns those events into macOS notifications (`browser_accessibility_manager_mac.mm`).

## The answer, row by row

| Row | Test | Conclusion | The strong piece, or what is missing |
|---|---|---|---|
| 18 | search-field S2, the count again | **Chromium is the culprit, shown strongly** | Source at 156 (§2.3) and tracker issue 470127832, accepted, with Chrome's test team's reproduction (§2.6). A line still waits on `022af`'s third test: three conforming workarounds are untried (§2.7) |
| 20 | toast S4, repeat | **Chromium is the culprit, shown strongly** | The same as row 18: the toaster speaks through the same `Status` (§2.1) |
| 21 | spinner, the label | **Chromium is the culprit, shown strongly** | The same cause. The test empties the label and writes the same words back (§2.8). One more probe: a different label (§5) |
| 2 | the five error-summary tests, each message twice | **Chromium is implicated, not strongly shown** | Chromium 156 gives each link its name in both `AXTitle` and `AXDescription`, and a heading only in `AXTitle` (§3.1). What is missing: that this is what VoiceOver says twice. `alert-names.html` under VO chr splits it (§3.5) |

No row is Kuiper's by the third test today. No conforming markup is yet known to read right in every pair. Two rows could become Kuiper's after `022ak`'s probes: 18 and 20 if a workaround of §2.7 reads right in every pair, and 2 if §3.7's button question goes that way.

## 1. The version the matrix runs

- **READ:** `bun.lock` pins `playwright@1.64.1` and `playwright-core@1.64.1` (lines 617 and 619). Its `browsers.json` names `chromium` revision `1248`, `browserVersion` `156.0.8078.4`, titled "Chrome for Testing".
- **READ:** the speech suite's `chromium` project uses `devices["Desktop Chrome"]` with no `channel` (`playwright.sr.config.ts:71`). The reader jobs install it with `bun --bun playwright install ${{ matrix.browser }}` (`matrix.yml:252`, `:302`). So VO chr is VoiceOver with Playwright's own Chromium 156.0.8078.4, not a branded Chrome.
- **READ:** the VoiceOver jobs run on `macos-26` (`matrix.yml:201`). *Run 9's memo* read the setup recording's name, `darwin-25.6.0`. INFERRED: macOS 26.6.
- **READ:** `git log -G'playwright-core@1' -- bun.lock` shows one change, `33e94de` (2026-10-28). Every matrix run so far ran this Chromium.
- **EXECUTED:** every script here printed `chromium 156.0.8078.4`.

## 2. Rows 18, 20 and 21: identical text is not spoken again

### 2.1 What Kuiper does

- **READ, `Status`** (`status.svelte`): a `div` with `role="status"`, `aria-live="polite"` and `aria-atomic="true"`, rendered from the first render, holding `{text}`. Its comment says: "Setting the same text twice is not announced again; put a working message between results."
- **READ, Svelte 5.57.3:** the compiled `Status` keeps one text node and sets its `nodeValue` (`$.set_text`, `render.js:46–54`). So emptying writes `""` into the same text node, and refilling writes the words back.
- **READ, the search field** (`search-field.svelte`): each keystroke empties the status (`said = ""`), and the count is written again 750 ms after typing pauses (`SEARCH_FIELD_SETTLE_MS`). Its comment: "One text written twice is not spoken twice. So each keystroke empties the status … so the same count is a change (022r)."
- **READ, the toaster** (`toaster.svelte:511`; `toast-queue.ts:117`, `:525–535`): the polite announcer is the same `Status`. Each message stays 1000 ms (`SPEECH_MS`), then the announcer is emptied. S4's second Save comes 3 s after the first.
- **INFERRED:** in both rows Kuiper does what Chromium's engineer advises on 407951366: "clear the live region + wait + re-add the text" (§2.6). It still fails under VO chr in every attempt that ran, in every sample (*run 9's memo* §4.7; S4 did not run in run 10).

### 2.2 What Chromium's tree does when a region is emptied

**EXECUTED** (`live-probe.mjs`, `live-probe.txt`; CDP `Accessibility.getFullAXTree` after each step):

- Writing "3 results" into `Status`'s text node adds a `StaticText` under the status node.
- Writing `""` removes that `StaticText` from the tree. The status node is left with no children. It is not kept with an empty name.
- Writing "3 results" again adds the `StaticText` back.
- The spinner test's steps (`textContent = ""`, then `"Loading runs"`) do the same: a removal, then an addition.
- **INFERRED:** so in Chromium, emptying a Kuiper region is a **removal** in the tree, not a text change. That decides which rule in the event generator applies.

### 2.3 What Chromium tells macOS

**READ, Chromium 156.0.8078.4:**

- `ax_event_generator.cc:1078–1083`: a node created inside a live region calls `FireLiveRegionEvents(node, false)`. So a refill fires the region's `LIVE_REGION_CHANGED`.
- `ax_event_generator.cc:967–971`: a subtree about to be deleted calls `FireLiveRegionEvents(node, /* removal */ true)`.
- `ax_event_generator.cc:1111–1135`, `FireLiveRegionEvents`: **at 1119–1120, a removal returns early unless `IsRemovalRelevantInLiveRegion`.** That function (1099–1109) is true only when the container's `aria-relevant` holds `all` or `removals`. The default is "additions text".
- `browser_accessibility_manager_mac.mm:235–283`: `LIVE_REGION_CHANGED` becomes `kAXLiveRegionChangedNotification` on the region's root, posted 20 ms later (`kLiveRegionChangeIntervalMS`, line 37). Chromium hands VoiceOver no text of its own. The one exception is an installed web app's window, which gets an announcement with the region's text (lines 247–266).
- **INFERRED:** so when Kuiper empties a region, Chromium posts nothing. When Kuiper refills it with the same words, Chromium posts one `AXLiveRegionChanged`, and VoiceOver reads the region and finds what it last read.

**EXECUTED** (`native-tree.mjs` on `status-repeat.html`, `native-status-repeat.txt`; each step recorded on its own by `chrome://accessibility`'s "Start recording"):

| Step | Region `s`: Kuiper's `Status` | Region `r`: the same, `aria-relevant="additions text removals"` |
|---|---|---|
| write "3 results" | `AXLiveRegionChanged` | `AXLiveRegionChanged` |
| empty | **nothing** | `AXLiveRegionChanged` |
| write "3 results" again | `AXLiveRegionChanged` | `AXLiveRegionChanged` |

- **EXECUTED,** the spinner's page (`native-spinner.txt`): emptying the label posts nothing; writing "Loading runs" back posts `AXLiveRegionChanged`; writing "Loading builds" posts it too.
- **EXECUTED, by the way:** a `role="status"` with no `aria-live` is exposed with `live="polite"` and `relevant="additions text"` (the spinner's region, `live-probe.txt`).
- Each step also logs "AXExpandedChanged on" with no target, and the first step "AXFocusedUIElementChanged" and "AXTitleChanged". They appear whether the page changed or not. INFERRED: they come from the clicks on `chrome://accessibility` itself.

### 2.4 How it got this way

- **READ,** commit `c2df1254` (2021-08-04, an Igalia author), on issue 40613399: "Re-land: Fire live region events when a node is removed." Its release note: "Fix an issue where VoiceOver failed to announce cleared live regions that were filled with the previous text."
- **READ,** commit `af67165d` (2022-12-02, "Correct and optimize node removal and live region support", "Bug: none"): "Live region removals should not get events or announcements unless kContainerLiveRelevant includes a token of "all" or "removals" -- this is a correction in behavior as well as an optimization." Its diff adds the `is_removal` gate of §2.3.
- **INFERRED:** the 2022 change undid the 2021 fix for every region with the default `aria-relevant`. Every issue in §2.6 opened after it except 40750238, and 40750238 was reopened in 2026.

### 2.5 What WebKit does, for contrast

- **READ,** issue 40750238, 2021: the reporter quotes Apple: "No AXLiveRegionChanged notification received when the message gets cleared. Looks like a Chromium issue. Compared to WebKit where VO receives 2 AXLiveRegionChanged notifications when sending message and clearing message."
- **READ, WebKit `main`:** with `WEBKIT_MANAGED_LIVE_REGIONS` (`UnifiedWebPreferences.yaml`, `IsAriaLiveRegionManagementEnabled`), WebKit computes a region's announcement itself (`AXLiveRegionManager.cpp`). A region that "was cleared, stayed cleared [100 ms], and has now come back saying exactly what it said before" is announced again (lines 165–167 and 182–230).
- **Not READ:** which of these the Playwright WebKit build `webkit-2370` has. **READ, *run 9's memo* §4.7:** VO wk speaks S4's repeat ("Success: Project saved." twice) and passes S2.
- **INFERRED:** either way, WebKit tells VoiceOver about the clear, and Chromium 156 does not.

### 2.6 The tracker

Four open issues describe this behaviour (`tracker.txt`):

- **470127832,** "VoiceOver on macOS does not re-announce repeated aria-live messages when the text is identical". **Accepted** on 2026-12-03 by its assignee, an Igalia address. Chrome's test team reproduced it on 143 and later on macOS, removed the "Unconfirmed" hotlist, and noted that NVDA on Windows repeats the text. The reporter's page empties a `role="status"` region, refills it with the same text 50 ms later, and empties it again after 2 s. That is Kuiper's `Status` cycle.
- **407951366,** "VoiceOver on Chrome is not announcing repeated message in aria-live region". New, P3. Reproduced by Chrome's test team on 134, and again on 151 on macOS 26.5.1. A Chromium accessibility engineer wrote: "This is a known flaw in the way Chrome handles live regions. If the text is exactly the same it won't re-read it."
- **40750238,** "Repeated message to live region is not read out by VoiceOver despite region emptying after timeout". New: closed as a duplicate of 40613399 in 2021, reopened 2026-07-23 by a google.com address after the reporter reproduced it on 152 and macOS 26.5.2. It holds Apple's diagnosis (§2.5).
- **512533937,** "Repeated aria-live regions not announced by screen readers". New. Reproduced by Chrome's test team on 148, macOS 26.4.1; not in Firefox, Safari or NVDA.

**Against `022af` decision 3's tracker test:** the issue must describe the same behaviour and be confirmed by the culprit's maintainers, "a triage label, or a maintainer's comment that it reproduces". 470127832 is accepted, and Chrome's test team confirmed it and removed the "Unconfirmed" label. 407951366 carries a Chromium engineer's statement that it is Chrome's flaw. Both describe Kuiper's case: same text, region emptied between, macOS only. **INFERRED: the `tracker` piece is strong.** The `source` piece of §2.3 is strong as well: Chromium's own code at the pinned version, with the lines that drop the notification.

### 2.7 The third test: is there a conforming way around it?

`022af` decision 3: if conforming markup is known that every pair reads correctly, the fault is Kuiper's. Chromium's engineer names three content-side workarounds (407951366). The source suggests a fourth. None has been heard under a reader.

| # | Workaround | What Chromium does with it | Risk | Heard? |
|---|---|---|---|---|
| W0 | Empty, wait, refill (Kuiper today) | Posts nothing on the empty (§2.3) | — | **Fails** under VO chr, every attempt since run 7 |
| W1 | `aria-relevant="additions text removals"` on `Status` | Posts `AXLiveRegionChanged` on the empty too (EXECUTED, §2.3) | WAI-ARIA 1.2's note on `aria-relevant` (READ): removals "are to be used sparingly", only when a removal "represents an important change". A reader may speak the removal: WebKit `main` announces removals when asked (`AXLiveRegionManager.cpp:205–214`) | No |
| W2 | Vary the text invisibly: alternate a trailing no-break space | An ordinary trailing space is dropped from the tree's text; a no-break space is kept (EXECUTED, `space-probe.txt`) | VoiceOver may trim it, or speak it. A braille display shows it | No |
| W3 | Alternate two `Status` regions | Each region's first fill is an addition | Issue 40750242 (2021, now Obsolete) and WebKit bug 222189 report VoiceOver missing repeats across alternating regions | No |

- **INFERRED:** W1 is the likeliest. It restores, from the page, exactly the notification `af67165d` removed. It is valid ARIA, and it keeps the item's interface.
- **So:** rows 18 and 20 may take a line naming Chromium only after `022ak` hears W1, W2 and W3 in all four pairs and none reads right in every pair. If one does, the rows are Kuiper's, a lane I change to `Status`.
- **For a line's first test:** `Status` is `role="status"` with `aria-live="polite"` and `aria-atomic="true"`, present before its text changes. axe is not run here; the line's memo must show it passing in every engine.

### 2.8 Row 21 is the same case

- **READ,** `tests/sr/spinner.sr.ts`: the test empties the label "outside any window", then writes the same `"Loading runs"` back as its action. The label was "Loading runs" at load.
- **INFERRED:** so the test asks for identical text to be spoken again, the case of §2.3. *Run 9's memo* calls the row "the label changes"; it does not change.
- **EXECUTED** (§2.3): Chromium posts nothing on the empty and one `AXLiveRegionChanged` on the refill.
- **READ:** VO wk says "Loading runs" in its after window (*run 9's memo* §4.8); VO chr says only its hint.
- **What would show it:** under VO chr, the label written to *different* words ("Loading builds") is spoken (`022ak`, §5). If it is not, row 21 has a second cause, and this memo does not cover it.
- **INFERRED, a related gap the tests do not cover:** the item renders `role="status"` and its label together, inside `{#if label}`. A spinner that appears with its label inserts a new region, and Chromium then posts `LIVE_REGION_CREATED`, not `CHANGED` (`ax_event_generator.cc:1078–1081`; `PostprocessEvents`, 1362–1367). Whether readers speak a region's first content is a known weak point. It is not this row; it is noted for whoever next touches the spinner.

## 3. Row 2: each link in the summary read twice

### 3.1 How Chromium 156 exposes the summary to macOS

**EXECUTED** (`native-tree.mjs` on the 019f memo's page A, `native-error-summary-a.txt`), after the submit:

- The alert: `AXApplicationAlert`, no title.
- The heading: `AXTitle='There is a problem'`, and a text child with the same words as `AXValue`.
- **Each link: `AXTitle` and `AXDescription` both hold the message,** and a text child holds it a third time as `AXValue`.
- The list and its items add no words.
- On the submit, Chromium posts one `AXLiveRegionCreated` and one `AXLiveRegionChanged` on the alert. INFERRED: the double does not come from two notifications.

**READ, the lines that make this** (`ax_platform_node_cocoa.mm` at 156):

- `isNameFromLabel` (609–686), at 634–636: "VoiceOver computes the wrong description for a link." `if (ui::IsLink(role)) return true;` So a link's name always goes to `AXDescription` (`accessibilityLabel`, 2844–2898; `AXDescription`, 2552–2553).
- `accessibilityTitle` (2936–2965) returns the name for every role but static text, placeholders, and lists, list items and cells named from content. So the link's name is in `AXTitle` too.
- The comment at 670–671 still says the name goes to the title or the description, "but never both".
- A heading's name is from its contents, so `isNameFromLabel` is false (676–683): `AXTitle` only.

**EXECUTED, five forms side by side** (`alert-names.html`, `native-tree.mjs`, `native-alert-names.txt`):

| Message inside the alert | `AXTitle` | `AXDescription` | Text child |
|---|---|---|---|
| 1. a link named by its text | yes | yes | yes |
| 2. a link named by `aria-label`, its text `aria-hidden` | yes | yes | no |
| 3. a button named by its text | yes | no | no |
| 4. a button named by `aria-label`, its text `aria-hidden` | yes | yes | no |
| 5. plain text | — | — | its own `AXValue` |

### 3.2 How it got this way

- **READ,** issue 406819290 and commit `c96f02a2` (2026-08-11, "Reland "Always expose AXTitle alongside AXDescription"", an Igalia author). The change removed three lines from `accessibilityTitle`: `if ([self isNameFromLabel]) return @"";`. Until then, a link's name was in `AXDescription` only.
- **READ, its message:** "As of MacOS 27+, VoiceOver will always look for the accessible name of an element in AXTitle. For backwards compatibility, we need to continue to exposed AXDescription in some scenarios … As long as the accessible name exposed by AXTitle and AXDescription are identical (and they are) this change should not result in double speech."
- **READ, the issue, 2026-08-03:** the change follows a meeting with Apple's and Firefox's engineers: "When both AXTitle and AXDescription are exposed, they should be identical strings, which Chrome already does."
- **READ, GitHub's compare:** the tag `156.0.8078.4` is 32061 commits ahead of `c96f02a2` and 0 behind. So 156 carries it.
- **INFERRED:** CI's VoiceOver runs on macOS 26 (§1), not 27. The commit expects VoiceOver to speak identical strings once. On macOS 26 that is an expectation, not a fact anyone has shown.

### 3.3 WebKit, for contrast

- **READ, WebKit `main`, `AXCoreObject.cpp`:** `descriptionAttributeValue` (1895–1947) takes only alternative text (`aria-label`), a heading source, or a `title` attribute when no visible text exists. A link named by its own text gets an empty description. `title` (1977 on) gives it the visible text.
- **INFERRED:** so under WebKit, a link named by its text has its words in `AXTitle` and its text child, never in `AXDescription`. That is the one difference between the two trees for row 2's links. It is also the one place where Chromium treats the heading and the link differently. That fits the phrase: the title once, each link twice.
- **Not READ:** `webkit-2370`'s own source. Not EXECUTED: WebKit's macOS tree, which Playwright cannot read.

### 3.4 The tracker

- **READ** (`searches.txt`, six queries for this row): no Chromium issue reports a link read twice by VoiceOver inside a live region or an alert. None reports double speech after `c96f02a2`.
- **READ, two near relatives:** 339313337 (Infeasible, 2024): a button's label read twice inside a `role="status"`. A Chromium engineer found it in Safari too and sent it to Apple. 568011894 (Fixed 2026-10-16): VoiceOver repeated table row headers because of Chromium's exposure, and Chromium fixed it. Neither is this row.

### 3.5 Three hypotheses, and the probe that splits them

The 019f memo's H1 is "the text child"; its H2 is the focus move. This memo adds H4.

- **H1, the text child:** VoiceOver speaks a link's title, then its text child.
- **H4, two name attributes:** VoiceOver on macOS 26 speaks `AXTitle` and `AXDescription` both, when they hold the same words, as it reads a live region.
- **H5, links themselves:** VoiceOver treats a link inside a live region specially, whatever its attributes.

What each predicts under VO chr for `alert-names.html` (§3.1's five forms):

| Form | H1 | H4 | H5 |
|---|---|---|---|
| 1. link, text | twice | twice | twice |
| 2. link, `aria-label` | once | twice | twice |
| 3. button, text | once | once | once |
| 4. button, `aria-label` | once | twice | once |
| 5. plain text | once | once | once |

- **INFERRED:** forms 2 and 4 decide it. The heading's single reading today already leans against H1: it too has a title and a text child.
- The 019f set already holds page D (form 2's link) and E (form 5). It has no button. Its K4 (`?nofocus`) tests H2.
- **Each form alone** (`?only=1` to `5`) lets a phrase be matched to one form.
- **VO wk must read every form once,** or the page differs from the item in a way that matters.

### 3.6 Against `022af` decision 3

- **Conforms:** yes, the GOV.UK shape (*run 9's memo* §4.2).
- **Strong evidence: none yet.** Chromium's source shows the doubled exposure, but not that VoiceOver speaks it twice. The commit's authors expected it would not. A VoiceOver probe only supports (`022af` decision 3). No tracker issue matches.
- **No way around it:** unknown (§3.7).
- **Mark: Chromium is implicated, not strongly shown.** Missing: the probe of §3.5 showing H4, then either an upstream issue the maintainers confirm, or the source lines of §3.1 accepted as "the lines that produce the behaviour" because the probe has isolated them. The second is a reading of decision 3 for the change review to make, not this memo.

### 3.7 If H4 holds, what follows

- **INFERRED:** no link escapes it at 156. Every link sets `isNameFromLabel` (634–636), and every name now reaches `AXTitle`. So no conforming link markup would read once under VO chr.
- **INFERRED:** a button named by its text would (form 3). A summary of buttons that move focus to their fields is conforming ARIA. But the error summary's links are its design (`019`; GOV.UK's pattern), and a button is not a link to a place in the page.
- So if H4 holds, the third test turns on one question for the owner, through the design lead: does a button summary count as a "conforming way around it"? Asked when `022ak`'s phrases exist, not now.
- If H1 holds instead, form 2 (the 019f memo's candidate D) is the way around it, and row 2 is Kuiper's.

## 4. What `022af` lines could say

Not proposed now. For the record of what each would need:

| Row | Culprit | First test | Strong piece | Third test |
|---|---|---|---|---|
| 18, 20 | `chromium` | `Status` conforms; axe to be shown | `source` §2.3 and `tracker` 470127832 with its `confirmed` link | open until W1–W3 are heard (§2.7) |
| 21 | `chromium` | the spinner conforms | the same | open: W1–W3, and the different-label probe (§2.8) |
| 2 | `chromium`, if H4 | the GOV.UK shape | none yet (§3.6) | the button question (§3.7) |

- **INFERRED, a possible second channel:** `chrome://accessibility`'s recording shows what Chromium posts to macOS, outside guidepup's capture. For a line that blames Chromium, it is evidence of the same moment from the culprit's side. `022af` names only NVDA's log as a channel. Whether a Chromium recording may serve is a question for the design lead, not a ruling here.

## 5. Probes for `022ak`

`022ak` is a lane-E small change that adds a probe set to `022ag`'s job. This memo asks it to carry, beside *run 9's memo*'s other pages:

1. **`status-repeat`:** `Status` as Kuiper renders it, told "3 results", emptied, and told "3 results" again after 750 ms (calibration: it must fail under VO chr as row 18 does). Then W1, W2 and W3 (§2.7), each in its own mode. Then a different count as a control. All four pairs.
2. **`spinner-label`:** the labelled spinner, its label emptied and written back the same, then written as different words. All four pairs.
3. **`alert-names`:** this folder's page, each of `?only=1` to `?only=5`, and all five together. VO chr and VO wk; the NVDA pairs as a control. It splits H1, H4 and H5 (§3.5).

Under VoiceOver each probe supports and never suffices. Here that is enough, since the strong pieces are Chromium's (§2.6, §2.3). The probes answer the third test, which is about markup, and §3.5's question, which the source cannot.

## 6. What changes for queued items

Proposals, for the design lead to rank.

- **`022ac`** (search count under VO chr): its cause is §2.3. It narrows to choosing among W1–W3 once `022ak` is heard, as a change to `Status`, not the search field. The toaster gains the same fix through `Status` (row 20).
- **`022ak`:** add §5's three pages. The first two replace *run 9's memo*'s "one status set to the same text twice … with each conforming workaround" and "a status whose text changes" with named workarounds.
- **`019f`:** its probe R3 ("D twice and E once … ledger it") should wait for `alert-names.html`. Under H4, D doubles for a reason Chromium's source names, and a button form reads once (§3.7).
- **`spinner.sr.ts`:** INFERRED, the test checks a repeat, not a change. Whether it should write a different label is a question for whoever owns the test, after `022ak`.
- **No Kuiper code changes from this memo.**

## 7. Drafts for the owner

The owner files upstream reports, or decides not to, from the owner's own account (`022af` decision 4; §6 Q10). Agents do not file.

**Question for the owner: rows 18, 20 and 21.**

- **(a) Recommended: comment on 470127832** with draft A. It is accepted and assigned as of 2026-12-03, so a comment reaches the person working on it, and a new issue would be closed as a duplicate.
- (b) File a new issue with draft A's text. Not recommended: four issues already cover it.
- (c) File nothing. The `tracker` evidence stands either way.

**Draft A, a comment on 470127832:**

> A source-level cause, in case it helps. Read at 156.0.8078.4 (Chrome for Testing, macOS 26).
>
> When a live region with the default aria-relevant is emptied, Chromium posts no AXLiveRegionChanged. `AXEventGenerator::FireLiveRegionEvents` returns early for a removal unless `aria-relevant` holds "removals" or "all" (`ui/accessibility/ax_event_generator.cc`, lines 1119–1120; reached from `OnSubtreeWillBeDeleted`, 967–971). VoiceOver is never told the region was cleared. When the same text is written back, one AXLiveRegionChanged is posted, and VoiceOver hears no change.
>
> The gate came with af67165d (2022-12-02, "Correct and optimize node removal and live region support"). For regions with the default aria-relevant, it undid c2df1254 (2021-08-04), whose release note was "Fix an issue where VoiceOver failed to announce cleared live regions that were filled with the previous text." Apple's comment quoted on 40750238 describes the same missing notification.
>
> Recorded with chrome://accessibility (API type "mac", "Start recording"), on a `role="status"` region with `aria-live="polite"` and `aria-atomic="true"`, whose text node is set to "3 results", then "", then "3 results": AXLiveRegionChanged; nothing; AXLiveRegionChanged. The same region with `aria-relevant="additions text removals"` also posts AXLiveRegionChanged when emptied. Test page attached.
>
> A possible fix: on macOS, post AXLiveRegionChanged on the root when a live region's content is removed, whatever aria-relevant says. aria-relevant would still decide what is announced, but VoiceOver would know the region changed. Related: 407951366, 40750238, 512533937.

Attach `status-repeat.html`.

**Draft B, for row 2. Do not file now.** File only if `022ak` shows H4: forms 1, 2 and 4 read twice under VO chr, forms 3 and 5 once, and every form once under VO wk.

> **Title:** Mac: VoiceOver (macOS 26) speaks a link's name twice inside a live region, since AXTitle is exposed alongside AXDescription
>
> **Steps:** open the attached page in Chrome on macOS 26 with VoiceOver on. Press "Show". It inserts a `role="alert"` holding a heading and five messages.
>
> **Expected:** each message once, as in Safari.
>
> **Actual:** [the phrases from the probe run]. A link, and a button named by aria-label, are spoken twice. A button named by its text, and plain text, once.
>
> **Cause, as far as we can read it:** at 156.0.8078.4, `isNameFromLabel` is true for every link (`ax_platform_node_cocoa.mm`, 634–636), so the name is in AXDescription. Since c96f02a2 (issue 406819290), `accessibilityTitle` returns the name too. That commit expected no double speech "as long as the accessible name exposed by AXTitle and AXDescription are identical". On macOS 26, VoiceOver appears to speak both when it reads a live region. WebKit gives a link named by its text an empty AXDescription.

## 8. What this memo did not see

- Any reader's speech. No reader runs here (see "How to read").
- VoiceOver's own logic, and whether VoiceOver on macOS 26 reads `AXTitle`, `AXDescription` or text markers when it reads a live region.
- Chromium in a headed window, as CI runs it. The notifications were recorded in new headless mode. INFERRED: the code paths of §2.3 do not depend on a window, except the web-app branch, which a browser tab does not take.
- WebKit's tree and notifications, and the source of `webkit-2370`. §2.5 and §3.3 are READ at WebKit `main` and INFERRED for the CI build.
- Apple's private tracker. Apple's 2021 words are READ as the reporter quoted them on 40750238.
- Comments on tracker issues restricted to Google. The public JSON returned only public updates.
- axe on `status-repeat.html`, `spinner-label.html` and `alert-names.html`. They are diagnostics, not candidates; a candidate that `022ak` finds must show axe passing in every engine.
- The benchmark scorecard. It is re-run when a specification lands, not for a memo (`AGENTS.md`).
