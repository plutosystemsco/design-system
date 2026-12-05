<script lang="ts">
  import { Label as LabelPrimitive } from "bits-ui";
  import { cn } from "#lib/utils";

  let {
    ref = $bindable(null),
    class: className,
    ...restProps
  }: LabelPrimitive.RootProps = $props();
</script>

<LabelPrimitive.Root
  bind:ref
  data-slot="label"
  class={cn(
    "flex items-center gap-2 text-base font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 forced-colors:group-data-[disabled=true]:text-[GrayText] forced-colors:group-data-[disabled=true]:opacity-100 forced-colors:peer-disabled:text-[GrayText] forced-colors:peer-disabled:opacity-100",
    className,
  )}
  {...restProps}
/>
