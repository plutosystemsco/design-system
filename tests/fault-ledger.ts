/**
 * 022 decision 16: the open faults the matrix found, one line each, until
 * the small change that fixes it lands. A ledgered test is expected to fail,
 * in its `where`, for the reason its `expect` names (`tests/ledger.ts`).
 *
 * A Kuiper line, Kuiper's own fault, blocks the tag until its small change
 * lands (022 Q3). A reader line, a fault shown with evidence to be the
 * screen reader's or its browser's, does not block the tag until it falls
 * due for review (022af decisions 1 and 5; constitution §4.4). The release
 * check refuses on any Kuiper line and any due reader line. This file
 * imports nothing but a type, so the release check can read it without
 * Playwright.
 */
import type { KuiperLine, LedgerLine, ReaderLine } from "./ledger.ts";

/** Every browser project: the six of 022 decision 1. */
const EVERY = [
  "chromium-light",
  "chromium-dark",
  "firefox-light",
  "firefox-dark",
  "webkit-light",
  "webkit-dark",
];

/** One line per project, for a fault seen in each. */
const inProjects = (
  line: Omit<KuiperLine, "where">,
  projects: string[],
): KuiperLine[] => projects.map((project) => ({ ...line, where: { project } }));

/**
 * 022bj: VoiceOver with Chrome says each message of the error summary
 * twice. One reader line per test, the same evidence for each, in the one
 * pair that shows it; each names an L3 for every message its test judges,
 * and nothing else (022af decision 6).
 */
const doubled = (
  file: string,
  title: string,
  messages: string[],
): ReaderLine => ({
  kind: "reader",
  file,
  title,
  where: { reader: "voiceover", browser: "chromium" },
  expect: { faults: messages.map((says) => ({ rule: "L3", says })) },
  finding:
    "Under VoiceOver with Chromium each message of the error summary is said twice in a row (L3), the title once; VoiceOver's caption panel shows the double, so it is not the capture's.",
  culprit: "chromium",
  reason:
    "Chromium 156 gives a link named by its text its name in both AXTitle and AXDescription, and VoiceOver on macOS 26 speaks both. WebKit leaves that description empty, and the same markup is read once under VoiceOver with Safari and under NVDA in Chrome and Firefox.",
  versions: {
    reader: "VoiceOver (macOS 26.7.2)",
    browser: "156.0.8078.4",
    os: "26.7.2",
  },
  evidence: [
    {
      kind: "probe",
      at: "§2",
      on: "2026-12-05",
      channel:
        "VoiceOver's caption panel, frames kept in the memo's folder (§2): vo-chr-i-insertion-r0-0.10s.png, vo-chr-i-insertion-r0-3.00s.png, vo-chr-i-second-r0-0.10s.png, vo-chr-i-second-r0-3.00s.png, vo-chr-i-insertion-r2-0.10s.png, vo-chr-i-insertion-r2-3.00s.png, vo-chr-i-second-r2-0.10s.png, vo-chr-i-second-r2-3.00s.png, vo-chr-only1-r0-0.10s.png, vo-chr-only1-r0-2.00s.png",
    },
    { kind: "pairing", at: "§3", on: "2026-12-05" },
  ],
  memo: "context/research/2026-12-06-voiceover-with-chromes-message-double.md",
  agreedIn:
    "context/reviews/022bj-a-reader-line-for-voiceover-with-chromes-message-double-pr-2026-12-06.md",
  since: "2026-12-06",
  checked: "2026-12-06",
  reviewBy: "2027-03-06",
  shown:
    "With VoiceOver in Chrome on macOS, each message in an error summary is read twice in a row.",
});

export const LEDGER: LedgerLine[] = [
  // 022f: the code editor misses 013's budgets on CI's runners, in every
  // engine (the owner, 2026-11-16: one fault; the budgets hold only on a
  // quiet machine, measured at the tag).
  ...inProjects(
    {
      file: "code.spec.ts",
      title:
        "the editor agrees with the block › E7. the budgets, timed in the page: Python's first colour, 200 keystrokes in 5,000 lines; Ruby and Markdown in 2,000",
      expect: { error: "toBeLessThanOrEqual" },
      finding:
        "On CI's two-core runners the editor misses 013's budgets in every engine (keystroke times; in Firefox also the first colour); the budgets were set on a quiet machine.",
      change: "022f",
    },
    EVERY,
  ),
  // 020h: WebKit's line box around the guide's inline-block code chips is
  // a fraction of a pixel too tall, so long paragraphs drift off whole
  // lines (on release before 031b; 031b's review, finding 10).
  ...inProjects(
    {
      file: "upgrade.spec.ts",
      title:
        "020b: the guide fits its column › a paragraph that holds code keeps its line height",
      expect: { error: " lines" },
      finding:
        "In WebKit, paragraphs of the upgrade guide that hold inline code measure 0.02 to 0.04 lines off whole lines (14.03, 16.04, 13.03, 7.02, 12.03 and 7.02), growing with their length; Chromium and Firefox measure whole lines.",
      change: "020h",
    },
    ["webkit-light", "webkit-dark"],
  ),
  // 022bj: VoiceOver with Chrome's message double, Chromium's own (the
  // memo: context/research/2026-12-06-voiceover-with-chromes-message-double.md).
  doubled(
    "error-summary.sr.ts",
    "the insertion: the title and every message spoken whole, none twice in a row, none before",
    [
      "Enter a project name",
      "Enter the owner's email address",
      "Choose who can see the project",
    ],
  ),
  doubled(
    "error-summary.sr.ts",
    "the second submit, unchanged: spoken whole again, none twice in a row",
    [
      "Enter a project name",
      "Enter the owner's email address",
      "Choose who can see the project",
    ],
  ),
  doubled(
    "settings.sr.ts",
    "a save with an empty name: the summary's title and message spoken whole, none twice in a row",
    ["Enter your name"],
  ),
  doubled(
    "sign-in.sr.ts",
    "an empty submit: the summary's title and messages spoken whole, none twice in a row",
    ["Enter your email address", "Enter your password"],
  ),
  doubled(
    "sign-up.sr.ts",
    "an empty submit: the summary's title and messages spoken whole, none twice in a row",
    ["Enter your email address", "Enter a password"],
  ),
];
