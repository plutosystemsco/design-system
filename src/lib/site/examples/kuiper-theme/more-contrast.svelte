<script lang="ts" module>
  export const meta = {
    title: "More contrast",
    intro:
      'Under prefers-contrast: more, or data-contrast="more" on html, every colour takes its high-contrast pair: text at 7:1 on every ground it sits on, and lines, edges and focus at 4.5:1. Contrast is set on html only, so it is shown here in frames of their own: the parts above, each scheme at more contrast, whatever this page reads.',
  };
</script>

<!-- site:hide -->
<script lang="ts">
  import { fitFrames } from "#lib/site/fit-frames";
</script>

<!-- site:show -->

<!--
  Two frames, each a page of its own at more contrast, through the example
  frame's `contrast` in the address: the "part of the page" example, in
  light and in dark.
-->
<div class="grid gap-6">
  {#each ["light", "dark"] as scheme (scheme)}
    <iframe
      title="A part of the page in the other scheme, {scheme}, more contrast"
      src="/example/kuiper-theme/scopes/?theme={scheme}&contrast=more"
      data-own-url
      class="block h-200 w-full rounded border border-border"
    ></iframe>
  {/each}
  <!-- site:hide -->
  <span hidden {@attach fitFrames}></span>
  <!-- site:show -->
</div>
