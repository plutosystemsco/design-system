<script lang="ts">
  // 031a test 12: what a well may hold, and restricted parts outside it.
  import { Badge } from "#lib/registry/ui/badge";
  import { Separator } from "#lib/registry/ui/separator";
</script>

<div class="surface-sunken grid gap-2 p-4">
  <p class="text-foreground">A heading</p>
  <p class="text-muted-foreground">
    Some words, and <a href="/" class="text-primary">a link</a>.
  </p>
  <Separator />
  <div class="surface-plain rounded bg-card p-4">On a card.</div>
</div>
<p class="text-destructive">Outside the well.</p>
<Badge>Outside the well</Badge>
