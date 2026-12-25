<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE } from "$lib/content/manifest";
  import ProjectEffects from "$lib/projects/ProjectEffects.svelte";
  import { MAX_EFFECT } from "$lib/projects/profile.js";

  let { data } = $props();
  const groups = $derived(
    data.sectors
      .map((s) => ({ ...s, projects: data.projects.filter((p) => p.sector.slug === s.slug) }))
      .filter((s) => s.projects.length),
  );

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = 0;
  });
</script>

<svelte:head>
  <title>Projects | {SITE.name}</title>
  <meta
    name="description"
    content="Projects of THΞOS, each with its effect on the twelve sectors: what it helps, and what it costs."
  />
  <link rel="alternate" type="application/json" href="/projects.json" title="THΞOS projects as JSON" />
</svelte:head>

<div class="column">
  <p class="where"><a href="/navigator/">See them in the navigator</a></p>
  <h1>Projects</h1>
  <p class="lede">
    A project rarely touches only one sector. Each is measured on all twelve, from −{MAX_EFFECT} to +{MAX_EFFECT},
    and belongs to the one it helps most.
  </p>

  {#if data.source === "seed"}
    <p class="lede" role="note"><strong>Preview.</strong> These projects are invented examples, not real ones.</p>
  {:else if !groups.length}
    <p class="lede">No project has joined yet.</p>
  {/if}

  {#each groups as g (g.slug)}
    <section class="veil" aria-labelledby="in-{g.slug}">
      <h2 id="in-{g.slug}" style:--sector="var(--sector-{g.number})">{g.title}</h2>
      {#each g.projects as p (p.id)}
        <article id={p.id}>
          <h3>{p.name}</h3>
          {#if p.place}<p class="place">{p.place}</p>{/if}
          {#if p.description}<p>{p.description}</p>{/if}
          <ProjectEffects effects={p.effects} />
        </article>
      {/each}
    </section>
  {/each}
</div>

<style>
  .column {
    padding-top: calc(var(--head) + 3rem);
    padding-bottom: 4rem;
  }
  .where {
    font-size: 0.95rem;
    font-style: italic;
  }
  h1 {
    margin-top: 0.6rem;
    font-size: clamp(2.6rem, 6vw, 4.2rem);
  }
  .lede {
    margin-top: 1.1rem;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  section {
    margin-top: 3rem;
  }
  h2 {
    color: var(--sector);
    font-size: 1.7rem;
  }
  article {
    margin-top: 1.4rem;
    scroll-margin-top: calc(var(--head) + 1rem);
  }
  h3 {
    font-size: 1.25rem;
    font-style: italic;
  }
  .place {
    font-size: 0.9rem;
    color: var(--muted);
  }
</style>
