<script lang="ts" module>
  import { tv, type VariantProps } from "tailwind-variants/lite";

  /**
   * A two-state button. Pressed is inverted, the recipe the tooltip uses, so
   * the state is told at a glance and never by a faint tint. `data-state`, not `aria-pressed`: a toggle
   * group's single mode marks its items `aria-checked`, and bits-ui sets
   * `data-state="on"` in both modes. Under forced colours,
   * pressed is the user's own pair inverted, CanvasText under Canvas, kept
   * out of the forced palette so Chromium draws no backplate behind its
   * label, with a CanvasText focus indicator; disabled is GrayText. Outside
   * the mode, disabled is drawn in the disabled roles at full opacity, a
   * pressed one on a disabled-foreground fill.
   */
  export const toggleVariants = tv({
    base: "group/toggle inline-flex items-center justify-center gap-2 rounded font-medium whitespace-nowrap transition-[color,background-color,border-color] hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:text-disabled-foreground data-[state=on]:bg-foreground data-[state=on]:text-background disabled:data-[state=on]:bg-disabled-foreground disabled:data-[state=on]:text-background [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 forced-colors:data-[state=on]:bg-[CanvasText] forced-colors:data-[state=on]:text-[Canvas] forced-colors:data-[state=on]:border-[CanvasText] forced-colors:data-[state=on]:forced-color-adjust-none forced-colors:data-[state=on]:[--ring:CanvasText] forced-colors:disabled:border-[GrayText] forced-colors:disabled:text-[GrayText] forced-colors:disabled:data-[state=on]:bg-[GrayText] forced-colors:disabled:data-[state=on]:text-[Canvas] forced-colors:disabled:data-[state=on]:border-[GrayText]",
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-transparent disabled:border-disabled-edge",
      },
      size: {
        default: "h-12 min-w-12 px-4 text-base",
        sm: "h-8 min-w-8 px-3 text-sm",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  });

  export type ToggleVariant = VariantProps<typeof toggleVariants>["variant"];
  export type ToggleSize = VariantProps<typeof toggleVariants>["size"];
  export type ToggleVariants = VariantProps<typeof toggleVariants>;
</script>

<script lang="ts">
  import { Toggle as TogglePrimitive } from "bits-ui";
  import { cn } from "#lib/utils";

  let {
    ref = $bindable(null),
    pressed = $bindable(false),
    class: className,
    size = "default",
    variant = "default",
    ...restProps
  }: TogglePrimitive.RootProps & {
    /**
     * The default has no border. The other look draws one, for a toggle that
     * stands alone on a busy surface.
     */
    variant?: ToggleVariant;
    /**
     * `default` meets the touch target. `sm` is the compact height, for
     * toolbars.
     */
    size?: ToggleSize;
    /**
     * Whether the toggle is on. A pressed toggle is inverted, so its state
     * reads at a glance.
     */
    pressed?: TogglePrimitive.RootProps["pressed"];
  } = $props();
</script>

<!-- A native button with aria-pressed; an icon-only toggle needs an aria-label. -->
<TogglePrimitive.Root
  bind:ref
  bind:pressed
  data-slot="toggle"
  class={cn(toggleVariants({ variant, size }), className)}
  {...restProps}
/>
