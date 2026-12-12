<script lang="ts">
  import Markers from "./Markers.svelte";

  const rows = [
    { y: 64, people: 9, r: 17 },
    { y: 106, people: 5, r: 11 },
    { y: 148, people: 2, r: 6 },
  ];
</script>

<svg viewBox="0 0 400 174">
  <Markers />

  <text x="24" y="24">People who share a need</text>
  <text class="end" x="376" y="24">Reward for meeting it</text>

  {#each rows as row}
    {#each { length: row.people } as _, i}
      <circle class="dot" cx={30 + i * 16} cy={row.y} r="4.5" />
    {/each}
    <line class="soft" x1="186" y1={row.y} x2="290" y2={row.y} marker-end="url(#fig-arrow-s)" />
    <circle class="wash2" cx="334" cy={row.y} r={row.r} />
    <circle class="ln2" cx="334" cy={row.y} r={row.r} />
  {/each}
</svg>
