<script lang="ts" generics="T = never">
  import { Tooltip as TooltipPrimitive } from "bits-ui";
  import { setContext } from "svelte";

  let {
    open = $bindable(false),
    onOpenChange,
    ...restProps
  }: TooltipPrimitive.RootProps<T> & {
    /**
     * Whether the tooltip shows. Kuiper opens it again if a scroll closes it
     * while its trigger keeps keyboard focus.
     */
    open?: TooltipPrimitive.RootProps<T>["open"];
    /**
     * Called when the tooltip opens or closes, before Kuiper's own handler
     * reopens it for a focused trigger.
     */
    onOpenChange?: TooltipPrimitive.RootProps<T>["onOpenChange"];
  } = $props();

  const uid = $props.id();

  /**
   * Shared with `TooltipTrigger`: its element, and whether the person
   * dismissed the tooltip (Escape, or the pointer) since focus arrived. And
   * with `TooltipContent`: the id of the tip's hidden copy, which describes
   * the trigger whether the tooltip is shut or open.
   */
  const keyboard: {
    trigger: HTMLElement | null;
    dismissed: boolean;
    description: string;
  } = {
    trigger: null,
    dismissed: false,
    description: `${uid}-description`,
  };
  setContext("kuiper:tooltip", keyboard);
  // Its key before 0.13.0 too, for an app's own code that reads it, until 0.14.0.
  setContext("pluto:tooltip", keyboard);

  /**
   * bits-ui closes an open tooltip on any scroll around its trigger, and Tab
   * to a trigger below the fold scrolls the page, so the tooltip would vanish
   * while focus stays. If it closes while the trigger still has keyboard focus
   * and no one dismissed it, open it again on the next frame (SC 1.4.13).
   */
  function handleOpenChange(next: boolean) {
    onOpenChange?.(next);
    if (next) return;
    requestAnimationFrame(() => {
      const trigger = keyboard.trigger;
      if (
        !open &&
        !keyboard.dismissed &&
        trigger &&
        trigger === document.activeElement &&
        trigger.matches(":focus-visible")
      )
        open = true;
    });
  }
</script>

<TooltipPrimitive.Root
  bind:open
  onOpenChange={handleOpenChange}
  {...restProps}
/>
