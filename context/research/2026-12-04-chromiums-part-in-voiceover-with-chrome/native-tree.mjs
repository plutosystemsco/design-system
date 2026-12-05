// 022ap: reads Chromium's own macOS (NSAccessibility) tree for one bare page,
// and the macOS notifications Chromium posts for it, through the page
// chrome://accessibility (API type "mac", its "Start recording" button).
// No assistive-access permission is needed: Chromium formats its own native
// objects in-process. It reads no screen reader and proves nothing about speech.
// Run: node native-tree.mjs <path to playwright-core> <page url> <steps> [allow]
//   steps: a JSON list of [label, js], each run in the page while events are
//          recorded on their own; js "click:<name>" clicks the button so named.
//   allow: the attribute filter (default "*").
// It launches Playwright's full Chromium build ("Chrome for Testing",
// channel "chromium", new headless), since the headless shell has no
// chrome:// pages. Events with no target ("AXExpandedChanged on") come from
// the clicks in chrome://accessibility itself, and appear in every step.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2]);
const url = process.argv[3];
const steps = JSON.parse(process.argv[4] || "[]");
const allow = process.argv[5] || "*";

const browser = await chromium.launch({
  channel: "chromium",
  args: ["--force-renderer-accessibility"],
});
console.log(`chromium ${browser.version()}`);
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(url);
const title = await page.title();
const ax = await ctx.newPage();
await ax.goto("chrome://accessibility");
await ax.waitForTimeout(800);
await ax.selectOption("#apiType", "mac");
await ax.fill("#filter-allow", allow);
await ax.waitForTimeout(300);

const prefix = await ax.evaluate((t) => {
  const b = [...document.querySelectorAll("button")].find(
    (e) =>
      (e.getAttribute("aria-label") || "").replaceAll("&#39;", "'") ===
      `Show accessibility tree for ${t}`,
  );
  return b ? b.id.replace(/-showOrRefreshTree$/, "") : null;
}, title);
if (!prefix) throw new Error(`no row for ${title}`);

const rowText = () =>
  ax.evaluate((p) => {
    const btn = document.getElementById(`${p}-showOrRefreshTree`);
    let row = btn;
    while (row && !row.querySelector("pre, textarea")) row = row.parentElement;
    return [...(row?.querySelectorAll("pre, textarea") || [])]
      .map((e) => e.value ?? e.textContent)
      .join("\n---\n");
  }, prefix);

async function tree(label) {
  await ax.click(`#${prefix}-showOrRefreshTree`);
  await ax.waitForTimeout(800);
  // The page marks each level with "++"; one line per node, indented.
  const text = (await rowText()).replace(
    /(\+\+)+/g,
    (m) => `\n${"  ".repeat(m.length / 2)}`,
  );
  console.log(`\n== native tree: ${label}\n${text}`);
}

await tree("at load");
// Each step is recorded on its own: start, run it in the page, wait, stop.
for (const [label, js] of steps) {
  await ax.click(`#${prefix}-startOrStopEvents`);
  await ax.waitForTimeout(400);
  if (js.startsWith("click:")) {
    await page.getByRole("button", { name: js.slice(6) }).click();
  } else {
    await page.evaluate(js);
  }
  await page.waitForTimeout(700);
  await ax.click(`#${prefix}-startOrStopEvents`);
  await ax.waitForTimeout(500);
  const ev = await rowText();
  console.log(
    `\n== events during: ${label}\n${ev.split(/(?=AX[A-Za-z]+ on )/).join("\n")}`,
  );
}
if (steps.length) await tree("after the steps");
await browser.close();
