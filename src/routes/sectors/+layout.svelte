<script lang="ts">
  import { page } from "$app/state";
  import SectorWheel from "$lib/components/SectorWheel.svelte";

  let { data, children } = $props();
  const current = $derived(page.params.slug ?? null);
</script>

<!-- The wheel sits on the centre of the geometry and stays as you move between sectors. -->
<div class="shell" class:reading={current !== null}>
  <div class="dock">
    <SectorWheel sectors={data.sectors} {current} />
  </div>
  <div class="beside">
    {@render children()}
  </div>
</div>

<style>
  /* Phones: the wheel opens the index, on the figure's centre, and scrolls away with the page. */
  .shell {
    --size: min(78vw, 46vh, 24rem);
  }
  .dock {
    position: absolute;
    z-index: 2;
    top: calc(var(--dial-y) * 1vh);
    top: calc(var(--dial-y) * 1lvh);
    left: calc(var(--dial-x) * 1%);
    width: var(--size);
    transform: translate(-50%, -50%);
  }
  .beside {
    padding-top: calc(var(--dial-y) * 1vh + var(--size) / 2 + 2.5rem);
    padding-top: calc(var(--dial-y) * 1lvh + var(--size) / 2 + 2.5rem);
  }
  .reading .dock {
    display: none;
  }
  .reading .beside {
    padding-top: calc(var(--head) + 3rem);
  }

  /* Wide screens: text on the left, the wheel fixed on the figure at the right. */
  @media (min-width: 60rem) {
    .shell {
      --size: min(38vw, 70vh, 40rem);
    }
    .dock,
    .reading .dock {
      display: block;
      position: fixed;
      top: calc(var(--dial-y) * 1%);
    }
    .beside,
    .reading .beside {
      padding-top: calc(var(--head) + clamp(2.5rem, 12vh, 7rem));
    }
    /* The text keeps clear of the wheel. */
    .beside :global(.column > *) {
      max-width: min(
        var(--measure),
        calc(var(--dial-x) * 1vw - var(--size) / 2 - var(--gutter) - 2.5rem)
      );
    }
  }
</style>
