<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE, editUrl } from "$lib/content/manifest";

  let { data } = $props();
  const s = $derived(data.sector);
  const edit = $derived(editUrl(`sectors/${s.slug}.md`));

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
    content="{s.title}: sector {s.number} of the twelve sectors of THΞOS, the Holonic Earth Operating System."
  />
</svelte:head>

<article class="column">
  <p class="where"><a href="/sectors/">12 SECTors</a>, sector {s.number} of {data.sectors.length}</p>
  <h1>{s.title}</h1>

  {#if s.written}
    <div class="prose veil">
      {@html s.html}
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
  h1 {
    margin: 0.6rem 0 3.2rem;
    font-size: clamp(2.3rem, 5vw, 3.6rem);
  }
  .unwritten p + p {
    margin-top: 1em;
  }
  .edit {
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
