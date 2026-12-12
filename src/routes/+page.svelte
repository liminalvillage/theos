<script lang="ts">
  import { camera } from "$lib/backdrop/camera.svelte";
  import Prose from "$lib/components/Prose.svelte";
  import { REPO, SITE } from "$lib/content/manifest";

  let { data } = $props();

  // The name is an acrostic: its initials, read down, spell THΞOS.
  const NAME: [string, string][] = [
    ["T", "he"],
    ["H", "olonic"],
    ["Ξ", "arth"],
    ["O", "perating"],
    ["S", "ystem"],
  ];

  $effect(() => {
    camera.base = 0;
    camera.days = 0;
  });
</script>

<svelte:head>
  <title>{SITE.name} | {SITE.title}</title>
  <meta name="description" content={SITE.description} />
  <meta property="og:title" content="{SITE.name} | {SITE.title}" />
  <meta property="og:description" content={SITE.description} />
  <meta property="og:type" content="website" />
</svelte:head>

<section class="hero column">
  <h1 class="name" aria-label="{SITE.name}: {SITE.title}">
    {#each NAME as [initial, rest]}
      <span class="word" aria-hidden="true"><span class="initial">{initial}</span>{rest}</span>
    {/each}
  </h1>
  <div class="veil">
    <p class="lede">{SITE.description}</p>
    <p class="actions">
      <a class="button" href="#introduction">Read the proposal</a>
      <a href="/sectors/">Explore the twelve sectors</a>
    </p>
  </div>
</section>

<nav class="contents column" aria-labelledby="contents-title">
  <h2 id="contents-title">Contents</h2>
  <ol class="veil">
    {#each data.chapters as c (c.slug)}
      <li><a href="#{c.slug}">{c.title}</a></li>
    {/each}
  </ol>
</nav>

{#each data.chapters as c (c.slug)}
  <section class="chapter column" id={c.slug} aria-labelledby="{c.slug}-title">
    <header>
      <span class="numeral" aria-hidden="true">{c.numeral}</span>
      <h2 id="{c.slug}-title">{c.title}</h2>
    </header>
    <div class="prose veil">
      <Prose parts={c.parts} />
    </div>
  </section>
{/each}

<section class="onward column">
  <h2>The proposal continues in twelve sectors</h2>
  <p class="veil">
    Every field of life is a lens on the same whole. The sectors are where the protocol meets
    each of them: twelve first drafts of how it would help, open to revision like the rest of
    this living proposal.
  </p>
  <p class="actions">
    <a class="button" href="/sectors/">Explore the twelve sectors</a>
    <a href={REPO}>Contribute on GitHub</a>
  </p>
</section>

<style>
  .hero {
    min-height: 100vh;
    min-height: 100svh;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    padding-top: calc(var(--head) + 2rem);
    padding-bottom: clamp(2rem, 7vh, 4.5rem);
  }
  .name {
    /* above the veil under it, whose feathered top would dim the descenders */
    position: relative;
    z-index: 1;
    font-size: clamp(2.5rem, 11.5vw, 4.4rem);
    line-height: 0.98;
    letter-spacing: -0.015em;
  }
  .word {
    display: block;
    font-style: italic;
    color: var(--ink);
  }
  /* The initials share a left edge, so they read downward as a word. */
  .initial {
    font-style: normal;
    color: var(--accent);
    margin-right: 0.03em;
  }
  .hero .veil {
    margin-top: 1.5rem;
  }
  .lede {
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .actions {
    margin-top: 1.7rem;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.8rem 1.6rem;
  }

  .contents {
    margin-top: clamp(3rem, 12vh, 7rem);
  }
  .contents h2 {
    font-size: 1.3rem;
    font-style: italic;
    color: var(--ink-soft);
  }
  .contents ol {
    margin: 1rem 0 0;
    padding-left: 2.4em;
    list-style: upper-roman;
    font-size: 1.15rem;
    line-height: 1.3;
  }
  .contents li {
    padding-left: 0.5em;
  }
  .contents li + li {
    margin-top: 0.5em;
  }
  .contents li::marker {
    color: var(--accent);
    font-size: 0.85em;
  }
  .contents a {
    color: var(--ink);
    text-decoration: none;
  }
  .contents a:hover {
    text-decoration: underline;
    text-decoration-thickness: 0.06em;
  }

  /* A chapter opens on the bare figure; its text follows under the veil. */
  .chapter {
    padding-top: clamp(7rem, 30vh, 15rem);
  }
  .chapter header {
    margin-bottom: 3.4rem;
  }
  .chapter h2 {
    font-size: clamp(2.1rem, 4.6vw, 3.3rem);
  }
  .numeral {
    display: block;
    margin-bottom: 0.5rem;
    font-size: 1.3rem;
    letter-spacing: 0.08em;
    color: var(--accent);
  }

  .onward {
    padding-top: clamp(7rem, 30vh, 15rem);
  }
  .onward h2 {
    font-size: clamp(1.9rem, 3.8vw, 2.7rem);
    margin-bottom: 3.2rem;
  }

  @media (min-width: 60rem) {
    .hero {
      justify-content: center;
      padding-bottom: 2rem;
    }
    .name {
      font-size: clamp(3.6rem, 6.2vw, 5.6rem);
    }
    /* The numeral hangs in the margin, as in a treatise. */
    .chapter header {
      position: relative;
    }
    .numeral {
      position: absolute;
      right: 100%;
      bottom: 0.42em;
      margin: 0 1.1rem 0 0;
      font-size: 1.25rem;
      white-space: nowrap;
    }
  }
</style>
