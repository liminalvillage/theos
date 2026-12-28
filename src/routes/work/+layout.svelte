<script lang="ts">
  let { children } = $props();
</script>

<!-- The fixed header covers the top of the page; the text starts below it, as on a sector page. -->
<div class="work">
  {@render children()}
</div>

<style>
  .work {
    padding-top: var(--page-top);
    padding-bottom: 4rem;
  }
</style>
