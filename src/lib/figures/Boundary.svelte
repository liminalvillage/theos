<script lang="ts">
  import Markers from "./Markers.svelte";
</script>

<svg viewBox="0 0 400 240">
  <Markers />

  <line class="soft" x1="50" y1="198" x2="50" y2="42" marker-end="url(#fig-arrow-s)" />
  <line class="soft" x1="50" y1="198" x2="384" y2="198" marker-end="url(#fig-arrow-s)" />

  <line class="ln2 dash" x1="332" y1="36" x2="332" y2="198" />
  <path class="ln thick" d="M50 184C200 180 296 150 324 46" />

  <text x="40" y="26">incentive to regenerate</text>
  <text class="mid" x="332" y="26">boundary</text>
  <text class="mid" x="200" y="226">share of the resource in use</text>
</svg>
