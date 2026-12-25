<!--
  Hands a person one move that suits them, chosen from a sentence they
  complete. Without JavaScript it shows the first move of all; the whole list
  is below it on the page.
-->
<script lang="ts">
  import CopyPrompt from "./CopyPrompt.svelte";
  import { issueUrl } from "./model";
  import { FIRST_OFFER, GIFTS, KINDS, movesFor, NEEDS, promptFor, TIMES, type Move, type Offer } from "./moves";

  let { moves, site, repo }: { moves: Move[]; site: string; repo: string } = $props();

  let offer = $state<Offer>({ ...FIRST_OFFER });
  let skipped = $state(0);

  const found = $derived(movesFor(moves, offer));
  const at = $derived(found.length ? skipped % found.length : 0);
  const pick = $derived(found[at]);
  const act = $derived(pick && KINDS[pick.move.kind]);
  const again = () => (skipped = 0);
</script>

<form class="offer" onsubmit={(e) => e.preventDefault()}>
  <label>
    I can
    <select bind:value={offer.gift} onchange={again}>
      {#each GIFTS as g (g.key)}<option value={g.key}>{g.label}</option>{/each}
    </select>.
  </label>
  {#if offer.gift === "tool"}
    <label>
      Where I live, people lack
      <select bind:value={offer.need} onchange={again}>
        {#each NEEDS as n (n.key)}<option value={n.key}>{n.label}</option>{/each}
      </select>.
    </label>
  {/if}
  <label>
    I have
    <select bind:value={offer.time} onchange={again}>
      {#each TIMES as t (t.key)}<option value={t.key}>{t.label}</option>{/each}
    </select>.
  </label>
</form>

<div class="part">
  {#if pick}
    {@const q = pick.move.quest}
    <div aria-live="polite">
      <p class="kind">{pick.exact ? act.label : `${act.label}, the nearest to what you said`}</p>
      <h3><a href="/work/{q.id}/">{q.title}</a></h3>
      <p>{pick.move.why}</p>
    </div>
    <dl>
      <div>
        <dt>Your half</dt>
        <dd>{pick.move.person}</dd>
      </div>
      <div>
        <dt>Your assistant’s half</dt>
        <dd>{pick.move.assistant}</dd>
      </div>
    </dl>
    <CopyPrompt text={promptFor(q, site, offer)} />
    <p class="actions">
      <a class="button" href={issueUrl(repo, act.report, q)}>{act.act}</a>
      {#if found.length > 1}
        <button type="button" onclick={() => skipped++}>Show me another</button>
      {/if}
    </p>
  {:else}
    <p aria-live="polite">
      There is no such work free right now. <a href={issueUrl(repo, "propose")}>Propose what is missing</a>, or
      change the sentence above.
    </p>
  {/if}
</div>

<style>
  .offer {
    font-size: 1.45rem;
    line-height: 1.75;
    color: var(--ink);
  }
  .offer label {
    display: block;
  }
  select {
    max-width: 100%;
    padding: 0 0.1em;
    border: 0;
    border-bottom: 1px solid var(--accent);
    border-radius: 0;
    background: transparent;
    color: var(--accent-ink);
    font: inherit;
    font-style: italic;
    line-height: 1.3;
    cursor: pointer;
    /* Where it is supported, the choice takes only the room its words need. */
    field-sizing: content;
  }
  select:hover {
    border-bottom-width: 2px;
  }
  option {
    background: var(--card);
    color: var(--ink);
    font-style: normal;
  }
  .part {
    margin-top: 2.2rem;
  }
  .kind {
    font-style: italic;
    color: var(--muted);
  }
  h3 {
    margin: 0.1rem 0 0.6rem;
    font-size: clamp(2rem, 5vw, 2.8rem);
  }
  h3 a {
    color: var(--ink);
    text-decoration: none;
  }
  h3 a:hover {
    color: var(--accent-ink);
    text-decoration: underline;
    text-decoration-thickness: 0.04em;
  }
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
    gap: 1rem 2rem;
    margin: 1.6rem 0;
  }
  dt {
    font-style: italic;
    color: var(--muted);
  }
  dd {
    margin: 0;
    line-height: 1.45;
    text-wrap: pretty;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.8rem 1.4rem;
    margin-top: 1.4rem;
  }
  button {
    padding: 0;
    border: 0;
    background: none;
    color: var(--accent-ink);
    font: inherit;
    text-decoration: underline;
    text-decoration-thickness: 0.06em;
    text-underline-offset: 0.18em;
    cursor: pointer;
  }
  button:hover {
    text-decoration-thickness: 0.12em;
  }
</style>
