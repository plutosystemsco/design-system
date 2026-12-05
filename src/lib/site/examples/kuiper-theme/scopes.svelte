<script lang="ts" module>
  export const meta = {
    title: "A part of the page in the other scheme",
    intro:
      'Put data-scheme="light" or data-scheme="dark" on any element, and its subtree takes that scheme, nested to any depth, both ways. The element paints its scheme\'s ground and text. Every colour holds both schemes, so a button, a field, code, an alert and the mark inside are right with no class of their own.',
  };
</script>

<script lang="ts">
  import * as Alert from "#lib/registry/ui/alert";
  import { Button } from "#lib/registry/ui/button";
  import * as Field from "#lib/registry/ui/field";
  import { FourDot } from "#lib/registry/ui/four-dot";
  import { Input } from "#lib/registry/ui/input";

  const uid = $props.id();
</script>

{#snippet sample(id: string, label: string)}
  <div class="grid gap-3">
    <p class="text-sm font-medium">{label}</p>
    <div class="flex flex-wrap items-center gap-3">
      <Button>Save</Button>
      <FourDot />
    </div>
    <Field.Field>
      <Field.Label for="{uid}-{id}">Project name</Field.Label>
      <Input id="{uid}-{id}" value="Orbit" />
    </Field.Field>
    <p class="text-sm">
      Read it with <code class="whitespace-nowrap">readToken("mark-1")</code>.
    </p>
    <Alert.Root variant="success">
      <Alert.Title>Saved</Alert.Title>
    </Alert.Root>
  </div>
{/snippet}

<div class="grid gap-6">
  <div class="grid gap-6 md:grid-cols-2">
    <div data-scheme="dark" class="rounded border border-border p-4">
      <div data-scheme="light" class="rounded border border-border bg-card p-4">
        {@render sample("light-card", "A light card on a dark ground")}
      </div>
    </div>
    <div data-scheme="light" class="rounded border border-border p-4">
      <div data-scheme="dark" class="rounded border border-border bg-card p-4">
        {@render sample("dark-card", "A dark card on a light ground")}
      </div>
    </div>
  </div>
  <div data-scheme="dark" class="grid gap-4 rounded border border-border p-4">
    {@render sample("first", "Dark")}
    <div
      data-scheme="light"
      class="grid gap-4 rounded border border-border p-4"
    >
      {@render sample("second", "Light, inside dark")}
      <div data-scheme="dark" class="rounded border border-border p-4">
        {@render sample("third", "Dark, three deep")}
      </div>
    </div>
  </div>
</div>
