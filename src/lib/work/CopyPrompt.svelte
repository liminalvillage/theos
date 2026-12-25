<!--
  Words to paste into an AI assistant, with a button that copies them. The
  text stays selectable, so the button is only a convenience.
-->
<script lang="ts">
  let { text, label = "Copy" }: { text: string; label?: string } = $props();
  let copied = $state(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      // No clipboard (an insecure origin or an old browser): the text can still be selected.
    }
  }
</script>

<div class="prompt">
  <p>{text}</p>
  <button type="button" onclick={copy}>{copied ? "Copied" : label}</button>
  <span class="sr" aria-live="polite">{copied ? "Copied to the clipboard" : ""}</span>
</div>

<style>
  .prompt {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.8rem 1rem;
    align-items: start;
    padding: 1rem 1.15rem;
    border: 1px solid var(--line);
    border-left: 3px solid var(--accent);
    border-radius: 0.4rem;
    background: color-mix(in srgb, var(--card) 80%, transparent);
  }
  p {
    margin: 0;
    font-size: 1rem;
    line-height: 1.45;
    user-select: all;
    overflow-wrap: anywhere;
  }
  button {
    padding: 0.3em 0.95em;
    border: 1px solid var(--accent);
    border-radius: 999px;
    background: transparent;
    color: var(--accent-ink);
    font: inherit;
    font-size: 0.9rem;
    cursor: pointer;
  }
  button:hover {
    background: var(--accent);
    color: var(--on-accent);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  @media (max-width: 26rem) {
    .prompt {
      grid-template-columns: 1fr;
    }
    button {
      justify-self: start;
    }
  }
</style>
