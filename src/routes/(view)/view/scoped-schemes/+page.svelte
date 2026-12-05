<script lang="ts">
  import { onMount } from "svelte";
  import { BitsConfig } from "bits-ui";
  import * as DropdownMenu from "#lib/registry/ui/dropdown-menu";
  import { FourDot } from "#lib/registry/ui/four-dot";
  import * as Popover from "#lib/registry/ui/popover";
  import { readToken } from "#lib/registry/lib/read-token";
  import Sampler, { scope, type Way } from "./sampler.svelte";

  // 029 T10 to T14: a test surface, not a block's view. The sampler at the
  // page's level, then two nests three deep, one starting dark and one
  // starting light, so on either page each level's scheme is known. With
  // `?alias=1` a dark level is written `class="dark"`, the alias (T11).
  // The address is read once mounted: the page is prerendered.
  let way = $state<Way>("attribute");
  onMount(() => {
    if (new URLSearchParams(location.search).get("alias") === "1")
      way = "alias";
    // 029 T19: the item's own readToken, for the test to call where it
    // likes. A test surface only.
    (window as unknown as { readToken: typeof readToken }).readToken =
      readToken;
  });
  const ink = $derived(way === "alias" ? "dark surface-ink" : "surface-ink");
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
  <title>Scoped schemes</title>
</svelte:head>

{#snippet nest(levels: Level[])}
  {@const [level, ...rest] = levels}
  <div
    data-level={level.name}
    data-level-scheme={level.scheme}
    {...scope(level.scheme, way, "grid gap-2 p-4")}
  >
    <Sampler id={level.name} {way} />
    {#if rest.length}{@render nest(rest)}{/if}
  </div>
{/snippet}

<div class="grid gap-8 p-8" data-fixture-way={way}>
  <h1 class="text-2xl font-semibold">Scoped schemes</h1>

  <section data-level="page" aria-label="The page's level">
    <Sampler id="page" {way} />
  </section>

  {#each NESTS as levels (levels[0].name)}
    <section aria-label="Nest {levels[0].name[0]}">
      {@render nest(levels)}
    </section>
  {/each}

  <!-- 029 T11 and the re-review's R1: inside an expressive stage. -->
  <section
    aria-label="Inside a stage"
    data-mode="expressive"
    class="grid gap-2"
  >
    <div data-s="stage-scope" {...scope("dark", way, "p-2")}>
      <FourDot data-s="stage-scope-mark" />
    </div>
    <div data-s="stage-ink" class="{ink} p-2">
      <FourDot data-s="stage-ink-mark" />
    </div>
  </section>

  <!-- 029 T13: overlays mount under <body> unless routed into the scope. -->
  <section aria-label="Overlays" class="grid gap-2">
    <div id="portal-scope" data-scheme="dark" class="grid gap-2 p-2">
      <Popover.Root>
        <Popover.Trigger data-s="routed-trigger">Routed</Popover.Trigger>
        <Popover.Content
          data-s="routed-content"
          label="Routed"
          portalProps={{ to: "#portal-scope" }}
        >
          Routed into the scope
        </Popover.Content>
      </Popover.Root>
      <Popover.Root>
        <Popover.Trigger data-s="unrouted-trigger">Unrouted</Popover.Trigger>
        <Popover.Content data-s="unrouted-content" label="Unrouted">
          Mounted under the body
        </Popover.Content>
      </Popover.Root>
    </div>
    <div id="portal-config" data-scheme="dark" class="p-2">
      <BitsConfig defaultPortalTo="#portal-config">
        <DropdownMenu.Root>
          <DropdownMenu.Trigger data-s="config-trigger"
            >Menu</DropdownMenu.Trigger
          >
          <DropdownMenu.Content
            data-s="config-content"
            portalProps={{ disabled: false }}
          >
            <DropdownMenu.Item>One</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </BitsConfig>
    </div>
  </section>
</div>
