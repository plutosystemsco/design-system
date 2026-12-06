<script lang="ts" module>
  export const meta = {
    title: "Disabled and read-only",
    intro:
      "A disabled field and a read-only one, each holding text. Neither shows Clear, and Escape passes on.",
  };
</script>

<script lang="ts">
  import * as Field from "#lib/registry/ui/field";
  import { Label } from "#lib/registry/ui/label";
  import { SearchField } from "#lib/registry/ui/search-field";
</script>

<div class="grid max-w-md gap-6">
  <!-- 028e: a disabled Field greys its label with its control, in both modes. -->
  <Field.Field id="search-archive" data-disabled="true" class="gap-2">
    <Field.Label>Search the archive</Field.Label>
    <SearchField id="search-archive" value="design" disabled />
  </Field.Field>
  <div class="grid gap-2">
    <Label for="search-history">Search your history</Label>
    <SearchField id="search-history" value="design" readonly />
  </div>
</div>
