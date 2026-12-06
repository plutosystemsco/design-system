<script lang="ts" module>
  export const meta = {
    title: "More contrast",
    intro:
      'Under prefers-contrast: more, or data-contrast="more" on html, every colour takes its high-contrast pair: text at 7:1 on every ground it sits on, and lines, edges and focus at 4.5:1. Contrast is set on html only, so it is shown here in frames of their own: the parts above, each scheme at more contrast, whatever this page reads.',
  };
</script>

<script lang="ts">
  /** Sizes a frame to its document, so the whole example shows, and keeps it so. */
  function fit(frame: HTMLIFrameElement) {
    const size = () => {
      const doc = frame.contentDocument?.documentElement;
      // The frame's own edge is outside its document: add it.
      const edge = frame.offsetHeight - frame.clientHeight;
      if (doc) frame.style.height = `${doc.scrollHeight + edge}px`;
    };
    let observer: ResizeObserver | undefined;
    const loaded = () => {
      size();
      observer?.disconnect();
      const doc = frame.contentDocument?.documentElement;
      if (doc) {
        observer = new ResizeObserver(size);
        observer.observe(doc);
      }
    };
    frame.addEventListener("load", loaded);
    if (frame.contentDocument?.readyState === "complete") loaded();
    return () => {
      frame.removeEventListener("load", loaded);
      observer?.disconnect();
    };
  }
</script>

<!--
  Two frames, each a page of its own at more contrast, through the example
  frame's `contrast` in the address: the "part of the page" example, in
  light and in dark. Each is as tall as its document.
-->
<div class="grid gap-6">
  {#each ["light", "dark"] as scheme (scheme)}
    <iframe
      title="A part of the page in the other scheme, {scheme}, more contrast"
      src="/example/kuiper-theme/scopes/?theme={scheme}&contrast=more"
      data-own-url
      class="block h-200 w-full rounded border border-border"
      {@attach fit}
    ></iframe>
  {/each}
</div>
