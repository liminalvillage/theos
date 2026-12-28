<script lang="ts">
  import { page } from "$app/state";
  import { REPO } from "$lib/content/manifest";
  import { theme, toggleTheme } from "$lib/theme.svelte";

  // Projects are reached through the sectors that host them.
  const inSectors = $derived(/^\/(sectors|projects|navigator)\//.test(page.url.pathname));
  const inWork = $derived(page.url.pathname.startsWith("/work/"));
  /** "page" on the page a link opens, "true" elsewhere in its section, nothing on an unknown page. */
  const mark = (path: string, inSection = false) =>
    page.url.pathname === path ? "page" : inSection ? "true" : undefined;
</script>

<header class="head">
  <a class="wordmark" href="/" aria-label="THΞOS, home">THΞOS</a>
  <nav aria-label="Site">
    <div class="links">
      <a href="/#contents" aria-current={mark("/")}>Proposal</a>
      <a href="/sectors/" aria-current={mark("/sectors/", inSectors)}>Sectors</a>
      <a href="/work/" aria-current={mark("/work/", inWork)}>Contribute</a>
      <a href="/map/" aria-current={mark("/map/")}>Map</a>
      <a class="repo" href={REPO}>GitHub</a>
    </div>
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
    padding: env(safe-area-inset-top, 0px) var(--gutter) 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    background: var(--paper);
  }
  /* Text scrolling up fades out under the bar instead of meeting a hard edge. */
  .head::after {
    content: "";
    position: absolute;
    inset: 100% 0 auto 0;
    height: 1.6rem;
    background: linear-gradient(to bottom, var(--paper), transparent);
    pointer-events: none;
  }
  .wordmark {
    font-size: 1.3rem;
    letter-spacing: 0.22em;
    color: var(--ink);
    text-decoration: none;
  }
  .wordmark:hover {
    color: var(--accent);
  }
  nav,
  .links {
    display: flex;
    align-items: center;
    column-gap: clamp(0.9rem, 3vw, 2rem);
  }
  nav {
    font-size: var(--text-s);
    line-height: 1.3;
  }
  /* Where enlarged or widely spaced text leaves too little room, the links take two rows in the bar. */
  .links {
    flex-wrap: wrap;
    justify-content: flex-end;
  }
  nav a {
    position: relative;
    color: var(--ink-soft);
    text-decoration: none;
    padding-block: 0.3rem;
    border-bottom: 1px solid transparent;
  }
  nav a:hover {
    color: var(--ink);
  }
  nav a[aria-current] {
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
  button:active {
    transform: translateY(1px);
  }
  /* A finger's height for each link, without a taller bar or a lower underline. */
  @media (pointer: coarse) {
    nav a::before {
      content: "";
      position: absolute;
      inset: -0.4rem -0.2rem;
    }
  }
  /* The bar is low here, and must still hold two rows. */
  @media (max-height: 30rem) {
    nav a {
      padding-block: 0.1rem;
    }
  }
  /* Forced colours paint a clear border too: without this every link looks current. */
  @media (forced-colors: active) {
    nav a {
      border-bottom-color: Canvas;
    }
    nav a[aria-current] {
      border-bottom: 3px solid CanvasText;
    }
  }
  svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  /* Narrow screens keep the four ways in; GitHub is also in the footer. */
  @media (max-width: 38rem) {
    .repo {
      display: none;
    }
  }
  /* Phones. The button keeps its touch size and loses its ring; its icon ends near the gutter. */
  @media (max-width: 34rem) {
    .head {
      --side: 1rem;
      padding-inline: max(var(--side), env(safe-area-inset-left, 0px))
        max(var(--side), env(safe-area-inset-right, 0px));
      gap: 0.6rem;
    }
    .wordmark {
      font-size: 1rem;
      letter-spacing: 0.1em;
    }
    nav,
    .links {
      column-gap: clamp(0.55rem, 3vw, 0.9rem);
    }
    nav {
      font-size: 0.85rem;
    }
    button {
      width: 2.4rem;
      height: 2.4rem;
      margin-inline: -0.6rem;
      border-color: transparent;
      background: none;
    }
    button:hover {
      border-color: transparent;
    }
  }
  /* Most phones: the links are a little smaller and closer, so the four keep to one row. */
  @media (max-width: 25rem) {
    nav,
    .links {
      column-gap: 2.1vw;
    }
    nav {
      font-size: min(0.85rem, 4.1vw);
    }
  }
  /*
    The narrowest phones, a window zoomed to 400%, and phones with the
    browser's text enlarged. The sizes stop growing at the width of the
    screen, so the four links and the button always stay on it.
  */
  @media (max-width: 22rem) {
    .head {
      --side: min(1rem, 6vw);
      gap: min(0.4rem, 2.4vw);
    }
    .wordmark {
      font-size: min(0.92rem, 5.4vw);
      letter-spacing: 0.06em;
    }
    nav,
    .links {
      column-gap: min(0.4rem, 2.1vw);
    }
    nav {
      font-size: min(0.8rem, 4.1vw);
    }
    button {
      width: min(2.4rem, 14vw);
      height: min(2.4rem, 14vw);
      margin-inline: max(-0.6rem, -3.5vw);
    }
  }
</style>
