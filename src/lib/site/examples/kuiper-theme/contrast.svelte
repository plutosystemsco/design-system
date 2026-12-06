<script lang="ts" module>
  export const meta = {
    title: "Contrast",
    intro:
      "WCAG 2.2 ratios, truncated to two decimals. Text needs 4.5 and non-text 3. Tints composite at 10% in light and 20% in dark.",
  };
</script>

<script lang="ts">
  import type { ThemeData } from "./data.server";

  let { data }: { data: ThemeData } = $props();

  type Row = ThemeData["contrast"]["light"][number];
</script>

{#snippet table(rows: Row[], caption: string)}
  <!-- 031a's visual review, m3: the pair, its result and its ratio first,
       so a narrow box keeps them in view and the swatches scroll. -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    role="region"
    aria-label={caption}
    tabindex="0"
    class="overflow-x-auto scrollbar"
  >
    <table class="w-full border-collapse text-left text-sm">
      <caption class="mb-2 text-left text-sm text-muted-foreground">
        {caption}, {rows.filter((r) => r.result !== "restricted").length} pairs, then
        {rows.filter((r) => r.result === "restricted").length} restricted
      </caption>
      <thead>
        <tr class="border-b border-border">
          <th scope="col" class="py-2 pr-3 font-medium">Number</th>
          <th scope="col" class="py-2 pr-3 font-medium">Pair</th>
          <th scope="col" class="py-2 pr-3 font-medium">Result</th>
          <th scope="col" class="py-2 pr-3 font-medium">Ratio</th>
          <th scope="col" class="py-2 pr-3 font-medium">Minimum</th>
          <th scope="col" class="py-2 pr-3 font-medium">Kind</th>
          <th scope="col" class="py-2 pr-3 font-medium">Foreground</th>
          <th scope="col" class="py-2 font-medium">Background</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as row, ri (row.n)}
          <!-- 031c, p1: the restricted pairs under a row of their own. -->
          {#if row.result === "restricted" && rows[ri - 1]?.result !== "restricted"}
            <tr data-restricted-head class="border-b border-border">
              <td colspan="8" class="pt-4 pb-1 font-medium"
                >Restricted on sunken: no part sets these.</td
              >
            </tr>
          {/if}
          <tr class="border-b border-border">
            <td class="py-1 pr-3 font-mono">{row.n}</td>
            <td class="py-1 pr-3">{row.label}</td>
            <td class="py-1 pr-3"
              >{row.result !== "restricted"
                ? row.result
                : row.ratio >= row.minimum
                  ? "restricted, by rule"
                  : "restricted, below"}</td
            >
            <td class="py-1 pr-3 font-mono">{row.ratio.toFixed(2)}</td>
            <td class="py-1 pr-3 font-mono">{row.minimum}</td>
            <td class="py-1 pr-3">{row.kind}</td>
            {#each [row.fg, row.bg] as colour, i (i)}
              <td class={["py-1", i === 0 && "pr-3"]}>
                <span class="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    class="size-3 shrink-0 rounded-full border border-input"
                    style="background-color: {colour}"
                  ></span>
                  <code>{colour}</code>
                </span>
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/snippet}

<div class="dark:hidden">
  {@render table(data.contrast.light, "Light theme")}
</div>
<div class="hidden dark:block">
  {@render table(data.contrast.dark, "Dark theme")}
</div>
