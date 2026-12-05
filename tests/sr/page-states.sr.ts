/**
 * 022 decision 11: `page-states`. The loading state's hidden status says
 * its label once the component has mounted (L1). The reader starts in the
 * empty state's view; the after window's action is the navigation to the
 * loading view. A reader command (such as `navigateToWebContent()`) never
 * runs inside a window: guidepup runs one command at a time, and a window
 * is itself a capture.
 *
 * 022aj: the navigation is client-side, by a link, as an app reaches its
 * loading state. A full `page.goto` filled the status while VoiceOver read
 * the newly loaded page ("Projects web content …"; the ninth matrix run,
 * row 22). The link is the test's own, hidden from the reader, and is
 * activated by `click()` in the page, so neither focus nor the pointer
 * moves; SvelteKit's router takes the click. A fact records that the page
 * did not load again, and one that the loading view's URL was reached.
 *
 * Two more facts, from a counter and an observer laid before the window and
 * read after it (`022au`; its memo, §5.1): the status is first seen empty,
 * and at least one rendered frame passes before its text; and SvelteKit's
 * announcer has the page's title before the status has its text. A
 * rendered frame is counted by a task posted from each animation frame,
 * which runs only after that frame's rendering steps.
 */
import { appears, declared, test } from "./fixtures.ts";
import { L1 } from "./rules.ts";

const LOADING = "/view/page-states/loading/";

type Row = {
  cb: number;
  rendered: number;
  status: string | null;
  announcer: string | null;
};
type Marked = {
  __srSamePage?: boolean;
  __srStates?: { rendered: number; log: Row[] };
};

test(
  "the loading state's status says Loading projects",
  declared("page-states", ["L1"]),
  async ({ page, sr }) => {
    await sr.open("/view/page-states/");
    // A mark a page load would wipe, the counter and observer, and the
    // link, laid before the window.
    await page.evaluate((href) => {
      const w = window as unknown as Marked;
      w.__srSamePage = true;
      const p = { rendered: 0, log: [] as Row[] };
      w.__srStates = p;
      const tick = () => {
        const ch = new MessageChannel();
        ch.port1.onmessage = () => {
          p.rendered += 1;
        };
        ch.port2.postMessage(0);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      let cb = 0;
      let last = "";
      new MutationObserver(() => {
        cb += 1;
        const st = document.querySelector(
          '[data-slot="page-states-loading"] + [data-slot="status"]',
        );
        const an = document.getElementById("svelte-announcer");
        const row = {
          cb,
          rendered: p.rendered,
          status: st ? (st.textContent ?? "").trim() : null,
          announcer: an ? (an.textContent ?? "").trim() : null,
        };
        const key = `${row.status}|${row.announcer}`;
        if (key !== last) p.log.push(row);
        last = key;
      }).observe(document, {
        subtree: true,
        childList: true,
        characterData: true,
      });
      const a = document.createElement("a");
      a.href = href;
      a.hidden = true;
      a.setAttribute("data-sr-link", "");
      document.body.append(a);
    }, LOADING);
    const after = await sr.after(async () => {
      await page.evaluate(() =>
        document.querySelector<HTMLAnchorElement>("a[data-sr-link]")!.click(),
      );
      // The view's layout, and its ready mark, stay across a client-side
      // navigation; the loading component is the loading view's own.
      await appears(
        page.locator('[data-slot="page-states-loading"]'),
        "the loading view's skeleton",
      );
    });
    sr.fact(
      `the loading view, ${LOADING}, was reached`,
      new URL(page.url()).pathname === LOADING,
    );
    sr.fact(
      "the loading view was reached without a page load",
      await page.evaluate(
        () => (window as unknown as Marked).__srSamePage === true,
      ),
    );
    const log = await page.evaluate(
      () => (window as unknown as Marked).__srStates?.log ?? [],
    );
    const inserted = log.find((r) => r.status !== null);
    const filled = log.find((r) => r.status === "Loading projects");
    const announced = log.find((r) => r.announcer === "Projects");
    sr.fact(
      "the status is first seen empty, and a rendered frame passes before its text",
      inserted?.status === "" &&
        !!filled &&
        filled.rendered - inserted.rendered >= 1,
    );
    sr.fact(
      "SvelteKit's announcer has the title before the status has its text",
      !!announced && !!filled && announced.cb < filled.cb,
    );
    await sr.judge(L1(after, "Loading projects"));
  },
);
