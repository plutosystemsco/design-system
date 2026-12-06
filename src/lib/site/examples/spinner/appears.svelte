<script lang="ts" module>
  export const meta = {
    title: "Appears with its label",
    intro:
      "A labelled spinner shown when loading starts: its status is in the page empty and takes its label two frames later, so a screen reader says it as it appears.",
  };
</script>

<script lang="ts">
  import { Button } from "#lib/registry/ui/button";
  import { Spinner } from "#lib/registry/ui/spinner";

  let loading = $state(false);
</script>

<div class="flex flex-wrap items-center gap-4" data-testid="spinner-appears">
  <Button variant="secondary" onclick={() => (loading = true)}
    >Load builds</Button
  >
  <Button variant="secondary" onclick={() => (loading = false)}>Stop</Button>
  {#if loading}
    <span class="flex items-center gap-2 text-sm text-muted-foreground">
      <Spinner label="Loading builds" />
    </span>
  {/if}
</div>
