<script lang="ts">
  import { Tooltip as TooltipPrimitive } from "bits-ui";
  import { cn } from "#lib/utils";
  import type { WithoutChildrenOrChild } from "#lib/utils";
  import TooltipPortal from "./tooltip-portal.svelte";
  import { getContext, type ComponentProps } from "svelte";

  let {
    ref = $bindable(null),
    class: className,
    // bits-ui takes a number, not a CSS value: the 4 px ladder step.
    sideOffset = 4,
    side = "top",
    children,
    portalProps,
    ...restProps
  }: TooltipPrimitive.ContentProps & {
    /**
     * Props for the `TooltipPortal` that holds the tooltip, such as `to`, the
     * element it renders into.
     */
    portalProps?: WithoutChildrenOrChild<ComponentProps<typeof TooltipPortal>>;
    /**
     * The gap between the trigger and the tooltip. Kuiper's default is the
     * small spacing step.
     */
    sideOffset?: TooltipPrimitive.ContentProps["sideOffset"];
    /**
     * Kuiper sets `top` itself, so the side holds if bits-ui's default changes.
     * It flips when there is no room.
     */
    side?: TooltipPrimitive.ContentProps["side"];
  } = $props();

  const shared = getContext<{ description?: string } | undefined>(
    "kuiper:tooltip",
  );
</script>

<!--
  An inverted chip, so it stands out without elevation. It fades in and out
  over the micro budget. It is never an icon button's only name. bits-ui
  gives the content no role, so it is set here. A hidden copy of the tip
  stays in the page, so the trigger is described before focus arrives.
-->
{#if shared?.description}
  <span id={shared.description} data-slot="tooltip-description" hidden
    >{@render children?.()}</span
  >
{/if}
<TooltipPortal {...portalProps}>
  <TooltipPrimitive.Content
    bind:ref
    data-slot="tooltip-content"
    data-layer="surface"
    role="tooltip"
    {sideOffset}
    {side}
    class={cn(
      "z-50 inline-flex w-fit max-w-xs origin-(--bits-tooltip-content-transform-origin) items-center gap-2 rounded bg-foreground px-3 py-2 text-xs text-background data-open:animate-enter data-[state=delayed-open]:animate-enter data-[state=instant-open]:animate-enter data-closed:animate-exit forced-colors:border-(length:--focus-width)",
      className,
    )}
    {...restProps}
  >
    {@render children?.()}
  </TooltipPrimitive.Content>
</TooltipPortal>
