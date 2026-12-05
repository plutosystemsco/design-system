<script lang="ts" generics="T = never">
  import { Tooltip as TooltipPrimitive } from "bits-ui";
  import { getContext } from "svelte";

  let {
    ref = $bindable(null),
    onfocus,
    onkeydown,
    onpointerdown,
    onpointerleave,
    ...restProps
  }: TooltipPrimitive.TriggerProps<T> & {
    /**
     * Called when the trigger gains focus, after Kuiper clears the record that
     * the person dismissed the tooltip.
     */
    onfocus?: TooltipPrimitive.TriggerProps<T>["onfocus"];
    /**
     * Called on each key press on the trigger, after Kuiper notes an Escape,
     * which keeps the tooltip shut while focus stays.
     */
    onkeydown?: TooltipPrimitive.TriggerProps<T>["onkeydown"];
    /**
     * Called when the trigger is pressed, after Kuiper notes that the person
     * dismissed the tooltip.
     */
    onpointerdown?: TooltipPrimitive.TriggerProps<T>["onpointerdown"];
    /**
     * Called when the pointer leaves the trigger, after Kuiper notes that the
     * person dismissed the tooltip.
     */
    onpointerleave?: TooltipPrimitive.TriggerProps<T>["onpointerleave"];
  } = $props();

  const keyboard = getContext<
    | { trigger: HTMLElement | null; dismissed: boolean; description?: string }
    | undefined
  >("kuiper:tooltip");

  $effect(() => {
    if (keyboard) keyboard.trigger = ref;
  });

  type Handler<E extends Event> =
    | ((event: E & { currentTarget: EventTarget & HTMLButtonElement }) => void)
    | null
    | undefined;

  function call<E extends Event>(handler: unknown, event: E) {
    (handler as Handler<E>)?.(
      event as E & { currentTarget: EventTarget & HTMLButtonElement },
    );
  }

  // The tip's hidden copy, unless the app describes the trigger itself.
  const described = $derived(
    restProps["aria-describedby"] ? undefined : keyboard?.description,
  );
</script>

<!-- bits-ui's props for the trigger, with the description set last, so it
     names the hidden copy whether the tooltip is shut or open. -->
{#snippet own({ props }: { props: Record<string, unknown> })}
  {@const merged = described
    ? { ...props, "aria-describedby": described }
    : props}
  {#if restProps.child}
    {@render restProps.child({ props: merged })}
  {:else}
    <button {...merged}>{@render restProps.children?.()}</button>
  {/if}
{/snippet}

<!--
  Escape and the pointer dismiss the tooltip for as long as focus stays.
  The trigger is described from its first render by the tip's hidden copy,
  and by that one node whether the tooltip is shut or open, so the
  description does not change as focus arrives and the tip is said once. A
  description written as focus arrives is not spoken by NVDA with Firefox;
  one already there is, by every reader. Your own aria-describedby replaces
  the copy.
-->
<TooltipPrimitive.Trigger
  bind:ref
  data-slot="tooltip-trigger"
  onfocus={(event) => {
    if (keyboard) keyboard.dismissed = false;
    call(onfocus, event);
  }}
  onkeydown={(event) => {
    if (keyboard && event.key === "Escape") keyboard.dismissed = true;
    call(onkeydown, event);
  }}
  onpointerdown={(event) => {
    if (keyboard) keyboard.dismissed = true;
    call(onpointerdown, event);
  }}
  onpointerleave={(event) => {
    if (keyboard) keyboard.dismissed = true;
    call(onpointerleave, event);
  }}
  {...restProps}
  child={own}
/>
