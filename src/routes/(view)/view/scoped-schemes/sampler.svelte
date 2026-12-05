<script lang="ts" module>
  /** How a scope is written: by the attribute, or, for dark, by the alias. */
  export type Way = "attribute" | "alias";

  /**
   * The attributes that make an element a scope of `scheme`, written `way`,
   * with the element's own classes.
   */
  export function scope(
    scheme: "light" | "dark",
    way: Way,
    classes = "",
  ): { "data-scheme"?: string; class: string } {
    return way === "alias" && scheme === "dark"
      ? { class: `dark ${classes}`.trim() }
      : { "data-scheme": scheme, class: classes };
  }
</script>

<script lang="ts">
  import * as Alert from "#lib/registry/ui/alert";
  import { Button } from "#lib/registry/ui/button";
  import { FourDot } from "#lib/registry/ui/four-dot";
  import { Input } from "#lib/registry/ui/input";

  // 029 T10: one of each thing a scope must get right. Each sample carries
  // `data-s`; the test reads its colours here and in a page of each scheme.
  let { id, way }: { id: string; way: Way } = $props();
  const ink = $derived(way === "alias" ? "dark surface-ink" : "surface-ink");
</script>

<div data-sampler class="grid gap-2 p-2">
  <p data-s="text">Text on the ground</p>
  <div data-s="card" class="rounded border bg-card p-2 text-card-foreground">
    A card
  </div>
  <p data-s="muted" class="text-muted-foreground">Muted text</p>
  <Button data-s="button">Primary</Button>
  <Input data-s="input" aria-label="Input {id}" />
  <p data-s="code" class="bg-code-background p-1 font-mono text-code-text">
    <span data-s="code-keyword" class="text-code-keyword">const</span> x = 1;
  </p>
  <Alert.Root variant="destructive" data-s="alert-destructive">
    <Alert.Title>Destructive</Alert.Title>
  </Alert.Root>
  <Alert.Root variant="success" data-s="alert-success">
    <Alert.Title>Success</Alert.Title>
  </Alert.Root>
  <div class="grid gap-2 rounded bg-card p-2">
    <Alert.Root variant="destructive" data-s="card-alert-destructive">
      <Alert.Title>Destructive on a card</Alert.Title>
    </Alert.Root>
    <Alert.Root variant="success" data-s="card-alert-success">
      <Alert.Title>Success on a card</Alert.Title>
    </Alert.Root>
  </div>
  <FourDot data-s="mark" />
  <div data-mode="expressive">
    <FourDot data-s="mark-expressive" />
    <div data-mode="productive">
      <FourDot data-s="mark-island" />
    </div>
  </div>
  <div data-s="field" class="field-1 grid gap-1 p-2">
    <p>A field</p>
    <div data-s="field-light" {...scope("light", way, "p-1")}>
      <p data-s="field-light-text">Light inside the field</p>
    </div>
    <div data-s="field-dark" {...scope("dark", way, "p-1")}>
      <p data-s="field-dark-text">Dark inside the field</p>
    </div>
  </div>
  <div data-s="ink" class="{ink} grid gap-1 p-2">
    <p data-s="ink-text">On ink</p>
    <div data-s="ink-dark" {...scope("dark", way, "p-1")}>Dark inside ink</div>
    <div data-s="ink-light" {...scope("light", way, "p-1")}>
      Light inside ink
    </div>
  </div>
  <div data-s="glass" class="glass p-2">Glass</div>
</div>
