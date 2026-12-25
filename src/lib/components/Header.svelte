<script lang="ts">
  import { page } from "$app/state";
  import { REPO } from "$lib/content/manifest";
  import { theme, toggleTheme } from "$lib/theme.svelte";

  // Projects are reached through the sectors that host them.
  const inSectors = $derived(/^\/(sectors|projects|navigator)/.test(page.url.pathname));
  const inWork = $derived(page.url.pathname.startsWith("/work"));
</script>

<header class="head">
  <a class="wordmark" href="/" aria-label="THΞOS, home">THΞOS</a>
  <nav aria-label="Site">
    <a href="/#introduction" aria-current={inSectors || inWork ? undefined : "page"}>Proposal</a>
    <a href="/sectors/" aria-current={inSectors ? "page" : undefined}>Sectors</a>
    <a href="/work/" aria-current={inWork ? "page" : undefined}>Build</a>
    <a class="repo" href={REPO}>GitHub</a>
    <button
      type="button"
      onclick={toggleTheme}
      aria-label={theme.current === "dark" ? "Switch to the day theme" : "Switch to the night theme"}
    >
      <!-- Shows the theme in use: a moon by night, a sun by day. -->
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        {#if theme.current === "dark"}
          <path d="M15.5 3.6a8.6 8.6 0 1 0 4.9 12.9A7 7 0 0 1 15.5 3.6z" />
        {:else}
          <circle cx="12" cy="12" r="4.4" />
          <path
            d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
          />
        {/if}
      </svg>
    </button>
  </nav>
</header>

<style>
  .head {
    position: fixed;
    inset: 0 0 auto 0;
    z-index: 5;
    height: var(--head);
    padding-inline: var(--gutter);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    background: color-mix(in srgb, var(--paper) 93%, transparent);
  }
  /* Text scrolling up fades out under the bar instead of meeting a hard edge. */
  .head::after {
    content: "";
    position: absolute;
    inset: 100% 0 auto 0;
    height: 1.6rem;
    background: linear-gradient(to bottom, color-mix(in srgb, var(--paper) 93%, transparent), transparent);
    pointer-events: none;
  }
  .wordmark {
    font-size: 1.3rem;
    letter-spacing: 0.22em;
    color: var(--ink);
    text-decoration: none;
  }
  nav {
    display: flex;
    align-items: center;
    gap: clamp(0.9rem, 3vw, 2rem);
    font-size: 0.95rem;
  }
  nav a {
    color: var(--ink-soft);
    text-decoration: none;
    padding-block: 0.3rem;
    border-bottom: 1px solid transparent;
  }
  nav a:hover {
    color: var(--ink);
  }
  nav a[aria-current="page"] {
    color: var(--ink);
    border-bottom-color: var(--accent);
  }
  button {
    display: grid;
    place-items: center;
    width: 2.3rem;
    height: 2.3rem;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 50%;
    background: color-mix(in srgb, var(--card) 70%, transparent);
    color: var(--accent);
    cursor: pointer;
  }
  button:hover {
    border-color: var(--accent);
  }
  svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  /* Narrow screens keep the three ways in; GitHub is also in the footer. */
  @media (max-width: 34rem) {
    .repo {
      display: none;
    }
  }
  @media (max-width: 28rem) {
    .head {
      gap: 0.75rem;
    }
    .wordmark {
      font-size: 1.05rem;
      letter-spacing: 0.14em;
    }
    nav {
      gap: 0.65rem;
      font-size: 0.88rem;
    }
    button {
      width: 2rem;
      height: 2rem;
    }
  }
  /* The narrowest phones, and a desktop window zoomed to 400%. */
  @media (max-width: 22rem) {
    .head {
      padding-inline: 0.9rem;
      gap: 0.5rem;
    }
    .wordmark {
      font-size: 0.95rem;
      letter-spacing: 0.08em;
    }
    nav {
      gap: 0.5rem;
      font-size: 0.82rem;
    }
    button {
      width: 1.8rem;
      height: 1.8rem;
    }
  }
</style>
