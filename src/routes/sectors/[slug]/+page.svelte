<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import Prose from "$lib/components/Prose.svelte";
  import { SITE } from "$lib/content/manifest";
  import ProjectEffects from "$lib/projects/ProjectEffects.svelte";
  import Status from "$lib/work/Status.svelte";

  let { data } = $props();
  const s = $derived(data.sector);
  const edit = $derived(s.edit);

  // Known projects have not joined, so they are told apart from those this sector already hosts.
  const hosts = $derived(data.projects.some((p) => !p.example && p.sector.slug === s.slug));
  const known = $derived(
    data.drafts === 1
      ? `${hosts ? "one more" : "the one"} known project in this sector`
      : `${hosts ? `${data.drafts} more` : `the ${data.drafts}`} known projects in this sector`,
  );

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
  <p class="crumb"><a href="/sectors/">12 SECTors</a>, sector {s.number} of {data.sectors.length}</p>
  <h1 class="detail-title">{s.title}</h1>

  <!-- One veil from the summary to the foot of the page: all of it is one run of text. -->
  <div class="veil">
    {#if s.summary}<p class="standfirst">{s.summary}</p>{/if}

    {#if s.written}
      <div class="body prose">
        <Prose parts={s.parts} />
      </div>
      {#if data.tool}
        {@const t = data.tool}
        <aside class="tool" aria-label="The tool to build first">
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
      <p class="aside"><a href={edit}>Suggest a change to this sector on GitHub</a></p>
    {:else}
      <div class="body unwritten">
        <p>This sector has not been written yet.</p>
        <p>
          THΞOS is a living, open source proposal. If this is your field, you can
          <a href={edit}>write its first draft on GitHub</a>.
        </p>
      </div>
      <!-- A written sector links to the last chapter from its own text. -->
      <p class="aside"><a href="/work/">How to build the first piece</a></p>
    {/if}

    {#if data.projects.length}
      <section class="projects" aria-labelledby="projects-title">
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

    {#if data.drafts}
      <p class="aside known">
        See <a href="/projects/drafts/#in-{s.slug}">{known}</a>.
        {#if data.drafts === 1}
          It has not joined yet; its effects are a draft.
        {:else}
          {hosts ? "These have not joined yet" : "None has joined yet"}; their effects are drafts.
        {/if}
      </p>
    {/if}

    <nav class="pager" aria-label="Neighbouring sectors">
      <a class="quiet-link" rel="prev" href="/sectors/{s.previous.slug}/" style:--sector="var(--sector-{s.previous.number})">
        <span>Sector {s.previous.number}</span>
        {s.previous.title}
      </a>
      <a class="quiet-link" rel="next" href="/sectors/{s.next.slug}/" style:--sector="var(--sector-{s.next.number})">
        <span>Sector {s.next.number}</span>
        {s.next.title}
      </a>
    </nav>
  </div>
</article>

<style>
  /* Enlarged text stops growing where "Infrastructure" would leave the screen. */
  h1 {
    font-size: min(var(--title-detail), 15vw);
  }
  .body {
    margin-top: 3.2rem;
  }
  .tool {
    margin-top: 2.6rem;
    padding: 1rem 1.15rem;
    border: 1px solid var(--line);
    border-left: 3px solid var(--sector);
    border-radius: var(--radius);
  }
  .tool p:first-child {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.3rem 1rem;
    font-size: var(--text-item);
  }
  .tool .lead {
    font-style: italic;
    color: var(--muted);
  }
  .tool .detail {
    margin-top: 0.4rem;
    font-size: var(--text-s);
    color: var(--ink-soft);
  }
  .known {
    margin-top: 2rem;
  }
  .projects {
    margin-top: 2.6rem;
  }
  .projects h2 {
    font-size: var(--text-h2);
  }
  .projects ul {
    margin: 0.8rem 0 0;
    padding: 0;
    list-style: none;
  }
  .projects li + li {
    margin-top: 1.1rem;
  }
  .unwritten p + p {
    margin-top: 1em;
  }
  /* Side by side on a phone; one above the other where enlarged text leaves no room. */
  .pager {
    margin-top: 5rem;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(7rem, 100%), 1fr));
    gap: 1.5rem;
    padding-top: 1.4rem;
    border-top: 1px solid var(--line);
    line-height: 1.25;
  }
  .projects a,
  .pager a {
    color: var(--sector);
  }
  .pager a[rel="next"] {
    text-align: right;
  }
  .pager span {
    display: block;
    margin-bottom: 0.2rem;
    font-size: var(--text-xs);
    font-style: italic;
    color: var(--muted);
  }
</style>
