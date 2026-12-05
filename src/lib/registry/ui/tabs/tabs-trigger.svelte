<script lang="ts">
  import { Tabs as TabsPrimitive } from "bits-ui";
  import { cn } from "#lib/utils";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: TabsPrimitive.TriggerProps = $props();
</script>

<!--
  In the pill strip the active tab is a raised pill with an input border, so
  the state is a 3:1 boundary and a text change, not the fill alone. In the
  line variant it is a 2 px underline in the foreground colour.
-->
<TabsPrimitive.Trigger
  bind:ref
  data-slot="tabs-trigger"
  class={cn(
    // Under forced colours the reserved edge is Canvas; the active
    // trigger is the user's pair inverted, out of the forced palette so no
    // backplate hides its label, with a CanvasText focus indicator; hovered, it stays inverted.
    "relative inline-flex flex-1 items-center justify-center gap-2 rounded border border-transparent px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-[color,background-color,border-color] group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground disabled:pointer-events-none disabled:opacity-50 data-active:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 forced-colors:border-[Canvas] forced-colors:data-active:border-[CanvasText] forced-colors:data-active:bg-[CanvasText] forced-colors:data-active:text-[Canvas] forced-colors:hover:data-active:text-[Canvas] forced-colors:data-active:forced-color-adjust-none forced-colors:data-active:[--ring:CanvasText] forced-colors:disabled:opacity-100 forced-colors:disabled:text-[GrayText]",
    "group-data-[variant=default]/tabs-list:h-8 group-data-[variant=default]/tabs-list:data-active:border-input group-data-[variant=default]/tabs-list:data-active:bg-card forced-colors:group-data-[variant=default]/tabs-list:data-active:border-[CanvasText] forced-colors:group-data-[variant=default]/tabs-list:data-active:bg-[CanvasText]",
    "group-data-[variant=line]/tabs-list:h-12 group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:border-x-0 group-data-[variant=line]/tabs-list:border-t-0 group-data-[variant=line]/tabs-list:border-b-(length:--focus-width) group-data-[variant=line]/tabs-list:data-active:border-b-foreground forced-colors:group-data-[variant=line]/tabs-list:data-active:border-b-[CanvasText]",
    className,
  )}
  {...restProps}
/>
