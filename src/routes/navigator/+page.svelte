<script lang="ts">
  import { onMount } from "svelte";
  import { page } from "$app/state";
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE } from "$lib/content/manifest";
  import Lens from "$lib/projects/Lens.svelte";
  import { affecting } from "$lib/projects/model";
  import { focusOf, outwardOf } from "$lib/projects/nest";
  import ProjectEffects from "$lib/projects/ProjectEffects.svelte";

  let { data } = $props();

  // The address holds the place (#sector or #project), so Back and shared
  // links work. A prerendered page has no hash until it runs.
  let ready = $state(false);
  onMount(() => {
    ready = true;
  });
  const focus = $derived(focusOf(ready ? page.url.hash : "", data.sectors, data.projects));

  const sector = $derived(focus.kind === "whole" ? null : focus.sector);
  const touching = $derived(focus.kind === "sector" ? affecting(data.projects, focus.sector.slug) : []);
  const hosted = $derived(touching.filter((p) => p.sector.slug === sector?.slug));
  const visiting = $derived(touching.filter((p) => p.sector.slug !== sector?.slug));
  const count = (slug: string) => data.projects.filter((p) => p.sector.slug === slug).length;
  const outward = $derived(outwardOf(focus));
  const title = $derived(
    focus.kind === "whole" ? SITE.name : focus.kind === "project" ? focus.project.name : focus.sector.title,
  );

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = sector?.number ?? 0;
  });

  // Each step replaces the text, so start the reader at its top.
  let heading = $state<HTMLElement>();
  let shown: string | null = null;
  $effect(() => {
    const now = title;
    if (!ready) return;
    if (shown !== null && shown !== now) {
      heading?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    }
    shown = now;
  });

  function onkeydown(e: KeyboardEvent) {
    if (e.key === "Escape" && focus.kind !== "whole") location.hash = outward;
  }

  // The corners around the lens lead out too, as its cursor says there. The
  // rest of the page does not. A drag that selects text can end there, and is
  // not a click on it.
  function onclick(e: MouseEvent) {
    if (focus.kind === "whole" || !(e.target instanceof Element)) return;
    if (!e.target.closest(".stage") || e.target.closest("a") || !getSelection()?.isCollapsed) return;
    location.hash = outward;
  }
</script>

<svelte:window {onkeydown} {onclick} />

<svelte:head>
  <title>{focus.kind === "whole" ? "" : `${title} | `}Navigator | {SITE.name}</title>
  <meta
    name="description"
    content="Move between the whole and its parts: THΞOS, its twelve sectors, and the projects inside them."
  />
</svelte:head>

