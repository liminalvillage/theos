<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE } from "$lib/content/manifest";
  import CopyPrompt from "$lib/work/CopyPrompt.svelte";
  import Status from "$lib/work/Status.svelte";
  import { TRACKS } from "$lib/work/model";
  import { kindOf, KINDS } from "$lib/work/moves";

  let { data } = $props();
  const q = $derived(data.quest);
  const track = $derived(TRACKS.find((t) => t.key === q.track)?.label ?? q.track);
  const difficulty = $derived(
    q.difficulty ? { first: "A good first quest", some: "Some experience helps", deep: "Deep work" }[q.difficulty] : null,
  );
  // A claim comes before the work, so others know. What answers someone else's work comes after a look at it.
  const claims = $derived(KINDS[kindOf(q) ?? "start"].report === "claim");
  const lower = (s: string) => s[0].toLowerCase() + s.slice(1);

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = q.sector?.number ?? 0;
  });
</script>

<svelte:head>
  <title>{q.title} | Contribute | {SITE.name}</title>
  <meta name="description" content="{q.title}: a quest of THΞOS Work, {q.status.label.toLowerCase()}." />
  <link rel="alternate" type="text/markdown" href="/work/{q.id}.md" title="This quest as Markdown" />
</svelte:head>

<article class="column">
  <p class="crumb veil"><a href="/work/">Contribute</a>, {track}</p>
  <h1 class="detail-title">{q.title}</h1>

  <div class="veil">
    <p class="facts">
      <Status phase={q.phase} label={q.status.label} />
      {#if q.ready}<span>ready to start</span>{/if}
      {#if difficulty}<span>{difficulty}</span>{/if}
      {#if q.sector}<span><a href="/sectors/{q.sector.slug}/">Sector {q.sector.number}, {q.sector.title}</a></span>{/if}
      {#if q.map}<span><a href={q.map} rel="noopener">where it is needed</a></span>{/if}
    </p>
    <p class="onward"><a class="button quiet" href="#act-title">Take part</a></p>

    {#if data.source === "seed"}
      <p class="preview" role="note">
        <strong>Preview.</strong> This quest is not in the THΞOS holon yet; its status is a placeholder.
      </p>
    {/if}

    <div class="prose description">
      {@html q.description}
    </div>

    {#if q.skills.length}
      <p class="skills"><span>Skills that help:</span> {q.skills.join(", ")}</p>
    {/if}
    {#if data.resources.length}
      <p class="skills"><span>It also takes:</span> {data.resources.join("; ")}</p>
    {/if}
  </div>

  {#if data.dependencies.length || data.feeds.length || data.fedBy.length}
    <section class="links" aria-labelledby="links-title">
      <h2 id="links-title">How it connects</h2>
      <div class="veil">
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
      </div>
    </section>
  {/if}

  <section class="who" aria-labelledby="who-title">
    <h2 id="who-title">Who is on it</h2>
    <div class="veil">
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
              <a href={b.repo} rel="noopener">{b.repo.replace(/^https?:\/\//, "")}</a>{#if b.map}, <a
                  href={b.map}
                  rel="noopener">{b.place ? `in ${b.place}` : "see where"}</a
                >{:else if b.place}, in {b.place}{/if}{b.by
                ? `, by ${b.by}`
                : ""}{#if b.demo}, <a href={b.demo} rel="noopener">try it</a>{/if}
            </li>
          {/each}
        </ul>
      {/if}
      {#if q.issue}<p class="small"><a href={q.issue} rel="noopener">The conversation about this quest</a></p>{/if}
    </div>
  </section>

  <section class="act" aria-labelledby="act-title">
    <h2 id="act-title">Take part</h2>
    <div class="veil">
      <dl class="halves">
        <div><dt>Your half</dt><dd>{data.halves.person}</dd></div>
        <div><dt>Your assistant’s half</dt><dd>{data.halves.assistant}</dd></div>
      </dl>
      {#if claims}
        <h3 class="step">First claim it, so others know</h3>
        {@render report()}
        <h3 class="step">Then start, alone or with an AI assistant</h3>
        {@render start()}
      {:else}
        <h3 class="step">First look at it, alone or with an AI assistant</h3>
        {@render start()}
        <h3 class="step">Then {lower(data.act.label)}</h3>
        {@render report()}
      {/if}
      <p class="actions">
        <span>Already on it?</span>
        <a href={data.links.build}>Report a build</a>
        <a href={data.links.blocker}>Report a blocker</a>
      </p>
      <p class="small">
        These open an issue on GitHub too. A build joins the plan once a steward accepts it. For how it
        all works, see <a href="/contribute.md">the instructions your assistant reads (plain text)</a>.
      </p>
    </div>
  </section>
</article>

{#snippet report()}
  <p class="small">
    {#if claims}
      Claiming opens a filled-in issue on GitHub, where you need an account. Your GitHub name then
      appears on this page within minutes. Close the issue to let the quest go.
    {:else}
      The button opens a filled-in issue on GitHub, where you need an account. Anyone can read what you
      write there.
    {/if}
  </p>
  <p class="onward"><a class="button" href={data.act.href}>{data.act.label}{claims ? " on GitHub" : ""}</a></p>
{/snippet}

{#snippet start()}
  <p class="paste">To work with an assistant, paste this into it:</p>
  <CopyPrompt text={data.prompt} />
{/snippet}

<style>
  h2 {
    margin-bottom: 0.8rem;
    font-size: var(--text-h2);
  }
  h3 {
    margin: 1.2rem 0 0.4rem;
    font-size: var(--text-s);
    font-style: italic;
    color: var(--muted);
  }
  .veil > h3:first-child {
    margin-top: 0;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.3rem 1.1rem;
    margin-top: 0.9rem;
    font-size: var(--text-note);
    color: var(--ink-soft);
  }
  .onward {
    margin-top: 1rem;
  }  .description {
    margin-top: 2.2rem;
  }
  .skills {
    margin-top: 1.6rem;
    font-size: var(--text-s);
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
  .links li :global(.status) {
    margin-left: 0.7em;
  }
  /* A repository's address is one long word. */
  .who li {
    overflow-wrap: anywhere;
  }
  .halves {
    margin: 0;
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
  /* The two steps, in order: headings to read, not labels. */
  .step {
    margin: 2.2rem 0 0.5rem;
    font-size: var(--text-h3);
    font-style: normal;
    color: var(--ink);
  }
  .paste {
    margin-bottom: 0.8rem;
  }
  .actions {
    margin-top: 2.2rem;
  }
  .small {
    font-size: var(--text-note);
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .who .small,
  .actions + .small {
    margin-top: 0.8rem;
  }
  @media (pointer: coarse) {
    .onward .quiet {
      padding-block: 0.6em;
    }
  }
</style>
