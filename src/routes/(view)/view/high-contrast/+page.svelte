<script lang="ts">
  import Sampler, { scope } from "../scoped-schemes/sampler.svelte";

  // 031 T6: a test surface, not a block's view, out of the sitemap. 029's
  // sampler at the page's level, in two nests three deep (one starting
  // dark, one light, so on either page each level's scheme is known), in a
  // `.dark` alias with a light scope inside it, and under an element that
  // asks for more contrast itself, which changes nothing: high contrast is
  // set on <html> alone. Each sampler holds a field, the ink surface and a
  // glass panel.
  type Level = { name: string; scheme: "light" | "dark" };
  const NESTS: Level[][] = [
    [
      { name: "A1", scheme: "dark" },
      { name: "A2", scheme: "light" },
      { name: "A3", scheme: "dark" },
    ],
    [
      { name: "B1", scheme: "light" },
      { name: "B2", scheme: "dark" },
      { name: "B3", scheme: "light" },
    ],
  ];
</script>

<svelte:head>
  <title>High contrast</title>
</svelte:head>

{#snippet nest(levels: Level[])}
  {@const [level, ...rest] = levels}
  <div
    data-level={level.name}
    data-level-scheme={level.scheme}
    {...scope(level.scheme, "attribute", "grid gap-2 p-4")}
  >
    <Sampler id={level.name} way="attribute" />
    {#if rest.length}{@render nest(rest)}{/if}
  </div>
{/snippet}

<div class="grid gap-8 p-8" data-fixture="high-contrast">
  <h1 class="text-2xl font-semibold">High contrast</h1>

  <section data-level="page" aria-label="The page's level">
    <Sampler id="page" way="attribute" />
  </section>

  {#each NESTS as levels (levels[0].name)}
    <section aria-label="Nest {levels[0].name[0]}">
      {@render nest(levels)}
    </section>
  {/each}

  <section aria-label="The dark alias" class="grid gap-2">
    <div
      data-level="alias"
      data-level-scheme="dark"
      class="dark grid gap-2 p-4"
    >
      <Sampler id="alias" way="alias" />
      <div
        data-level="alias-light"
        data-level-scheme="light"
        data-scheme="light"
        class="grid gap-2 p-4"
      >
        <Sampler id="alias-light" way="alias" />
      </div>
    </div>
  </section>

  <section
    aria-label="A part that asks for more contrast itself"
    data-level="subtree"
    data-contrast="more"
  >
    <Sampler id="subtree" way="attribute" />
  </section>
</div>
