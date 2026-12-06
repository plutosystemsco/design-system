/**
 * 022bf criterion 1.4: the texts the presence rules judge, collected from
 * a dry speech run's `faults.json` attachments. In a dry run every window
 * is empty, so every L1, F1, O1 and B1 call returns an X0 that says its
 * `text` (and B1's `then`): constants and run-time values alike (S8's
 * `page.title()`). The guard in `tests/unit/sr-captions.test.ts` reads the
 * result, `tests/fixtures/sr/captions/judged.json`. Since 022af every fault
 * about one text says it, follow-on X0s and the count rules too; so only
 * a presence rule's fault, or an X0 without `after` (no other X0 says a
 * text), is read, as before.
 *
 *   SR_DRY=1 bun --bun playwright test -c playwright.sr.config.ts \
 *     --project=webkit --project=chromium --reporter=json > dry.json
 *   bun scripts/ci/judged-texts.ts dry.json
 *
 * Re-run it when a speech test's judged text changes.
 */
import { readFileSync, writeFileSync } from "node:fs";

type Spoken = string | string[];
type Suite = {
  specs?: {
    tests: {
      results: { attachments?: { name: string; body?: string }[] }[];
    }[];
  }[];
  suites?: Suite[];
};

const PRESENCE_OR_X0 = ["L1", "F1", "O1", "B1", "X0"];

/** Every judged text in a Playwright JSON report, each once, sorted. */
export function judgedTexts(report: { suites?: Suite[] }): Spoken[] {
  const seen = new Map<string, Spoken>();
  const walk = (s: Suite) => {
    for (const spec of s.specs ?? [])
      for (const t of spec.tests)
        for (const r of t.results)
          for (const a of r.attachments ?? []) {
            if (a.name !== "faults.json" || !a.body) continue;
            const faults = JSON.parse(
              Buffer.from(a.body, "base64").toString("utf8"),
            ) as {
              rule?: string;
              after?: string;
              text?: Spoken;
              then?: Spoken;
            }[];
            for (const f of faults)
              if (!f.after && PRESENCE_OR_X0.includes(f.rule ?? ""))
                for (const x of [f.text, f.then])
                  if (x !== undefined) seen.set(JSON.stringify(x), x);
          }
    for (const x of s.suites ?? []) walk(x);
  };
  for (const s of report.suites ?? []) walk(s);
  return [...seen.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, v]) => v);
}

if (import.meta.main) {
  const file = process.argv[2];
  if (!file)
    throw new Error("usage: bun scripts/ci/judged-texts.ts <report.json>");
  const texts = judgedTexts(JSON.parse(readFileSync(file, "utf8")));
  const out = "tests/fixtures/sr/captions/judged.json";
  writeFileSync(
    out,
    JSON.stringify(
      {
        about:
          "022bf criterion 1.4: every text L1, F1, O1 and B1 judge, from a dry speech run's faults.json (scripts/ci/judged-texts.ts), WebKit and Chromium.",
        texts,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(`${out}: ${texts.length} texts`);
}
