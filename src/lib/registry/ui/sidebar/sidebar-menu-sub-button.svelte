<script lang="ts">
  import { cn, type WithElementRef } from "#lib/utils";
  import type { Snippet } from "svelte";
  import type { HTMLAnchorAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    children,
    child,
    class: className,
    size = "md",
    isActive = false,
    ...restProps
  }: WithElementRef<HTMLAnchorAttributes> & {
    /**
     * Renders your own element in place of the `<a>`, such as a framework link.
     * Spread the `props` it is given on that element.
     */
    child?: Snippet<[{ props: Record<string, unknown> }]>;
    /** `sm` sets the text one step smaller, for a long nested list. */
    size?: "sm" | "md";
    /** The current page: sets aria-current="page" and the inset. */
    isActive?: boolean;
    /**
     * Classes for the `<a>`, or for the element `child` renders, added after
     * Kuiper's by `cn`.
     */
    class?: HTMLAnchorAttributes["class"];
  } = $props();

  // A 32 px sub-row; gone as icons.
  const mergedProps = $derived({
    class: cn(
      "flex h-8 min-w-0 items-center gap-2 overflow-hidden rounded px-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent active:text-sidebar-accent-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground data-[size=sm]:text-xs group-data-[collapsible=icon]:hidden disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:size-4 [&>svg]:shrink-0 forced-colors:aria-[current=page]:font-bold forced-colors:aria-[current=page]:text-[CanvasText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100 forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
      className,
    ),
    "data-slot": "sidebar-menu-sub-button",
    "data-sidebar": "menu-sub-button",
    "data-size": size,
    "data-active": isActive ? "" : undefined,
    "aria-current": isActive ? ("page" as const) : undefined,
    ...restProps,
  });
</script>

{#if child}
  {@render child({ props: mergedProps })}
{:else}
  <a bind:this={ref} {...mergedProps}>
    {@render children?.()}
  </a>
{/if}
