<!--
  The future as the sectors tell it, one line each. A line is faint and
  slanted while it is only told, and stands upright in full ink once a build
  is reported somewhere. Its state is always also in words.
-->
<script lang="ts">
  import { whereBegun, type Line } from "./moves";

  let { lines }: { lines: Line[] } = $props();

  // Each leads from the sector's name to its tool's.
  const STATES: Record<Line["state"], (l: Line) => string> = {
    untold: () => "waits for someone to say what to build first",
    waiting: () => "waits for someone to build the",
    underway: () => "is under way with the",
    begun: (l) => `has begun in ${whereBegun(l.places)} with the`,
  };
</script>

<ul class="lines">
  {#each lines as l (l.sector.slug)}
    <li class={l.state} style:--sector="var(--sector-{l.sector.number})">
      <p class="told">{l.text}</p>
      <p class="state">
        <a class="sector" href="/sectors/{l.sector.slug}/">{l.sector.title}</a>
        {STATES[l.state](l)}
        {#if l.tool}<a href="/work/{l.tool.id}/">{l.tool.title}</a>{/if}
      </p>
    </li>
  {/each}
</ul>

<style>
  .lines {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li + li {
    margin-top: 1.7rem;
  }
  .told {
    font-size: var(--text-h3);
    font-style: italic;
    line-height: 1.3;
    color: var(--muted);
    text-wrap: pretty;
  }
  .underway .told {
    color: var(--ink-soft);
  }
  .begun .told {
    font-style: normal;
    color: var(--ink);
  }
  .state {
    margin-top: 0.3rem;
    font-size: var(--text-s);
    color: var(--ink-soft);
  }
  .sector {
    color: var(--sector);
  }
</style>
