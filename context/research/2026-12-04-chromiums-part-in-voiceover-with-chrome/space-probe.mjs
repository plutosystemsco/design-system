// 022ap: the name Chromium gives a status region's text when an ordinary space or a
// no-break space ends or starts it (the "add a space" workaround, tracker.txt).
// Run: node space-probe.mjs <path to playwright-core>
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2]);
const browser = await chromium.launch();
const page = await browser.newPage();
const client = await page.context().newCDPSession(page);
await client.send("Accessibility.enable");
await page.setContent(`<!doctype html><html lang="en"><body><main><div id="r" role="status" aria-live="polite" aria-atomic="true" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap"> </div></main></body></html>`);
for (const t of ["3 results", "3 results ", "3 results ", " 3 results"]) {
  await page.evaluate((v) => (document.getElementById("r").firstChild.data = v), t);
  await page.waitForTimeout(150);
  const { nodes } = await client.send("Accessibility.getFullAXTree");
  const st = nodes.find((n) => n.role?.value === "StaticText");
  const show = (s) => JSON.stringify(s)?.replaceAll("\u00a0", "\\u00a0");
  console.log(show(t), "=>", show(st?.name?.value));
}
await browser.close();
