# 019f — An error summary every reader reads once

- **Status:** draft, for spec review.
- **Date:** 2026-12-05
- **Author:** the design lead
- **Kind:** specification, lane I. An additive interface change to one item, `error-summary`: a new optional prop, `label`; the root becomes a group named by it; the alert gains a description. Five components in three blocks (`sign-in`, `sign-up`, `settings`) install the item and change with it, with no change to their own source. The item's page, its changelog bullet and the 0.13.0 upgrade step change. No token and no dependency changes. A specification, not a small change: it adds a prop, and it changes what an app's tests find by role and name on the root.
- **Depends on:**
  - `019e` (landed): the list markup this keeps.
  - `022t` (landed): `attempt` and its `{#key attempt}` block, which this keeps.
  - `022z` (landed): L3 as it stands. No rule changes here.
  - `019d` (small change, not built on the list): folded in and rebuilt here (decision 10).
  - `019c` (research row): folded in and closed by this (decision 9).
  - Lane I free, one build at a time (roadmap §2, "Lanes").
  - Not a dependency: `022af` (not built) and `022ak` (not built). They decide VoiceOver with Chrome's message double later (decision 8).
- **Research it stands on:**
  - [The first `019f` probe run](../research/2026-12-05-the-019f-probe-run.md), cited as *the probe memo*, by section. Its phrases and counts are in [its evidence folder](../research/2026-12-05-the-019f-probe-run/) (`phrases.txt`, `counts.txt`).
  - [An error summary every reader reads once](../research/2026-12-04-an-error-summary-every-reader-reads-once.md), cited as *the 019f memo*: NVDA's source (§2), the candidates (§6), the rules R1 to R6 (§8.5), the probe pages (§8.1).
  - [Chromium's part in VoiceOver with Chrome](../research/2026-12-04-chromiums-part-in-voiceover-with-chrome.md), cited as *the Chromium memo*, §3 (row 2).
  - The specifications [`019`](./019-the-error-summary-alert-inside-and-the-label-in-view.md), [`019b`](./019b-the-error-summarys-messages-are-read-once.md), [`019d`](./019d-a-long-error-message-wraps-at-320-px.md), [`019e`](./019e-the-error-summarys-list-returns.md), [`022t`](./022t-the-error-summary-speaks-again-on-an-unchanged-submit.md), [`022z`](./022z-l3-learns-voiceovers-doubled-phrase.md) and [`022af`](./022af-a-readers-own-fault-is-ledgered.md).
- **The design lead's ruling (2026-12-05, roadmap §6 Q12, the `019f` row):** build candidate C with a named root. C keeps the list and puts `aria-describedby` on the alert, naming the title and the message. The root is named through a new, additive `label` prop that defaults to "Error summary". `019c` folds in. `019d` is rebuilt with it, on the list markup. VoiceOver with Chrome's message double follows Chromium's duplicated link name, which no markup avoids. It is out of scope here, and waits for `022ak`'s button probe and a `022af` line.

## Intent

The error summary is the box a failed submit puts at the top of a form. It holds a title, an optional message, and a link to each invalid field. Its content is an alert, so it is spoken as it appears.

Four reader and browser pairs speak it. Today it has four faults among them. Kuiper can fix three in markup.

- NVDA with Firefox reads each message twice: once as a list item, once as its link.
- NVDA, in both browsers, drops the title whenever the summary has a `message`. No test has heard it on the item, but the probe heard it on bare HTML in 12 of 12 windows (*the probe memo* §4.5).
- VoiceOver with Chrome sometimes says the title twice. It summarises the focused, nameless root by its first line: "There is a problem and 2 more items group" (`019c`).
- VoiceOver with Chrome also reads each message twice. That one Kuiper cannot fix in markup (decision 8).

This change gives the alert a description, its title and its message. NVDA then speaks the description once and the links once, in both browsers, with or without a message. It names the root "Error summary", so VoiceOver says the name as focus lands, not the title. The probe heard both fixes on bare HTML. This change puts them in the item.

**Terms of art.**

- A **pair** is one reader with one browser: N-chr (NVDA with Chrome), N-ff (NVDA with Firefox), VO chr (VoiceOver with Chrome), VO wk (VoiceOver with WebKit).
- The **root** is `data-slot="error-summary"`, the element `ref` binds and the app focuses. The **content node** is `data-slot="error-summary-content"`, which carries `role="alert"` while `announce` is true (`022t`'s terms).
- A **description** is the text an element's `aria-describedby` points to. A reader may speak it with the element's name and role.
- NVDA's **alert walk** is what NVDA speaks when a browser fires an alert event (*the 019f memo* §2.2). With a description, it speaks the description, then only the focusable elements inside.
- The **group phrase** is VoiceOver's summary of a focused group with no name: its first line and a count, "There is a problem and N more items group" (*the probe memo*, "Terms").
- A **window** is one named capture of speech in a test (`sr.after`, `sr.before`). A **dry run** is the speech suite with `SR_DRY=1`: it drives every step and checks DOM facts, and hears no speech (`022`).
- **Candidate C**, **page G** and **page H** are *the 019f memo*'s §6 names. C is the list with the alert described. G is the list with the root a group named "Error summary". H is C, D and G together.

## Decisions

### 1. The list stays; the alert is described by its title and its message

The content node gains `aria-describedby`. It names the heading's id, and the message paragraph's id when there is a message.

- **Why C** (*the probe memo* §2.1, §3 R2, §4.2; EXECUTED, 323 of 324 runs):
  - Under N-chr and N-ff, C reads the title once, the message once and each link once. That held in all 24 of its NVDA runs, on the insertion and the unchanged second submit, in both modes.
  - It restores the title NVDA drops when a message is shown: "alert, There is a problem We could not create your project. Try again.." against today's "alert, We could not create your project. Try again..".
  - Under VO wk it reads once. Under VO chr it reads as today: the title once, each message twice. VoiceOver spoke the description in none of C's 42 VoiceOver insertion windows. So it adds no word under VoiceOver.
- **Why it works** (READ, NVDA's source, *the 019f memo* §2.1 to §2.6): NVDA treats an alert as a dialog. A dialog with a description of its own speaks it, then walks only its focusable descendants. Headings, lists and list items are no longer spoken. So Firefox's named list item, the cause of N-ff's double, is never reached. And NVDA's own "dialog text", which picks up the paragraph and hides the title, is never computed.
- **The list stays.** The `ul`, its `li`s, every class and every `data-slot` are as today. No app selector breaks. A reader in browse mode still hears "list, 3 items".
- **What is lost:** NVDA's alert walk no longer says "list item, 1 of 3" under N-chr. Every markup that reads once loses it (*the 019f memo* §6, C's cost; `019b` decision 4). The count stays in browse mode, through the list.

### 2. The ids: one per instance, the same on every attempt

- The item takes one id per instance from Svelte's `$props.id()` (Svelte 5.57.3, pinned by `bun.lock`; five items already use it, such as `accordion-item.svelte`).
- The heading's id is `${uid}-title`. The message paragraph's id is `${uid}-message`.
- Both elements sit inside `{#key attempt}`. A new `attempt` renders a new content node with the same ids. The old node is removed in the same update, so after it no id appears twice (criterion 3).
- *Why the same ids, not one per attempt as the probe pages had:* the description is read from the tree after the update, when only the new node exists. A fixed id needs no counter of the item's own. The probe's R6 held with per-attempt ids (18 of 18 runs, *the probe memo* §3); criterion 3 checks the ids, and the second-submit speech test hears the result.
- *Why `$props.id()`:* it is unique per instance and the same on the server and the client, so a prerendered summary hydrates with its ids. The variants example puts three summaries on one page; the test view puts two.

### 3. The description goes with the role

- `aria-describedby` is set only while `announce` is true, beside `role="alert"`. With `announce={false}` the content node has neither.
- *Why* (*the 019f memo* §6, C): the description exists for NVDA's alert walk. Without an alert there is no walk. On a plain `div` it would do nothing, and NVDA might speak it in browse mode for no gain.
- A summary in the page at load (`announce={false}`), then a client failure, gets both in one update: `022t` decision 3's new content node carries the role and the description from its first frame.

### 4. The root is a group named by `label`

The root gains `role="group"` and `aria-label={label}`. It keeps `tabindex="-1"`.

- **Why** (*the probe memo* §4.4; EXECUTED): on a nameless root, VO chr spoke the group phrase in 10 of 72 insertion windows, saying the title twice. On a named root it spoke it in 0 of 27. In 5 of those 27 it said "Error summary group." where the title would have been. With no focus move there was no group phrase at all (6 of 6). So the cause is VoiceOver's summary of the focused, nameless root, and the name replaces it.
- **The odds** (*the probe memo* §4.4, INFERRED): at the nameless rate, 27 clean windows by chance is about 2%; at runs 7 to 10's rate, 0.1%.
- **`role="group"`, because a name needs a role.** ARIA 1.2 prohibits a name on a `div` with no role (the `generic` role). G's page used `role="group"`, and that is what was heard. Not `section`: a named `section` is a region landmark, which adds the summary to every reader's landmark list.
- **What every pair now says first** (*the probe memo* §2.1, §2.2, §4.4; EXECUTED on G and H):
  - NVDA, both browsers: "Error summary, grouping." in place of "section.", before the alert.
  - VO wk: the same speech as today, then the hint "You are currently on a group." in place of "… on a heading level 2.".
  - VO chr: "Error summary group." in some windows, where the group phrase came before. Never "There is a problem and N more items group".
  - These are new words. They name the box before its contents, as a breadcrumb's "Breadcrumb" names its list.
- **A known cost, not covered by a test.** A summary with `announce={false}`, which the app focuses itself, is read by its focus alone. Today VoiceOver's focus phrase for it is the group phrase, which carries the title. After this change it is "Error summary group", and the title follows only when the person moves in. NVDA already says only "section" there today (*the 019f memo* §6, "No alert, focus only"); it now says "Error summary, grouping". INFERRED: the name tells a person what the box is in every reader, which "section" did not. No probe heard this case. It is noted for a later probe, not built around.
- **JAWS** is not tested in this project. GOV.UK removed a name from its *alert* because JAWS then read the name alone (`019` decision 2). Here the alert stays nameless; the name is on the group around it. INFERRED: a different case, unproven either way.

### 5. The `label` prop

```ts
/**
 * The summary's name, which a screen reader says as focus lands on it.
 * Translate it with the page's other text; never pass an empty one.
 */
label?: string;
```

- **Type:** `string`, optional. **Default:** `"Error summary"`, in the destructuring, so the API table's Default column shows it (`023` decision 6).
- **The doc comment,** 25 words. It opens with a noun phrase, as `023` decision 5 asks of a data prop. It does not repeat the default. It cites no internal document (V1 to V7, `api-described.test.ts`, `registry-comments.test.ts`).
- **Why a prop, not `aria-label` passed through:** an item that names its own landmark or group takes a `label` with an English default: `breadcrumb` ("Breadcrumb"), `sidebar` and `marketing-bar` ("Main"), `message-log` ("Messages"), `composer` ("Message") (READ, their sources). A pass-through `aria-label` would have no default, so every app would get the nameless root, and `019c`'s fault, unless it knew to add one.
- **Why "Error summary":** it is the item's own title in the registry (`registry.json`, "Error summary"), and the words the probe heard (page G). It says what the box is, not what went wrong, so it never repeats the title.
- **Why not `aria-labelledby` pointing at the title:** the name would be "There is a problem". VoiceOver would say it as focus lands, then the alert would say it again: the title twice in one phrase, which L3 faults. That is `019c` with extra steps. And `019` decision 2's JAWS concern is about a name taken from the title.
- **An empty `label`** renders `aria-label=""`, a nameless group, and brings the group phrase back. The doc comment and the page say never to pass one. The item does not guard it: an app that passes `""` has chosen it.
- **An app's own `aria-label` or `role`** still lands on the root through `{...restProps}`, after the item's, and wins, as `role` does today (`019` decision 1). The page says to name the summary with `label` and pass neither.

### 6. How `message` and `attempt` meet the description

| Props | `aria-describedby` | The description, as a reader computes it |
|---|---|---|
| errors only | `${uid}-title` | "There is a problem" |
| errors and a message | `${uid}-title ${uid}-message` | "There is a problem" and the message, joined by a space |
| a message only | `${uid}-title ${uid}-message` | the same |
| `announce={false}` | none | none |

- **The title is always first.** Order in `aria-describedby` is the order spoken.
- **A message that changes in place** (no new `attempt`) updates the paragraph and, if it appears or goes, the attribute. Svelte writes the attribute from a `$derived` value; no new node is made. That is today's in-place update (`022t` decision 3).
- **A new `attempt`** renders a new content node with the description already in place. The alert event fires on an alert that is described from its first frame (decision 2).
- **A custom `title`** is described by its own text. A `level` changes nothing here.
- **Expected NVDA phrases** (*the probe memo* §2.1, EXECUTED on C; the item's message is the app's):
  - errors only: "alert, There is a problem. Enter a project name, link, same page. …".
  - with a message: "alert, There is a problem We could not create your project. Try again.. Enter a project name, link, same page. …".
  - a message only: "alert, There is a problem" and the message, and nothing after. INFERRED from E `?message` and C `?message`: the walk speaks focusable elements, and there are none.

### 7. What each pair is expected to say

The phrases below are the probe's, for the page whose markup this builds. Pages C and G were heard; C and G together (`C+G`) was not a page. Its phrase is H's, which is C, D and G, since NVDA reads C and D alike and VO wk reads C and G alike (*the probe memo* §4.1, INFERRED there). Each row is the insertion of the keyboard example's three errors.

| Pair | Today (page A; runs 7 to 12) | After (C+G) | Verdict expected |
|---|---|---|---|
| N-chr | "section. alert. There is a problem, heading, level 2. list. level 1, list item, 1 of 3. Enter a project name, link, same page. …" (1/1/1/1) | "Error summary, grouping. alert, There is a problem. Enter a project name, link, same page. Enter the owner's email address, link, same page. Choose who can see the project, link, same page" | pass, as today |
| N-ff | "… list. Enter a project name, 1 of 3. Enter a project name, link, same page. …" (1/2/2/2) | the same as N-chr | **pass**; fails L3 on each message today |
| VO chr | "There is a problem Enter a project name Enter a project name Enter the owner's email address Enter the owner's email address …" (1/2/2/2), with the group phrase in some windows (title 2) | the same words, never the group phrase; "Error summary group." first in some windows (1/2/2/2) | **fails L3 on each message, and only on them** (decision 8); the title passes |
| VO wk | "There is a problem Enter a project name Enter the owner's email address Choose who can see the project", then "You are currently on a heading level 2." (1/1/1/1) | the same, then "You are currently on a group." | pass, as today |

Counts are title/m1/m2/m3, from `counts.txt`. With a message, each pair adds the message once after the title, in every probe run (*the probe memo* §2.1 to §2.3).

- **The second submit, unchanged** says exactly what the insertion says, in every pair (*the probe memo* §2.1, §2.3, K2; R6, 18 of 18).
- **Each link's test** (F1) passes in every pair, as today (K3). Under VO chr, VoiceOver sometimes first says "There is a problem and 1 more item alert link …" as its cursor leaves the alert (6 of 27 link windows). That is its summary of the nameless *alert*, which this change does not name. G and H kept it. F1 does not judge it.
- **The three blocks' summaries** (settings, one message; sign-in and sign-up, two) follow the same rows with their own messages.

### 8. VoiceOver with Chrome's message double: out of scope, and how its tests expect it

**What it is** (*the probe memo* §4.3; *the Chromium memo* §3.1, §3.5). VO chr reads every link's message twice on every page with links: A, B, C, D, G and H. Plain text reads once (E). The double stays with no focus move. So it is not the list, not the text child (H1), and not the focus move (H2). In Chromium 156, a link's name is in both `AXTitle` and `AXDescription`; a heading's is in `AXTitle` only (READ). VO wk doubles only links named by `aria-label`, where WebKit too fills `AXDescription` (EXECUTED, page D). INFERRED: VoiceOver speaks a name given in two attributes twice as it reads an alert, and Chromium gives every link's name in two (H4).

**Why no markup here avoids it.** INFERRED from H4 (*the Chromium memo* §3.7): every link in Chromium 156 exposes its name both ways, whatever its name's source. A button named by its text does not. Whether a summary of buttons reads once, and whether it would count as a conforming way around (`022af` decision 3, third test), waits for `022ak`'s `alert-names.html` form 3. Under roadmap §6 Q12 that call will be the design lead's, once the phrases exist. Links stay: they are `019`'s and GOV.UK's pattern, and a button is not a link to a place in the page.

**How its tests expect it, until `022af` can ledger it.**

- **No rule changes, no test is skipped, and no message is left out of VO chr's judge.** The five summary tests keep L1 and L3 for the title and every message in every pair.
- **The five tests fail under VO chr, as they do today.** They are: the item's insertion and second submit, and the summary tests of `settings`, `sign-in` and `sign-up`.
- **Their faults are stated in advance, exactly.** Each attempt's `faults.json` holds an L3 fault for each message the test judges, and nothing else. No fault on the title. No L1 or L2. No X0.
  - One exception is known, and named: a window that stops early, losing a message (*the probe memo* §4.6; run 9's row 4; 6 of 99 VO chr windows). It adds an L1 fault for the lost message, and that message's L3 cannot fault. It is recorded with its phrase in the landing notes. It is not counted against this change.
  - Any other fault is a finding against this change: a research memo opens with its phrases, and the markup is not changed by guess (`019e`'s ruling).
- **No ledger line of either kind.** A Kuiper line names the small change that fixes its fault (`022` decision 16), and there is none. A reader line needs `022af` built, a strong piece of evidence, and no conforming way around (`022af` decision 3); none of the three exists yet (*the probe memo* §5). The owner's ruling of 2026-11-17 kept VoiceOver's error-summary failures off the ledger until the item changed (`022z` decision 4). This is that change. What remains under VO chr may take a reader line only through `022af`, as roadmap §6 Q7 allows, and not before.
- **What a reader line will hold, when it can** (INFERRED, for the record): one line per test, `where` `{ reader: "voiceover", browser: "chromium" }`, `kind: "reader"`, `culprit: "chromium"`, `expect.faults` one `{ rule: "L3", says: <message> }` per message. `022af` decision 6 makes it hold those faults and nothing else, which is criterion 14's shape. `022af` decision 8's narrowing holds: three pairs pass, so no test is reader-lined in every pair.
- **What turns it strong** (*the probe memo* §5): `022ak`'s `alert-names.html` under VO chr isolating H4, then either Chromium's maintainers confirming the report the owner files, or the change review accepting Chromium's source lines as "the lines that produce the behaviour". That is `022ak`'s and a later memo's work, not this specification's.

### 9. `019c` folds in, and how it closes

- `019c`'s question is decision 4's: the title in VoiceOver's focus phrase. Its probe was G; its outcome R4 (*the probe memo* §3).
- **It closes** when the first push run carrying this change (run B, decision 13) shows, across every VO chr window of the six summary tests: 0 title faults, and 0 phrases holding "There is a problem and" followed by "item group" or "items group". Criterion 15 counts them.
- If one appears, `019c` reopens as research with the phrase. The root's name is not changed by guess.
- *Why no second probe dispatch first,* which `022ag`'s landing notes asked for before ruling on G: run B hears C+G on Kuiper's own item, in six tests and up to three attempts each, a larger sample than a probe and of the markup actually built. The probe never heard C+G as one page (*the probe memo* §4.1).

### 10. `019d` is rebuilt here

`019d` is a small change built on `019b`'s box and never carried over (its Status). It is rebuilt in this build, on the list, as its spec states it.

- **The fix:** `wrap-anywhere` on the content node's class (`019d`, "The fix", items 1 to 3). The title, the message and every link may then break inside a word that would not fit.
- **The check:** `019d`'s e2e test, "019d … 1", as it is specified: at 320 × 700, a 64-letter word in the first link and the title; the page does not scroll sideways, the summary's right edge is in the viewport, and each text's `Range` lies inside it, ± 0.5 px (criterion 7).
- **Its review's line:** "Your part" gains "Give the summary its own row: beside a wide sibling, its words may break letter by letter." (`019d`'s landing notes, finding 1).
- **Its changelog sentence** joins this specification's bullet (decision 16), since `019b`'s bullet it was written for is gone.
- `019d`'s own spec gets its landing notes at this landing: "Rebuilt in `019f`'s build", with its seen-failing figures.
- *Why together:* both change the content node's opening tag, so the mutation patches are re-made once (decision 14), and the item's ledgers move once.

### 11. What `019` and `022t` keep, and the text this supersedes

**Kept.**

- `019` decision 1: the alert on the content node, focus on the root, the icon outside the alert. The root keeps `tabindex="-1"` and stays out of the Tab order.
- `019` decisions 4 to 6: `focusField`, `controlOf`, `questionOf` and `isClear` do not change.
- `019` decision 9: the look. A role, a name and a description draw nothing. `wrap-anywhere` lays a normal message out as before (`019d`, "The fix", item 3; 96 screenshot pairs byte-identical there).
- `022t` decisions 2 to 5: only a new `attempt` renders the content anew. The description changes nothing about when.
- The heading stays a real heading at `level`.

**Superseded.** `019` is a landed record and is not edited. Read these sentences in their new form.

- Decision 2's title, "The heading is read first, and the root has no name". Now: "The heading is read first, and the root is named by `label`, never by the title (`019f`)."
- Decision 2, "The root gets no `aria-label` and no `aria-labelledby`." Now: "The root is a group with `aria-label={label}`, 'Error summary' by default. It never takes `aria-labelledby` (`019f` decision 5)."
- Decision 1, "The root (…) carries **no role**." Now: "The root carries `role="group"`, so it can be named (`019f` decision 4). It carries no live role."
- Criterion 1, "the root … has … no `role`, `aria-label` or `aria-labelledby`" and "the 3 specimens hold 0 elements with a `role` attribute". Now criteria 4 and 5 below.

### 12. The speech suite

- **No rule changes.** L1, L2 and L3 are `022z`'s.
- **No existing test's title changes.** The mutation table names the insertion test as a witness by its title (`tests/sr/mutations/table.ts`), and a future reader line will too.
- **One new test,** in `tests/sr/sign-in.sr.ts`: "a refused sign-in: the summary's title and message spoken whole, none twice in a row", declared `("sign-in", ["L1", "L3"], ["error-summary"])`.
  - On `/view/sign-in/`, it fills the email and the password, focuses "Sign in" in a window of its own, then presses Enter in the after window. The block's stand-in server refuses after 800 ms, inside the 6 s window, with `MESSAGES.credentials`. The summary is inserted with that message and no links.
  - It judges L1 and L3 for "There is a problem" and "That email address and password do not match an account. Check them and try again."
  - *Why this shape:* a message only is what every block's server failure renders (`sign-in`, `sign-up`, `sign-up-verify`, `settings-form`, and `settings-delete`, whose summary never has links). It is the shape NVDA loses the title on, and no speech test has heard it (*the 019f memo* §2.5).
  - *Why it should pass in all four pairs:* it holds no link, so VO chr's link double cannot reach it (E `?message` under VO chr read the paragraph once in every run). The named root keeps the group phrase away.
  - It adds one test to the speech suite. `022q`'s shard split is by count; one test moves it by at most one test per shard.
- **DOM facts, so a dry run checks the mechanism** (`Sr.fact`, as `022t` decision 11 added one):
  - The insertion test records "the root is a group named Error summary" and "the alert's description is its title".
  - The new test records "the alert's description is its title and its message".
  - Each reads the attribute and resolves it in the page: the role, `aria-label`, and the text of the elements `aria-describedby` names, joined by a space and with whitespace collapsed.
  - These facts land with the item (landing B), since a dry run fails on them before it.

### 13. Two landings: the test first, then the item

A speech verdict comes only from a CI run, and an agent pushes only reviewed landings (roadmap §6 Q8). So the new speech test is seen failing in a push run of its own before the item changes.

- **Landing A, the test.** `tests/sr/sign-in.sr.ts` gains decision 12's test, without its fact. Nothing else. A reviewer who did not write it reviews the diff. It is pushed. Its push run is **run A**.
- **Run A is the "before"** for every speech criterion. It is expected to show the new test failing L1 on the title under N-chr and N-ff (fault 4 on Kuiper's own item, never yet heard there), and the five existing summary tests as in run 12.
- **Landing B, the item,** builds after run A is read. Its push run is **run B**, the "after".
- *Why not one landing:* the new test's NVDA failure is predicted by the probe (12 of 12 on bare HTML) and by NVDA's source, but no run has heard it on the item. A check is seen failing first (`context/README.md`, step 4). A mutation dispatch could prove it afterwards, but that dispatch is the owner's (§6 Q9).
- If run A's NVDA phrase for the new test holds the title after all, the finding is recorded in this spec's landing notes before landing B. The rest of the change stands: N-ff's double is fixed by the same description.

### 14. The mutation patches

- `tests/sr/mutations/main/4-error-summary.patch` and `tests/sr/mutations/double-read/7b-error-summary.patch` edit the content node's and the root's opening tags. Both tags change here, so neither applies. Both are re-made by `022t` decision 11's procedure, after the item is final.
- **Patch 4** keeps its one edit: the content's `role` to `null`. It leaves `aria-describedby` alone, which does nothing without the role.
- **Patch 7b** puts back 0.11.0's structure, as its `why` says: the root's `role` to `"alert"` and its `aria-label` removed; the content's `role` to `null` and its `aria-describedby` removed.
- Their witness, the insertion test, still fails unpatched under VO chr (decision 8). So neither patch is provable under VO chr while that holds, as today. Under N-ff, where the insertion test now passes unpatched, both become provable for the first time. Stated in advance per `022` decision 15; the next `main` and `double-read` dispatches (the owner's) record it with their run ids.
- **No new patch.** A patch removing the description would share patch 4's witnesses: a set applies all its patches at once, and patch 4 removes the alert the description serves. The description is proven by mutation in the browser checks instead (criteria 1 and 2).
- `expected.json` in each set does not change: it is derived from the table, which does not change (`mutations.test.ts`).

### 15. The item's page and comments

- **The header comment** above the markup gains: "The root is a group named by `label`, so a screen reader names the box as focus lands on it. The alert is described by its title and its message, so a reader that reads the description speaks each once, then the links." It names no internal document.
- **"What Kuiper provides":**
  - "The root has `tabindex="-1"`, no role and no name, and stays out of the Tab order. The heading is read first." becomes: "The root is a group named "Error summary" (`label`), with `tabindex="-1"`, out of the Tab order. The heading is read first."
  - It gains: "The alert is described by its title, and its message when there is one, so a reader that reads the description hears the title first."
  - The line "Heard with VoiceOver on macOS. NVDA and JAWS are not tested." stays as it is. `registry.test.ts` holds it until `030` generates the status (`019b` decision 7). No sentence claims what NVDA says before a run shows it (`022t` decision 9).
- **"Your part":**
  - "Pass `announce={false}` for a summary in the page at load. Do not pass `role` to the summary." becomes: "… Do not pass `role` or `aria-label` to the summary: name it with `label`."
  - It gains: "Pass `label` in the page's language. Never pass an empty one: a nameless summary makes VoiceOver say the title twice."
  - It gains `019d`'s line (decision 10).
- **The API table** gains `label`'s row from the doc comment, with its default.
- `registry.json`'s description stays. It is still true.

### 16. The changelog and the migration note

The 0.13.0 entry is unreleased. One bullet in its first part, after `022t`'s two:

> - `error-summary`: **interface change.** A new optional prop, `label`, names the summary's root, which is now a group: `role="group"`, `aria-label` "Error summary" by default. A screen reader says the name as focus lands, so VoiceOver with Chrome no longer repeats the title. The alert is described by its title and its message (`aria-describedby`), so NVDA reads each once and then the links, in both browsers, and no longer drops the title when there is a message. The list, its classes and its slots are unchanged. Pass `label` in your page's language. A test that expected the root to have no role or name should find it as `getByRole("group", { name: "Error summary" })`. An `aria-label` or `role` you passed to the summary still wins; name it with `label` instead. A long word in a message or the title now wraps, so the page does not scroll sideways at 320 px. `sign-in`, `sign-up` and `settings` install it: update it with `add error-summary`. See also `error-summary` under "Also since 0.11.0", below.

- It ends with the "See also" sentence every first-part `error-summary` bullet ends with (`registry.test.ts`, the fold's test).
- It claims NVDA's reading from NVDA's source and the probe (EXECUTED on bare HTML, READ in source). If run B shows otherwise, the bullet is amended at landing with the finding, as `019b` decision 6 provided.
- **`019`'s bullet** in the folded part ("Also since 0.11.0") says "The root, the element `ref` binds and the form focuses, has no role". Against 0.11.0 that is no longer true. It becomes: "The root, the element `ref` binds and the form focuses, is a group named by `label`, not an alert". Its five names (`registry.test.ts`, "they name the 11 names") are kept.
- **The migration note.** The 0.13.0 upgrade guide's `error-summary` step (`src/lib/site/upgrade/0.13.0.ts`) gains: "The root is now a group named "Error summary", with the new `label` prop. A test that asserted the root has no role finds `role="group"`; pass `label` to translate the name." The bullet holds the rest, as `019` decision 11 did.

### 17. Cost, the generated files and the look

- `scripts/cost/report.json` and `budgets.json` are ledger files. The landing takes the base's copies and runs `bun run cost --sizes-only` for `error-summary`, `sign-in`, `sign-up` and `settings`. INFERRED: the item's JS grows by tens of bytes, under its 12,900 B budget (11,872 B after `019e`). No budget changes. The change review runs `bun run cost --only error-summary`, as `022t`'s did.
- `bun run build` regenerates `error-summary.json` in `static/r/styles/maia/` and `static/v0.13.0/r/styles/maia/`, and nothing else there. The blocks' files do not change.
- The thumbnails' manifest is rewritten with `--hash-only`. Four hashes move: `error-summary`, `sign-in`, `sign-up`, `settings`.
- **No pixel should move.** A role, a name and a description draw nothing, and `019d` measured `wrap-anywhere` byte-identical on normal messages. The build takes `019d`'s screenshot set, base against change. If every pair is byte-identical, no visual review is needed (AGENTS.md: it is for a change that moves pixels). If any pair differs, the change is a pixel change, and the visual review runs before landing B.

### 18. Not taken

- **D, labelled links:** it doubles every message under VO wk (42 of 42 windows) and does not help VO chr (*the probe memo* §3, R3 and R5).
- **B, the box:** no title and three reads under NVDA (runs 8 and the probe's R1).
- **A summary of buttons:** untested (*the Chromium memo* §3.7). Decision 8 says how it is decided.
- **The root named by the title** (`aria-labelledby`): the title twice under VoiceOver (decision 5).
- **No name, or a name only when the app passes one** (*the probe memo* §7.2, options b and c): the default keeps `019c`'s fault, and a known way around it makes the fault Kuiper's under `022af` decision 3, so it would block the tag.

## Design

`error-summary.svelte`, on `019e`'s item. Only the lines that change are shown.

```svelte
<script lang="ts">
  // … imports as today …

  let {
    ref = $bindable(null),
    class: className,
    errors = [],
    message,
    title = "There is a problem",
    level = 2,
    announce = true,
    attempt,
    label = "Error summary",
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    // … errors, message, title, level, announce, attempt as today …
    /**
     * The summary's name, which a screen reader says as focus lands on it.
     * Translate it with the page's other text; never pass an empty one.
     */
    label?: string;
  } = $props();

  const uid = $props.id();
  const titleId = `${uid}-title`;
  const messageId = `${uid}-message`;
  // The alert's description: its title, then its message when there is one.
  const describedBy = $derived(message ? `${titleId} ${messageId}` : titleId);

  // … focusField as today …
</script>

<!-- the header comment, with decision 15's two sentences -->
{#if errors.length > 0 || message}
  <Alert
    bind:ref
    variant="destructive"
    data-slot="error-summary"
    role="group"
    aria-label={label}
    tabindex={-1}
    class={cn(className)}
    {...restProps}
  >
    <WarningCircle aria-hidden="true" />
    {#key attempt}
      <div
        data-slot="error-summary-content"
        role={announce ? "alert" : null}
        aria-describedby={announce ? describedBy : undefined}
        class="col-start-2 row-span-2 grid gap-1 wrap-anywhere"
      >
        <svelte:element
          this={`h${level}`}
          id={titleId}
          data-slot="error-summary-title"
          class="font-heading text-base font-bold"
        >
          {title}
        </svelte:element>
        <div class="grid gap-2">
          {#if message}
            <p id={messageId}>{message}</p>
          {/if}
          <!-- the list, unchanged -->
        </div>
      </div>
    {/key}
  </Alert>
{/if}
```

- `Alert` passes a given `role` through and renders it in place of the variant's (READ, `alert.svelte`, `"role" in restProps`). So `role="group"` reaches the root as `role={null}` does today.
- Svelte renders an `undefined` attribute as absent. So with `announce={false}`, the content node has no `aria-describedby`.
- `index.ts` does not change. The module script does not change.

**Other files.**

- `tests/sr/sign-in.sr.ts`: the new test (landing A), then its fact (landing B). `tests/sr/error-summary.sr.ts`: the insertion test's two facts (landing B).
- `src/routes/(view)/view/error-summary-attempt/+page.svelte`: summary B passes `label="Form errors"`, so one page holds two summaries with two names and two id sets (criteria 3 and 5). Summary A keeps the default.
- No example, block or component source changes.

## Scope

- **In:**
  - `src/lib/registry/ui/error-summary/error-summary.svelte`: decisions 1 to 6 and 10; the header comment.
  - `src/routes/(site)/components/error-summary/+page.svelte`: decision 15.
  - `src/routes/(view)/view/error-summary-attempt/+page.svelte`: summary B's `label`.
  - `src/lib/site/upgrade/0.13.0.ts`: the migration note.
  - Tests: `tests/sr/sign-in.sr.ts` and `tests/sr/error-summary.sr.ts` (decision 12); `tests/e2e/error-summary.spec.ts`; `tests/e2e/blocks.spec.ts`, its root-role checks (tests 1, 4, 28, 30 and 31) and criterion 2's new test and `tests/e2e/primitives.spec.ts` (E1, E2); `tests/unit/registry.test.ts`; the two mutation patches.
  - Ledger files: `CHANGELOG.md`, `error-summary.json` under `static/r/` and `static/v0.13.0/r/`, `scripts/cost/report.json`, the thumbnails' manifest.
  - `019d`'s landing notes (decision 10). At landing, the roadmap's `019f`, `019c` and `019d` rows.
- **Out:**
  - VO chr's message double (decision 8): no ledger line, no button probe, no rule change.
  - `022af`, `022ak` and any probe set or page. No probe dispatch is required.
  - The five components' and the blocks' own source.
  - The speech rules, `tests/sr/sr.ts` and the fixtures (lane E).
  - A count in words, a new slot, any token.
  - A `label` guard against an empty string.
  - The `announce={false}` focus case's speech (decision 4, "A known cost").
  - The page's "NVDA and JAWS are not tested" line, which `030` replaces.
  - `022ac` (the search field's count under VO chr), another item and another region.

## Acceptance criteria

Every check is written before the code. **Seen failing** means run on the base, `019e`'s item, and failing there. **Guard** means passing before and after; where it names a mutation, the mutation is run and seen to fail it, and the landing notes record it. Browser checks run in `chromium-light` and `webkit-light` here, and in every engine project in CI. Sizes are `019`'s, 1440 × 900 and 390 × 844, unless stated.

1. **The alert is described by its title.** `error-summary.spec.ts`, on the keyboard example after an empty submit: the content node's `aria-describedby` names exactly one id, the heading's; the content node has the accessible description "There is a problem" (`toHaveAccessibleDescription`). In `chromium` only, from `Accessibility.getFullAXTree`, the `alert` node's description is "There is a problem" (as *the 019f memo* §6 read it). **Seen failing:** no attribute today. **Proven by mutation:** removing the attribute fails it. (e2e)
2. **With a message, the title and the message.** `blocks.spec.ts`, on `/view/sign-in/` after a refused submit (both fields filled; the summary waited for): the content node's description is "There is a problem That email address and password do not match an account. Check them and try again.", the title first; the summary holds no link. **Seen failing:** no attribute today. **Proven by mutation:** dropping the message id from `describedBy` fails it. (e2e)
3. **The ids, across attempts and instances.** On `/view/error-summary-attempt/`, after a first and a second submit: A's content node is new (`022t` criterion 3 holds); after each submit, every id named by an `aria-describedby` on the page belongs to exactly one element, inside its own summary; A's and B's ids differ; A's description is its title both times. **Seen failing:** no ids today. (e2e)
4. **No description without the alert; the specimens' roles.** `019`'s raw-HTML test becomes: in the raw prerendered HTML, the 3 specimens (`announce={false}`) hold 0 elements with a live role (`alert`, `status`, `log`, `marquee`, `timer`) and 0 with `aria-describedby`, outside `aria-hidden` content; each specimen's root has `role="group"` and `aria-label="Error summary"`, and no other element in it has a role outside `aria-hidden` content (the icon's `role="img"` is inside it, as `019`'s review noted). `primitives.spec.ts` E1 is restated the same way. **Seen failing:** today the roots have no role. **Guard** for the live roles and the description, proven by mutation: `aria-describedby={describedBy}` without the `announce` condition fails it. (e2e)
5. **The root is a named group.** On the keyboard example after an empty submit: the root is focused, has `tabindex="-1"`, `role="group"` and the accessible name "Error summary" (`toHaveRole`, `toHaveAccessibleName`), and no `aria-labelledby`. Its ARIA snapshot is `group "Error summary"` holding `alert`, which holds `heading "There is a problem" [level=2]` and the list of 3 links, as today. On the test view, A is named "Error summary" and B "Form errors". The root-role checks of `blocks.spec.ts` (tests 1, 4, 28, 30, 31) and `primitives.spec.ts` E2 read `role="group"` and the name where they read no role. **Seen failing:** no role and no name today. (e2e)
6. **Nothing else moves.** `019`'s and `022t`'s other tests in `error-summary.spec.ts` pass unchanged, `019` criterion 12 (the look) among them. So do the item's and the blocks' tests in `blocks.spec.ts`, `primitives.spec.ts`, `keyboard.spec.ts` (the example's 4 stops), `theme` and `viewer`. axe: `019` criterion 9 at both sizes, and `TEST_VIEWS` through `axe.spec.ts` (`/view/error-summary-attempt/` and the sign-in views among them) in both themes, 0 violations. **Guard.** (e2e)
7. **A long word wraps at 320 px** (`019d`). `019d`'s test, "019d … 1", as `019d` specifies it, on the keyboard example at 320 × 700. **Seen failing** on the base: the page about 654 px wide in Chromium and 653 in WebKit (`019d`'s figures). **Proven by mutation:** `wrap-anywhere` on the links alone still fails it, by the title (`019d`). (e2e)
8. **The look holds.** `019d`'s screenshot set, base against change: Chromium and WebKit; light and dark; 1440 × 900, 390 × 844 and 320 × 700; the example after an empty submit, the summary alone, each link focused, and the page's first three specimens. Every pair byte-identical. If one is not, the visual review runs (decision 17) and its record is cited in the landing notes. (screenshots)
9. **The dry run.** `SR_DRY=1`, in `chromium` and `webkit`: `error-summary.sr.ts`, `sign-in.sr.ts`, `sign-up.sr.ts` and `settings.sr.ts` pass, `022t`'s facts among them. Decision 12's three facts are **seen failing** in a dry run on the base. (dry)
10. **The registry and the docs.** `registry.test.ts`, `registry-comments.test.ts`, `api-described.test.ts`, `blocks.test.ts`, `mutations.test.ts` (with both patches re-made, decision 14) and `thumbnails.test.ts` pass. The API table lists `label` with its description and its default, and V1 to V7 hold for it. New `registry.test.ts` checks, **seen failing** on the base: the page's "What Kuiper provides" holds "group named" and "described by its title"; its "Your part" holds "name it with `label`", "Never pass an empty one" and "its own row"; the item's header comment names `label` and says the alert is described. (unit)
11. **The changelog and the migration note.** New `registry.test.ts` checks, **seen failing** on the base: the 0.13.0 entry's first part holds decision 16's bullet once, after `022t`'s, marked an interface change, naming `label`, `aria-describedby`, `"Error summary"`, `getByRole("group"`, `320 px` and `add error-summary`, and ending with the "See also" sentence; the folded `019` bullet no longer holds "has no role" and names `label`; the upgrade step for `error-summary` names `label` and `role="group"`. The existing changelog tests pass. (unit)
12. **Run A, the test first.** Landing A's push run, recorded in the landing notes with its id and each pair's phrases for the new test. Stated in advance:

    | Test (in run A, on `019e`'s item) | N-chr | N-ff | VO chr | VO wk |
    |---|---|---|---|---|
    | sign-in: a refused sign-in (new) | **fails L1, the title** | **fails L1, the title** | pass, or the title's L3 in an attempt (the group phrase) | pass |
    | error-summary: the insertion | pass | fails L3, each message | fails L3, each message; the title's L3 in some attempts | pass |
    | error-summary: the second submit, unchanged | pass | fails L3 | fails L3 | pass |
    | settings, sign-in, sign-up: the empty submit | pass | fails L3 | fails L3 | pass |

    The new test's NVDA row is its **seen failing**. The expected phrase: "section. alert, That email address and password do not match an account. Check them and try again." with no title (*the probe memo* §2.1, E and A `?message`). If NVDA speaks the title, decision 13's last bullet applies. (CI)
13. **Run B, the item.** Landing B's push run. Each of the tests below, in each pair, holds the outcome in the table, judged from its job log and its `faults.json`. "Pass" means the test passed on its first attempt or a retry; a VO wk flake from a lost message (run 9's row 4) is recorded, not counted against it.

    | Test (in run B) | N-chr | N-ff | VO chr | VO wk |
    |---|---|---|---|---|
    | sign-in: a refused sign-in | **pass** | **pass** | **pass** | pass |
    | error-summary: the insertion | pass | **pass** | fails, criterion 14's shape | pass |
    | error-summary: the second submit, unchanged | pass | **pass** | fails, criterion 14's shape | pass |
    | settings: a save with an empty name | pass | **pass** | fails, criterion 14's shape | pass |
    | sign-in: an empty submit | pass | **pass** | fails, criterion 14's shape | pass |
    | sign-up: an empty submit | pass | **pass** | fails, criterion 14's shape | pass |
    | the three link tests (error-summary, settings, sign-in) | pass | pass | pass | pass |

    Bold cells are those that run A shows failing. The landing notes record each cell, the run id, and NVDA's phrase for the insertion and the new test, which is expected to begin "Error summary, grouping. alert, There is a problem" (decision 7). (CI)
14. **VO chr's message double, exactly.** In run B, for each of the five tests marked "criterion 14's shape", every attempt's `faults.json` holds one L3 fault for each message the test judges, and no other fault: none on the title, no L1, no L2, no X0. The one allowed exception is decision 8's lost message, an L1 for that message, recorded with its phrase. Any other fault is a finding: a research memo opens with the phrases. **Seen failing:** in run A, the insertion test's VO chr attempts that also fault the title (the group phrase). No test is skipped, and no rule or expected text is changed to reach this. (CI)
15. **`019c` closes.** Across every VO chr window of the six summary tests in run B: 0 title faults, and 0 phrases holding "There is a problem and" with "item group" or "items group". The count of windows read, and of "Error summary group" phrases, goes in the landing notes. **Seen failing:** run A, and the probe's 10 of 72 (*the probe memo* §4.4). If it fails, `019c` reopens as research (decision 9). (CI)
16. **The gates.** `bun run check`: 0 errors. `bun run lint`: clean. `bun scripts/lint-literals.ts`: 0 literals in item files. The whole unit suite passes. `bun scripts/site/release-check.ts --before-ci` exits 0. `cost.test.ts` passes with fresh sizes for the four entries, and the change review's `bun run cost --only error-summary` is recorded. (unit, cost)
17. **The checkpoint.** The design lead looks at the keyboard example and `/view/sign-in/` in both themes, at both sizes and at 320 px: the insertion, the refused sign-in, the focus ring on the root and each link, each link followed, and a specimen beside it. (checkpoint)
18. **The scorecard** is re-run after landing B, and its run log has a row. Expected: only the governance counts move (one specification, its reviews, one interface mark). Row 3 (h) waits for a green speech run, which VO chr's residue still prevents. (measure)

## Open questions

None for the owner. Every choice here is a screen-reader choice, the design lead's under roadmap §6 Q12. The words "Error summary" are new English the item speaks; an app translates them through `label`, as it does `breadcrumb`'s "Breadcrumb". Filing a Chromium report for decision 8 is the owner's (§6 Q10), but it belongs to the memo that drafts it after `022ak`, not to this specification.

## Landing notes
