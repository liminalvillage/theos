<script lang="ts">
  import Markers from "./Markers.svelte";
  import { towards } from "./geometry";

  const needs = [
    { x: 95, y: 82, label: "bread" },
    { x: 302, y: 64, label: "a roof" },
    { x: 205, y: 160, label: "care" },
  ];
  // who can meet which need
  const able = [
    { x: 178, y: 36, to: 0 },
    { x: 366, y: 142, to: 1 },
    { x: 296, y: 196, to: 2 },
    { x: 84, y: 188, to: 2 },
  ];
  const others = [
    [30, 40], [48, 140], [140, 132], [238, 30], [250, 108], [330, 178],
    [372, 40], [150, 206], [22, 200], [384, 208], [216, 84], [128, 20],
  ];
</script>

<svg viewBox="0 0 400 256">
  <Markers />

  {#each others as [x, y]}
    <circle class="dot-s" cx={x} cy={y} r="2.6" />
  {/each}

  {#each needs as n}
    <circle class="ln" cx={n.x} cy={n.y} r="30" opacity="0.3" />
    <circle class="ln" cx={n.x} cy={n.y} r="20" opacity="0.6" />
    <circle class="ln" cx={n.x} cy={n.y} r="10" />
    <circle class="dot" cx={n.x} cy={n.y} r="3.5" />
    <text class="mid" x={n.x} y={n.y + 48}>{n.label}</text>
  {/each}

  {#each able as a}
    {@const s = towards(a, needs[a.to], 35, 9)}
    <line class="ln2" {...s} marker-end="url(#fig-arrow-b)" />
    <circle class="dot2" cx={a.x} cy={a.y} r="5" />
  {/each}

  <circle class="ln" cx="20" cy="243" r="6" />
  <circle class="dot" cx="20" cy="243" r="2.2" />
  <text class="s" x="33" y="247.5">a need, and where it is</text>
  <circle class="dot2" cx="214" cy="243" r="5" />
  <text class="s" x="226" y="247.5">someone who can meet it</text>
</svg>
