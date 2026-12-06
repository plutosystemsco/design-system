# Visual review of 029d — The roles work inside a shadow root

- **Date:** 2026-12-05
- **Status:** **lands.** No blocker and no major. Two minor and four polish findings are queued for the 0.13.0 polish batch (gate G7).
- **Reviewer:** a visual reviewer. I wrote neither the specification nor the change.
- **Reviewed:** the shots in [`029d-the-roles-work-inside-a-shadow-root-visual-2026-12-05/`](029d-the-roles-work-inside-a-shadow-root-visual-2026-12-05/). `before/` is the base, `after/` is the change (`e5faca3`). Chromium, 1440 and 390, light and dark.
  - `/start/theme/` and `/start/light-and-dark/`: full pages.
  - `/changelog/` and `/changelog/0.13.0/upgrade/`: crops reaching 500 px above and below the new bullet or step.
- **Read against:** no written visual bar exists yet (`context/visual-bar.md`, gate G1). So I read against:
  1. the specification's decisions 6 and 7 and criterion 10;
  2. the synthesis's look row 16, fit and finish.
  The change moves no colour, so WCAG contrast does not apply.
- **Method:** every pair was diffed by script, then realigned at each insertion to separate new words from content that only moved down. Each changed region was cropped, enlarged and read by eye, side by side. I also measured the rightmost ink at 390, to find any overflow. I checked the change's source diff to confirm which pages its words can reach. The scripts and crops lived in the session scratchpad. None is committed.

## What the shots show

| Page | What differs | Height | What the specification says |
|---|---|---|---|
| `/start/theme/` | One new bullet in Variables: "80 set to `initial` in `@theme`, one for each colour. …". The third bullet still reads 113. Below it, everything is identical after a shift of 80 px (1440) or 104 px (390), apart from the footer hash. | 2,946 → 3,026 (1440); 3,981 → 4,085 (390) | Decision 7. **Matches.** |
| `/start/light-and-dark/` | One new paragraph in "A part of the page", between the paragraph that teaches `data-scheme` and the note on `light-dark()` in production. Below it, identical after the shift, apart from the footer hash. | 3,280 → 3,368 (1440); 4,114 → 4,226 (390) | Decision 6. **Matches.** It is two sentences, the two the decision quotes. |
| `/changelog/` | One new `kuiper-theme` bullet, with the "Interface change" badge, under 0.13.0, before the "Tokens: two primitives" bullet. 10 lines at 1440, 17 at 390. | crop | Decision 6. **Matches.** It adds the decision's shadow-root sentence and a "See also" pointer. |
| `/changelog/0.13.0/upgrade/` | One new step in the `029` section, after the step whose command is `grep … 'dark surface-ink'` ("Step 6"). | crop | Decision 6, "after its step on `data-scheme` parts". **Matches.** |

**Each page changes only by its new words.** Above each insertion, the before and after pixels are identical. Below it, after the shift, the only differences are the footer's commit hash and single rows of antialiasing (at most 5 levels). The site's sticky header differs by at most 7 levels in the mark's dots, which is noise. That agrees with criterion 6: the built CSS is byte-identical.

**No other page's words move.** The diff touches `CHANGELOG.md`, `src/lib/site/upgrade/0.13.0.ts`, the two start pages, `src/app.css` (Tailwind drops its 80 new lines) and the thumbnail manifest (rehashed, no picture). Item pages read `CHANGELOG.md` only for their "updated in" version. `kuiper-theme` already read 0.13.0, so that does not move.

**The new paragraph on `/start/light-and-dark/` sits in the right place.** It comes straight after the paragraph that teaches `data-scheme` parts, which is the rule it limits. It comes before the build note, which is about something else. Its two sentences are short, and both code chips stay whole at both widths.

**The new bullet on `/start/theme/` reads cleanly.** It uses the list's own form ("{n} …"). Its chips, `initial` and `@theme`, stay whole at both widths.

**The upgrade step's chips stay whole.** At 1440, `--code-…: var(--code-…)`, `@theme inline` and `--code-…: initial` each sit on one line. At 390 the two long ones wrap onto lines of their own, whole.

