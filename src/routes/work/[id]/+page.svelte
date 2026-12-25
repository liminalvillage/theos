<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE } from "$lib/content/manifest";
  import CopyPrompt from "$lib/work/CopyPrompt.svelte";
  import Status from "$lib/work/Status.svelte";
  import { TRACKS } from "$lib/work/model";

  let { data } = $props();
  const q = $derived(data.quest);
  const track = $derived(TRACKS.find((t) => t.key === q.track)?.label ?? q.track);
  const difficulty = $derived(
    q.difficulty ? { first: "A good first quest", some: "Some experience helps", deep: "Deep work" }[q.difficulty] : null,
  );

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = q.sector?.number ?? 0;
  });
</script>

<svelte:head>
  <title>{q.title} | Work | {SITE.name}</title>
  <meta name="description" content="{q.title}: a quest of THΞOS Work, {q.status.label.toLowerCase()}." />
  <link rel="alternate" type="text/markdown" href="/work/{q.id}.md" title="This quest as Markdown" />
</svelte:head>

<article class="column">
  <p class="where"><a href="/work/">Work</a>, {track}</p>
  <header>
    <h1>{q.title}</h1>
    <p class="facts">
      <Status phase={q.phase} label={q.status.label} />
      {#if q.ready}<span>ready to start</span>{/if}
      {#if difficulty}<span>{difficulty}</span>{/if}
      {#if q.sector}<span><a href="/sectors/{q.sector.slug}/">Sector {q.sector.number}, {q.sector.title}</a></span>{/if}
    </p>
  </header>

  {#if data.source === "seed"}
    <p class="preview" role="note">
      <strong>Preview.</strong> This quest is not in the THΞOS holon yet; its status is a placeholder.
    </p>
  {/if}

  <div class="prose veil">
    {@html q.description}
  </div>

  {#if q.skills.length}
    <p class="skills"><span>Skills that help:</span> {q.skills.join(", ")}</p>
  {/if}

  {#if data.dependencies.length || data.feeds.length || data.fedBy.length}
    <section class="links veil" aria-labelledby="links-title">
      <h2 id="links-title">How it connects</h2>
      {#if data.dependencies.length}
        <h3>Needs first</h3>
        <ul>
          {#each data.dependencies as d (d.id)}
            <li><a href="/work/{d.id}/">{d.title}</a> <Status phase={d.phase} label={d.status} /></li>
          {/each}
        </ul>
      {/if}
      {#if data.fedBy.length}
        <h3>Takes lists from</h3>
        <ul>
          {#each data.fedBy as d (d.id)}
            <li><a href="/work/{d.id}/">{d.title}</a> <Status phase={d.phase} label={d.status} /></li>
          {/each}
        </ul>
      {/if}
      {#if data.feeds.length}
        <h3>Passes its lists to</h3>
        <ul>
          {#each data.feeds as d (d.id)}
            <li><a href="/work/{d.id}/">{d.title}</a> <Status phase={d.phase} label={d.status} /></li>
          {/each}
        </ul>
      {/if}
    </section>
  {/if}

  <section class="who veil" aria-labelledby="who-title">
    <h2 id="who-title">Who is on it</h2>
    {#if q.people.length}
      <p>{q.people.join(", ")}</p>
    {:else}
      <p>Nobody yet.</p>
    {/if}
    {#if q.builds.length}
      <h3>Builds</h3>
      <ul>
        {#each q.builds as b (b.repo)}
          <li>
            <a href={b.repo} rel="noopener">{b.repo.replace(/^https?:\/\//, "")}</a>{b.place ? `, in ${b.place}` : ""}{b.by
              ? `, by ${b.by}`
              : ""}{#if b.demo}, <a href={b.demo} rel="noopener">try it</a>{/if}
          </li>
        {/each}
      </ul>
    {/if}
    {#if q.issue}<p class="small"><a href={q.issue} rel="noopener">The conversation about this quest</a></p>{/if}
  </section>

  <section class="act" aria-labelledby="act-title">
    <h2 id="act-title">Take part</h2>
    <dl class="halves">
      <div><dt>Your half</dt><dd>{data.halves.person}</dd></div>
      <div><dt>Your assistant’s half</dt><dd>{data.halves.assistant}</dd></div>
    </dl>
    <p>To start with an AI assistant, paste:</p>
    <CopyPrompt text={data.prompt} />
    <p class="actions">
      <a class="button" href={data.act.href}>{data.act.label}</a>
      <a href={data.links.build}>Report a build</a>
      <a href={data.links.blocker}>Report a blocker</a>
    </p>
    <p class="small">
      Each link opens an issue on GitHub, already filled in with this quest. A claim puts your GitHub
      name on this page within minutes; close the issue to let the quest go. A build joins the plan
      once a steward accepts it. <a href="/contribute.md">How contributing works</a>.
    </p>
  </section>
</article>

<style>
  .where {
    font-size: 0.95rem;
    font-style: italic;
    color: var(--ink-soft);
  }
  header {
    margin: 0.6rem 0 2.6rem;
  }
  h1 {
    margin: 0;
    font-size: clamp(2.2rem, 5vw, 3.4rem);
  }
  h2 {
    font-size: 1.6rem;
    margin-bottom: 0.8rem;
  }
  h3 {
    margin: 1.2rem 0 0.4rem;
    font-size: 1rem;
    font-style: italic;
    font-weight: 400;
    color: var(--muted);
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.3rem 1.1rem;
    margin-top: 0.9rem;
    font-size: 0.9rem;
    color: var(--ink-soft);
  }
  .preview {
    margin-bottom: 2rem;
    padding-left: 0.9rem;
    border-left: 2px dashed var(--muted);
    font-size: 0.95rem;
    color: var(--ink-soft);
  }
  .skills {
    margin-top: 1.6rem;
    font-size: 0.95rem;
    color: var(--ink-soft);
  }
  .skills span {
    font-style: italic;
    color: var(--muted);
  }
  .links,
  .who,
  .act {
    margin-top: 3.5rem;
  }
  ul {
    margin: 0;
    padding-left: 1.1em;
  }
  li + li {
    margin-top: 0.35em;
  }
  li::marker {
    color: var(--accent);
  }
  .halves {
    margin: 0 0 1.6rem;
  }
  .halves div + div {
    margin-top: 0.8rem;
  }
  .halves dt {
    font-style: italic;
    color: var(--muted);
  }
  .halves dd {
    margin: 0;
  }
  .act > p:first-of-type {
    margin-bottom: 0.8rem;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.8rem 1.4rem;
    margin-top: 1.6rem;
  }
  .small {
    margin-top: 1rem;
    font-size: 0.92rem;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
</style>
