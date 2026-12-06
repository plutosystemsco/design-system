<script lang="ts" module>
  export const meta = {
    title: "Colours",
    intro:
      "The semantic tokens in the current theme, each with its value. Components use only these.",
  };
</script>

<script lang="ts">
  import type { ThemeData } from "./data.server";

  let { data }: { data: ThemeData } = $props();

  /** A translucent role's swatch is drawn as a layer, over grounds of its own. */
  const translucent = (...hexes: string[]) =>
    hexes.some((hex) => {
      const alpha = /^#[0-9a-f]{6}([0-9a-f]{2})$/i.exec(hex)?.[1];
      return !!alpha && !/^(?:00|ff)$/i.test(alpha);
    });
</script>

<p class="text-sm text-muted-foreground">
  {data.swatches.length} tokens, in light and in dark.
</p>
<ul class="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
  {#each data.swatches as swatch (swatch.name)}
    <li class="flex items-center gap-3">
      {#if translucent(swatch.light, swatch.dark)}
        <span
          aria-hidden="true"
          class="relative size-8 shrink-0 overflow-hidden rounded border border-input"
        >
          <span class="absolute inset-0 grid grid-cols-2">
            <span class="bg-background"></span><span class="bg-foreground"
            ></span>
          </span>
          <span
            data-layer="scrim"
            class="absolute inset-0"
            style="background-color: var(--{swatch.name})"
          ></span>
        </span>
      {:else}
        <span
          aria-hidden="true"
          class="size-8 shrink-0 rounded border border-input"
          style="background-color: var(--{swatch.name})"
        ></span>
      {/if}
      <span class="flex flex-col">
        <code class="text-sm">{swatch.name}</code>
        <span class="font-mono text-xs text-muted-foreground">
          <span class="dark:hidden">{swatch.light}</span>
          <span class="hidden dark:inline">{swatch.dark}</span>
        </span>
      </span>
    </li>
  {/each}
</ul>
