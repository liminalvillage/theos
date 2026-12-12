<script lang="ts">
  type P = { x: number; y: number };
  const base: P[] = [150, 215, 280, 345].map((x) => ({ x, y: 240 }));
  const plants: P[] = [165, 240, 315].map((x) => ({ x, y: 178 }));
  const animals: P[] = [195, 285].map((x) => ({ x, y: 116 }));
  const people: P = { x: 215, y: 54 };

  const web: [P, P][] = [
    [plants[0], base[0]],
    [plants[0], base[1]],
    [plants[1], base[0]],
    [plants[1], base[1]],
    [plants[1], base[2]],
    [plants[2], base[2]],
    [plants[2], base[3]],
    [animals[0], plants[0]],
    [animals[0], plants[1]],
    [animals[1], plants[1]],
    [animals[1], plants[2]],
    [people, animals[0]],
    [people, animals[1]],
    [people, plants[1]],
  ];

  // What people added: the economy, branching from them and reaching back down.
  const eco: P[] = [
    { x: 292, y: 40 },
    { x: 352, y: 34 },
    { x: 370, y: 86 },
    { x: 322, y: 80 },
  ];
  const trade: [P, P][] = [
    [people, eco[0]],
    [people, eco[3]],
    [eco[0], eco[1]],
    [eco[0], eco[3]],
    [eco[1], eco[2]],
    [eco[3], eco[2]],
  ];
  const draws: [P, P][] = [
    [eco[2], base[3]],
    [eco[3], plants[2]],
  ];
</script>

<svg viewBox="0 0 400 264">
  {#each web as [a, b]}
    <line class="ln thin" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
  {/each}
  {#each draws as [a, b]}
    <line class="ln2 dash" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
  {/each}
  {#each trade as [a, b]}
    <line class="ln2" x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
  {/each}

  {#each [...base, ...plants, ...animals] as p}
    <circle class="node" cx={p.x} cy={p.y} r="5" />
  {/each}
  {#each eco as p}
    <circle class="node2" cx={p.x} cy={p.y} r="5" />
  {/each}
  <circle class="dot" cx={people.x} cy={people.y} r="6.5" />

  <text x="8" y="59">people</text>
  <text x="8" y="121">animals</text>
  <text x="8" y="183">plants</text>
  <text x="8" y="245">sun, water, soil</text>
  <text class="end" x="394" y="16">the economy</text>
</svg>
