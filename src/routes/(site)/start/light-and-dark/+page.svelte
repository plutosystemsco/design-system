<script lang="ts">
  import { door } from "#lib/site/doors";
  import Leaf from "#lib/site/page/leaf.svelte";
  import Snippet from "#lib/site/page/snippet.svelte";
  import { componentPath, sitePage } from "#lib/site/sitemap";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
  const page = sitePage("/start/light-and-dark/")!;
  const link = "text-primary underline underline-offset-4";
</script>

<Leaf
  door={door("start")}
  title={page.title}
  summary={page.summary}
  sections={[
    { id: "add", title: "Add the switch" },
    { id: "script", title: "The head script" },
    { id: "choice", title: "The stored choice" },
    { id: "toggle", title: "The toggle" },
    { id: "part", title: "A part of the page" },
    { id: "no-script", title: "With scripts off" },
  ]}
>
  <p>
    The theme already holds both palettes: every colour holds its light and its
    dark value in one <code>light-dark()</code>, and the browser picks one by
    the scheme where it paints. What remains is to set
    <code>data-scheme="light"</code> or <code>"dark"</code> on
    <code>html</code> at the right moment. The
    <a href={componentPath("theme")} class={link}>theme</a> part does that.
    Until 0.15.0 it also sets <code>.dark</code>, the attribute's alias.
  </p>

  <section
    aria-labelledby="add"
    class="mt-16 grid grid-cols-[minmax(0,1fr)] gap-4"
  >
    <h2 id="add" class="text-2xl font-semibold tracking-section">
      Add the switch
    </h2>
    <Snippet
      code={data.add.code}
      lines={data.add.lines}
      label="Add the theme switch"
      language="bash"
    />
  </section>

  <section
    aria-labelledby="script"
    class="mt-16 grid grid-cols-[minmax(0,1fr)] gap-4"
  >
    <h2 id="script" class="text-2xl font-semibold tracking-section">
      The head script
    </h2>
    <p>
      Render <code>ThemeScript</code> once, in your root layout. It writes a
      small script into the page's head, which runs before the first paint, so a
      reader never sees the wrong theme flash. It always writes
      <code>data-scheme</code> on <code>html</code>, the scheme in force.
      Prerendered pages keep it. An app that sets <code>.dark</code> itself must
      also set <code>data-scheme</code>, each time.
    </p>
    <Snippet
      code={data.layout.code}
      lines={data.layout.lines}
      label="src/routes/+layout.svelte"
      language="svelte"
    />
  </section>

  <section
    aria-labelledby="choice"
    class="mt-16 grid grid-cols-[minmax(0,1fr)] gap-4"
  >
    <h2 id="choice" class="text-2xl font-semibold tracking-section">
      The stored choice
    </h2>
    <p>
      Until a reader chooses, the page follows their system, and changes with
      it. A choice is stored in <code>localStorage</code> under the key
      <code>{data.key}</code>, and the head script reads it on every page.
      Choosing <code>system</code> again removes the key.
    </p>
  </section>

  <section
    aria-labelledby="toggle"
    class="mt-16 grid grid-cols-[minmax(0,1fr)] gap-4"
  >
    <h2 id="toggle" class="text-2xl font-semibold tracking-section">
      The toggle
    </h2>
    <p>
      <code>ThemeToggle</code> is a button that switches to the other theme. For
      a control of your own, the <code>theme</code> store gives what is in
      force, <code>theme.resolved</code>, and what was chosen,
      <code>theme.preference</code>; <code>theme.set()</code> and
      <code>theme.toggle()</code> change it.
    </p>
    <Snippet
      code={data.toggle.code}
      lines={data.toggle.lines}
      label="A toggle, and the store"
      language="svelte"
    />
  </section>

  <section
    aria-labelledby="part"
    class="mt-16 grid grid-cols-[minmax(0,1fr)] gap-4"
  >
    <h2 id="part" class="text-2xl font-semibold tracking-section">
      A part of the page
    </h2>
    <p>
      Put <code>data-scheme="light"</code> or <code>data-scheme="dark"</code> on
      any element, and its subtree takes that scheme, nested to any depth, both
      ways. The element paints its scheme's ground and text colour; add
      <code>bg-transparent</code> where it must not. An overlay opened inside
      opens in the page's scheme unless routed: pass
      <code>portalProps={"{{ to }}"}</code> naming an element inside the part,
      or wrap the part in <code>BitsConfig defaultPortalTo</code>. A script that
      paints a colour, on a canvas, reads it with <code>readToken</code>, which
      resolves it where it is read.
    </p>
    <p>
      Inside a shadow root, the colours follow the page around the host, the
      element that holds the shadow root. A
      <code>data-scheme</code> or <code>.dark</code> inside the shadow root does not
      switch the scheme there: set it on the host or around it.
    </p>
    <p>
      A production build must keep <code>light-dark()</code> as written. Vite
      8's default CSS minifier lowers it, and a part then reads the page's
      scheme; <a href="/start/install/" class={link}>Install</a> gives the line that
      keeps it.
    </p>
  </section>

  <section
    aria-labelledby="no-script"
    class="mt-16 grid grid-cols-[minmax(0,1fr)] gap-4"
  >
    <h2 id="no-script" class="text-2xl font-semibold tracking-section">
      With scripts off
    </h2>
    <p>
      With scripts off no attribute is set, and the page follows the reader's
      system. A page that must stay light sets <code>data-scheme="light"</code>
      on <code>html</code> in its markup.
    </p>
  </section>
</Leaf>
