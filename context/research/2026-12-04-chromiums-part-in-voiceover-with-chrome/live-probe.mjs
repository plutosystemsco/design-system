// 022ap, bare-HTML probe: what Chromium's own accessibility tree does to a live
// region's subtree when its text is emptied and the same text is written again.
// Run: node live-probe.mjs <path to playwright-core>
// Read with CDP Accessibility.getFullAXTree after each step. The tree read is
// Blink's, the one Chromium serialises to the browser process, where
// ui/accessibility/ax_event_generator.cc turns its changes into events.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2]);

// Tailwind 4's sr-only, written out.
const SR =
  "position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border-width:0";

// Each case: the region's HTML, and steps run in the page in order.
// `t` is the region's first text node, found again before each step.
const cases = {
  "S kuiper's Status, as Svelte 5 updates it (one text node, its data set)": {
    html: `<div id="r" role="status" aria-live="polite" aria-atomic="true" style="${SR}"> </div>`,
    steps: [
      ["data = ''", `r.firstChild.data = ''`],
      ["data = '3 results'", `r.firstChild.data = '3 results'`],
      ["data = '' (the keystroke)", `r.firstChild.data = ''`],
      ["data = '3 results' (the same count)", `r.firstChild.data = '3 results'`],
    ],
  },
  "P the spinner test (textContent emptied, then set)": {
    html: `<span id="r" role="status" style="display:inline-flex"><svg aria-hidden="true" width="8" height="8"></svg><span id="l" style="${SR}">Loading runs</span></span>`,
    steps: [
      ["textContent = ''", `l.textContent = ''`],
      ["textContent = 'Loading runs'", `l.textContent = 'Loading runs'`],
    ],
  },
  "R Status with aria-relevant='additions text removals' (a candidate)": {
    html: `<div id="r" role="status" aria-live="polite" aria-atomic="true" aria-relevant="additions text removals" style="${SR}"> </div>`,
    steps: [
      ["data = '3 results'", `r.firstChild.data = '3 results'`],
      ["data = ''", `r.firstChild.data = ''`],
      ["data = '3 results'", `r.firstChild.data = '3 results'`],
    ],
  },
};

const browser = await chromium.launch();
const page = await browser.newPage();
const client = await page.context().newCDPSession(page);
console.log(`chromium ${browser.version()}`);
await client.send("Accessibility.enable");

const settle = () =>
  page.evaluate(
    () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 150))),
  );

async function snapshot() {
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const root = nodes.find((n) => n.role?.value === "status");
  if (!root) return "(no status node)";
  const out = [];
  const walk = (n, depth) => {
    const live = (n.properties || []).filter((p) =>
      ["live", "atomic", "relevant", "root"].includes(p.name),
    );
    out.push(
      `${"  ".repeat(depth)}${n.role?.value} #${n.nodeId}${n.ignored ? " ignored" : ""} name=${JSON.stringify(n.name?.value ?? "")}${live.length ? " " + live.map((p) => `${p.name}=${JSON.stringify(p.value.value)}`).join(" ") : ""}`,
    );
    for (const c of n.childIds || []) {
      const k = byId.get(c);
      if (k) walk(k, depth + 1);
    }
  };
  walk(root, 2);
  return out.join("\n");
}

for (const [label, c] of Object.entries(cases)) {
  await page.setContent(
    `<!doctype html><html lang="en"><body><main><button>Save</button>${c.html}</main></body></html>`,
  );
  await settle();
  console.log(`\n${label}\n  at load:\n${await snapshot()}`);
  for (const [name, js] of c.steps) {
    await page.evaluate(js);
    await settle();
    console.log(`  after ${name}:\n${await snapshot()}`);
  }
}
await browser.close();
