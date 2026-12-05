<script lang="ts">
  import { onMount, type Component } from "svelte";
  import BadgeInWell from "./badge-in-well.svelte";
  import FieldWell from "./field-well.svelte";
  import InputInWell from "./input-in-well.svelte";

  // A test surface, not a block's view: three ways to break the sunken
  // ground's rules that the literal lint cannot see, each in its own file.
  // The browser check must fail on each. `?fixture=` picks one; the address
  // is read once mounted, since the page is prerendered.
  const FIXTURES: Record<string, Component> = {
    "badge-in-well": BadgeInWell,
    "input-in-well": InputInWell,
    "field-well": FieldWell,
  };
  let name = $state("");
  onMount(() => {
    name = new URLSearchParams(location.search).get("fixture") ?? "";
  });
  const Fixture = $derived(FIXTURES[name]);
</script>

<svelte:head>
  <title>Sunken ground fixtures</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="p-8">
  <h1 class="mb-4 text-lg font-medium">Sunken ground fixtures</h1>
  {#if Fixture}
    <Fixture />
  {:else}
    <p class="text-muted-foreground">
      Pick one: {Object.keys(FIXTURES).join(", ")}.
    </p>
  {/if}
</div>
