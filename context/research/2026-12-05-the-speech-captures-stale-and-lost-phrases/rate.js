// One long-lived JXA process: 200 reads of a running app's property, timed.
const app = Application("Finder");
const t0 = Date.now();
let n = 0;
for (let i = 0; i < 200; i++) { app.home.name(); n++; }
const ms = Date.now() - t0;
`${n} reads in ${ms} ms: ${(ms / n).toFixed(1)} ms a read`;
