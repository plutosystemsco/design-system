<script lang="ts" module>
  export const meta = {
    title: "Appears with its label",
    intro:
      "A labelled spinner shown when loading starts. Its status region enters the page empty and takes the label two frames later, so a screen reader says it as the spinner appears.",
  };
</script>

<script lang="ts">
  import { Button } from "#lib/registry/ui/button";
  import { Spinner } from "#lib/registry/ui/spinner";

  let loading = $state(false);
  let load = $state<HTMLButtonElement | null>(null);
</script>

<!-- Load builds keeps focus while it is unavailable, so it is aria-disabled,
     not disabled; Stop hands focus back before it is disabled. -->
<div class="flex flex-wrap items-center gap-4" data-testid="spinner-appears">
  <Button
    bind:ref={load}
    variant="secondary"
    aria-disabled={loading ? "true" : undefined}
    onclick={() => (loading = true)}>Load builds</Button
  >
  <Button
    variant="secondary"
    disabled={!loading}
    onclick={() => {
      load?.focus();
      loading = false;
    }}>Stop</Button
  >
  {#if loading}
    <span class="flex items-center text-sm text-muted-foreground">
      <Spinner label="Loading builds" />
    </span>
  {/if}
</div>
