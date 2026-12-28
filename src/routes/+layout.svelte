<script lang="ts">
  import "@fontsource-variable/eb-garamond/wght.css";
  import "@fontsource-variable/eb-garamond/wght-italic.css";
  import "../app.css";
  import { onMount } from "svelte";
  import { afterNavigate, beforeNavigate } from "$app/navigation";
  import { page } from "$app/state";
  import Backdrop from "$lib/components/Backdrop.svelte";
  import Footer from "$lib/components/Footer.svelte";
  import Header from "$lib/components/Header.svelte";
  import { SITE } from "$lib/content/manifest";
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

<svelte:head>
  <meta property="og:site_name" content={SITE.name} />
  <meta name="twitter:card" content="summary_large_image" />
  <!-- These must be whole addresses, so they wait for a build that knows the site's own. A page that is not there has none. -->
  {#if __SITE_URL__ && page.status === 200}
    <link rel="canonical" href="{__SITE_URL__}{page.url.pathname}" />
    <meta property="og:url" content="{__SITE_URL__}{page.url.pathname}" />
    <!-- The home page's title on the night skin (static/og.jpg); a link preview falls back to the page's title and description for its words. -->
    <meta property="og:image" content="{__SITE_URL__}/og.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="{SITE.name}: {SITE.title}" />
  {/if}
</svelte:head>

<Backdrop />
<a class="skip" href="#main">Skip to the text</a>
<Header />
<!-- Focusable, so the skip link moves the keyboard here and not only the page. -->
<main id="main" tabindex="-1">
  {@render children()}
</main>
<Footer />
