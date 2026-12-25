<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE } from "$lib/content/manifest";
  import CopyPrompt from "$lib/work/CopyPrompt.svelte";
  import FindPart from "$lib/work/FindPart.svelte";
  import Status from "$lib/work/Status.svelte";
  import WorkWheel from "$lib/work/WorkWheel.svelte";
  import { TRACKS } from "$lib/work/model";

  let { data } = $props();
  let readyOnly = $state(false);

  const t = $derived(data.tally);
  const tools = $derived(
    data.quests
      .filter((q) => q.track === "tool" && q.sector)
      .map((q) => ({ id: q.id, title: q.title, number: q.sector!.number, phase: q.phase, feeds: q.feeds })),
  );
  const shown = $derived(readyOnly ? data.quests.filter((q) => q.ready) : data.quests);
  const groups = $derived(
    TRACKS.map((track) => ({ ...track, quests: shown.filter((q) => q.track === track.key) })).filter(
      (g) => g.quests.length,
    ),
  );
  const pointer = $derived(`Read ${data.site}/llms.txt and help me contribute to ${SITE.name}.`);
  const updated = $derived(
    new Date(data.fetchedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
  );

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = 0;
  });
</script>

<svelte:head>
  <title>Work | {SITE.name}</title>
  <meta
    name="description"
    content="The open plan of work for THΞOS: what is being built, what is open, and how a person or their AI assistant can take part."
  />
  <link rel="alternate" type="application/json" href="/work.json" title="THΞOS Work as JSON" />
  <link rel="alternate" type="text/markdown" href="/contribute.md" title="How to contribute, for AI assistants" />
</svelte:head>

