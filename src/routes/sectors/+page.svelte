<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import Prose from "$lib/components/Prose.svelte";
  import { SITE } from "$lib/content/manifest";
  import { pointed } from "$lib/sectors.svelte";

  let { data } = $props();
  const unwritten = $derived(data.sectors.filter((s) => !s.written).length);

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = 0;
  });
</script>

<svelte:head>
  <title>12 SECTors | {SITE.name}</title>
  <meta
    name="description"
    content="The twelve sectors of THΞOS: twelve lenses on one interconnected whole, from community and governance to food, energy and wellbeing."
  />
</svelte:head>

<div class="column">
  <h1>12 SECTors</h1>
  <p class="status">
    Twelve lenses on one interconnected whole. Each sector is a first draft of how the protocol
    would help in that field{unwritten ? `; ${unwritten} still wait to be written` : ""}, and
    each {unwritten ? "written one " : ""}names one small thing to build first.
    <a href="/projects/">Projects</a> belong to the sector they help most.
    The <a href="/navigator/">navigator</a> moves between the whole and its parts.
  </p>

  <ol class="sectors veil">
    {#each data.sectors as s (s.slug)}
      <li class:pointed={pointed.slug === s.slug} style:--sector="var(--sector-{s.number})">
        <a
          href="/sectors/{s.slug}/"
          onpointerenter={() => (pointed.slug = s.slug)}
          onpointerleave={() => (pointed.slug = null)}
          onfocus={() => (pointed.slug = s.slug)}
          onblur={() => (pointed.slug = null)}
        >
          {s.title}
        </a>
        {#if !s.written}<span class="unwritten">not written yet</span>{/if}
        {#if s.summary}<p class="summary">{s.summary}</p>{/if}
      </li>
    {/each}
  </ol>

  <section class="essay" aria-labelledby="slicing-title">
    <header>
      <h2 id="slicing-title">Slicing the Pie</h2>
      {#if data.slicing.summary}<p class="sub">{data.slicing.summary}</p>{/if}
    </header>
    <div class="prose veil">
      <Prose parts={data.slicing.parts} />
    </div>
  </section>
</div>

<style>
  h1 {
    font-size: clamp(2.6rem, 6vw, 4.2rem);
  }
  .status {
    margin-top: 1.1rem;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .sectors {
    margin: 2.6rem 0 0;
    padding-left: 2.2em;
    font-size: 1.15rem;
    line-height: 1.3;
  }
  .sectors li {
    padding-left: 0.4em;
  }
  .sectors li + li {
    margin-top: 0.9em;
  }
  .summary {
    margin-top: 0.15em;
    font-size: 0.82em;
    line-height: 1.4;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .sectors li::marker {
    color: var(--sector);
    font-size: 0.85em;
  }
  .sectors a {
    color: var(--sector);
    text-decoration: none;
  }
  .sectors .pointed a,
  .sectors a:hover {
    text-decoration: underline;
    text-decoration-thickness: 0.06em;
  }
  .unwritten {
    margin-left: 0.5em;
    font-size: 0.8em;
    font-style: italic;
    color: var(--muted);
    white-space: nowrap;
  }
  .essay {
    margin-top: clamp(6rem, 24vh, 12rem);
  }
  .essay header {
    margin-bottom: 3.2rem;
  }
  .essay h2 {
    font-size: clamp(2.1rem, 4.6vw, 3.3rem);
  }
  .sub {
    margin-top: 0.7rem;
    font-size: 1.2rem;
    font-style: italic;
    line-height: 1.4;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
</style>
