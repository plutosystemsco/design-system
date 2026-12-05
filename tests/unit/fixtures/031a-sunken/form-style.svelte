<script lang="ts">
  // 031a test 12: the ground through a style, a directive and a script.
  const ground = "var(--sunken)";
</script>

<div style="background: var(--sunken)"></div>
<div style:background-color="var(--color-sunken)"></div>
<div class="[background-color:var(--sunken)]"></div>
<div style:background={ground}></div>