<div class="column">
  <h1>Work</h1>
  <p class="lede">
    Everything THΞOS still needs, in one open plan: twelve small tools, a few open questions, and
    the writing around them. Anyone can take a piece, alone or with an AI assistant.
  </p>

  {#if data.source === "seed"}
    <p class="preview veil" role="note">
      <strong>Preview.</strong> This is the first list of quests. It has not been written to the
      THΞOS holon yet, so nobody has claimed anything and every status is a placeholder.
    </p>
  {/if}

  <section class="find veil" id="part" aria-labelledby="part-title">
    <h2 id="part-title">Find your part</h2>
    <FindPart moves={data.moves} site={data.site} repo={data.repo} />
  </section>

  <section class="start veil" aria-labelledby="start-title">
    <h2 id="start-title">Or let your assistant find it</h2>
    <p>Paste this into Claude, ChatGPT or any assistant that can read web pages:</p>
    <CopyPrompt text={pointer} />
    <p class="small">
      It will read <a href="/contribute.md">how contributing works</a> and
      <a href="/next.json">what can be done now</a>, ask where you live and what you can give, and
      carry its half of the work while you do yours. When you finish, the two of you leave the next
      step for whoever comes after.
    </p>
  </section>

  <section class="state" aria-labelledby="state-title">
    <h2 id="state-title">Where it stands</h2>
    <dl class="tally">
      <div><dt>open</dt><dd>{t.open}</dd></div>
      <div><dt>being worked on</dt><dd>{t.active}</dd></div>
      <div><dt>blocked</dt><dd>{t.blocked}</dd></div>
      <div><dt>done</dt><dd>{t.done}</dd></div>
      <div><dt>builds reported</dt><dd>{t.builds}</dd></div>
    </dl>
    {#if tools.length}
      <figure>
        <WorkWheel {tools} count={data.sectorCount} />
        <figcaption>
          The twelve tools, one for each sector, numbered as the sectors are. A filled wedge is done,
          a half-filled one is being built. The lines in the middle show which tool passes its lists to
          which.
        </figcaption>
      </figure>
    {/if}
    <p class="small">
      Updated {updated}{data.holon ? `, from the Holons holon ${data.holon}` : ""}. The site is rebuilt
      when work is claimed or reported.
    </p>
  </section>

  <div class="board">
    <div class="filter">
      <label><input type="checkbox" bind:checked={readyOnly} /> Show only quests that can start now ({t.ready})</label>
    </div>

    {#each groups as g (g.key)}
      <section class="track" aria-labelledby="track-{g.key}">
        <h2 id="track-{g.key}">{g.label}</h2>
        <p class="blurb">{g.blurb}</p>
        <ul class="quests veil">
          {#each g.quests as q (q.id)}
            <li>
              <a class="title" href="/work/{q.id}/">{q.title}</a>
              <Status phase={q.phase} label={q.status.label} />
              <p class="meta">
                {#if q.sector}<span>Sector {q.sector.number}, {q.sector.title}</span>{/if}
                {#if q.difficulty === "first"}<span class="first">good first quest</span>{/if}
                {#if q.waitingOn.length}<span>waits on {q.waitingOn.length === 1 ? "one other quest" : `${q.waitingOn.length} others`}</span>{/if}
                {#if q.people.length}<span>{q.people.length === 1 ? "1 person" : `${q.people.length} people`} on it</span>{/if}
                {#if q.builds.length}<span>{q.builds.length === 1 ? "1 build" : `${q.builds.length} builds`}</span>{/if}
              </p>
            </li>
          {/each}
        </ul>
      </section>
    {:else}
      <p>No quest can start right now: every open one waits on another.</p>
    {/each}

    <p class="propose">
      Something missing? <a href={data.propose}>Propose a quest</a>.
    </p>
  </div>
</div>

<style>
  h1 {
    font-size: clamp(2.6rem, 6vw, 4.2rem);
  }
  h2 {
    font-size: clamp(1.6rem, 3.4vw, 2.2rem);
  }
  .lede {
    margin-top: 1.1rem;
    font-size: 1.2rem;
    line-height: 1.4;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .preview {
    margin-top: 2rem;
    padding-left: 0.9rem;
    border-left: 2px dashed var(--muted);
    font-size: 0.95rem;
    color: var(--ink-soft);
  }
  .find,
  .start,
  .state {
    margin-top: 3.5rem;
  }
  .find h2,
  .start h2,
  .state h2 {
    margin-bottom: 1rem;
  }
  .start > p {
    margin-bottom: 0.8rem;
  }
  .small {
    margin-top: 0.9rem;
    font-size: 0.92rem;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .tally {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem 1.8rem;
    margin: 0 0 1.5rem;
  }
  .tally div {
    display: flex;
    flex-direction: column-reverse;
  }
  .tally dd {
    margin: 0;
    font-size: 2rem;
    line-height: 1;
    color: var(--accent-ink);
    font-variant-numeric: lining-nums tabular-nums;
  }
  .tally dt {
    font-size: 0.85rem;
    font-style: italic;
    color: var(--muted);
  }
  figure {
    margin: 0;
  }
  figcaption {
    margin-top: 0.7rem;
    font-size: 0.88rem;
    font-style: italic;
    color: var(--muted);
    text-wrap: pretty;
  }
  .board {
    margin-top: 4rem;
  }
  .filter {
    font-size: 0.95rem;
    color: var(--ink-soft);
  }
  .filter input {
    accent-color: var(--accent);
    margin-right: 0.35em;
  }
  .track {
    margin-top: 3rem;
  }
  .blurb {
    margin-top: 0.4rem;
    font-style: italic;
    color: var(--ink-soft);
  }
  .quests {
    list-style: none;
    margin: 1.4rem 0 0;
    padding: 0;
  }
  .quests li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.1rem 1rem;
    padding: 0.75rem 0;
    border-top: 1px solid var(--line);
  }
  .title {
    font-size: 1.12rem;
    color: var(--ink);
    text-decoration: none;
  }
  .title:hover {
    color: var(--accent-ink);
    text-decoration: underline;
    text-decoration-thickness: 0.06em;
  }
  .meta {
    flex-basis: 100%;
    margin: 0;
    font-size: 0.85rem;
    color: var(--muted);
  }
  .meta:empty {
    display: none;
  }
  .meta span + span::before {
    content: " · ";
  }
  .first {
    color: var(--accent-ink);
  }
  .propose {
    margin-top: 3rem;
    font-size: 0.95rem;
  }
</style>
