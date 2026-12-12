<script lang="ts">
  const top = { x: 200, y: 50 };
  const parts = [
    { x: 100, y: 132 },
    { x: 200, y: 132 },
    { x: 300, y: 132 },
  ];
  const roots = [
    { x: 122, y: 214 },
    { x: 278, y: 214 },
  ];
</script>

<svg viewBox="0 0 400 250">
  {#each parts as p}
    {#each roots as r}
      <line class="ln2 thin" x1={p.x} y1={p.y} x2={r.x} y2={r.y} />
    {/each}
    <line class="ln" x1={p.x} y1={p.y} x2={top.x} y2={top.y} />
  {/each}

  {#each parts as p}
    <circle class="node" cx={p.x} cy={p.y} r="5" />
  {/each}
  {#each roots as r}
    <circle class="dot2" cx={r.x} cy={r.y} r="7" />
  {/each}
  <circle class="dot" cx={top.x} cy={top.y} r="6.5" />

  <text class="mid" x="200" y="24">price of a loaf = flour + water + yeast</text>
  <text class="end" x="88" y="137">flour</text>
  <text x="212" y="126">water</text>
  <text x="312" y="137">yeast</text>
  <text class="mid" x="122" y="241">energy</text>
  <text class="mid" x="278" y="241">human time</text>
</svg>
