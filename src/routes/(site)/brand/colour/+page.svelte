<script lang="ts">
  import { pointerLight } from "#lib/registry/ui/liquid-glass";
  import Page from "#lib/site/brand/page.svelte";
  import Section from "#lib/site/brand/section.svelte";
  import Swatch from "#lib/site/foundations/swatch.svelte";
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();

  // Each colour's job, in one sentence on its glass.
  const JOBS = [
    "Blue is action: in a product, the primary button, the link and the focus ring.",
    "Red is danger: in a product, an error, or an action that cannot be undone.",
    "There is one yellow: the third dot, the third field, the third chart series and the caution fill.",
    "Green is success: in a product, the sign that something worked.",
  ];
</script>

<!-- One caption line, each fact kept whole (the visual re-check's n3). -->
{#snippet facts(label: string, fill: string, legend: string, ratio: number)}
  <span data-fact class="whitespace-nowrap">{label}</span>
  <span data-fact class="whitespace-nowrap">{fill},</span>
  <span data-fact class="whitespace-nowrap">text {legend},</span>
  <span data-fact class="whitespace-nowrap">{ratio.toFixed(2)}:1</span>
{/snippet}

<Page path="/brand/colour/">
  <!-- The four bands are one height, the tallest's (the visual re-check's n2). -->
  <div class="mt-16 grid auto-rows-fr">
    {#each data.fields as fd, i (fd.field)}
      <section
        data-slot="colour-band"
        aria-labelledby="band-{fd.n}"
        class="field-{fd.n} py-20 lg:-me-(--site-edge) lg:pe-(--site-edge)"
      >
        <div
          class="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] items-end gap-10 px-(--gutter-stage) lg:grid-cols-[minmax(0,1fr)_minmax(0,var(--container-md))]"
        >
          <h2 id="band-{fd.n}" class="type-poster">{fd.name}</h2>
          <div
            class="glass grid gap-3 p-5 text-foreground"
            {@attach pointerLight}
          >
            <ul class="grid gap-1 font-mono text-sm">
              <!-- source: tokens/kuiper.light.tokens.json and tokens/kuiper.dark.tokens.json, field; 016 decision 5 for the yellow -->
              <li data-claim="settled">
                {@render facts(
                  "Light:",
                  fd.light.fill,
                  fd.light.legend,
                  fd.light.ratio,
                )}
              </li>
              <!-- source: tokens/kuiper.light.tokens.json and tokens/kuiper.dark.tokens.json, field; 011 decision 11, fieldRows -->
              <li data-claim="settled">
                {@render facts(
                  "Dark:",
                  fd.dark.fill,
                  fd.dark.legend,
                  fd.dark.ratio,
                )}
              </li>
              {#each fd.more as m (m.theme)}
                <!-- source: tokens/kuiper.light-more.tokens.json, field; 031 decision 12, the field that darkens so its legend reads 7:1 -->
                <li data-claim="settled">
                  {@render facts(
                    `More contrast, ${m.theme}:`,
                    m.fill,
                    m.legend,
                    m.ratio,
                  )}
                </li>
              {:else}
                <!-- source: tokens/kuiper.light-more.tokens.json and tokens/kuiper.dark-more.tokens.json, field; 031 decision 12, the fields that keep their fill -->
                <li data-claim="settled">
                  <span data-fact class="whitespace-nowrap">More contrast:</span
                  >
                  <span data-fact class="whitespace-nowrap">unchanged</span>
                </li>
              {/each}
            </ul>
            <!-- source: decisions.md, "A yellower yellow, in code and in the brand"; 011 decision 6, the four fields; tokens/kuiper.light.tokens.json, the roles role.primary, role.ring, role.destructive and role.success -->
            <p data-claim="settled">{JOBS[i]}</p>
          </div>
        </div>
      </section>
    {/each}
  </div>

  <Section id="grounds" title="The canvas and graphite">
    <!-- source: decisions.md, "The identity: round two answered", I5 with I9 -->
    <p data-claim="settled">
      The four colours sit on a warm canvas, {data.canvas}, in light, and on
      graphite, {data.graphite}, in dark. Neither is pure white or pure black.
    </p>
  </Section>

  <Section id="together" title="Four together, only in owned moments">
    <!-- source: decisions.md, "The identity: the owner's first answers", C2 -->
    <p data-claim="settled">
      A product screen stays neutral: the canvas, ink and one blue for action.
      The four colours come together only in an owned moment, such as a home
      page, a launch or this section.
    </p>
  </Section>

  <Section id="yellow" title="One yellow, never the only signal">
    <!-- source: decisions.md, "The identity: round two answered", one yellow and colour never the only signal; "A yellower yellow" -->
    <p data-claim="settled">
      There is one brand yellow. Where it carries meaning on a light ground, as
      a status or a chart series, it is never the only signal: a label, a legend
      or a value says the same thing in words.
    </p>
  </Section>

  <Section id="red" title="Brand red and error red">
    <!-- source: 017 decision 1, brand red kept apart from error red by place -->
    <p data-claim="settled">
      The brand's red and an error's red are kept apart by where they appear,
      not by their hue. The brand's red fills a field in an owned moment. An
      error's red sits beside what went wrong, with words that say what
      happened.
    </p>
  </Section>

  <Section id="more-contrast" title="More contrast">
    <!-- source: 031 decision 5 and Q1, the 25 swatches as derived (the design lead's ruling, confirmed by the owner 2026-12-04); tokens/kuiper.tokens.json, each -more primitive and its record -->
    <p data-claim="settled">
      A reader who asks for more contrast gets new shades of the same hues: each
      moves in lightness alone, the least that reads 7:1 for text and 4.5:1 for
      a line, on every ground it sits on. Light grows darker and dark grows
      lighter. The canvas, graphite, and the blue and yellow fields do not
      change. In light, the red and green fields darken to <code>red-more</code>
      and <code>green-more</code>, so their legends read 7:1, as each band above
      says; and a success mark's fill darkens to <code>green-text</code>.
    </p>
    <ul data-slot="more-swatches" class="grid gap-3 text-sm">
      {#each data.more as s (s.name)}
        <!-- source: tokens/kuiper.tokens.json, each -more primitive and its record; 031 decision 5, measured by swatchRows and contrastRatio on the contrast file's rows -->
        <li
          data-more-swatch={s.name}
          data-claim="settled"
          class="grid gap-1 groove-b pb-3"
        >
          <span class="flex flex-wrap items-center gap-x-3 gap-y-1">
            {#if s.source.hex}<code>{s.source.name}</code>
              <Swatch value={s.source.hex} />{:else}<span
                class="text-muted-foreground">{s.source.name}</span
              >{/if}
            <span aria-hidden="true">→</span>
            <code>{s.name}</code>
            <Swatch value={s.hex} />
          </span>
          <span class="text-muted-foreground">
            {s.theme === "light" ? "Light" : "Dark"}: {s.binding.label},
            {#if s.binding.before !== null}{s.binding.before.toFixed(2)}:1 to{" "}
            {/if}<span data-ratio>{s.binding.ratio.toFixed(2)}</span>:1, against
            {s.binding.min}:1
          </span>
        </li>
      {/each}
    </ul>
    <div class="pb-16"></div>
  </Section>
</Page>
