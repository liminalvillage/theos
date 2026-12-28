<!--
  The holons as circles inside circles, seen through a round lens. The sectors
  sit on Metatron's cube, with THΞOS at its centre. Entering a part moves the
  view into it; clicking outside it moves out. Inside a project the twelve
  sectors appear again, sized by its effect on each. Colour says which sector;
  a solid edge or line helps it, a dashed one harms it. The text beside it
  (routes/navigator) offers every same move, so the picture is hidden from
  assistive technology.
-->
<script lang="ts">
  import { cubicInOut } from "svelte/easing";
  import { prefersReducedMotion, Tween } from "svelte/motion";
  import type { Project } from "./model";
  import { CUBE, NODE_R, projectCircle, seatOf, sectorCircle, WHOLE, type Focus } from "./nest";
  import { MAX_EFFECT } from "./profile.js";

  interface Sector {
    slug: string;
    title: string;
    number: number;
  }
  let { sectors, projects, focus, outward }: { sectors: Sector[]; projects: Project[]; focus: Focus; outward: string } = $props();

  let size = $state(600);
  /** The sector or project under the pointer: its threads stand out. */
  let pointed = $state<string | null>(null);
  const point = (id: string) => ({
    onpointerenter: () => (pointed = id),
    onpointerleave: () => (pointed = null),
  });
  /** Whether a thread touches the part in view. The whole shows them all. */
  const concerns = (p: Project, slug: string) =>
    focus.kind === "whole" ||
    (focus.kind === "sector" ? p.sector.slug === focus.sector.slug || slug === focus.sector.slug : p.id === focus.project.id);

  const placed = $derived(sectors.map((s) => ({ ...s, c: sectorCircle(s.number) })));
  const parts = $derived(
    placed.flatMap((s) => {
      const own = projects.filter((p) => p.sector.slug === s.slug);
      return own.map((p, i) => {
        const c = projectCircle(i, own.length, s.c);
        const seats = placed.map((to) => {
          const value = p.effects.find((e) => e.slug === to.slug)?.value ?? 0;
          const at = seatOf(to.number, c);
          return {
            slug: to.slug,
            title: to.title,
            number: to.number,
            value,
            ...at,
            reach: at.r,
            r: c.r * (0.05 + (0.12 * Math.abs(value)) / MAX_EFFECT),
          };
        });
        // A thread from the project to every other sector it changes, straight as the cube's lines.
        const threads = p.effects
          .filter((e) => e.slug !== s.slug)
          .map((e) => {
            const to = placed.find((x) => x.slug === e.slug)!.c;
            return { slug: e.slug, number: e.number, value: e.value, d: `M${c.x} ${c.y}L${to.x} ${to.y}` };
          });
        return { p, c, seats, threads };
      });
    }),
  );

  const target = $derived.by(() => {
    if (focus.kind === "sector") {
      const c = placed.find((s) => s.slug === focus.sector.slug)!.c;
      return { x: c.x, y: c.y, r: c.r * 1.22 };
    }
    if (focus.kind === "project") {
      const c = parts.find((x) => x.p.id === focus.project.id)!.c;
      return { x: c.x, y: c.y, r: c.r * 1.16 };
    }
    return { ...WHOLE, r: 101 };
  });

  // svelte-ignore state_referenced_locally
  const view = new Tween({ ...target }, { easing: cubicInOut });
  $effect(() => {
    view.set(target, { duration: prefersReducedMotion.current ? 0 : 800 });
  });

  const v = $derived(view.current);
  /** One screen pixel in the drawing's units: names keep their size at any depth. */
  const px = $derived((2 * v.r) / size);

  /** Whatever lies outside the part in view leads out of it. */
  const within = (slug: string, project?: string) =>
    focus.kind === "whole" ||
    (focus.kind === "sector" ? focus.sector.slug === slug : focus.project.id === project);

  const lines = (title: string) => {
    const out: string[] = [];
    for (const word of title.split(" ")) {
      const last = out[out.length - 1];
      if (last && (last + " " + word).length <= 15) out[out.length - 1] += ` ${word}`;
      else out.push(word);
    }
    return out;
  };
