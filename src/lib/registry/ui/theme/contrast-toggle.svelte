<script lang="ts">
  import { onMount } from "svelte";
  import CircleHalf from "phosphor-svelte/lib/CircleHalf";
  import { Button, type ButtonProps } from "#lib/registry/ui/button";
  import { contrast } from "./contrast.svelte.js";

  let {
    size = "icon",
    ...restProps
  }: Omit<ButtonProps, "size" | "children" | "href"> & {
    /** 48 px (`icon`, the default) or 32 px (`icon-sm`). */
    size?: "icon" | "icon-sm";
  } = $props();

  // Until hydration the server markup cannot know the contrast the head
  // script chose, so the button states no pressed value rather than a wrong
  // one. `data-ready` marks the moment for tests.
  let ready = $state(false);
  onMount(() => {
    ready = true;
  });
  const more = $derived(ready && contrast.resolved === "more");
</script>

<!--
  One control, one state: a pressed button named "More contrast", pressed
  when high contrast is in force. A tri-state choice (standard, more,
  system) is an app's to compose from dropdown-menu and contrast.set.
-->
<Button
  variant="ghost"
  {size}
  data-slot="contrast-toggle"
  aria-label="More contrast"
  aria-pressed={ready ? more : undefined}
  data-ready={ready ? "" : undefined}
  onclick={() => contrast.toggle()}
  {...restProps}
>
  <CircleHalf aria-hidden="true" weight={more ? "fill" : "regular"} />
</Button>
