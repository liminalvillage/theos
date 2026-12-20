<script lang="ts">
  let { children } = $props();
</script>

<!-- The fixed header covers the top of the page; the text starts below it, as on a sector page. -->
<div class="work">
  {@render children()}
</div>

<style>
  .work {
    padding-top: calc(var(--head) + 3rem);
    padding-bottom: 4rem;
  }
  @media (min-width: 60rem) {
    .work {
      padding-top: calc(var(--head) + clamp(2.5rem, 12vh, 7rem));
    }
  }
</style>
