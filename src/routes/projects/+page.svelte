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

<!-- With no project to show, this follows the lede at once; otherwise it closes the page. -->
{#snippet closing()}
  {#if data.drafts}
    <p class="more">
      {#if groups.length}{data.drafts} more projects are known but have not joined:{:else}No project has joined yet, but {data.drafts}
        are known:{/if} the roots of THΞOS and works of regeneration around the world. Each has a draft of its effects, read
      from outside until its own people confirm or correct it.
    </p>
    <p class="actions"><a class="button" href="/projects/drafts/">Browse the {data.drafts} known projects</a></p>
  {:else if !groups.length}
    <p class="more">No project has joined yet.</p>
  {/if}
  <p class="aside">
    Do you run something that belongs here, or could you start it?
    <a href={data.propose}>Propose a project</a>: say what it is, where, and what it gives to and
    takes from each sector. A steward reads it before it joins.
  </p>
{/snippet}

<div class="column page">
  <p class="crumb"><a href="/sectors/">12 SECTors</a></p>
  <h1 class="page-title">Projects</h1>
  <div class="veil">
    <p class="lede">
      A project rarely touches only one sector. Each is measured on all twelve, from −{MAX_EFFECT} to +{MAX_EFFECT},
      and belongs to the one it helps most.
    </p>
    <p class="more">See them <a href="/navigator/">in the navigator</a>, or <a href="/map/">on the map</a>.</p>
    {#if data.source === "seed"}
      <p class="more" role="note"><strong>Preview.</strong> These projects are invented examples, not real ones.</p>
    {/if}
    {#if !groups.length}{@render closing()}{/if}
  </div>

  {#each groups as g (g.slug)}
    <section aria-labelledby="in-{g.slug}">
      <h2 id="in-{g.slug}" style:--sector="var(--sector-{g.number})">{g.title}</h2>
      <div class="veil">
        {#each g.projects as p (p.id)}
          <article id={p.id}>
            <h3>{p.name}</h3>
            {#if p.map}
              {@const place = p.place ?? "See where it is"}
              <p class="place note"><a href={p.map} rel="noopener" aria-label="{p.name}: {place}, on OpenStreetMap">{place}</a></p>
            {:else if p.place}
              <p class="place note">{p.place}</p>
            {/if}
            {#if p.description}<p>{p.description}</p>{/if}
            <ProjectEffects effects={p.effects} />
          </article>
        {/each}
      </div>
    </section>
  {/each}

  {#if groups.length}<div class="closing veil">{@render closing()}</div>{/if}
</div>

<style>
  .more {
    margin-top: 1rem;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  section {
    margin-top: 4rem;
  }
  h2 {
    color: var(--sector);
    font-size: var(--text-h2);
  }
  /* Far enough from the last project for a veil of its own. */
  .closing {
    margin-top: 5rem;
  }
  article {
    margin-top: 1.4rem;
  }
  article + article {
    margin-top: 2.4rem;
    padding-top: 1.6rem;
    border-top: 1px solid var(--line);
  }
  h3 {
    font-size: var(--text-h3);
    font-style: italic;
  }
  .place {
    margin-top: 0.25rem;
    font-style: normal;
  }
  .place + p {
    margin-top: 0.25rem;
  }
  @media (pointer: coarse) {
    .place a {
      display: inline-block;
      padding-block: 0.45rem;
    }
    .place,
    .place + p {
      margin-top: 0;
    }
  }
</style>
