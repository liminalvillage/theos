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
  <button type="button" class="button quiet" onclick={copy}>{copied ? "Copied" : label}</button>
  <span class="sr-only" aria-live="polite">{copied ? "Copied to the clipboard" : ""}</span>
</div>

<style>
  .prompt {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.8rem 1rem;
    align-items: start;
    padding: 1rem 1.15rem;
    border: 1px solid var(--line);
    border-left: 3px solid var(--accent);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--card) 80%, transparent);
  }
  p {
    line-height: 1.45;
    -webkit-user-select: all;
    user-select: all;
    overflow-wrap: anywhere;
  }
  @media (max-width: 26rem) {
    .prompt {
      grid-template-columns: minmax(0, 1fr);
    }
    button {
      justify-self: start;
    }
  }
  @media (pointer: coarse) {
    button {
      min-height: 2.75rem;
    }
  }
</style>
