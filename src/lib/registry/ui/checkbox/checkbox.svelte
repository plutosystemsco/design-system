<script lang="ts">
  import { Checkbox as CheckboxPrimitive } from "bits-ui";
  import CheckIcon from "phosphor-svelte/lib/Check";
  import MinusIcon from "phosphor-svelte/lib/Minus";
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
    checked = $bindable(false),
    indeterminate = $bindable(false),
    class: className,
    id,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    ...restProps
  }: WithoutChildrenOrChild<CheckboxPrimitive.RootProps> & {
    /** Whether the box is checked. Bind it to read or set it. */
    checked?: CheckboxPrimitive.RootProps["checked"];
    /**
     * Shows a dash in place of the check, for a box that stands for a mixed
     * set. Checking it clears this.
     */
    indeterminate?: CheckboxPrimitive.RootProps["indeterminate"];
    /**
     * The control's id. Inside a `Field` it defaults to the field's, so the
     * field's label points here.
     */
    id?: CheckboxPrimitive.RootProps["id"];
    /**
     * The ids of the text that describes the control. Inside a `Field` it
     * defaults to the field's description and error.
     */
    "aria-describedby"?: CheckboxPrimitive.RootProps["aria-describedby"];
    /**
     * Marks the control invalid and draws its border in the destructive colour.
     * Inside a `Field` it follows the field's `error` or `invalid`.
     */
    "aria-invalid"?: CheckboxPrimitive.RootProps["aria-invalid"];
  } = $props();

  // A field from before 0.13.0 sets only its old key, read until 0.14.0.
  const field =
    getContext<FieldContext | undefined>("kuiper:field") ??
    getContext<FieldContext | undefined>("pluto:field");
</script>

<!-- 24 px, so the 8 px case radius draws a rounded square, not a circle. -->
<CheckboxPrimitive.Root
  bind:ref
  data-slot="checkbox"
  class={cn(
    // Under forced colours, checked and mixed fill Highlight under a
    // HighlightText mark, set on the mark alone, so Firefox, which draws a
    // forced focus indicator in the element's text colour, keeps the focus
    // indicator CanvasText; invalid widens the edge; disabled is GrayText
    // on a Canvas ground, and checked or mixed a GrayText fill under a
    // Canvas mark. Outside the mode, disabled is drawn in the disabled roles
    // at full opacity.
    "peer group/checkbox relative flex size-6 shrink-0 items-center justify-center rounded border border-input bg-card text-primary-foreground transition-[background-color,border-color] aria-invalid:border-destructive disabled:cursor-not-allowed data-checked:border-primary data-checked:bg-primary data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary disabled:border-disabled-edge disabled:data-checked:border-disabled-edge disabled:data-checked:bg-disabled disabled:data-checked:text-disabled-foreground disabled:data-[state=indeterminate]:border-disabled-edge disabled:data-[state=indeterminate]:bg-disabled disabled:data-[state=indeterminate]:text-disabled-foreground group-has-disabled/field:border-disabled-edge group-has-disabled/field:data-checked:border-disabled-edge group-has-disabled/field:data-checked:bg-disabled group-has-disabled/field:data-checked:text-disabled-foreground group-has-disabled/field:data-[state=indeterminate]:border-disabled-edge group-has-disabled/field:data-[state=indeterminate]:bg-disabled group-has-disabled/field:data-[state=indeterminate]:text-disabled-foreground forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight] forced-colors:data-[state=indeterminate]:border-[Highlight] forced-colors:data-[state=indeterminate]:bg-[Highlight] forced-colors:aria-invalid:border-[CanvasText] forced-colors:aria-invalid:border-(length:--focus-width) forced-colors:disabled:border-[GrayText] forced-colors:disabled:bg-[Canvas] forced-colors:disabled:text-[GrayText] forced-colors:disabled:data-checked:border-[GrayText] forced-colors:disabled:data-checked:bg-[GrayText] forced-colors:disabled:data-checked:text-[Canvas] forced-colors:disabled:data-[state=indeterminate]:border-[GrayText] forced-colors:disabled:data-[state=indeterminate]:bg-[GrayText] forced-colors:disabled:data-[state=indeterminate]:text-[Canvas] forced-colors:group-has-disabled/field:data-checked:border-[GrayText] forced-colors:group-has-disabled/field:data-checked:bg-[GrayText] forced-colors:group-has-disabled/field:data-checked:text-[Canvas] forced-colors:group-has-disabled/field:data-[state=indeterminate]:border-[GrayText] forced-colors:group-has-disabled/field:data-[state=indeterminate]:bg-[GrayText] forced-colors:group-has-disabled/field:data-[state=indeterminate]:text-[Canvas] forced-colors:group-has-disabled/field:border-[GrayText]",
    className,
  )}
  id={id ?? field?.id}
  aria-describedby={describedBy ?? field?.describedBy}
  aria-invalid={invalid ?? (field?.invalid ? true : undefined)}
  bind:checked
  bind:indeterminate
  {...restProps}
>
  {#snippet children({ checked, indeterminate })}
    <span
      data-slot="checkbox-indicator"
      class="grid place-content-center text-current forced-colors:text-[HighlightText] forced-colors:group-disabled/checkbox:text-[Canvas]"
    >
      {#if checked}
        <CheckIcon aria-hidden="true" weight="bold" class="size-4" />
      {:else if indeterminate}
        <MinusIcon aria-hidden="true" weight="bold" class="size-4" />
      {/if}
    </span>
  {/snippet}
</CheckboxPrimitive.Root>
