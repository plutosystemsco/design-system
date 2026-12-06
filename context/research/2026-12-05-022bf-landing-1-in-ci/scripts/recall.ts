// Criterion 1.12's recall: of the phrases the log holds in passing probe
// windows that the opening caption does not hold, the share a caption in the
// window holds, by the landing's own holds(). Usage: bun recall.ts <report.json> <out tsv>
import { readFileSync, writeFileSync } from "node:fs";
import { holds } from "../../../../tests/sr/captions-match.ts";

type A = { name: string; body?: string };
const [rep, out] = process.argv.slice(2);
const r = JSON.parse(readFileSync(rep, "utf8"));
const last = (as: A[], n: string) => {
  const a = [...as].reverse().find((x) => x.name === n && x.body);
  return a ? JSON.parse(Buffer.from(a.body!, "base64").toString("utf8")) : undefined;
};
let considered = 0, held = 0, inOpening = 0, noOpening = 0, total = 0;
const rows: string[] = [];
const byPair: Record<string, [number, number]> = {};
const walk = (s: any) => {
  for (const sp of s.specs ?? [])
    for (const t of sp.tests) {
      t.results.forEach((res: any, i: number) => {
        if (res.status !== "passed") return;
        const as: A[] = res.attachments ?? [];
        const caps = last(as, "captions.json");
        const ph = last(as, "phrases.json");
        if (!caps || !ph) return;
        for (const [wname, phrases] of Object.entries(ph.windows ?? {}) as [string, string[]][]) {
          if (wname.includes(":")) continue; // "<window>: item text" lists are not the log
          const w = caps.windows.find((x: any) => x.name === wname);
          if (!w) continue;
          const units = process.env.SPLIT
            ? phrases.flatMap((p) => p.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => /\w/.test(x)))
            : phrases;
          for (const p of units) {
            total++;
            if (!w.opening) { noOpening++; }
            if (w.opening && holds(w.opening.text ?? "", p)) { inOpening++; continue; }
            considered++;
            const got = w.captions.some((c: any) => c.text && holds(c.text, p));
            if (got) held++;
            const k = t.projectName;
            byPair[k] ??= [0, 0];
            byPair[k][1]++;
            if (got) byPair[k][0]++;
            rows.push([t.projectName, sp.title, i + 1, wname, got ? "held" : "MISSED", JSON.stringify(p),
              JSON.stringify(w.opening?.text ?? null), JSON.stringify(w.captions.map((c: any) => c.text))].join("\t"));
          }
        }
      });
    }
  for (const x of s.suites ?? []) walk(x);
};
for (const s of r.suites) walk(s);
writeFileSync(out, rows.join("\n") + "\n");
console.log({ total, inOpening, noOpening, considered, held, recall: (held / considered).toFixed(3), byPair });
