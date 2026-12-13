<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import Prose from "$lib/components/Prose.svelte";
  import { SITE } from "$lib/content/manifest";

  let { data } = $props();
  const s = $derived(data.sector);
  const edit = $derived(s.edit);

  // Each sector turns the figure one twelfth of a circle.
  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = s.number;
  });
</script>

<svelte:head>
  <title>{s.title} | {SITE.name}</title>
  <meta
    name="description"
    content="{s.title}, sector {s.number} of the twelve sectors of THΞOS. {s.summary}"
  />
</svelte:head>

<article class="column">
  <p class="where"><a href="/sectors/">12 SECTors</a>, sector {s.number} of {data.sectors.length}</p>
  <header>
    <h1>{s.title}</h1>
    {#if s.summary}<p class="summary">{s.summary}</p>{/if}
  </header>

  {#if s.written}
    <div class="prose veil">
      <Prose parts={s.parts} />
    </div>
    <p class="edit"><a href={edit}>Suggest a change to this sector on GitHub</a></p>
  {:else}
    <div class="unwritten veil">
      <p>This sector has not been written yet.</p>
      <p>
        THΞOS is a living, open source proposal. If this is your field, you can
        <a href={edit}>write its first draft on GitHub</a>.
      </p>
    </div>
    <!-- A written sector links to the last chapter from its own text. -->
    <p class="build"><a href="/#invitation">How to build the first piece</a></p>
  {/if}

  <nav class="pager" aria-label="Neighbouring sectors">
    <a rel="prev" href="/sectors/{s.previous.slug}/">
      <span>Sector {s.previous.number}</span>
      {s.previous.title}
    </a>
    <a rel="next" href="/sectors/{s.next.slug}/">
      <span>Sector {s.next.number}</span>
      {s.next.title}
    </a>
  </nav>
</article>

<style>
  .where {
    font-size: 0.95rem;
    font-style: italic;
    color: var(--ink-soft);
  }
  header {
    margin: 0.6rem 0 3.2rem;
  }
  h1 {
    margin: 0;
    font-size: clamp(2.3rem, 5vw, 3.6rem);
  }
  .summary {
    margin: 1rem 0 0;
    font-size: 1.2rem;
    font-style: italic;
    line-height: 1.4;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .unwritten p + p {
    margin-top: 1em;
  }
  .edit,
  .build {
    margin-top: 3.5rem;
    font-size: 0.95rem;
  }
  .pager {
    margin-top: 5rem;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.5rem;
    padding-top: 1.4rem;
    border-top: 1px solid var(--line);
    line-height: 1.25;
  }
  .pager a {
    color: var(--ink);
    text-decoration: none;
  }
  .pager a:hover {
    color: var(--accent-ink);
  }
  .pager a[rel="next"] {
    text-align: right;
  }
  .pager span {
    display: block;
    margin-bottom: 0.2rem;
    font-size: 0.85rem;
    font-style: italic;
    color: var(--muted);
  }
</style>
