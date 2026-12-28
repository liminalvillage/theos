<script lang="ts">
  import { afterNavigate } from "$app/navigation";
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE } from "$lib/content/manifest";
  import ProjectEffects from "$lib/projects/ProjectEffects.svelte";
  import { MAX_EFFECT } from "$lib/projects/profile.js";

  let { data } = $props();
  const groups = $derived(
    data.sectors.map((s) => ({ ...s, works: data.works.filter((p) => p.sector.slug === s.slug) })).filter((s) => s.works.length),
  );

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = 0;
  });

  // The groups are closed at first. One opens when the address names it or a
  // project in it. The browser may already have scrolled to the closed group,
  // so scroll again; a group that is open needs nothing.
  function reveal(scroll: (target: HTMLElement) => void) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const group = target?.closest("details");
    if (!target || !group || group.open) return;
    group.open = true;
    scroll(target);
  }
  // A moment after a navigation SvelteKit puts the page back where it was, and
  // a glide the browser had begun may carry it past. So a scroll made during a
  // navigation is made once more after the next frame.
  function land(scroll: () => void) {
    scroll();
    requestAnimationFrame(() => setTimeout(scroll));
  }
  afterNavigate(() => reveal((target) => land(() => target.scrollIntoView({ behavior: "instant" }))));

  const groupOf = (slug: string) => document.getElementById(`in-${slug}`)?.closest("details");
  /** For a link already followed once: the address does not change, so nothing else would open the group. */
  const open = (slug: string) => groupOf(slug)?.setAttribute("open", "");

  // Back to this page finds the same groups open, and the reader's place in them.
  export const snapshot = {
    capture: () => ({ open: groups.map((g) => g.slug).filter((slug) => groupOf(slug)?.open), top: scrollY }),
    restore: (was: { open: string[]; top: number }) => {
      was.open.forEach(open);
      land(() => scrollTo({ top: was.top, behavior: "instant" }));
    },
  };
</script>

<svelte:window onhashchange={() => reveal((target) => target.scrollIntoView())} />

<svelte:head>
  <title>Drafts | {SITE.name}</title>
  <meta
    name="description"
    content="Projects that are known but have not joined THΞOS, each with a draft of its effect on the twelve sectors, read from outside until its own people confirm or correct it."
  />
  <link rel="alternate" type="application/json" href="/projects.json" title="THΞOS projects as JSON" />
</svelte:head>

