<!--
  A project's effects as bars from a centre line: help to the right, harm to
  the left and striped. The colour is the sector's.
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
      {#if !only}<a href={href(e.slug)}>{e.title}</a>{/if}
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
    margin: 0.4rem 0 0;
    padding: 0;
    list-style: none;
    font-size: 0.95rem;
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
  a {
    flex: 0 1 12rem;
    color: var(--sector);
  }
  .bar {
    position: relative;
    flex: 0 0 7rem;
    height: 0.6rem;
    background: linear-gradient(var(--muted), var(--muted)) center / 1px 100% no-repeat;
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
    font-size: 0.9em;
    font-style: italic;
    color: var(--ink-soft);
  }
</style>
