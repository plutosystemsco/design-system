<script lang="ts">
  import { Switch as SwitchPrimitive } from "bits-ui";
  import { getContext } from "svelte";
  import { cn, type WithoutChildrenOrChild } from "#lib/utils";

  /** The contract a `Field` sets under the key "kuiper:field". */
  type FieldContext = {
    readonly id: string;
    readonly invalid: boolean;
    readonly describedBy: string | undefined;
  };

  let {
    ref = $bindable(null),
    class: className,
    checked = $bindable(false),
    id,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    ...restProps
  }: WithoutChildrenOrChild<SwitchPrimitive.RootProps> & {
    /** Whether the switch is on. Bind it to read or set it. */
    checked?: SwitchPrimitive.RootProps["checked"];
    /**
     * The control's id. Inside a `Field` it defaults to the field's, so the
     * field's label points here.
     */
    id?: SwitchPrimitive.RootProps["id"];
    /**
     * The ids of the text that describes the control. Inside a `Field` it
     * defaults to the field's description and error.
     */
    "aria-describedby"?: SwitchPrimitive.RootProps["aria-describedby"];
    /**
     * Marks the control invalid. Inside a `Field` it follows the field's
     * `error` or `invalid`.
     */
    "aria-invalid"?: SwitchPrimitive.RootProps["aria-invalid"];
  } = $props();

  // A field from before 0.13.0 sets only its old key, read until 0.14.0.
  const field =
    getContext<FieldContext | undefined>("kuiper:field") ??
    getContext<FieldContext | undefined>("pluto:field");
</script>

<!--
  A 32 × 64 track with a 24 × 24 thumb inset 4 px, both at the case radius, no
  track border. On is blue and the thumb moves to the end. Under forced
  colours the track draws a 1 px edge and fills Highlight when on; the
  thumb is ButtonText at rest and HighlightText on, and travels two edges
  less; disabled is GrayText on a Canvas track, and on a GrayText track
  under a Canvas thumb when on. Outside the mode, at full opacity, a
  disabled track is disabled-edge under a card thumb when off; when on, it
  is drawn as a disabled checked checkbox is: a disabled track outlined in
  disabled-edge, its thumb travelling two edges less, as under forced
  colours, in disabled-foreground.
-->
<SwitchPrimitive.Root
  bind:ref
  bind:checked
  data-slot="switch"
  class={cn(
    "peer group/switch relative inline-flex h-8 w-16 shrink-0 items-center rounded p-1 transition-[background-color] data-checked:bg-primary data-unchecked:bg-input data-disabled:cursor-not-allowed data-disabled:data-checked:bg-disabled data-disabled:data-checked:border data-disabled:data-checked:border-disabled-edge data-disabled:data-unchecked:bg-disabled-edge forced-colors:border forced-colors:data-checked:bg-[Highlight] forced-colors:data-unchecked:bg-[Canvas] forced-colors:data-disabled:bg-[Canvas] forced-colors:data-disabled:border-[GrayText] forced-colors:data-disabled:text-[GrayText] forced-colors:data-disabled:data-checked:bg-[GrayText] forced-colors:data-disabled:data-checked:border forced-colors:data-disabled:data-checked:border-[GrayText] forced-colors:data-disabled:data-unchecked:bg-[Canvas]",
    className,
  )}
  id={id ?? field?.id}
  aria-describedby={describedBy ?? field?.describedBy}
  aria-invalid={invalid ?? (field?.invalid ? true : undefined)}
  {...restProps}
>
  <SwitchPrimitive.Thumb
    data-slot="switch-thumb"
    class="pointer-events-none block size-6 rounded transition-transform data-checked:translate-x-8 data-checked:bg-primary-foreground data-unchecked:translate-x-0 data-unchecked:bg-card data-disabled:data-checked:translate-x-[calc(8*var(--spacing)-2*var(--line-width))] data-disabled:data-checked:bg-disabled-foreground forced-colors:data-disabled:data-checked:translate-x-[calc(8*var(--spacing)-2*var(--line-width))] forced-colors:data-checked:translate-x-[calc(8*var(--spacing)-2*var(--line-width))] forced-colors:data-checked:bg-[HighlightText] forced-colors:data-unchecked:translate-x-0 forced-colors:data-unchecked:bg-[ButtonText] forced-colors:data-disabled:bg-[GrayText] forced-colors:data-disabled:data-checked:bg-[Canvas]"
  />
</SwitchPrimitive.Root>
