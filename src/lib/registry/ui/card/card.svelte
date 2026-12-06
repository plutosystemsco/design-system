<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    size = "default",
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    /** `sm` tightens the card's padding and gaps, for many small cards side by side. */
    size?: "default" | "sm";
  } = $props();
</script>

<div
  bind:this={ref}
  data-slot="card"
  data-size={size}
  class={cn(
    "group/card flex flex-col gap-6 overflow-hidden rounded border border-border bg-card py-6 text-sm text-card-foreground surface-plain has-[>img:first-child]:pt-0 data-[size=sm]:gap-4 data-[size=sm]:py-4 *:[img:first-child]:rounded-t *:[img:last-child]:rounded-b",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
