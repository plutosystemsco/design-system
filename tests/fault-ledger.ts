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
import type { KuiperLine, LedgerLine } from "./ledger.ts";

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
  // 020g: WebKit's line box around the guide's inline-block code chips is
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
      change: "020g",
    },
    ["webkit-light", "webkit-dark"],
  ),
];
