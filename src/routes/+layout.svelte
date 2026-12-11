<script lang="ts">
  import "@fontsource-variable/eb-garamond/wght.css";
  import "@fontsource-variable/eb-garamond/wght-italic.css";
  import "../app.css";
  import { onMount } from "svelte";
  import { afterNavigate, beforeNavigate } from "$app/navigation";
  import Backdrop from "$lib/components/Backdrop.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import Header from "$lib/components/Header.svelte";
  import { syncTheme } from "$lib/theme.svelte";

  let { children } = $props();
  onMount(syncTheme);

  // Moving to another page must not smooth-scroll the new page up from where
  // the old one was left (app.css glides only when .navigating is absent).
  beforeNavigate(({ from, to }) => {
    if (to && from?.url.pathname !== to.url.pathname)
      document.documentElement.classList.add("navigating");
  });
  afterNavigate(() => {
    requestAnimationFrame(() => document.documentElement.classList.remove("navigating"));
  });
</script>

<Backdrop />
<a class="skip" href="#main">Skip to the text</a>
<Header />
<main id="main">
  {@render children()}
</main>
<Footer />
