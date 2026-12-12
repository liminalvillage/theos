<script lang="ts">
  import Markers from "./Markers.svelte";
  import { ring } from "./geometry";

  const around = ring(100, 90, 62, 8);
  const peers = ring(300, 90, 62, 8);
</script>

<svg viewBox="0 0 400 214">
  <Markers />

  {#each around as p}
    <line class="ln" x1="100" y1="90" x2={p.x} y2={p.y} />
  {/each}
  {#each around as p}
    <circle class="node" cx={p.x} cy={p.y} r="5" />
  {/each}
  <circle class="dot" cx="100" cy="90" r="10" />

  <line class="soft" x1="181" y1="90" x2="219" y2="90" marker-end="url(#fig-arrow-s)" />

  <circle class="ln2" cx="300" cy="90" r="62" />
  {#each peers as p, i}
    {@const q = peers[(i + 3) % 8]}
    <line class="ln thin" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
  {/each}
  {#each peers as p}
    <circle class="node" cx={p.x} cy={p.y} r="5" />
  {/each}

  <text class="mid" x="100" y="186">Central institutions</text>
  <text class="s mid" x="100" y="205">all passes through the centre</text>
  <text class="mid" x="300" y="186">A shared protocol</text>
  <text class="s mid" x="300" y="205">peers connect directly</text>
</svg>
