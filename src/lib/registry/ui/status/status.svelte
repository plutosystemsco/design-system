<script lang="ts" module>
  /**
   * What the region writes for `text`, given the last non-empty text it
   * wrote. A repeat of a plain text ends in a no-break space (U+00A0); a
   * repeat of that drops it. So each write differs from the one before, and
   * a screen reader that compares the region's text with what it last read
   * there says the repeat. Anything else is written as given.
   */
  function said(text: string, last: string): string {
    return text && text === last ? `${text}\u00a0` : text;
  }
</script>

<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    text = "",
    visible = false,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    /** What the region says. Empty by default. Set it to announce; set "" to clear. */
    text?: string;
    /** Shown on screen as well as announced. Default false: visually hidden. */
    visible?: boolean;
  } = $props();

  // The last non-empty text written. Not state: only a new `text` writes
  // again.
  const written = { last: "" };
  const shown = $derived.by(() => {
    const out = said(text, written.last);
    if (out) written.last = out;
    return out;
  });
</script>

<!--
  A polite live region, rendered empty from the first render, so it is in the
  page before its text changes. A region announces only if it was there before
  its text changed: mount it first, then set the text. To say the same text
  again, set "" between: the repeat is written with a no-break space (U+00A0)
  at its end, and the next repeat without, so a screen reader that compares
  it with what it last read there still says it.
-->
<div
  bind:this={ref}
  data-slot="status"
  role="status"
  aria-live="polite"
  aria-atomic="true"
  class={cn(!visible && "sr-only", className)}
  {...restProps}
>
  {shown}
</div>
