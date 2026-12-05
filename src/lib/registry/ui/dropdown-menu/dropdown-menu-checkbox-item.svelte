<script lang="ts">
  import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
  import Check from "phosphor-svelte/lib/Check";
  import Minus from "phosphor-svelte/lib/Minus";
  import { cn, type WithoutChildrenOrChild } from "#lib/utils";
  import type { Snippet } from "svelte";

  let {
    ref = $bindable(null),
    checked = $bindable(false),
    indeterminate = $bindable(false),
    class: className,
    children: childrenProp,
    closeOnSelect = false,
    ...restProps
  }: WithoutChildrenOrChild<DropdownMenuPrimitive.CheckboxItemProps> & {
    /** The item's text, after the check. */
    children?: Snippet;
    /** Whether the item is checked. A check shows at the start of the row. */
    checked?: DropdownMenuPrimitive.CheckboxItemProps["checked"];
    /**
     * Shows a dash in place of the check, for an item that stands for a mixed
     * set.
     */
    indeterminate?: DropdownMenuPrimitive.CheckboxItemProps["indeterminate"];
    /**
     * Kuiper keeps the menu open when the item is toggled, so several can be
     * set in one visit. Set it to close the menu.
     */
    closeOnSelect?: DropdownMenuPrimitive.CheckboxItemProps["closeOnSelect"];
  } = $props();
</script>

<!-- A 32 px row with its check at the start; aria-checked is bits-ui's. -->
<DropdownMenuPrimitive.CheckboxItem
  bind:ref
  {closeOnSelect}
  bind:checked
  bind:indeterminate
  data-slot="dropdown-menu-checkbox-item"
  class={cn(
    "relative flex h-8 cursor-default items-center gap-2 rounded pe-2 ps-8 text-sm select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 forced-colors:data-highlighted:text-[CanvasText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:opacity-100",
    className,
  )}
  {...restProps}
>
  {#snippet children({ checked, indeterminate })}
    <span
      class="pointer-events-none absolute start-2 flex items-center justify-center"
      data-slot="dropdown-menu-checkbox-item-indicator"
    >
      {#if indeterminate}
        <Minus aria-hidden="true" class="size-4" />
      {:else if checked}
        <Check aria-hidden="true" class="size-4" />
      {/if}
    </span>
    {@render childrenProp?.()}
  {/snippet}
</DropdownMenuPrimitive.CheckboxItem>
