<script lang="ts">
  import { page } from "$app/state";
</script>

<svelte:head>
  <title>Page not found | THΞOS</title>
</svelte:head>

<div class="column lost">
  <h1>{page.status === 404 ? "There is no page at this address" : "This page could not be shown"}</h1>
  <p>
    {#if page.status === 404}
      It may have moved when the site was rebuilt. The proposal and the twelve sectors are both
      reachable from the start.
    {:else}
      {page.error?.message}
    {/if}
  </p>
  <p><a class="button" href="/">Go to the start</a></p>
</div>

<style>
  .lost {
    padding-top: calc(var(--head) + 22vh);
  }
  h1 {
    font-size: clamp(2rem, 4.4vw, 3rem);
  }
  p {
    margin-top: 1.2rem;
  }
</style>
