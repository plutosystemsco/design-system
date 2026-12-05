<script lang="ts">
  // 031a test 12: a well whose opening tag holds an arrow before its class.
  let open = $state(false);
</script>

<div onclick={() => (open = !open)} class="surface-sunken p-4" role="none">
  <p class="text-destructive">Status text in the well.</p>
</div>
