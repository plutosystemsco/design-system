<script lang="ts">
  import { RadioGroup as RadioGroupPrimitive } from "bits-ui";
  import { cn, type WithoutChildrenOrChild } from "#lib/utils";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: WithoutChildrenOrChild<RadioGroupPrimitive.ItemProps> = $props();
</script>

<!--
  Round: the radio's mark is a dot, so it is dot-derived, and the circle tells
  one of many from a checkbox's square.
-->
<RadioGroupPrimitive.Item
  bind:ref
  data-slot="radio-group-item"
  class={cn(
    // Under forced colours the dot is Highlight, invalid widens the
    // edge, and disabled is GrayText, dot included. Outside the mode,
    // disabled draws the disabled edge and dot at full opacity.
    "group/radio-group-item peer relative flex size-6 shrink-0 items-center justify-center rounded-full border border-input bg-card transition-[border-color] group-aria-[invalid=true]/radio-group:border-destructive disabled:cursor-not-allowed disabled:border-disabled-edge data-checked:border-primary forced-colors:data-checked:border-[Highlight] forced-colors:group-aria-[invalid=true]/radio-group:border-[CanvasText] forced-colors:group-aria-[invalid=true]/radio-group:border-(length:--focus-width) forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText]",
    className,
  )}
  {...restProps}
>
  {#snippet children({ checked })}
    {#if checked}
      <span
        data-slot="radio-group-indicator"
        aria-hidden="true"
        class="size-3 rounded-full bg-primary group-disabled/radio-group-item:bg-disabled-foreground forced-colors:bg-[Highlight] forced-colors:group-disabled/radio-group-item:bg-[GrayText]"
      ></span>
    {/if}
  {/snippet}
</RadioGroupPrimitive.Item>
