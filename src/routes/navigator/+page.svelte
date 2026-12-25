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

  // The empty page around the lens leads out too. A drag that selects text can
  // end there, and is not a click on it.
  function onclick(e: MouseEvent) {
    if (focus.kind === "whole" || !(e.target instanceof Element)) return;
    if (e.target.closest("a, button, header, footer, .text") || !getSelection()?.isCollapsed) return;
    location.hash = outward;
  }
</script>

<svelte:window {onkeydown} {onclick} />

<svelte:head>
  <title>Navigator | {SITE.name}</title>
  <meta
    name="description"
    content="Move between the whole and its parts: THΞOS, its twelve sectors, and the projects inside them."
  />
</svelte:head>

<div class="shell">
  <div class="stage" class:inside={focus.kind !== "whole"}>
    <Lens sectors={data.sectors} projects={data.projects} {focus} {outward} />
  </div>

  <div class="text veil">
    {#if focus.kind !== "whole"}<nav aria-label="From the whole to this part">
      <ol class="path">
        <li><a href="#whole">{SITE.name}</a></li>
        {#if sector}
          <li style:--sector="var(--sector-{sector.number})">
            <a href="#{sector.slug}" aria-current={focus.kind === "sector" ? "location" : undefined}>{sector.title}</a>
          </li>
        {/if}
        {#if focus.kind === "project"}
          <li style:--sector="var(--sector-{focus.project.sector.number})"><a href="#{focus.project.id}" aria-current="location">{focus.project.name}</a></li>
        {/if}
      </ol>
    </nav>{/if}

    <h1 tabindex="-1" bind:this={heading}>{title}</h1>

    {#if focus.kind === "whole"}
      <p class="lede">
        One whole of twelve sectors, set on Metatron's cube, each a whole of its own projects. Enter a
        part; inside every project you find the twelve again.
      </p>
      <ol class="parts">
        {#each data.sectors as s (s.slug)}
          {@const n = count(s.slug)}
          <li style:--sector="var(--sector-{s.number})">
            <a href="#{s.slug}">{s.title}</a>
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
            <li style:--sector="var(--sector-{p.sector.number})"><a href="#{p.id}">{p.name}</a><ProjectEffects effects={p.effects} only={sector.slug} /></li>
          {/each}
        </ul>
      {:else}
        <p class="note">None yet. A project belongs here when this is the sector it helps most.</p>
      {/if}
      {#if visiting.length}
        <h2>Changed from elsewhere</h2>
        <ul class="list">
          {#each visiting as p (p.id)}
            <li style:--sector="var(--sector-{p.sector.number})">
              <a href="#{p.id}">{p.name}</a> <span class="note">in {p.sector.title}</span>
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

<style>
  .shell {
    display: grid;
    gap: 2rem;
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
  .path {
    display: flex;
    flex-wrap: wrap;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 0.95rem;
    font-style: italic;
  }
  .path li + li::before {
    content: "/";
    margin-inline: 0.5em;
    color: var(--muted);
  }
  .path a,
  .list a,
  .more a {
    color: var(--sector, var(--accent-ink));
  }
  .path [aria-current] {
    text-decoration: none;
  }
  h1 {
    margin-top: 0.5rem;
    font-size: clamp(2.1rem, 3.6vw, 3.2rem);
    text-wrap: balance;
  }
  h1:focus {
    outline: none;
  }
  h2 {
    margin-top: 1.8rem;
    font-size: 1.3rem;
  }
  .lede {
    margin-top: 0.9rem;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .parts {
    margin: 1.4rem 0 0;
    padding-left: 1.8em;
    line-height: 1.3;
  }
  .parts li + li {
    margin-top: 0.42em;
  }
  .parts li::marker {
    color: var(--sector);
    font-size: 0.85em;
  }
  .parts a {
    color: var(--sector);
    text-decoration: none;
  }
  .parts a:hover {
    text-decoration: underline;
  }
  .list {
    margin: 0.5rem 0 0;
    padding: 0;
    list-style: none;
  }
  .list > li + li {
    margin-top: 1rem;
  }
  .note {
    font-size: 0.9rem;
    font-style: italic;
    color: var(--muted);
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
  @media (min-width: 60rem) {
    .shell {
      grid-template-columns: minmax(0, 24rem) minmax(0, 1fr);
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
