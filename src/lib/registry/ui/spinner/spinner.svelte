<script lang="ts">
  import SpinnerIcon from "phosphor-svelte/lib/Spinner";
  import { cn } from "#lib/utils";
  import type { ComponentProps } from "svelte";

  type SpinnerProps = Omit<ComponentProps<typeof SpinnerIcon>, "role"> & {
    /**
     * Without a label the spinner is decorative: it sits inside a busy
     * control that has its own name. With one, it stands alone and its
     * label is announced from a status region.
     */
    label?: string;
    /**
     * Classes for the spinning icon, added after Kuiper's by `cn`. Set its size
     * here.
     */
    class?: ComponentProps<typeof SpinnerIcon>["class"];
  };

  let { class: className, label, ...restProps }: SpinnerProps = $props();

  // The labelled spinner's status region, while it is in the page.
  let region = $state<HTMLElement | null>(null);
  // Whether the region has been in the page for a rendered frame.
  let ready = $state(false);

  // A region says only a change that comes after it is in the page. So it
  // enters empty, and its label is written from a second animation frame:
  // the first runs before that frame renders, the second after it. Shown
  // again, it waits again.
  $effect(() => {
    if (!region) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => (ready = true));
    });
    return () => {
      cancelAnimationFrame(frame);
      ready = false;
    };
  });
</script>

<!--
  With a label, a status region that is in the page, empty, before its
  label, so a screen reader says the label as the spinner appears.
-->
{#if label}
  <span
    bind:this={region}
    data-slot="spinner"
    role="status"
    class="inline-flex items-center"
  >
    <SpinnerIcon
      aria-hidden="true"
      class={cn("size-4 animate-spin", className)}
      {...restProps}
    />
    <span class="sr-only">{ready ? label : ""}</span>
  </span>
{:else}
  <SpinnerIcon
    data-slot="spinner"
    aria-hidden="true"
    class={cn("size-4 animate-spin", className)}
    {...restProps}
  />
{/if}
