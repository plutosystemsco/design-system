<script lang="ts">
  import { Input } from "#lib/registry/ui/input";
  import { cn } from "#lib/utils";
  import type { ComponentProps } from "svelte";

  let {
    ref = $bindable(null),
    value = $bindable(),
    class: className,
    ...props
  }: ComponentProps<typeof Input> & {
    /** The text in the input. Bind it to read or set it. */
    value?: ComponentProps<typeof Input>["value"];
  } = $props();
</script>

<!-- The group draws the focus indicator, the border and, disabled, the fill;
     the control drops all three. -->
<Input
  bind:ref
  data-slot="input-group-control"
  class={cn(
    "h-auto flex-1 self-stretch rounded-none border-0 bg-transparent disabled:bg-transparent focus-visible:focus-ring-none forced-colors:aria-invalid:border-0",
    className,
  )}
  bind:value
  {...props}
/>