{#snippet project(p: (typeof data.works)[number])}
  <article id={p.id}>
    <h3>{p.name}</h3>
    <!-- The same few words stand under every project, so each link is named for its own. -->
    <p class="place note">
      {#if p.map}{@const place = p.place ?? "See where it is"}<a
          href={p.map}
          rel="noopener"
          aria-label="{p.name}: {place}, on OpenStreetMap">{place}</a
        >{:else}{p.place}{/if}{#each p.films as id, i (id)}{@const film = p.films.length > 1 ? `film ${i + 1}` : "the film"}{" · "}<a
          href="https://www.youtube.com/watch?v={id}"
          rel="noopener"
          aria-label="{p.name}: {film}, on YouTube">{film}</a
        >{/each}{#if p.url}{@const site = p.origin === "root" ? "its own site" : "more about it"}{" · "}<a
          href={p.url}
          rel="noopener"
          aria-label="{p.name}: {site}">{site}</a
        >{/if}{#if !p.draft}{" · "}told by its own people{/if}
    </p>
    {#if p.description}<p>{p.description.charAt(0).toUpperCase() + p.description.slice(1)}.</p>{/if}
    <ProjectEffects effects={p.effects} />
  </article>
{/snippet}

<div class="column page">
  <p class="crumb"><a href="/sectors/">12 SECTors</a>, <a href="/projects/">Projects</a></p>
  <h1 class="page-title">Drafts</h1>
  <div class="veil">
    <p class="lede">
      Projects that are known but have not joined. Each has its own effect on the twelve sectors, from −{MAX_EFFECT} to
      +{MAX_EFFECT}, like every project. Here that effect is a draft: read from outside, from what the project says of
      itself in public, and kept modest where little is said.
    </p>
    <p class="more">
      A draft stands until the project’s own people confirm or correct it. If one of these is yours,
      <a href={data.propose}>tell its effects yourself</a>: a steward reads it, the sector it helps most hosts it, and
      your own words replace the draft.
    </p>
    <p class="more">
      See them all <a href="/map/">on the map</a>. Below, the name of a place opens OpenStreetMap, and films and
      sites open elsewhere on the web.
    </p>
    <nav id="list" aria-label="On this page">
      <ul class="jump">
        <li><a class="quiet-link" href="#roots">The roots</a> <span class="note">{data.roots.length}</span></li>
        {#each groups as g (g.slug)}
          <li style:--sector="var(--sector-{g.number})">
            <a class="quiet-link" href="#in-{g.slug}" onclick={() => open(g.slug)}>{g.title}</a>
            <span class="note">{g.works.length}</span>
          </li>
        {/each}
      </ul>
    </nav>
  </div>

  <section aria-labelledby="roots">
    <h2 id="roots">The roots</h2>
    <div class="veil">
      <p class="note">
        The ground THΞOS grows from, in {data.ground.where}, held by
        <a href={data.ground.host.url} rel="noopener">{data.ground.host.name}</a>.
      </p>
      {#each data.roots as p (p.id)}
        {@render project(p)}
      {/each}
    </div>
  </section>

  <section aria-labelledby="elsewhere">
    <h2 id="elsewhere">Elsewhere on the Earth</h2>
    <!-- One veil for the index and whatever is open in it. -->
    <div class="veil">
      <p class="more">
        {data.works.length} works of regeneration, each with a film about it, gathered by {data.elsewhere.by} at
        <a href={data.elsewhere.source} rel="noopener">regen.earth</a>. Each stands under the sector it is read as
        helping most. Open a sector to see its works.
      </p>
      <div class="groups">
        {#each groups as g (g.slug)}
          <details style:--sector="var(--sector-{g.number})">
            <summary>
              <h2 id="in-{g.slug}">{g.title}</h2>
              <span class="note">{g.works.length}<span class="sr-only">{g.works.length === 1 ? " work" : " works"}</span></span>
            </summary>
            {#each g.works as p (p.id)}
              {@render project(p)}
            {/each}
            <p class="back"><a href="#list">Back to the list of sectors</a></p>
          </details>
        {/each}
      </div>
    </div>
  </section>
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
    color: var(--sector, var(--ink));
    font-size: var(--text-h2);
  }
  h2 + .veil {
    margin-top: 0.7rem;
  }
  .jump {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 1.2rem;
    margin: 1.4rem 0 0;
    padding: 0;
    list-style: none;
  }
  .jump a {
    color: var(--sector, var(--accent-ink));
  }

  /* The sectors as an index: a row for each, which opens on its works. */
  .groups {
    margin-top: 2rem;
    /* Otherwise the browser holds the rows below in place while a group opens above them. */
    overflow-anchor: none;
  }
  details {
    border-top: 1px solid var(--line);
  }
  details:last-child {
    border-bottom: 1px solid var(--line);
  }
  /* The next row stands clear of the works above it. */
  details[open] {
    padding-bottom: 2.4rem;
  }
  summary {
    display: flex;
    align-items: baseline;
    gap: 0.7rem;
    padding: 0.55rem 0.3rem 0.65rem 0;
    list-style: none;
    cursor: pointer;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  /* A small angle, down while closed and up while open. */
  summary::after {
    content: "";
    flex: none;
    align-self: center;
    width: 0.45rem;
    height: 0.45rem;
    margin-left: auto;
    border: solid var(--muted);
    border-width: 0 1.5px 1.5px 0;
    transform: translateY(-25%) rotate(45deg);
    transition: transform var(--fade);
  }
  details[open] > summary::after {
    transform: translateY(25%) rotate(-135deg);
  }
  summary:hover::after {
    border-color: var(--sector);
  }
  summary:hover h2 {
    text-decoration: underline;
    text-decoration-thickness: 0.04em;
    text-underline-offset: 0.18em;
  }
  .back {
    margin-top: 2.6rem;
    font-size: var(--text-s);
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
  /* A thousand arrows would say what the text above the list says once. */
  .place a[href^="http"] {
    padding-inline-end: 0;
  }
  .place a[href^="http"]::after {
    content: none;
  }

  /* On a phone the longest sector still fits on its row. */
  @media (max-width: 34rem) {
    summary h2 {
      font-size: var(--text-h3);
    }
  }
  /* A finger's height for the links that stand in lists. */
  @media (pointer: coarse) {
    .jump a,
    .place a,
    .back a {
      display: inline-block;
      padding-block: 0.45rem;
    }
    .jump {
      row-gap: 0;
    }
    .place,
    .place + p {
      margin-top: 0;
    }
    summary {
      min-height: 44px;
    }
  }
</style>
