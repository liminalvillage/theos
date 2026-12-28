<!--
  A project's effects as bars from a centre line: help to the right, harm to
  the left and striped. A thin line runs the whole scale, so a bar shows how far
  it is from the most a project can do. The colour is the sector's.
-->
<script lang="ts">
  import type { SectorEffect } from "./model";
  import { MAX_EFFECT } from "./profile.js";

  let {
    effects,
    only = null,
    href = (slug) => `/sectors/${slug}/`,
  }: { effects: SectorEffect[]; only?: string | null; href?: (slug: string) => string } = $props();
  const shown = $derived(only ? effects.filter((e) => e.slug === only) : effects);
</script>

<ul class="effects">
  {#each shown as e (e.slug)}
    <li class:harm={e.value < 0} style:--sector="var(--sector-{e.number})">
      {#if !only}<a class="quiet-link" href={href(e.slug)}>{e.title}</a>{/if}
      <span class="bar" aria-hidden="true">
        <span style:width="{(Math.abs(e.value) / MAX_EFFECT) * 50}%"></span>
      </span>
      <span class="value">{e.value > 0 ? "+" : "−"}{Math.abs(e.value)}</span>
      {#if e.why}<span class="why">{e.why}</span>{/if}
    </li>
  {/each}
</ul>

<style>
  .effects {
    margin: 0.6rem 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--text-s);
    line-height: 1.35;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.1rem 0.8rem;
  }
  li + li {
    margin-top: 0.5rem;
  }
  /* The name gives way first, so the bar and the value stay beside it in a narrow column. */
  a {
    flex: 1 1 0;
    min-width: 0;
    max-width: 12rem;
    color: var(--sector);
  }
  .bar {
    position: relative;
    flex: 0 0 clamp(4rem, 20vw, 7rem);
    height: 0.45rem;
    background: linear-gradient(var(--line), var(--line)) center / 100% 1px no-repeat;
  }
  /* The centre: no effect. It is longer than the bar is high, so the bar never hides it. */
  .bar::before {
    content: "";
    position: absolute;
    inset: -0.2rem auto -0.2rem 50%;
    width: 1px;
    background: var(--muted);
  }
  .bar span {
    position: absolute;
    inset: 0 auto 0 50%;
    background: var(--sector);
  }
  .harm .bar span {
    inset: 0 50% 0 auto;
    background: repeating-linear-gradient(90deg, var(--sector) 0 5px, transparent 5px 8px);
  }
  .value {
    min-width: 1.6em;
    font-variant-numeric: tabular-nums;
  }
  .why {
    flex-basis: 100%;
    font-size: var(--text-xs);
    font-style: italic;
    color: var(--ink-soft);
  }
</style>
