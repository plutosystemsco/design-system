<script lang="ts">
  let {
    value,
    theme,
    size = "chip",
    on,
    surface,
    ratio,
    labelled = false,
  }: {
    /** The colour, from the token file. */
    value: string;
    /** Which theme the value is, said on a phone where the header is hidden. */
    theme?: "light" | "dark";
    /** A 16 px chip beside the value, or a 56 px swatch above it. */
    size?: "chip" | "specimen";
    /** A text role's surface value: the swatch shows "Aa" in `value` on it. */
    on?: string;
    /** The surface's role name, said beside the ratio. */
    surface?: string;
    /** The pair's measured ratio, from `contrastTable`. */
    ratio?: number;
    /**
     * Say the theme at every width, where light and dark share a cell; by
     * default it is said only on a phone, where the header is hidden (031c, S5).
     */
    labelled?: boolean;
  } = $props();

  /**
   * 031b decision 13: a translucent colour (the scrim, a shadow) is a
   * layer's paint, so its swatch is drawn as a layer: over a ground of its
   * own, the page's on one half and the ink on the other, so it shows what
   * it does to what lies below.
   */
  const translucent = (hex: string) => {
    const alpha = /^#[0-9a-f]{6}([0-9a-f]{2})$/i.exec(hex)?.[1];
    return !!alpha && !/^(?:00|ff)$/i.test(alpha);
  };
</script>

<!--
  A colour from the token file. Every swatch is data, like an image: it
  keeps its colour and its hairline edge in forced colours (018 decision 15).
  A translucent one lies over its own two grounds (031b decision 13).
-->
{#snippet ground(cls: string)}
  <span aria-hidden="true" class="absolute inset-0 grid grid-cols-2 {cls}">
    <span class="bg-background"></span><span class="bg-foreground"></span>
  </span>
{/snippet}
{#snippet label()}
  {#if theme}<span
      data-md="skip"
      class={["text-muted-foreground", !labelled && "md:hidden"]}
      >{theme === "light" ? "Light" : "Dark"}
    </span>{/if}
{/snippet}

{#if size === "chip"}
  <span class="inline-flex items-center gap-2 whitespace-nowrap">
    {#if translucent(value)}
      <span
        aria-hidden="true"
        class="relative inline-block size-4 shrink-0 overflow-hidden rounded-full forced-color-adjust-none"
      >
        {@render ground("")}
        <span
          data-slot="swatch"
          data-value={value}
          data-layer="scrim"
          class="absolute inset-0 rounded-full border border-border"
          style:background-color={value}
        ></span>
      </span>
    {:else}
      <span
        data-slot="swatch"
        data-value={value}
        aria-hidden="true"
        class="inline-block size-4 shrink-0 rounded-full border border-border forced-color-adjust-none"
        style:background-color={value}
      ></span>
    {/if}
    {@render label()}<code>{value}</code>
  </span>
{:else}
  <span class="inline-grid justify-items-start gap-2">
    {@render label()}
    <span class="flex items-center gap-3">
      {#if !on && translucent(value)}
        <span
          data-md="skip"
          aria-hidden="true"
          class="relative size-14 shrink-0 overflow-hidden rounded forced-color-adjust-none"
        >
          {@render ground("")}
          <span
            data-slot="swatch"
            data-value={value}
            data-layer="scrim"
            class="absolute inset-0 rounded border border-border"
            style:background-color={value}
          ></span>
        </span>
      {:else}
        <span
          data-slot="swatch"
          data-value={on ?? value}
          data-md="skip"
          aria-hidden="true"
          class="grid size-14 shrink-0 place-items-center rounded border border-border text-2xl font-semibold forced-color-adjust-none"
          style:background-color={on ?? value}
          style:color={on ? value : undefined}
          >{#if on}Aa{/if}</span
        >
      {/if}
      {#if ratio !== undefined}
        <span data-ratio class="text-sm whitespace-nowrap tabular-nums"
          >{ratio.toFixed(2)}:1{#if surface}
            on <code>{surface}</code>{/if}</span
        >
      {/if}
    </span>
    <code>{value}</code>
  </span>
{/if}
