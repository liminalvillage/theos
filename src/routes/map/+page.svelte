<script lang="ts">
  import { camera, SECTORS_BASE } from "$lib/backdrop/camera.svelte";
  import { SITE } from "$lib/content/manifest";
  import EarthMap from "$lib/map/EarthMap.svelte";
  import { NEAR_KM, type Thing } from "$lib/map/model";

  let { data } = $props();
  let earth = $state<ReturnType<typeof EarthMap>>();
  let live = $state(false);

  const sector = (n: number | null) => data.sectors.find((s) => s.number === n);
  const spot = (hex: string) => data.spots.find((s) => s.hex === hex)!;
  const named = (hex: string) => spot(hex).label;
  const listed = (names: string[]) =>
    names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  const KIND: Record<Thing["kind"], string> = {
    root: "where THΞOS is rooted",
    project: "a project",
    build: "a tool that works here",
    need: "a tool needed here",
  };
  /** Whether anything but the roots has a place yet. */
  const begun = $derived(data.spots.some((s) => s.things.some((t) => t.kind !== "root")));
  const signed = (v: number) => (v > 0 ? `+${v}` : String(v).replace("-", "−"));
  /** The lines that start or end in a place, gathered by the place at the other end, nearest first. */
  function ties(hex: string) {
    const by = new Map<string, { other: string; km: number; root: boolean; tool: boolean; shared: string[]; strained: string[] }>();
    for (const l of data.links) {
      if (l.from !== hex && l.to !== hex) continue;
      const other = l.from === hex ? l.to : l.from;
      const tie = by.get(other) ?? { other, km: l.km, root: false, tool: false, shared: [], strained: [] };
      if (l.kind === "root") tie.root = true;
      else if (l.kind === "spread") tie.tool = true;
      else (l.strain ? tie.strained : tie.shared).push(sector(l.sector)?.title ?? "");
      by.set(other, tie);
    }
    return [...by.values()].sort((a, b) => a.km - b.km);
  }

  /** Up to three of the colours the map draws a thing in, for its mark in the legend. */
  const few = (ns: (number | null)[]) => [...new Set(ns)].slice(0, 3).map((n) => (n ? `var(--sector-${n})` : "var(--gold)"));
  const cells = $derived(few(data.spots.map((s) => s.sector)));
  const lights = $derived(few(data.elsewhere.works.map((w) => w.sector)));
  /** Lines over a shared sector wear its colour, so their marks wear one that is on the map. */
  const shared = $derived(few(data.links.filter((l) => l.kind === "sector").map((l) => l.sector))[0] ?? "var(--gold)");
  /** Where each of one, two or three marks stands in its box. */
  const along = (i: number, of: number) => 14 + (i - (of - 1) / 2) * 9.5;

  $effect(() => {
    camera.base = SECTORS_BASE;
    camera.days = 0;
  });
</script>

<svelte:head>
  <title>Map | {SITE.name}</title>
  <meta
    name="description"
    content="Where THΞOS is rooted and where it has begun: the valley of the Tronto, and hundreds of works of regeneration elsewhere, each in its place on the Earth."
  />
</svelte:head>

