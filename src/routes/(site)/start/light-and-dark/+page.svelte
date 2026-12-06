<script lang="ts">
  import { door } from "#lib/site/doors";
  import Leaf from "#lib/site/page/leaf.svelte";
  import Table from "#lib/site/foundations/table.svelte";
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
    { id: "more-contrast", title: "More contrast" },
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

  <!-- 031 decision 17: the second axis, beside the scheme. -->
  <section
    aria-labelledby="more-contrast"
    class="mt-16 grid grid-cols-[minmax(0,1fr)] gap-4"
  >
    <h2 id="more-contrast" class="text-2xl font-semibold tracking-section">
      More contrast
    </h2>
    <p>
      Some readers need stronger contrast than 4.5:1. They ask for it in their
      system: macOS's Increase contrast matches
      <code>prefers-contrast: more</code>. The theme then gives each scheme a
      high-contrast form, in Kuiper's own colours: text at 7:1 on every ground
      it sits on, and lines, edges and focus at 4.5:1. Glass turns solid.
      Disabled controls keep their colours, so they stay quieter than the rest.
    </p>
    <p>
      It is not forced colours. Forced colours replace every colour with the
      reader's own palette; Kuiper's colours do not show at all. A Windows
      contrast theme can match both, and then forced colours win.
    </p>
    <p>
      The page follows the system. The theme part's head script also writes
      <code>data-contrast="more"</code> or <code>"standard"</code> on
      <code>html</code> before first paint, from the reader's choice under
      <code>{data.contrastKey}</code>, else the system.
      <code>ContrastToggle</code>
      sets it by hand; the <code>contrast</code> store gives
      <code>contrast.resolved</code> and <code>contrast.preference</code>, as
      the theme store does.
    </p>
    <Snippet
      code={data.contrast.code}
      lines={data.contrast.lines}
      label="The contrast toggle, and its store"
      language="svelte"
    />
    <p>
      Contrast is set on <code>html</code> only. Every colour takes its
      high-contrast pair there, and every part of the page, in either scheme,
      reads it. An element below <code>html</code> with
      <code>data-contrast</code> changes nothing.
    </p>
    <p>
      To hold a page at standard contrast, do it only for a reason, such as a
      brand screenshot: a reader asked for more. With the theme part, call
      <code>contrast.set("standard")</code>: the head script overwrites markup.
      For a capture, set the tool's emulation, such as Playwright's
      <code>contrast: "no-preference"</code>. Without the theme part, put
      <code>data-contrast="standard"</code> on <code>html</code> in the markup.
    </p>
    <p>
      The roles high contrast changes, each with its colour at standard and at
      more. Every other role keeps its colour.
    </p>
    <Table
      label="The roles high contrast changes"
      head={["Role", "Light", "Dark"]}
    >
      {#each data.more as row (row.role)}
        <tr data-more-row={row.role}>
          <td><code class="whitespace-nowrap">{row.role}</code></td>
          {#each [row.light, row.dark] as at, i (i)}
            <td
              >{#if at.standard === at.more}<code>{at.standard}</code>,
                unchanged{:else}<code>{at.standard}</code> to
                <code class="whitespace-nowrap">{at.more}</code>{/if}</td
            >
          {/each}
        </tr>
      {/each}
    </Table>
    <p>
      Beside the roles, these variables change too: a field's fill, where its
      legend would read below 7:1, and the glass, which turns solid with a 4.5:1
      edge.
    </p>
    <Table
      label="The other variables high contrast changes"
      head={["Variable", "Light", "Dark"]}
    >
      {#each data.moreVariables as row (row.name)}
        <tr data-more-variable={row.name}>
          <td><code class="whitespace-nowrap">{row.name}</code></td>
          {#each [row.light, row.dark] as at, i (i)}
            <td
              >{#if at.standard === at.more}<code>{at.standard}</code>,
                unchanged{:else}<code>{at.standard}</code> to
                <code class="whitespace-nowrap">{at.more}</code>{/if}</td
            >
          {/each}
        </tr>
      {/each}
    </Table>
  </section>
</Leaf>
