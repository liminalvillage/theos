<!--
  Hands a person one move that suits them, chosen from a sentence they
  complete. Without JavaScript it shows the first move of all; the whole list
  is below it on the page. The page holds the choices, so that it can bring
  them back when someone returns from a quest.
-->
<script lang="ts">
  import CopyPrompt from "./CopyPrompt.svelte";
  import { issueUrl } from "./model";
  import { GIFTS, KINDS, movesFor, NEEDS, promptFor, TIMES, type Move, type Offer } from "./moves";

  let {
    moves,
    site,
    repo,
    offer = $bindable(),
    skipped = $bindable(),
  }: { moves: Move[]; site: string; repo: string; offer: Offer; skipped: number } = $props();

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
      <div class="kind">
        <p>{pick.exact ? act.label : `${act.label}, the nearest to what you said`}</p>
        {#if found.length > 1}
          <button type="button" class="link-button" onclick={() => skipped++}>Show me another</button>
        {/if}
      </div>
      <h3><a class="quiet-link ink" href="/work/{q.id}/">{q.title}</a></h3>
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
    <p class="small">
      {#if act.report === "claim"}
        Claiming opens a filled-in issue on GitHub, where you need an account. Your GitHub name then
        appears on the quest.
      {:else}
        The button opens a filled-in issue on GitHub, where you need an account. Anyone can read what
        you write there.
      {/if}
    </p>
    <p class="actions">
      <a class="button" href={issueUrl(repo, act.report, q)}>{act.act}{act.report === "claim" ? " on GitHub" : ""}</a>
    </p>
  {:else}
    <p aria-live="polite">
      There is no such work free right now. <a href={issueUrl(repo, "propose")}>Propose what is missing</a>, or
      change the sentence above.
    </p>
  {/if}
</div>

<style>
  /* A sentence to complete, a little larger than the text: it is where the page begins. */
  .offer {
    font-size: 1.45rem;
    line-height: 1.75;
    color: var(--ink);
  }
  .offer label {
    display: block;
  }
  /* A word of the sentence, underlined as a blank to fill. The chevron is two short strokes. */
  select {
    --stroke: transparent 40%, var(--accent) 46% 54%, transparent 60%;
    appearance: none;
    max-width: 100%;
    margin: 0;
    padding: 0 0.7em 0 0;
    border: 0;
    border-bottom: 1px solid var(--accent);
    border-radius: 0;
    background:
      linear-gradient(45deg, var(--stroke)) right 0.22em center / 0.22em 0.22em no-repeat,
      linear-gradient(-45deg, var(--stroke)) right center / 0.22em 0.22em no-repeat;
    color: var(--accent-ink);
    font: inherit;
    font-style: italic;
    line-height: 1.15;
    cursor: pointer;
    /* Where it is supported, the choice takes only the room its words need. */
    field-sizing: content;
  }
  select:hover {
    border-bottom-color: var(--accent-ink);
    background-color: color-mix(in srgb, var(--accent) 16%, transparent);
  }
  /* Room for a finger goes above the words, so the line stays close under them. */
  @media (pointer: coarse) {
    select {
      min-height: 2.75rem;
      padding-top: 1.1rem;
      background-position:
        right 0.22em bottom 0.42em,
        right bottom 0.42em;
    }
  }
  /* Forced colours drop the drawn chevron, so the browser's own arrow comes back. */
  @media (forced-colors: active) {
    select {
      appearance: auto;
      border-bottom-color: ButtonText;
    }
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
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0 1.4rem;
  }
  .kind p {
    font-style: italic;
    color: var(--muted);
  }
  /* On a narrow screen the section's own title shrinks, so this stays a step below it. */
  h3 {
    margin: 0.2rem 0 0.6rem;
    font-size: min(var(--text-h2), calc(var(--title-section) * 0.8));
  }
  dl {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr));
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
  .small {
    margin-top: 1.4rem;
    font-size: var(--text-note);
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .actions {
    margin-top: 1rem;
  }
</style>
