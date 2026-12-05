<script lang="ts">
  // 031a test 12: a form control in a well, imported as a namespace.
  import * as InputGroup from "#lib/registry/ui/input-group/index.js";
</script>

<div class="flex surface-sunken">
  <div>
    <InputGroup.Root>
      <InputGroup.Input />
    </InputGroup.Root>
  </div>
</div>