**At 390, nothing scrolls sideways.** The ink on the two start pages and the guide ends at x 373, as before. The changelog's one overhang is finding 3.

## Findings

| # | Rank | Page | Place | Finding | Proposed fix |
|---|---|---|---|---|---|
| 1 | **Minor** | `/changelog/` | The new `kuiper-theme` bullet, at both widths, in both schemes | Code chips break mid-token at line ends. At 1440 there are three breaks: `--` / `<name>: initial` on line 1; `--<name>: var(--` / `<name>)` on line 3; and `-` / `-code-…: var(--code-…)` on line 5. The last leaves a lone "-" chip that reads as a single hyphen. At 390, `kuiper-` / `theme` breaks in "See also the code-map `kuiper-theme` bullet". Row 16 counts each as a fit defect. **The cause is site-wide and older than this change:** the browser takes the break after a hyphen inside inline code. The same pages already break `bg-` / `background` and `data-` / `scheme`. | In the polish batch (lane S), make prose inline code `white-space: nowrap` site-wide. Leave the chips already marked `wrap-anywhere`, which are long by design, as they are. That fix moves pixels on many pages, so it needs its own visual review. It is not `029d`'s to fix: rewording the bullet cannot keep chips whole at every width. It does not hold the landing. |
| 2 | **Minor** | `/changelog/0.13.0/upgrade/` | The new step in `029` | **"Replaces each `--code-…: var(--code-…)` line" says more than the update does.** It replaces the lines for the 13 code names the theme still has. The lines for the 8 removed names stay, still referring to themselves, until the app deletes them. The changelog bullet says this, but the step does not. **The step also does not say whether the reader must act.** The reader this guide serves is on 0.11.0 and holds those 21 lines. | Open with "Nothing to do here." Say "replaces the `--code-…: var(--code-…)` line of each code colour the theme still has". Point to the section's own step 5 for the rest: "the removed names' lines go with the deletions in step 5". This is a words-only change to `0.13.0.ts`, and T18's index holds. |
| 3 | Polish | `/changelog/` | The new bullet's first line, 390, both schemes | The `@theme` chip that ends the first line overhangs the text column by 5 px. Its ink reaches x 378, where every other line on the four pages stops at 373. It stays 12 px inside the viewport, and nothing scrolls. | Finding 1's chip rule moves `@theme` to the next line. Nothing else is needed. |
| 4 | Polish | `/changelog/0.13.0/upgrade/` | The new step's place | It sits between the `data-scheme` step (step 6) and the three steps that say what such a part then does: it paints its ground, `dark:` classes keep working, and overlays open in the page's scheme. So it splits that run. The step is about the `@theme inline` lines, the same lines step 5 covers. | Move it to straight after step 5, or after the overlay step. Decision 6 names its place and T18 pins the index, so this is the design lead's call, not a fix to make here. |
| 5 | Polish | `/start/light-and-dark/` | The new paragraph, "around the host" | "Host" is a term of art, and the page does not define it. The paragraph is otherwise clear. | "… follow the page around the host, the element that holds the shadow root." |
| 6 | Polish | — (evidence) | Criterion 10 | Criterion 10 asks for the page set as well. It is not shot. The landing notes give the reason: the built CSS is byte-identical, and no page-set source changes. I confirmed the second point from the diff, above. So the page-set shots would differ only by the footer hash. | Record the departure from criterion 10 as a ruling in the landing notes, as `029a` and `022an` should too. No shot is needed. |

**Missing shots that a text change needs:** none beyond finding 6. The crops cover the whole of each new bullet and step, at both widths and in both schemes.

## Verdict

**Lands.** The four pages change by their new words alone. The new words sit where the specification puts them, and nothing scrolls at 390. Finding 1 is real, but its cause is site-wide and older than this change, so it belongs in the polish batch. Finding 2 is a cheap change to the wording, and it may go in the polish batch or a follow-up.

**Counts:** 0 blocker, 0 major, 2 minor, 4 polish.

**The scorecard:** no look row moves. Row 16 is scored on the page set, and none of these four pages is in it.