<div class="page">
  <div class="column head">
    <h1 class="page-title">Map</h1>
  </div>

  <EarthMap
    bind:this={earth}
    bind:live
    spots={data.spots}
    links={data.links}
    elsewhere={data.elsewhere.works}
    sectors={data.sectors}
  />

  {#snippet hexagon(x: number, r: number, fill: string, stroke = "none")}
    <polygon points="{x - r},8 {x - r / 2},{8 - r * 0.87} {x + r / 2},{8 - r * 0.87} {x + r},8 {x + r / 2},{8 + r * 0.87} {x - r / 2},{8 + r * 0.87}" {fill} {stroke} />
  {/snippet}

  <div class="column">
    <div class="intro veil">
      <p class="lede">
        THΞOS is rooted in {data.ground.where}, on the ground of
        <a href={data.ground.host.url} rel="noopener">{data.ground.host.name}</a>:
        {#each data.ground.roots as r, i (r.name)}{i ? (i === data.ground.roots.length - 1 ? " and " : ", ") : ""}<a
            href={r.url}
            rel="noopener">{r.name}</a
          >{/each}. From there it grows to wherever a project or a tool takes hold.
      </p>
      {#if data.preview}
        <p role="note"><strong>Preview.</strong> The projects shown are invented examples, set on real ground only to show the map.</p>
      {/if}
    </div>

    {#if live}
      <!-- Each mark is drawn as the map draws the thing, in this page's own shade of its colour. -->
      <ul class="legend">
        <li>
          <svg viewBox="0 0 28 16" aria-hidden="true">{#each cells as c, i (c)}{@render hexagon(along(i, cells.length), 4.6, c)}{/each}</svg>
          <span>a place, in the colour of the sector it touches most; click it to see what is there. It is about {data.scale.town} km across, and its column is higher the more there is in it</span>
        </li>
        <li>
          <svg viewBox="0 0 28 16" aria-hidden="true">{@render hexagon(14, 7.5, "none", "var(--muted)")}</svg>
          <span>the grid, at the scale in view: its cells are about {(Math.round(data.scale.widest / 100) * 100).toLocaleString("en")} km across from far out, and a town’s close in</span>
        </li>
        <li>
          <svg viewBox="0 0 28 16" aria-hidden="true">{@render hexagon(14, 7.5, `color-mix(in srgb, ${cells[0] ?? lights[0] ?? "var(--gold)"} 30%, transparent)`, cells[0] ?? lights[0] ?? "var(--gold)")}</svg>
          <span>a cell with something in it, lit in the colour of the sector that weighs most there; click it to look closer</span>
        </li>
        <li>
          <svg viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8h24" stroke="var(--gold)" stroke-width="2.6" /></svg>
          <span>the roots, one ground; or, in its sector’s colour, the same tool in two places</span>
        </li>
        <li>
          <svg viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8h24" stroke={shared} stroke-width="1.6" /></svg>
          <span>two places within {NEAR_KM} km that touch the same sector, in its colour</span>
        </li>
        <li>
          <svg viewBox="0 0 28 16" aria-hidden="true"><path d="M2 8h24" stroke={shared} stroke-width="1.6" stroke-dasharray="1.9 4" /></svg>
          <span>the same, where one takes from the sector what the other gives</span>
        </li>
        <li>
          <svg viewBox="0 0 28 16" aria-hidden="true">{#each lights as c, i (c)}<circle cx={along(i, lights.length)} cy="8" r="2.7" fill={c} />{/each}</svg>
          <span>a work of regeneration elsewhere, in the colour of the sector it is read as helping most; it has not joined, and its effects are a draft</span>
        </li>
      </ul>
    {/if}

    {#if data.spots.length}
      <h2>The places</h2>
    {/if}
    <div class="veil">
      {#if data.spots.length}
        <ul class="places">
          {#each data.spots as s (s.hex)}
            <li style:--sector={s.sector ? `var(--sector-${s.sector})` : "var(--accent)"}>
              <h3>
                {#if live}
                  <button type="button" onclick={() => earth?.show(s.hex)}>{named(s.hex)}</button>
                {:else}
                  <a href={s.map} rel="noopener">{named(s.hex)}</a>
                {/if}
              </h3>
              <ul class="things">
                {#each s.things as t (t.kind + t.href)}
                  <li>
                    <a href={t.href} rel={t.kind === "root" ? "noopener" : undefined}>{t.title}</a>, {t.what ? `${t.what}; ` : ""}{KIND[t.kind]}{#if (t.kind === "project" || t.kind === "root") && t.touches.length}:
                      {#each t.touches as e, i (e.sector)}{i ? ", " : ""}<span style:color="var(--sector-{e.sector})"
                          >{sector(e.sector)?.title} {signed(e.value)}</span
                        >{/each}{#if t.profile}{" "}(<a href={t.profile} aria-label="{t.draft ? "a draft, read from outside" : "see why"}: {t.title}">{t.draft ? "a draft, read from outside" : "see why"}</a>){/if}{/if}
                  </li>
                {/each}
              </ul>
              {#each ties(s.hex) as t (t.other)}
                <p class="tie">
                  <strong>{named(t.other)}</strong>, {t.km} km away:
                  {[
                    t.root ? "one ground" : "",
                    t.tool ? "the same tool" : "",
                    t.shared.length ? `both touch ${listed(t.shared)}` : "",
                    t.strained.length ? `one takes what the other gives in ${listed(t.strained)}` : "",
                  ]
                    .filter(Boolean)
                    .join("; ")}.
                </p>
              {/each}
              <p class="cell">H3 cell <code>{s.hex}</code>{#if live}, <a href={s.map} rel="noopener" aria-label="{named(s.hex)} on OpenStreetMap">on OpenStreetMap</a>{/if}</p>
            </li>
          {/each}
        </ul>
      {/if}
      {#if !begun}
        <p class="empty">
          {data.spots.length ? "Beyond its roots nothing" : "Nothing"} has a place yet. The first build reported with its
          town, and the first project that joins, will stand here.
        </p>
      {/if}
    </div>

    <h2>Elsewhere on the Earth</h2>
    <div class="elsewhere veil">
      <p>
        {data.elsewhere.works.length} works of regeneration in {data.elsewhere.lands} lands, each with a film about it, gathered
        by {data.elsewhere.by} at <a href={data.elsewhere.source} rel="noopener">regen.earth</a>. Each is a project like any
        other, with its own effect on the twelve sectors, but none has joined yet. So each one’s effects are
        <a href="/projects/drafts/">a draft</a>, read from outside, until its own people confirm or correct them.
      </p>
      <p>
        Each place is one cell of the grid Holons lays over the Earth, never smaller than a town, so a
        place can be told without pointing at anyone’s door. The same projects can be read as
        <a href="/projects/">a list</a>, or explored sector by sector in <a href="/navigator/">the navigator</a>.
      </p>
      <p class="aside">
        A place joins the map when a build is reported from a quest’s page with its town’s coordinates,
        or when a project is <a href={data.propose.project}>proposed</a> and hosted. The same places are
        in <a href="/projects.json">projects.json</a> and <a href="/work.json">work.json</a>, under the name “where”.
      </p>
    </div>
  </div>
</div>

<style>
  /* The map's window follows the title; where it stands beside the text it takes no room here. */
  .page:has(:global(.earth .map)) .head {
    padding-bottom: 1rem;
  }
  @media (min-width: 70rem) {
    .page:has(:global(.earth .map)) .head {
      padding-bottom: 0;
    }
  }

  /*
    With the map drawn it is the ground of the whole page, and the text lies
    over it on one sheet of the page's colour in place of the veils: headings
    too, since none would read on the open Earth. The sheet takes no touch, so
    the map is reached beside the text and between its parts.
  */
  .page:has(:global(.earth .map)) {
    /* The text keeps to a narrow column and starts high, so most of the window is the map's. */
    --measure: 22rem;
    --page-top: calc(var(--head) + 2rem);
    pointer-events: none;
  }
  .page:has(:global(.earth .map)) :global(.page-title) {
    font-size: var(--title-chapter);
  }
  .page:has(:global(.earth .map)) .column {
    position: relative;
    /* A first or last margin stays inside, so the sheet is as tall as what lies on it. */
    display: flow-root;
  }
  .page:has(:global(.earth .map)) .column > :global(*) {
    pointer-events: auto;
  }
  .page:has(:global(.earth .map)) :global(.veil::before) {
    content: none;
  }
  .page:has(:global(.earth .map)) .column::before {
    --sheet: color-mix(in srgb, var(--paper) 97%, transparent);
    content: "";
    position: absolute;
    z-index: -1;
    inset: -2.5rem 0;
    background: var(--sheet);
    -webkit-mask-image: linear-gradient(to bottom, transparent, #000 2.5rem, #000 calc(100% - 2.5rem), transparent);
    mask-image: linear-gradient(to bottom, transparent, #000 2.5rem, #000 calc(100% - 2.5rem), transparent);
    pointer-events: none;
  }
  /* The first part runs up under the header. */
  .page:has(:global(.earth .map)) .head::before {
    top: calc(-1 * var(--page-top));
    -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 2.5rem), transparent);
    mask-image: linear-gradient(to bottom, #000 calc(100% - 2.5rem), transparent);
  }
  /* Wider than the text: the sheet is solid as far as the text runs, then thins towards the map. */
  @media (min-width: 60rem) {
    .page:has(:global(.earth .map)) .column::before {
      right: auto;
      width: calc(var(--gutter) + var(--measure) + 3.5rem);
      background: linear-gradient(to right, var(--sheet) 0 calc(100% - 2.5rem), transparent);
    }
  }
  /* Wide enough for the map to stand beside the text: the two parts meet, and are one sheet. */
  @media (min-width: 70rem) {
    .page:has(:global(.earth .map)) .head::before {
      bottom: 0;
      -webkit-mask-image: none;
      mask-image: none;
    }
    .page:has(:global(.earth .map)) .column:not(.head)::before {
      top: 0;
      -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 2.5rem), transparent);
      mask-image: linear-gradient(to bottom, #000 calc(100% - 2.5rem), transparent);
    }
  }
  /* The footer's own ground thins towards its top, which the Earth would show through. */
  :global(body:has(.earth .map) .foot) {
    background: var(--paper-deep);
  }
  h2 {
    margin-top: 2.5rem;
    font-size: var(--title-section);
  }
  .intro {
    margin-top: 1.1rem;
  }
  .intro > p + p {
    margin-top: 1rem;
  }
  .elsewhere > p + p:not(.aside) {
    margin-top: 1rem;
  }
  .intro > p:not(.lede),
  .elsewhere > p:not(.aside) {
    color: var(--ink-soft);
    text-wrap: pretty;
  }
  .elsewhere {
    margin-top: 1rem;
  }
  .legend {
    /* The roots' own colour on the map, which by day is the skin's second one. */
    --gold: var(--accent);
    display: grid;
    gap: 0.4rem;
    list-style: none;
    margin: 1.5rem 0 0;
    padding: 0.9rem 1.1rem 1rem;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--card) 80%, transparent);
    color: var(--ink-soft);
    font-size: var(--text-note);
    line-height: 1.4;
    text-wrap: pretty;
  }
  :global(:root[data-theme="light"]) .legend {
    --gold: var(--second);
  }
  .legend li {
    display: grid;
    grid-template-columns: 1.6rem 1fr;
    column-gap: 0.7rem;
    align-items: start;
  }
  /* As tall as a line of the text beside it, so the mark stands at the middle of the first one. */
  .legend svg {
    width: 100%;
    height: 1.4em;
    fill: none;
    stroke-linecap: round;
  }
  .places {
    list-style: none;
    margin: 1rem 0 0;
    padding: 0;
  }
  .places > li {
    padding: 1.1rem 0 1.1rem 1rem;
    border-left: 3px solid var(--sector);
  }
  .places > li + li {
    margin-top: 1.2rem;
  }
  h3 {
    font-size: var(--text-h3);
  }
  h3 button {
    padding: 0;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    text-align: left;
    text-decoration: underline;
    text-decoration-color: var(--sector);
    text-decoration-thickness: 0.06em;
    text-underline-offset: 0.18em;
    cursor: pointer;
  }
  h3 button:hover {
    text-decoration-thickness: 0.12em;
  }
  h3 a {
    color: var(--ink);
  }
  @media (pointer: coarse) {
    /* Room for a finger, taken back from the space around it. */
    h3 :is(button, a) {
      display: inline-block;
      padding-block: 0.55rem;
      margin-block: -0.55rem;
    }
  }
  .things {
    margin: 0.4rem 0 0;
    padding-left: 1.1rem;
    line-height: 1.45;
  }
  .tie strong {
    font-weight: 500;
    color: var(--ink);
  }
  .tie,
  .cell {
    margin-top: 0.35rem;
    font-size: var(--text-note);
    color: var(--ink-soft);
  }
  .cell {
    color: var(--muted);
  }
  code {
    font-family: inherit;
    font-size: inherit;
    font-variant-numeric: tabular-nums;
  }
  .empty {
    margin-top: 2rem;
    font-size: var(--text-item);
    font-style: italic;
    color: var(--ink-soft);
    text-wrap: pretty;
  }
</style>
