<script lang="ts">
  import { onDestroy } from "svelte";
  import Check from "phosphor-svelte/lib/Check";
  import Copy from "phosphor-svelte/lib/Copy";
  import { Button } from "#lib/registry/ui/button";
  import { Status } from "#lib/registry/ui/status";

  let {
    name,
    copy,
  }: {
    /** The name shown. */
    name: string;
    /** What the button copies. */
    copy: string;
  } = $props();

  /** A custom property's "--" and its first word, kept on one line. */
  const head = $derived(/^--[^-]*-?/.exec(name)?.[0] ?? "");
  /** A name of one or two words is kept whole (031b's visual review, m5). */
  const whole = $derived(/^(?:--)?[^-]+(?:-[^-]+)?$/.test(name));

  let copied = $state(false);
  let timeout: ReturnType<typeof setTimeout> | undefined;

  function write() {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(copy).then(
      () => {
        copied = true;
        clearTimeout(timeout);
        timeout = setTimeout(() => (copied = false), 2000);
      },
      () => (copied = false),
    );
  }
  onDestroy(() => clearTimeout(timeout));
</script>

<!--
  A token's name, and a button that copies it. Its name says what it copies,
  and keeps saying so. After a copy it shows a check for two seconds, and the
  status beside it says "Copied": the one place "Copied" is said (017a).
-->
<span class="inline-flex items-center gap-1">
  <!-- A role's leading "--" stays with its first word, so the name never
       breaks after it; a name of two words stays whole; a longer name may
       still break at its inner hyphens. -->
  <code class={["font-medium", whole && "whitespace-nowrap"]}
    >{#if head && !whole}<span class="whitespace-nowrap">{head}</span
      >{name.slice(head.length)}{:else}{name}{/if}</code
  >
  <Button
    variant="ghost"
    size="icon-sm"
    data-slot="token-copy"
    aria-label={`Copy ${copy}`}
    onclick={write}
  >
    {#if copied}<Check aria-hidden="true" />{:else}<Copy
        aria-hidden="true"
      />{/if}
  </Button>
  <Status text={copied ? "Copied" : ""} />
</span>
