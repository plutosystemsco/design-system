// Bare-HTML probe: the accessible name each engine's own tree gives a button
// whose word and visually hidden suffix are split as Kuiper's pagination splits them.
// Run: node name-probe.mjs <path to playwright-core>
// Chromium: the name from its own accessibility tree (CDP Accessibility.getFullAXTree).
// Firefox and WebKit: no tree API in Playwright 1.64; not probed here.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2]);

// Tailwind 4's sr-only, written out.
const SR =
  "position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border-width:0";

// Kuiper's button base: inline-flex, centred, with a gap.
const FLEX = "display:inline-flex;align-items:center;justify-content:center;gap:0.5rem";

const cases = {
  "A kuiper today: Previous<span sr-only> page</span>": `<button id="t"><svg aria-hidden="true" width="8" height="8"></svg>Previous<span style="${SR}"> page</span></button>`,
  "B the space outside: Previous <span sr-only>page</span>": `<button id="t"><svg aria-hidden="true" width="8" height="8"></svg>Previous <span style="${SR}">page</span></button>`,
  "C a page button: <span sr-only>Page </span>12": `<button id="t"><span style="${SR}">Page </span>12</button>`,
  "D no hiding: Previous<span> page</span>": `<button id="t">Previous<span> page</span></button>`,
  "E next: Next<span sr-only> page</span><svg>": `<button id="t">Next<span style="${SR}"> page</span><svg aria-hidden="true" width="8" height="8"></svg></button>`,
  "F kuiper today, in an inline-flex button": `<button id="t" style="${FLEX}"><svg aria-hidden="true" width="8" height="8"></svg>Previous<span style="${SR}"> page</span></button>`,
  "G the space outside, in an inline-flex button": `<button id="t" style="${FLEX}"><svg aria-hidden="true" width="8" height="8"></svg>Previous <span style="${SR}">page</span></button>`,
  "H next, in an inline-flex button": `<button id="t" style="${FLEX}">Next<span style="${SR}"> page</span><svg aria-hidden="true" width="8" height="8"></svg></button>`,
  "I a page button, in an inline-flex button": `<button id="t" style="${FLEX}"><span style="${SR}">Page </span>12</button>`,
  "J the words in one hidden span, in an inline-flex button": `<button id="t" style="${FLEX}"><svg aria-hidden="true" width="8" height="8"></svg><span aria-hidden="true">Previous</span><span style="${SR}">Previous page</span></button>`,
};

const browser = await chromium.launch();
const page = await browser.newPage();
const client = await page.context().newCDPSession(page);
console.log(`chromium ${browser.version()}`);
for (const [label, html] of Object.entries(cases)) {
  await page.setContent(`<!doctype html><html lang="en"><body>${html}</body></html>`);
  await client.send("Accessibility.enable");
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const button = nodes.find((n) => n.role?.value === "button");
  console.log(`${label}\n  => ${JSON.stringify(button?.name?.value)}`);
}
await browser.close();
