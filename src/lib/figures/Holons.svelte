<script lang="ts">
  import Markers from "./Markers.svelte";
  import { ring, towards } from "./geometry";

  const homes = [
    { x: 68, y: 74 },
    { x: 134, y: 104 },
    { x: 78, y: 156 },
  ];
  const joined = homes.map((h) => ({ x: h.x + 204, y: h.y }));
  const links = [
    [0, 1],
    [1, 2],
    [2, 0],
  ].map(([a, b]) => towards(joined[a], joined[b], 30, 30));
</script>

<svg viewBox="0 0 400 238">
  <Markers />

  {#each [...homes, ...joined] as h}
    <circle class="ln" cx={h.x} cy={h.y} r="30" />
    {#each ring(h.x, h.y, 12, 3) as p}
      <circle class="dot" cx={p.x} cy={p.y} r="3.2" />
    {/each}
  {/each}

  <line class="soft" x1="176" y1="112" x2="206" y2="112" marker-end="url(#fig-arrow-s)" />

  {#each links as l}
    <line class="ln2" {...l} />
  {/each}
  <circle class="ln2" cx="300" cy="113" r="84" />

  <text class="mid" x="98" y="226">communities start alone</text>
  <text class="mid" x="300" y="226">and join when ready</text>
</svg>
