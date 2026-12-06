// For every failed VoiceOver attempt's presence fault: resolves()'s answer, mark or why not.
// Usage: bun whynot.ts <report.json>
import { readFileSync } from "node:fs";
import { resolves, PRESENCE } from "../../../../tests/sr/captions-match.ts";
type A = { name: string; body?: string };
const r = JSON.parse(readFileSync(process.argv[2], "utf8"));
const last = (as: A[], n: string) => {
  const a = [...as].reverse().find((x) => x.name === n && x.body);
  return a ? JSON.parse(Buffer.from(a.body!, "base64").toString("utf8")) : undefined;
};
const walk = (s: any) => {
  for (const sp of s.specs ?? [])
    for (const t of sp.tests) {
      if (!JSON.stringify(sp.tags ?? []).includes("voiceover")) continue;
      t.results.forEach((res: any, i: number) => {
        if (!["failed", "timedOut", "interrupted"].includes(res.status)) return;
        const as: A[] = res.attachments ?? [];
        const caps = last(as, "captions.json");
        const faults = last(as, "faults.json") ?? [];
        const phrases = last(as, "phrases.json")?.windows ?? {};
        for (const f of faults) {
          if (!PRESENCE.includes(f.rule)) { console.log(`${t.projectName}\t${sp.title.slice(0, 50)}\ta${i + 1}\t${f.rule}\t-\tnot a presence rule`); continue; }
          if (!caps) { console.log(`${t.projectName}\t${sp.title.slice(0, 50)}\ta${i + 1}\t${f.rule}\t${JSON.stringify(f.text)}\tno captions.json`); continue; }
          const w = (caps.windows ?? []).findLast((x: any) => x.name === f.window);
          if (!w) { console.log(`${t.projectName}\t${sp.title.slice(0, 50)}\ta${i + 1}\t${f.rule}\t${JSON.stringify(f.text)}\tno window (${caps.notRead ?? "derived"})`); continue; }
          const got = resolves(w, f, { windows: caps.windows, phrases });
          console.log(`${t.projectName}\t${sp.title.slice(0, 50)}\ta${i + 1}\t${f.rule}\t${JSON.stringify(f.text)}\t${"why" in got ? "not marked: " + got.why : "MARK at " + got.caption.atMs + " " + JSON.stringify(got.caption.text)}`);
        }
      });
    }
  for (const x of s.suites ?? []) walk(x);
};
for (const s of r.suites) walk(s);
