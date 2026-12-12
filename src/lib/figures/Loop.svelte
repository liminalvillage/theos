<script lang="ts">
  import Markers from "./Markers.svelte";
  import { arc, ring } from "./geometry";

  const R = 82;
  const stops = ring(200, 152, R, 6);
  const gap = 0.042;
  const arcs = stops.map((_, i) => arc(200, 152, R, R, i / 6 + gap, (i + 1) / 6 - gap));
  const seed = [{ x: 200, y: 152 }, ...ring(200, 152, 13, 6)];
</script>

<svg viewBox="0 0 400 288">
  <Markers />

  {#each seed as c}
    <circle class="ln2 thin" cx={c.x} cy={c.y} r="13" />
  {/each}

  {#each arcs as d}
    <path class="ln" {d} marker-end="url(#fig-arrow-a)" />
  {/each}
  {#each stops as p}
    <circle class="dot" cx={p.x} cy={p.y} r="4.5" />
  {/each}

  <text class="mid" x="200" y="50">People publish their needs</text>

  <text x="288" y="108">Shared needs</text>
  <text x="288" y="126">set the reward</text>

  <text x="288" y="192">Recipes link</text>
  <text x="288" y="210">resources</text>

  <text class="mid" x="200" y="266">Prices count resources</text>

  <text class="end" x="112" y="192">Stewards restore</text>
  <text class="end" x="112" y="210">the commons</text>

  <text class="end" x="112" y="108">Boundaries tune</text>
  <text class="end" x="112" y="126">the incentives</text>
</svg>
