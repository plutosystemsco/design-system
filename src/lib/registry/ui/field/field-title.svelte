<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();
</script>

<div
  bind:this={ref}
  data-slot="field-title"
  class={cn(
    "flex w-fit items-center gap-2 text-base font-medium group-data-[disabled=true]/field:text-disabled-foreground forced-colors:group-data-[disabled=true]/field:text-[GrayText]",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</div>