<div class="shell">
  <div class="stage" class:inside={focus.kind !== "whole"}>
    <Lens sectors={data.sectors} projects={data.projects} {focus} {outward} />
  </div>

  <div class="text">
    <nav class="crumb" aria-label="Out from here">
      {#if focus.kind === "whole"}
        <a href="/sectors/">12 SECTors</a>
      {:else if focus.kind === "sector"}
        <a href="#whole">{SITE.name}</a>, sector {focus.sector.number} of {data.sectors.length}
      {:else}
        <a href="#whole">{SITE.name}</a>, <a href={outward}>{focus.sector.title}</a>
      {/if}
    </nav>

    <h1 class="detail-title" tabindex="-1" bind:this={heading}>{title}</h1>

    <div class="veil">
      {#if focus.kind === "whole"}
        <p class="lede">
          One whole of twelve sectors, set on Metatron’s cube, each a whole of its own projects.
          {#if data.projects.length}
            Enter a part; inside every project you find the twelve again.
          {:else}
            Enter a part. No project has joined yet, but <a href="/projects/drafts/">{data.known} are known</a>.
          {/if}
        </p>
        <ol class="parts">
          {#each data.sectors as s (s.slug)}
            {@const n = count(s.slug)}
            <li style:--sector="var(--sector-{s.number})">
              <a class="quiet-link" href="#{s.slug}">{s.title}</a>
              {#if n}<span class="note">{n} {n === 1 ? "project" : "projects"}</span>{/if}
            </li>
          {/each}
        </ol>
      {:else if focus.kind === "sector"}
        {@const { sector } = focus}
        <p class="lede">{sector.summary}</p>
        <h2>Projects it hosts</h2>
        {#if hosted.length}
          <ul class="list">
            {#each hosted as p (p.id)}
              <li style:--sector="var(--sector-{p.sector.number})"><a class="quiet-link" href="#{p.id}">{p.name}</a><ProjectEffects effects={p.effects} only={sector.slug} /></li>
            {/each}
          </ul>
        {:else}
          <p class="note">None yet. A project belongs here when this is the sector it helps most.</p>
          <p class="known"><a href="/projects/drafts/#in-{sector.slug}">See the known projects that could join it</a></p>
        {/if}
        {#if visiting.length}
          <h2>Changed from elsewhere</h2>
          <ul class="list">
            {#each visiting as p (p.id)}
              <li style:--sector="var(--sector-{p.sector.number})">
                <a class="quiet-link" href="#{p.id}">{p.name}</a> <span class="note">in {p.sector.title}</span>
                <ProjectEffects effects={p.effects} only={sector.slug} />
              </li>
            {/each}
          </ul>
        {/if}
        <p class="more" style:--sector="var(--sector-{sector.number})"><a href="/sectors/{sector.slug}/">Read about this sector</a></p>
      {:else if focus.kind === "project"}
        {#if focus.project.description}<p class="lede">{focus.project.description}</p>{/if}
        {#if focus.project.place}<p class="note">{focus.project.place}</p>{/if}
        <h2>Its effect on the whole</h2>
        <ProjectEffects effects={focus.project.effects} href={(slug) => `#${slug}`} />
      {/if}

      {#if focus.kind === "project"}
        <p class="more" style:--sector="var(--sector-{focus.sector.number})"><a href={outward}>Out to {focus.sector.title}</a></p>
      {:else if focus.kind === "sector"}
        <p class="more"><a href={outward}>Out to {SITE.name}</a></p>
      {/if}
      {#if focus.kind !== "sector" && data.projects.length}
        <p class="note key">Each sector has its colour. A solid edge or line helps it, a dashed one harms it.</p>
      {/if}
      {#if data.source === "seed"}
        <p class="note preview" role="note">Preview: these projects are invented examples.</p>
      {/if}
    </div>
  </div>
</div>

<style>
  .shell {
    display: grid;
    gap: 2rem;
    /* Tighter than --page-top: the circle needs the height of the screen. */
    padding: calc(var(--head) + 1rem) var(--gutter) 2rem;
  }
  .stage {
    z-index: 1;
    width: min(100%, 62vh);
    margin-inline: auto;
  }
  .inside {
    cursor: zoom-out;
  }
  .text {
    min-width: 0;
    max-width: var(--measure);
  }
  h1:focus {
    outline: none;
  }
  h2 {
    margin-top: 1.8rem;
    font-size: var(--text-h2);
  }
  .parts {
    margin: 1.1rem 0 0;
    padding-left: 1.8em;
    line-height: 1.3;
  }
  .parts li + li {
    margin-top: 0.3em;
  }
  .parts li::marker {
    color: var(--sector);
    font-size: 0.85em;
  }
  .parts a,
  .list a,
  .more a {
    color: var(--sector, var(--accent-ink));
  }
  .list {
    margin: 0.5rem 0 0;
    padding: 0;
    list-style: none;
  }
  .list > li + li {
    margin-top: 1rem;
  }
  .lede + .note,
  h2 + .note {
    margin-top: 0.5rem;
  }
  .known {
    margin-top: 0.5rem;
  }
  .more {
    margin-top: 1.4rem;
  }
  .more + .more {
    margin-top: 0.4rem;
  }
  .key,
  .preview {
    margin-top: 1.6rem;
  }
  /* A finger's height for the links that stand in lists. */
  @media (pointer: coarse) {
    .parts a,
    .list li > a,
    .known a,
    .more a {
      display: inline-block;
      padding-block: 0.45rem;
    }
    .parts li + li,
    .more + .more {
      margin-top: 0;
    }
    .list > li + li {
      margin-top: 0.5rem;
    }
  }
  /* Two columns only where the circle beside the text is still large enough for the names. */
  @media (min-width: 72rem) {
    .shell {
      grid-template-columns: minmax(0, 20rem) minmax(0, 1fr);
      gap: clamp(2rem, 5vw, 5rem);
      align-items: start;
      padding-top: calc(var(--head) + 2rem);
    }
    .text {
      order: -1;
    }
    .stage {
      position: sticky;
      top: calc(var(--head) + 1.5rem);
      width: min(100%, calc(100vh - var(--head) - 3.5rem));
    }
  }
</style>
