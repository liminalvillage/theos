<script lang="ts">
  import Figure from "$lib/figures/Figure.svelte";
  import type { Part } from "$lib/figures/names";

  // Rendered markdown, with the diagrams it places between its paragraphs.
  let { parts }: { parts: Part[] } = $props();
</script>

{#each parts as part}
  {#if "figure" in part}
    <Figure name={part.figure} caption={part.caption} />
  {:else}
    {@html part.html}
  {/if}
{/each}
