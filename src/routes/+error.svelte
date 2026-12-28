<script lang="ts">
  import { page } from "$app/state";
</script>

<svelte:head>
  <title>Page not found | THΞOS</title>
  <meta name="robots" content="noindex" />
</svelte:head>

<div class="column lost">
  <h1 class="detail-title">{page.status === 404 ? "There is no page at this address" : "This page could not be shown"}</h1>
  <div class="veil">
    <p>
      {#if page.status === 404}
        It may have moved when the site was rebuilt. From here you can go to
        <a href="/#contents">the proposal</a>, <a href="/sectors/">the twelve sectors</a> or
        <a href="/work/">the open work</a>.
      {:else}
        {page.error?.message}
      {/if}
    </p>
    <p><a class="button" href="/">Go to the start</a></p>
  </div>
</div>

<style>
  .lost {
    padding-top: calc(var(--head) + 22vh);
  }
  p {
    margin-top: 1.2rem;
  }
</style>
