<script lang="ts">
  // A test surface: an input set straight in a well, which the sunken
  // ground's rules forbid. Its own fill is a card's; its edge meets the well.
  import { Input } from "#lib/registry/ui/input";
  import { Label } from "#lib/registry/ui/label";
</script>

<div class="surface-sunken grid gap-2 p-6" data-fixture="input-in-well">
  <Label for="fixture-name">Name</Label>
  <Input id="fixture-name" />
</div>