</script>

<div class="lens" aria-hidden="true" bind:clientWidth={size}>
  <svg viewBox="{v.x - v.r} {v.y - v.r} {2 * v.r} {2 * v.r}">
    {#if focus.kind === "whole"}
      <circle class="whole" r={WHOLE.r} />
    {:else}
      <a href={outward} tabindex="-1" class="out">
        <title>Zoom out</title>
        <circle class="beyond" r={WHOLE.r * 2} />
        <circle class="whole" r={WHOLE.r} />
      </a>
    {/if}
    <path class="cube" d={CUBE} />

    {#each parts as { p, threads } (p.id)}
      {#each threads.filter((t) => concerns(p, t.slug)) as t (t.slug)}
        <path class="thread" class:lit={pointed !== null && [p.id, p.sector.slug, t.slug].includes(pointed)} class:harm={t.value < 0} d={t.d} stroke-width={Math.abs(t.value)} style:--sector="var(--sector-{t.number})" />
      {/each}
    {/each}

    <circle class="centre" r={NODE_R} />
    {#if focus.kind === "whole"}
      <text class="name" font-size={NODE_R * 0.38}>THΞOS</text>
    {/if}

    {#each placed as s (s.slug)}
      {@const wide = s.c.r / px}
      <a
        href={within(s.slug) ? `#${s.slug}` : outward}
        tabindex="-1"
        class="sector"
        class:out={!within(s.slug)}
        class:here={focus.kind === "sector" && focus.sector.slug === s.slug}
        style:--sector="var(--sector-{s.number})"
        {...point(s.slug)}
      >
        <title>{s.title}</title>
        <circle cx={s.c.x} cy={s.c.y} r={s.c.r} />
        {#if focus.kind !== "project"}
          {@const hosting = parts.some((x) => x.p.sector.slug === s.slug)}
          {#if focus.kind === "sector"}
            <text x={s.c.x} y={s.c.y - s.c.r * 0.55} font-size={Math.min(20 * px, s.c.r * 0.125)}>{s.title}</text>
          {:else if wide > 42}
            {@const words = lines(s.title)}
            <!-- In a small circle the type shrinks with it, so the longest word still fits. -->
            {@const type = Math.min((hosting ? 13.5 : 16) * px, s.c.r * (hosting ? 0.21 : 0.29))}
            {#each words as w, i (i)}
              <text
                x={s.c.x}
                y={s.c.y - (hosting ? s.c.r * 0.53 : 0) + (i - (words.length - 1) / 2) * 1.1 * type}
                font-size={type}>{w}</text
              >
            {/each}
          {:else}
            <text x={s.c.x} y={s.c.y - (hosting ? s.c.r * 0.5 : 0)} font-size={14 * px}>{s.number}</text>
          {/if}
        {/if}
      </a>
    {/each}

    {#each parts as { p, c, seats } (p.id)}
      {@const inside = within(p.sector.slug, p.id)}
      <a href={inside ? `#${p.id}` : outward} tabindex="-1" class="project" class:out={!inside} style:--sector="var(--sector-{p.sector.number})" {...point(p.id)}>
        <title>{p.name}</title>
        <circle cx={c.x} cy={c.y} r={c.r} />
      </a>
      {#if focus.kind === "project" && inside}
        {@const words = lines(p.name)}
        {@const type = c.r * 0.07}
        <path class="cube" d={CUBE} transform="translate({c.x} {c.y}) scale({c.r / WHOLE.r})" />
        {#each seats as s (s.slug)}
          <a
            href="#{s.slug}"
            tabindex="-1"
            class="seat"
            class:help={s.value > 0}
            class:harm={s.value < 0}
            style:--sector="var(--sector-{s.number})"
          >
            <title>{s.title}</title>
            <circle class="reach" cx={s.x} cy={s.y} r={s.reach} />
            <circle cx={s.x} cy={s.y} r={s.r} />
            <text x={s.x} y={s.value ? s.y : s.y + s.r + 10 * px} font-size={14 * px}>{s.number}</text>
          </a>
        {/each}
        {#each words as w, i (i)}
          <text class="label" x={c.x} y={c.y + (i - (words.length - 1) / 2) * 1.12 * type} font-size={type}>{w}</text>
        {/each}
      {:else}
        {#each seats as s (s.slug)}
          <circle
            class="seat"
            class:harm={s.value < 0}
            cx={s.x}
            cy={s.y}
            r={s.r}
            style:--sector="var(--sector-{s.number})"
          />
        {/each}
        {#if focus.kind === "sector" && inside && c.r / px > 28}
          {#each lines(p.name) as w, i (i)}
            <text x={c.x} y={c.y + c.r + (8.5 + i * 11.5) * px} font-size={12.5 * px}>{w}</text>
          {/each}
        {/if}
      {/if}
    {/each}
  </svg>
</div>

<style>
  .lens {
    width: 100%;
    aspect-ratio: 1;
    border: 1px solid var(--accent);
    border-radius: 50%;
    overflow: hidden;
    background: color-mix(in srgb, var(--paper-deep) 88%, transparent);
  }
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
  circle,
  path {
    vector-effect: non-scaling-stroke;
  }
  /* A pointer's click focuses the link, and the zoom would magnify its ring. Keyboards use the text. */
  a {
    outline: none;
  }
  .out {
    cursor: zoom-out;
  }
  .here {
    cursor: default;
  }
  .beyond {
    fill: transparent;
  }
  .whole {
    fill: color-mix(in srgb, var(--paper) 72%, transparent);
  }
  .cube {
    fill: none;
    stroke: var(--accent);
    stroke-opacity: 0.16;
    pointer-events: none;
  }
  .centre {
    fill: var(--paper);
    stroke: color-mix(in srgb, var(--accent) 45%, transparent);
    pointer-events: none;
  }
  .sector > circle {
    fill: color-mix(in srgb, var(--sector) 15%, var(--paper));
    stroke: color-mix(in srgb, var(--sector) 30%, transparent);
    transition: fill var(--fade);
  }
  .sector:not(.here, .out):hover > circle {
    fill: color-mix(in srgb, var(--sector) 25%, var(--paper));
  }
  .project > circle {
    fill: var(--card);
    stroke: color-mix(in srgb, var(--sector) 30%, transparent);
    transition: fill var(--fade);
  }
  .project:not(.out):hover > circle {
    fill: var(--paper);
  }
  .thread {
    fill: none;
    stroke: var(--sector);
    stroke-opacity: 0.2;
    pointer-events: none;
    transition: stroke-opacity var(--fade);
  }
  .thread.lit {
    stroke-opacity: 0.8;
  }
  .thread.harm {
    stroke-dasharray: 7 5;
  }
  .seat,
  .seat > circle {
    fill: color-mix(in srgb, var(--sector) 24%, var(--card));
    stroke: color-mix(in srgb, var(--sector) 50%, transparent);
    pointer-events: none;
  }
  .harm:not(.thread),
  .harm > circle {
    stroke: var(--sector);
    stroke-width: 1.5;
    stroke-dasharray: 4 3;
  }
  .seat > .reach {
    fill: transparent;
    stroke: none;
    stroke-width: 1;
    stroke-dasharray: none;
    pointer-events: all;
  }
  .seat:hover > .reach {
    stroke: var(--ink);
  }
  text {
    fill: var(--ink);
    stroke: none;
    text-anchor: middle;
    dominant-baseline: central;
    pointer-events: none;
  }
  /* A project's name stays readable over the cube's lines. */
  .label {
    stroke: var(--card);
    stroke-width: 4px;
    stroke-linejoin: round;
    paint-order: stroke;
    vector-effect: non-scaling-stroke;
  }
  .name {
    letter-spacing: 0.22em;
  }
  :is(.help, .harm) > text {
    font-weight: 600;
  }
</style>
