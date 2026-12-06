<script lang="ts" module>
  export const meta = {
    title: "More contrast",
    intro:
      "A pressed button named More contrast, at 48 or 32 px, beside the theme toggle. Pressed, the page takes each scheme's high-contrast colours; pressed again, the standard ones. Until a reader chooses, it follows the system's prefers-contrast: more. The toggle in the site's bar is this item.",
    changes: "contrast" as const,
  };
</script>

<script lang="ts">
  import { ContrastToggle } from "#lib/registry/ui/theme";
</script>

<div class="flex flex-wrap items-start gap-8">
  <div class="flex flex-col items-start gap-2">
    <ContrastToggle data-testid="contrast-toggle-icon" />
    <span class="text-xs text-muted-foreground">Icon, 48 px</span>
  </div>
  <div class="flex flex-col items-start gap-2">
    <ContrastToggle size="icon-sm" data-testid="contrast-toggle-icon-sm" />
    <span class="text-xs text-muted-foreground">Small icon, 32 px</span>
  </div>
</div>
