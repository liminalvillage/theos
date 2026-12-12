<script lang="ts">
  import Markers from "./Markers.svelte";
  import { arc, polar } from "./geometry";

  const line = [
    { x: 70, label: "take" },
    { x: 157, label: "make" },
    { x: 243, label: "use" },
    { x: 330, label: "waste" },
  ];

  const [cx, cy, rx, ry] = [200, 150, 136, 48];
  const gap = 0.03;
  // clockwise from the left: make, use, recover, match
  const turns = [0.75, 0, 0.25, 0.5];
  const stops = turns.map((t) => polar(cx, cy, rx, t, ry));
  const arcs = turns.map((t, i) => arc(cx, cy, rx, ry, t + gap, turns[(i + 1) % 4] + (i === 0 ? 1 : 0) - gap));
</script>

<svg viewBox="0 0 400 216">
  <Markers />

  {#each line as p, i}
    {#if i > 0}
      <line class="soft" x1={line[i - 1].x + 10} y1="44" x2={p.x - 10} y2="44" marker-end="url(#fig-arrow-s)" />
    {/if}
    <circle class="dot-s" cx={p.x} cy="44" r="4" />
    <text class="s mid" x={p.x} y="26">{p.label}</text>
  {/each}

  {#each arcs as d}
    <path class="ln" {d} marker-end="url(#fig-arrow-a)" />
  {/each}
  {#each stops as p}
    <circle class="dot" cx={p.x} cy={p.y} r="4.5" />
  {/each}

  <text x="78" y="155">make</text>
  <text class="mid" x="200" y="126">use</text>
  <text class="end" x="322" y="155">recover</text>
  <text class="mid" x="200" y="184">match</text>
</svg>
