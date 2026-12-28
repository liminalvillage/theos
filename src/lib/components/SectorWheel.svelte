<!--
  The pie, sliced in twelve: one wedge per sector, clockwise from the top.
  A picture of the list beside it (which is the real navigation), so it is
  hidden from assistive technology and skipped by the Tab key.
-->
<script lang="ts">
  import { pointed } from "$lib/sectors.svelte";

  interface Sector {
    slug: string;
    title: string;
    number: number;
    written: boolean;
  }
  let { sectors, current = null }: { sectors: Sector[]; current?: string | null } = $props();

  const R_IN = 37;
  const R_OUT = 96;
  const at = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(3)} ${(r * Math.sin(a)).toFixed(3)}`;
  };
  const step = $derived(360 / sectors.length);
  const wedges = $derived(
    sectors.map((s, i) => {
      const a0 = -90 + i * step;
      const a1 = a0 + step;
      const mid = ((a0 + a1) / 2) * (Math.PI / 180);
      return {
        ...s,
        d: `M${at(R_OUT, a0)}A${R_OUT} ${R_OUT} 0 0 1 ${at(R_OUT, a1)}L${at(R_IN, a1)}A${R_IN} ${R_IN} 0 0 0 ${at(R_IN, a0)}Z`,
        x: 67 * Math.cos(mid),
        y: 67 * Math.sin(mid),
      };
    }),
  );
  const shown = $derived(sectors.find((s) => s.slug === (pointed.slug ?? current)));
</script>

<div class="wheel" aria-hidden="true">
  <svg viewBox="-100 -100 200 200">
    <circle class="ground" r={R_OUT} />
    {#each wedges as w (w.slug)}
      <a
        href="/sectors/{w.slug}/"
        tabindex="-1"
        class:written={w.written}
        class:current={w.slug === current}
        class:pointed={w.slug === pointed.slug}
        style:--sector="var(--sector-{w.number})"
        onpointerenter={() => (pointed.slug = w.slug)}
        onpointerleave={() => (pointed.slug = null)}
      >
        <path d={w.d} />
        <text x={w.x} y={w.y}>{w.number}</text>
      </a>
    {/each}
  </svg>
  <p class="hub">
    {#if shown}
      {shown.title}
    {:else}
      {sectors.length} sectors
    {/if}
  </p>
</div>

<style>
  .wheel {
    position: relative;
    width: 100%;
    aspect-ratio: 1;
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .ground {
    fill: color-mix(in srgb, var(--paper) 58%, transparent);
  }
  path {
    fill: transparent;
    stroke: color-mix(in srgb, var(--sector) 75%, transparent);
    stroke-width: 1px;
    vector-effect: non-scaling-stroke;
    transition: fill var(--fade);
  }
  text {
    fill: var(--ink-soft);
    font-size: 8.5px;
    text-anchor: middle;
    dominant-baseline: central;
    pointer-events: none;
  }
  .written path {
    fill: color-mix(in srgb, var(--sector) 20%, transparent);
  }
  .pointed path {
    fill: color-mix(in srgb, var(--sector) 40%, transparent);
  }
  .current path {
    fill: var(--sector);
  }
  .current text {
    fill: var(--paper);
    font-weight: 600;
  }
  .pointed text {
    fill: var(--ink);
  }
  .hub {
    position: absolute;
    inset: 50% auto auto 50%;
    transform: translate(-50%, -50%);
    width: 31%;
    margin: 0;
    text-align: center;
    font-size: clamp(0.8rem, 1.5vw, 1.05rem);
    font-style: italic;
    line-height: 1.15;
    color: var(--ink);
    text-wrap: balance;
    pointer-events: none;
  }
</style>
