<script lang="ts">
  import Markers from "./Markers.svelte";
</script>

<svg viewBox="0 0 400 236">
  <Markers />
  <defs>
    <clipPath id="fig-reserve-pool"><circle cx="118" cy="112" r="78" /></clipPath>
  </defs>

  <rect class="wash" x="40" y="146" width="156" height="50" clip-path="url(#fig-reserve-pool)" />
  <line class="ln" x1="47.8" y1="146" x2="188.2" y2="146" />
  <circle class="ln" cx="118" cy="112" r="78" />

  <line class="soft" x1="150" y1="88" x2="228" y2="88" />
  <circle class="dot-s" cx="150" cy="88" r="2.6" />
  <text x="236" y="93">free to allocate</text>

  <line class="soft" x1="150" y1="168" x2="228" y2="168" />
  <circle class="dot-s" cx="150" cy="168" r="2.6" />
  <text x="236" y="173">the reserve, held back</text>

  <path class="ln2" d="M230 214Q168 222 138 199" marker-end="url(#fig-arrow-b)" />
  <text class="s" x="238" y="219">regeneration refills it</text>
</svg>
