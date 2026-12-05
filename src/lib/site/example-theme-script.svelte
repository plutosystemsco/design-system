<!--
  An example frame's head script. Before first paint it reads `theme` from
  the address and writes the scheme on <html>, as the theme item's head
  script does: `data-scheme`, light unless the address says dark, and the
  `dark` class while it is the alias (until 0.15.0). Nothing else: no stored
  choice and no system preference reach a frame, so it shows the scheme it
  was opened in until it is replaced.
-->
<svelte:head>
  {@html `<script>(function(){var d=new URLSearchParams(location.search).get("theme")==="dark",r=document.documentElement;r.setAttribute("data-scheme",d?"dark":"light");r.classList.toggle("dark",d)})()</` +
    `script>`}
</svelte:head>
