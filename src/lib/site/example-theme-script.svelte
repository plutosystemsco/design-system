<!--
  An example frame's head script. Before first paint it reads `theme` from
  the address and writes the scheme on <html>, as the theme item's head
  script does: `data-scheme`, light unless the address says dark, and the
  `dark` class while it is the alias (until 0.15.0). No stored choice and no
  system preference reach a frame's scheme, so it shows the scheme it was
  opened in until it is replaced.

  031 decision 17: then the contrast, `data-contrast`, from `contrast` in the
  address when it says `more` or `standard`; else as the theme item's head
  script reads it, `kuiper-contrast` and then the system's
  `prefers-contrast: more`. Without the address's word it follows the
  storage event and the system, so a frame follows the bar's toggle at once.
-->
<svelte:head>
  {@html `<script>(function(){var q=new URLSearchParams(location.search),d=q.get("theme")==="dark",r=document.documentElement;r.setAttribute("data-scheme",d?"dark":"light");r.classList.toggle("dark",d);var c=q.get("contrast"),m=matchMedia("(prefers-contrast: more)"),f=c==="more"||c==="standard";function w(){var o;if(f)o=c==="more";else try{var s=localStorage.getItem("kuiper-contrast");o=s==="more"||(s!=="standard"&&m.matches)}catch(e){o=m.matches}r.setAttribute("data-contrast",o?"more":"standard")}w();if(!f){addEventListener("storage",function(e){if(e.key===null||e.key==="kuiper-contrast")w()});m.addEventListener("change",w)}})()</` +
    `script>`}
</svelte:head>
