<!--
  The twelve tools on the pie of sectors, each wedge marked by its tool's
  phase, with the lists each tool passes on drawn as chords. A picture of the
  list above it on the page, so it is hidden from assistive technology.
-->
<script lang="ts">
  import type { Phase } from "./model";

  interface Tool {
    id: string;
    title: string;
    number: number;
    phase: Phase;
    feeds: string[];
  }
  let { tools, count }: { tools: Tool[]; count: number } = $props();

  const R_IN = 40;
  const R_OUT = 96;
  const pt = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return [r * Math.cos(a), r * Math.sin(a)] as const;
  };
  const f = (n: number) => n.toFixed(2);
  const step = $derived(360 / count);
  const mid = (n: number) => -90 + (n - 0.5) * step;

  const wedges = $derived(
    tools.map((t) => {
      const a0 = -90 + (t.number - 1) * step;
      const a1 = a0 + step;
      const [x0, y0] = pt(R_OUT, a0);
      const [x1, y1] = pt(R_OUT, a1);
      const [x2, y2] = pt(R_IN, a1);
      const [x3, y3] = pt(R_IN, a0);
      const [lx, ly] = pt(68, mid(t.number));
      return {
        ...t,
        d: `M${f(x0)} ${f(y0)}A${R_OUT} ${R_OUT} 0 0 1 ${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}A${R_IN} ${R_IN} 0 0 0 ${f(x3)} ${f(y3)}Z`,
        lx,
        ly,
      };
    }),
  );

  // A chord inside the hub from each tool to each tool it feeds.
  const chords = $derived(
    tools.flatMap((t) =>
      t.feeds.flatMap((to) => {
        const other = tools.find((x) => x.id === to);
        if (!other) return [];
        const [x0, y0] = pt(R_IN - 2, mid(t.number));
        const [x1, y1] = pt(R_IN - 2, mid(other.number));
        return [{ key: `${t.id}>${to}`, d: `M${f(x0)} ${f(y0)}Q0 0 ${f(x1)} ${f(y1)}` }];
      }),
    ),
  );
</script>

<div class="wheel" aria-hidden="true">
  <svg viewBox="-96.5 -96.5 193 193">
    {#each chords as c (c.key)}
      <path class="chord" d={c.d} />
    {/each}
    {#each wedges as w (w.id)}
      <a href="/work/{w.id}/" tabindex="-1" class={w.phase}>
        <title>{w.title}</title>
        <path d={w.d} />
        <text x={w.lx} y={w.ly}>{w.number}</text>
      </a>
    {/each}
  </svg>
</div>

<style>
  .wheel {
    width: min(22rem, 100%);
    margin-inline: 0;
  }
  svg {
    display: block;
    width: 100%;
    overflow: visible;
  }
  a path {
    fill: color-mix(in srgb, var(--card) 70%, transparent);
    stroke: var(--line);
    stroke-width: 1px;
    vector-effect: non-scaling-stroke;
    transition: fill var(--fade);
  }
  a.open path {
    stroke: color-mix(in srgb, var(--accent) 60%, transparent);
  }
  a.active path {
    fill: color-mix(in srgb, var(--second) 30%, transparent);
    stroke: var(--second);
  }
  a.blocked path {
    stroke: var(--muted);
    stroke-dasharray: 5 3;
  }
  a.done path {
    fill: color-mix(in srgb, var(--accent) 55%, transparent);
    stroke: var(--accent);
  }
  a:hover path {
    fill: color-mix(in srgb, var(--accent) 25%, transparent);
  }
  text {
    fill: var(--ink-soft);
    font-size: 11px;
    text-anchor: middle;
    dominant-baseline: central;
    pointer-events: none;
  }
  .chord {
    fill: none;
    stroke: var(--accent);
    stroke-opacity: 0.35;
    stroke-width: 1px;
    vector-effect: non-scaling-stroke;
  }
</style>
