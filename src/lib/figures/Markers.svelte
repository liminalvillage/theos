<svelte:options namespace="svg" />

<!-- Arrowheads shared by the diagrams: a for the accent, b for the second colour, s for soft lines. -->
<defs>
  {#each ["a", "b", "s"] as k (k)}
    <marker
      id="fig-arrow-{k}"
      viewBox="0 0 10 10"
      refX="8"
      refY="5"
      markerWidth="6.5"
      markerHeight="6.5"
      orient="auto"
    >
      <path d="M2 1.5 8.5 5 2 8.5" class="head head-{k}" />
    </marker>
  {/each}
</defs>
