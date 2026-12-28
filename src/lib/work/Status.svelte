<!-- A quest's status: a mark for its phase, always with its name beside it. -->
<script lang="ts">
  import type { Phase } from "./model";

  let { phase, label }: { phase: Phase; label: string } = $props();
</script>

<span class="status {phase}"><span class="mark" aria-hidden="true"></span>{label}</span>

<style>
  .status {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    font-size: var(--text-xs);
    font-style: italic;
    color: var(--ink-soft);
    white-space: nowrap;
  }
  .mark {
    width: 0.62em;
    height: 0.62em;
    border-radius: 50%;
    border: 1.5px solid var(--accent);
  }
  .active .mark {
    border-color: var(--second);
    background: linear-gradient(90deg, var(--second) 50%, transparent 50%);
  }
  .blocked .mark {
    border-style: dashed;
    border-color: var(--muted);
  }
  .done .mark {
    background: var(--accent);
  }
</style>
