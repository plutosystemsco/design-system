<script lang="ts" module>
  import { tv, type VariantProps } from "tailwind-variants/lite";

  /**
   * A row: 48 px (default) or 32 px (sm). Hover is the sidebar's accent
   * inset; the current row keeps the inset and adds a primary start edge, so
   * the two states differ by shape. Every row carries the edge transparent,
   * so the text never shifts. As icons, a 32 px square.
   */
  export const sidebarMenuButtonVariants = tv({
    base: "peer/menu-button group/menu-button flex w-full items-center gap-2 overflow-hidden rounded border-s-(length:--focus-width) border-transparent px-3 text-start text-sm transition-[width,height,padding] duration-(--motion-micro) hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:bg-sidebar-accent active:text-sidebar-accent-foreground aria-[current=page]:border-sidebar-primary aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground data-[state=open]:hover:bg-sidebar-accent data-[state=open]:hover:text-sidebar-accent-foreground group-has-data-[sidebar=menu-action]/menu-item:pe-8 group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate forced-colors:aria-[current=page]:border-s-[Highlight] forced-colors:aria-[current=page]:font-bold forced-colors:aria-[current=page]:text-[CanvasText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:opacity-100 forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
    variants: {
      variant: {
        // The reserved edge is Canvas under forced colours,
        // so only the current row's shows.
        default: "forced-colors:border-s-[Canvas]",
        // The start width is written again after the shorthand, which would
        // otherwise drop it in the merge.
        outline:
          "border border-input border-s-(length:--focus-width) bg-background hover:border-foreground aria-[current=page]:border-s-sidebar-primary forced-colors:aria-[current=page]:border-s-[Highlight]",
      },
      size: {
        default: "h-12",
        sm: "h-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  });

  /**
   * Whether a tooltip's text only repeats a row's name: the same words,
   * spacing and case aside. A description that repeats the name adds
   * nothing, and a screen reader would say the name twice.
   */
  function repeatsName(name: string, tip: string): boolean {
    const words = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();
    return words(tip) !== "" && words(name) === words(tip);
  }

  export type SidebarMenuButtonVariant = VariantProps<
    typeof sidebarMenuButtonVariants
  >["variant"];
  export type SidebarMenuButtonSize = VariantProps<
    typeof sidebarMenuButtonVariants
  >["size"];
</script>

<script lang="ts">
  import { mergeProps } from "bits-ui";
  import * as Tooltip from "#lib/registry/ui/tooltip";
  import {
    cn,
    type WithElementRef,
    type WithoutChildrenOrChild,
  } from "#lib/utils";
  import { useSidebar } from "./context.svelte.js";
  import type { ComponentProps, Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";

  let {
    ref = $bindable(null),
    class: className,
    children,
    child,
    variant = "default",
    size = "default",
    isActive = false,
    tooltipContent,
    tooltipContentProps,
    ...restProps
  }: WithElementRef<HTMLAttributes<HTMLButtonElement>, HTMLButtonElement> & {
    /** The current page: sets aria-current="page", the inset and the primary edge. */
    isActive?: boolean;
    /**
     * The default sits flush in the list. The other look draws a border round
     * the row, for a row that stands apart from it.
     */
    variant?: SidebarMenuButtonVariant;
    /**
     * `default` meets the touch target. `sm` is the compact height, for a dense
     * list.
     */
    size?: SidebarMenuButtonSize;
    /** The row's name as icons, shown by a tooltip on the right. */
    tooltipContent?: Snippet | string;
    /**
     * Props for the tooltip's `TooltipContent`, such as `side`, when the
     * sidebar shows only icons.
     */
    tooltipContentProps?: WithoutChildrenOrChild<
      ComponentProps<typeof Tooltip.Content>
    >;
    /**
     * Renders your own element in place of the `<button>`, such as an `<a>` for
     * a row that links. Spread the `props` it is given on that element.
     */
    child?: Snippet<[{ props: Record<string, unknown> }]>;
    /**
     * Classes for the `<button>`, or for the element `child` renders, added
     * after Kuiper's by `cn`.
     */
    class?: HTMLAttributes<HTMLButtonElement>["class"];
  } = $props();

  const sidebar = useSidebar();

  const buttonProps = $derived({
    class: cn(sidebarMenuButtonVariants({ variant, size }), className),
    "data-slot": "sidebar-menu-button",
    "data-sidebar": "menu-button",
    "data-size": size,
    "data-active": isActive ? "" : undefined,
    "aria-current": isActive ? ("page" as const) : undefined,
    ...restProps,
  });

  // The tooltip names an icon: it exists only as icons on desktop. Never in
  // the sheet, where an invisible tooltip would take the first Escape.
  const tooltip = $derived(
    !!tooltipContent && sidebar.state === "collapsed" && !sidebar.isMobile,
  );

  // The tooltip's trigger: the row's own element.
  let trigger = $state<HTMLElement | null>(null);
  // A tooltip that only repeats the row's name describes nothing: the row
  // drops the description the tooltip gives its trigger, shut and open. A
  // tip that says more, or a snippet, keeps it.
  let repeats = $state(false);
  $effect(() => {
    const el = trigger;
    repeats =
      !!el &&
      typeof tooltipContent === "string" &&
      repeatsName(
        el.getAttribute("aria-label") ?? el.textContent ?? "",
        tooltipContent,
      );
  });
  function described(props: Record<string, unknown>) {
    if (!repeats) return props;
    const { "aria-describedby": _, ...rest } = props;
    return rest;
  }
</script>

{#snippet Button({ props }: { props?: Record<string, unknown> })}
  <!-- The row's own slot and data win over the tooltip trigger's; handlers chain. -->
  {@const mergedProps = mergeProps(props ?? {}, buttonProps)}
  {#if child}
    {@render child({ props: mergedProps })}
  {:else}
    <button bind:this={ref} {...mergedProps}>
      {@render children?.()}
    </button>
  {/if}
{/snippet}

{#if !tooltip}
  {@render Button({})}
{:else}
  <Tooltip.Root>
    <Tooltip.Trigger bind:ref={trigger}>
      {#snippet child({ props })}
        {@render Button({ props: described(props) })}
      {/snippet}
    </Tooltip.Trigger>
    <Tooltip.Content side="right" align="center" {...tooltipContentProps}>
      {#if typeof tooltipContent === "string"}
        {tooltipContent}
      {:else if tooltipContent}
        {@render tooltipContent()}
      {/if}
    </Tooltip.Content>
  </Tooltip.Root>
{/if}
