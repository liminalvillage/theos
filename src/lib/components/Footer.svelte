<script lang="ts">
  import { DOCS_REPO, PAPER, REPO } from "$lib/content/manifest";
</script>

<footer class="foot">
  <!-- Where to go from the end of a page, with the places the header has no room for. -->
  <nav aria-label="More">
    <a class="quiet-link" href="/#contents">Proposal</a>
    <a class="quiet-link" href="/sectors/">Sectors</a>
    <a class="quiet-link" href="/projects/">Projects</a>
    <a class="quiet-link" href="/projects/drafts/">Known projects</a>
    <a class="quiet-link" href="/navigator/">Navigator</a>
    <a class="quiet-link" href="/work/">Contribute</a>
    <a class="quiet-link" href="/map/">Map</a>
  </nav>
  <p>
    THΞOS is a living, open source proposal. It grew from the paper
    <a href={PAPER}>A Prosocial Coordination Protocol for the Planet</a>
    by Bryan Curtin and Roberto Valenti.
  </p>
  <p class="sources">
    <a href={DOCS_REPO}>The proposal’s text on GitHub</a>
    <a href={REPO}>This website on GitHub</a>
  </p>
</footer>

<style>
  .foot {
    position: relative;
    z-index: 1;
    margin-top: 6rem;
    padding: 2.5rem var(--gutter) calc(3rem + env(safe-area-inset-bottom, 0px));
    font-size: var(--text-note);
    color: var(--ink-soft);
    background: linear-gradient(
      to top,
      color-mix(in srgb, var(--paper-deep) 92%, transparent) 55%,
      transparent
    );
  }
  nav,
  .foot p {
    max-width: var(--measure);
  }
  nav,
  .sources {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 1.4rem;
  }
  nav {
    margin-bottom: 1.2rem;
  }
  .foot p + p {
    margin-top: 0.6rem;
  }
  @media (pointer: coarse) {
    nav a,
    .sources a {
      padding-block: 0.45rem;
    }
  }
</style>
