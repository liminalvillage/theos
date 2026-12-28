<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE } from "$lib/content/manifest";
  import CopyPrompt from "$lib/work/CopyPrompt.svelte";
  import FindPart from "$lib/work/FindPart.svelte";
  import Status from "$lib/work/Status.svelte";
  import WorkWheel from "$lib/work/WorkWheel.svelte";
  import { TRACKS } from "$lib/work/model";
  import { entryPrompt, FIRST_OFFER, type Offer } from "$lib/work/moves";
  import type { Snapshot } from "./$types";

  let { data } = $props();
  let readyOnly = $state(false);
  let offer = $state<Offer>({ ...FIRST_OFFER });
  let skipped = $state(0);

  // Coming back from a quest finds the page as it was left.
  export const snapshot: Snapshot<{ readyOnly: boolean; offer: Offer; skipped: number }> = {
    capture: () => ({ readyOnly, offer: $state.snapshot(offer), skipped }),
    restore: (was) => ({ readyOnly, offer, skipped } = was),
  };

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
  const pointer = $derived(entryPrompt(data.site));
  const updated = $derived(
    new Date(data.fetchedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
  );

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = 0;
  });
</script>

<svelte:head>
  <title>Contribute | {SITE.name}</title>
  <meta
    name="description"
    content="The open plan of work for THΞOS: what is being built, what is open, and how a person or their AI assistant can take part."
  />
  <link rel="alternate" type="application/json" href="/work.json" title="THΞOS Work as JSON" />
  <link rel="alternate" type="text/markdown" href="/contribute.md" title="How to contribute, for AI assistants" />
</svelte:head>

<div class="column">
  <h1 class="page-title">Contribute</h1>
  <div class="veil">
    <p class="lede">
      Everything THΞOS still needs, in one open plan: twelve small tools, a few open questions, and
      the writing around them. Anyone can take a piece, alone or with an AI assistant. Find your part
      here, or <a href="#all">see all {data.quests.length} quests</a>.
    </p>

    {#if data.source === "seed"}
      <p class="preview" role="note">
        <strong>Preview.</strong> This is the first list of quests. It has not been written to the
        THΞOS holon yet, so nobody has claimed anything and every status is a placeholder.
      </p>
    {/if}
  </div>

  <section class="part" id="part" aria-labelledby="part-title">
    <h2 id="part-title">Find your part</h2>
    <!-- One veil for both ways to find it. -->
    <div class="veil">
      <FindPart moves={data.moves} site={data.site} repo={data.repo} bind:offer bind:skipped />

      <section class="start" aria-labelledby="start-title">
        <h2 id="start-title">Or let your assistant find it</h2>
        <p>
          Whatever you can do and whatever you have, this is the way in. Paste it into Claude, ChatGPT or
          any assistant that can read web pages, best of all one that already knows you:
        </p>
        <CopyPrompt text={pointer} />
        <p class="small">
          It starts from what it remembers of you: what you can do, and what you have or can reach. It
          shows you both lists, and they stay between the two of you. Then it reads
          <a href="/contribute.md">the instructions written for assistants (plain text)</a> and
          <a href="/next.json">what is needed now (data)</a>, and finds the quest or project that needs
          what you bring. If nothing does, it helps you propose the one that is missing. Nothing is sent
          before you have read it.
        </p>
      </section>
    </div>
  </section>

  <section class="part" id="all" aria-labelledby="all-title">
    <h2 id="all-title">All the quests</h2>
    <div class="veil">
      <p class="filter">
        <label><input type="checkbox" bind:checked={readyOnly} /> Show only quests that can start now ({t.ready})</label>
      </p>

      {#each groups as g (g.key)}
        <section class="track" aria-labelledby="track-{g.key}">
          <h3 id="track-{g.key}">{g.label}</h3>
          <p class="blurb">{g.blurb}</p>
          <ul class="quests">
            {#each g.quests as q (q.id)}
              <li>
                <a class="title quiet-link ink" href="/work/{q.id}/">{q.title}</a>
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

      <p class="aside">
        Something missing? <a href={data.propose}>Propose a quest</a>, or
        <a href={data.proposeProject}>a project</a> that you run or could start.
      </p>
    </div>
  </section>

  <section class="part" aria-labelledby="state-title">
    <h2 id="state-title">Where it stands</h2>
    <div class="veil">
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
            a tinted one is being built. The lines in the middle show which tool passes its lists to
            which.
          </figcaption>
        </figure>
      {/if}
      <p class="small">
        Updated {updated}{data.holon ? `, from the Holons holon ${data.holon}` : ""}. The site is rebuilt
        when work is claimed or reported.
      </p>
    </div>
  </section>
</div>

<style>
  h2 {
    margin-bottom: 1rem;
    font-size: var(--title-section);
  }
  /* On a narrow screen the section's own title shrinks, so this stays a step below it. */
  h3 {
    font-size: min(var(--text-h2), calc(var(--title-section) * 0.8));
  }  .part,
  .start {
    margin-top: 3.5rem;
  }
  .start > p {
    margin-bottom: 0.8rem;
  }
  .small {
    margin-top: 0.9rem;
    font-size: var(--text-note);
    color: var(--ink-soft);
    text-wrap: pretty;
    /* The holon's id is one long word. */
    overflow-wrap: anywhere;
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
  /* Figures to take in at a glance, larger than any text beside them. */
  .tally dd {
    margin: 0;
    font-size: 2rem;
    line-height: 1;
    color: var(--accent-ink);
    font-variant-numeric: lining-nums tabular-nums;
  }
  .tally dt {
    font-size: var(--text-xs);
    font-style: italic;
    color: var(--muted);
  }
  figure {
    margin: 0;
  }
  figcaption {
    margin-top: 0.7rem;
    font-size: var(--text-xs);
    font-style: italic;
    color: var(--muted);
    text-wrap: pretty;
  }
  .filter {
    font-size: var(--text-s);
    color: var(--ink-soft);
  }
  .filter label {
    display: inline-block;
    cursor: pointer;
  }
  .filter input {
    width: 1.2rem;
    height: 1.2rem;
    margin: 0 0.35em 0 0;
    vertical-align: -0.25rem;
    accent-color: var(--accent);
    cursor: pointer;
  }
  @media (pointer: coarse) {
    .filter label {
      padding-block: 0.65rem;
    }
  }
  .track {
    margin-top: 2.4rem;
  }
  .track + .track {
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
    font-size: var(--text-item);
  }
  .meta {
    flex-basis: 100%;
    font-size: var(--text-xs);
    color: var(--muted);
  }
  .meta:empty {
    display: none;
  }
  .meta span + span::before {
    content: " · ";
  }
  .first {
    color: var(--ink-soft);
    font-style: italic;
  }
</style>
