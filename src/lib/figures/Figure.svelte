<script lang="ts">
  import { FIGURES } from "./index";
  import type { FigureName } from "./names";

  let { name, caption }: { name: FigureName; caption?: string } = $props();
  const fig = $derived(FIGURES[name]);
</script>

<figure class="figure">
  <div role="img" aria-label={fig.alt}>
    <fig.component />
  </div>
  <figcaption>{caption ?? fig.caption}</figcaption>
</figure>
