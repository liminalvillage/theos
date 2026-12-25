<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import Prose from "$lib/components/Prose.svelte";
  import { SITE } from "$lib/content/manifest";
  import ProjectEffects from "$lib/projects/ProjectEffects.svelte";
  import Status from "$lib/work/Status.svelte";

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

<article class="column" style:--sector="var(--sector-{s.number})">
  <p class="where"><a href="/sectors/">12 SECTors</a>, sector {s.number} of {data.sectors.length}</p>
  <header>
    <h1>{s.title}</h1>
    {#if s.summary}<p class="summary">{s.summary}</p>{/if}
  </header>

  {#if s.written}
    <div class="prose veil">
      <Prose parts={s.parts} />
    </div>
    {#if data.tool}
      {@const t = data.tool}
      <aside class="tool veil" aria-label="The tool to build first">
        <p>
          <span class="lead">Build this first:</span>
          <a href="/work/{t.id}/">{t.title}</a>
          <Status phase={t.phase} label={t.status} />
        </p>
        <p class="detail">
          {#if t.builds.length}
            Built in {t.builds.length === 1 ? "one place" : `${t.builds.length} places`}{t.builds[0].place
              ? `, first in ${t.builds[0].place}`
              : ""}; another place can always build its own.
          {:else if t.people}
            {t.people === 1 ? "One person is" : `${t.people} people are`} on it. Not built yet.
          {:else}
            Not built yet, and nobody has claimed it.
          {/if}
          <a href="/work/{t.id}/">See the quest and take part</a>.
        </p>
      </aside>
    {/if}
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
    <p class="build"><a href="/work/">How to build the first piece</a></p>
  {/if}

  {#if data.projects.length}
    <section class="projects veil" aria-labelledby="projects-title">
      <h2 id="projects-title">Projects that affect this sector</h2>
      <ul>
        {#each data.projects as p (p.id)}
          <li>
            <a href="/projects/#{p.id}" style:--sector="var(--sector-{p.sector.number})">{p.name}</a>{#if p.example}<span class="note">, an example</span>{/if}
            <ProjectEffects effects={p.effects} only={s.slug} />
            <p class="note">
              {p.sector.slug === s.slug ? "Hosted by this sector" : `Hosted by ${p.sector.title}`}
            </p>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  <nav class="pager" aria-label="Neighbouring sectors">
    <a rel="prev" href="/sectors/{s.previous.slug}/" style:--sector="var(--sector-{s.previous.number})">
      <span>Sector {s.previous.number}</span>
      {s.previous.title}
    </a>
    <a rel="next" href="/sectors/{s.next.slug}/" style:--sector="var(--sector-{s.next.number})">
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
  .tool {
    margin-top: 2.6rem;
    padding: 1rem 1.15rem;
    border: 1px solid var(--line);
    border-left: 3px solid var(--sector);
    border-radius: 0.4rem;
  }
  .tool p:first-child {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.3rem 1rem;
    font-size: 1.1rem;
  }
  .tool .lead {
    font-style: italic;
    color: var(--muted);
  }
  .tool .detail {
    margin-top: 0.4rem;
    font-size: 0.95rem;
    color: var(--ink-soft);
  }
  .projects {
    margin-top: 2.6rem;
  }
  .projects h2 {
    font-size: 1.5rem;
  }
  .projects ul {
    margin: 0.8rem 0 0;
    padding: 0;
    list-style: none;
  }
  .projects li + li {
    margin-top: 1.1rem;
  }
  .note {
    font-size: 0.9rem;
    font-style: italic;
    color: var(--muted);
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
  .projects a,
  .pager a {
    color: var(--sector);
  }
  .pager a {
    text-decoration: none;
  }
  .pager a:hover {
    text-decoration: underline;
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
