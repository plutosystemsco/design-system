<script lang="ts" module>
  import type { HTMLInputAttributes } from "svelte/elements";

  /** Every word the search field says, for an app to translate. */
  export type SearchFieldStrings = {
    /** The clear button's name: "Clear search". */
    clear: string;
  };

  const STRINGS: SearchFieldStrings = { clear: "Clear search" };

  /** How long typing pauses, in milliseconds, before the count is spoken. */
  export const SEARCH_FIELD_SETTLE_MS = 750;

  export type SearchFieldProps = Omit<
    HTMLInputAttributes,
    "type" | "value" | "files" | "results" | "class" | "children"
  > & {
    /** What is typed. Clear and Escape set it to `""`. */
    value?: string;
    /** The count for what is typed now, such as "3 results". Spoken once typing pauses and it is a string. Set it to `undefined` while a server's count is on its way. Unset, nothing is spoken. */
    results?: string | undefined;
    /** The query that `results` answers. When given, a count is spoken only while `resultsFor` equals `value`. Use it when results come from a server, so a late answer to an older query is never spoken. */
    resultsFor?: string;
    /** Called after Clear or Escape empties the field, once `value` is `""`. */
    onclear?: () => void;
    /** `clear`, "Clear search": the clear button's name. */
    strings?: Partial<SearchFieldStrings>;
    /** Classes for the group. */
    class?: string;
    /** The input, bound. */
    ref?: HTMLInputElement | null;
  };

  /** The id a `Field` gives its control, under the key "kuiper:field". */
  type FieldContext = { readonly id: string };
</script>

<script lang="ts">
  import MagnifyingGlass from "phosphor-svelte/lib/MagnifyingGlass";
  import X from "phosphor-svelte/lib/X";
  import { getContext, onDestroy } from "svelte";
  import * as InputGroup from "#lib/registry/ui/input-group";
  import { Status } from "#lib/registry/ui/status";

  let {
    ref = $bindable(null),
    value = $bindable(""),
    results,
    resultsFor,
    onclear,
    strings,
    class: className,
    ...restProps
  }: SearchFieldProps = $props();

  const uid = $props.id();
  const field = getContext<FieldContext | undefined>("kuiper:field");
  const inputId = $derived(
    (restProps.id as string | undefined) ?? field?.id ?? `${uid}-search`,
  );
  const s = $derived({ ...STRINGS, ...strings });
  const editable = $derived(!restProps.disabled && !restProps.readonly);

  // Each input restarts the pause. The count is spoken once a pause, at the
  // later of the pause and a count for what is typed now.
  let paused = $state(false);
  let said = $state("");
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pause = 0;
  let spoken = true;
  let clearing = false;

  // One text written twice is not spoken twice. So each keystroke empties
  // the status, and it stays empty for the whole pause before the next
  // count, so the same count is a change (022r). No timer empties a count:
  // it stays until the field next changes, for a reader that comes to it
  // late.
  function restart() {
    clearTimeout(timer);
    said = "";
    pause += 1;
    paused = false;
    spoken = false;
    timer = setTimeout(() => (paused = true), SEARCH_FIELD_SETTLE_MS);
  }

  $effect(() => {
    if (!paused || spoken) return;
    const count = results;
    if (typeof count !== "string") return;
    if (resultsFor !== undefined && resultsFor !== value) return;
    spoken = true;
    said = count;
  });

  onDestroy(() => clearTimeout(timer));

  /** Empties the field: the DOM first, then `value`, then the app hears it. */
  function clear(input: HTMLInputElement | null) {
    if (!input) return;
    clearTimeout(timer);
    pause += 1;
    paused = false;
    spoken = true;
    // The query is gone, so its count goes too.
    said = "";
    input.value = "";
    value = "";
    clearing = true;
    try {
      input.dispatchEvent(new Event("input", { bubbles: true }));
    } finally {
      clearing = false;
    }
    onclear?.();
  }

  // The app's own handler runs first. An input event cannot be cancelled,
  // so nothing the app does there stops the field.
  function oninput(event: Event & { currentTarget: HTMLInputElement }) {
    (restProps.oninput as ((e: typeof event) => void) | null | undefined)?.(
      event,
    );
    if (clearing) return;
    restart();
  }

  // A plain handler, never a capture listener: stopPropagation here is what
  // keeps a dialog around the field open while Escape clears it.
  function onkeydown(
    event: KeyboardEvent & { currentTarget: HTMLInputElement },
  ) {
    (restProps.onkeydown as ((e: typeof event) => void) | null | undefined)?.(
      event,
    );
    if (event.defaultPrevented || event.key !== "Escape") return;
    // An input method ends its composition with Escape: leave it alone.
    if (event.isComposing || event.keyCode === 229) return;
    const input = event.currentTarget;
    if (!input.value || input.disabled || input.readOnly) return;
    // WebKit does not clear a search input on Escape; the others do. The
    // field prevents the native clear and clears itself, so all agree.
    event.preventDefault();
    event.stopPropagation();
    clear(input);
  }
</script>

<!--
  A search input with a magnifier and a Clear button that shows while there
  is text, is a Tab stop, and returns focus to the input. Escape clears a
  filled, editable field and stops there; otherwise it passes on. A hidden
  status, present from the first render, speaks the result count once
  typing pauses, for what is typed now. The next keystroke, Clear or Escape
  empties it, so the same count is heard again (022r). WebKit's own
  cancel button is hidden with display: none: Linux WebKit draws it as a
  mask that appearance: none leaves in place (022n).
-->
<!-- Under forced colours a disabled field's edge and magnifier are GrayText,
     from its input's own state, as its value is. -->
<InputGroup.Root
  data-search-field=""
  class="forced-colors:has-[[data-slot=input-group-control]:disabled]:border-[GrayText] {className}"
>
  <InputGroup.Addon
    align="inline-start"
    class="forced-colors:group-has-[[data-slot=input-group-control]:disabled]/input-group:text-[GrayText]"
  >
    <MagnifyingGlass data-slot="search-field-icon" aria-hidden="true" />
  </InputGroup.Addon>
  <InputGroup.Input
    {...restProps}
    bind:ref
    bind:value
    id={inputId}
    type="search"
    class="[&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:appearance-none"
    {oninput}
    {onkeydown}
  />
  {#if value && editable}
    <InputGroup.Addon align="inline-end">
      <InputGroup.Button
        data-slot="search-field-clear"
        size="icon-sm"
        aria-label={s.clear}
        aria-controls={inputId}
        onclick={() => {
          clear(ref);
          ref?.focus();
        }}
      >
        <X aria-hidden="true" />
      </InputGroup.Button>
    </InputGroup.Addon>
  {/if}
  <Status data-slot="search-field-status" text={said} />
</InputGroup.Root>
