<script lang="ts">
  import { DOCS_REPO, PAPER } from "$lib/content/manifest";
</script>

<footer class="foot">
  <p>
    THΞOS is a living, open source proposal. It grew from the paper
    <a href={PAPER}>A Prosocial Coordination Protocol for the Planet</a>
    by Bryan Curtin and Roberto Valenti.
  </p>
  <p>
    <a href={DOCS_REPO}>Contribute on GitHub</a>
  </p>
</footer>

<style>
  .foot {
    position: relative;
    z-index: 1;
    margin-top: 6rem;
    padding: 2.5rem var(--gutter) 3rem;
    font-size: 0.9rem;
    color: var(--ink-soft);
    background: linear-gradient(
      to top,
      color-mix(in srgb, var(--paper-deep) 92%, transparent) 55%,
      transparent
    );
  }
  .foot p {
    max-width: var(--measure);
  }
  .foot p + p {
    margin-top: 0.6rem;
  }
</style>
