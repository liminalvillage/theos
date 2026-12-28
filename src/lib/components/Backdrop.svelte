<!--
  The living backdrop: kronOS's seed-of-life skin on a canvas fixed behind the
  page. The page is the camera (lib/backdrop/camera.svelte.ts): scrolling
  down zooms out through the nested figures, and each sector turns them 30°.
  If the canvas cannot run, it goes and the CSS backdrop on <html> shows.
-->
<script lang="ts">
  import { onMount } from "svelte";
  import factory from "$lib/backdrop/seed-of-life";
  import type { BackdropPalette } from "$lib/backdrop/types";
  import { camera, TRAVEL_PER_SCREEN } from "$lib/backdrop/camera.svelte";
  import { theme } from "$lib/theme.svelte";

  let host: HTMLDivElement;
  let canvas: HTMLCanvasElement;
  let failed = $state(false);
  let repaint: () => void = () => {};

  /** Still, the figure's own slow drift draws at most this often. */
  const IDLE_MS = 1000 / 30;
  /** On arrival the figure opens: it starts this far in and settles out. */
  const INTRO = 2;
  const INTRO_TAU = 0.9;
  /** A full turn of the figure, in days (the twelve sectors). */
  const TURN = 12;

  const smooth = (prev: number, target: number, dt: number, tau: number) =>
    prev + (target - prev) * (1 - Math.exp(-dt / tau));

  function readPalette(): BackdropPalette {
    const cs = getComputedStyle(document.documentElement);
    const v = (name: string) => cs.getPropertyValue(name).trim();
    return {
      dark: theme.current === "dark",
      paper: v("--paper"),
      paperDeep: v("--paper-deep"),
      card: v("--card"),
      ink: v("--ink"),
      inkSoft: v("--ink-soft"),
      accent: v("--accent"),
      accentDeep: v("--accent-deep"),
      line: v("--line"),
      tones: [v("--paper"), v("--tone-1"), v("--tone-2")],
    };
  }

  // The theme's tokens land on <html> in the same tick; read them after.
  $effect(() => {
    void theme.current;
    repaint();
  });

  onMount(() => {
    const renderer = factory();
    let ok = false;
    try {
      ok = renderer.init(canvas);
    } catch (e) {
      console.warn("[backdrop] init failed", e);
    }
    if (!ok) {
      failed = true;
      return;
    }

    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mql.matches;
    let palette = readPalette();
    let w = 0;
    let h = 0;
    let dialX = 0.5;
    let dialY = 0.5;
    let dirty = true;

    const measure = () => {
      w = host.clientWidth;
      h = host.clientHeight;
      const cs = getComputedStyle(host);
      dialX = (parseFloat(cs.getPropertyValue("--dial-x")) || 50) / 100;
      dialY = (parseFloat(cs.getPropertyValue("--dial-y")) || 50) / 100;
      dirty = true;
    };
    measure();
    const resizer = new ResizeObserver(measure);
    resizer.observe(host);

    const onMotion = () => {
      reduced = mql.matches;
      dirty = true;
    };
    mql.addEventListener("change", onMotion);

    repaint = () =>
      requestAnimationFrame(() => {
        palette = readPalette();
        dirty = true;
      });

    const started = performance.now();
    let last = 0;
    let lastDraw = 0;
    let travel: number | null = null;
    let days = camera.days;
    let vTravel = 0;
    let vDays = 0;
    let intro = reduced ? 0 : INTRO;
    let raf = 0;

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (document.hidden || camera.covered || !w || !h) return;

      // Reduced motion: no scroll-linked zoom, no glides; the figure rests.
      const scrolled = reduced ? 0 : (window.scrollY / h) * TRAVEL_PER_SCREEN;
      const target = camera.base - scrolled + (reduced ? 0 : intro);
      // The short way round to the sector's angle.
      const turn = ((((camera.days - days + TURN / 2) % TURN) + TURN) % TURN) - TURN / 2;
      const moving =
        dirty ||
        travel === null ||
        Math.abs(target - travel) > 1e-4 ||
        Math.abs(turn) > 1e-4 ||
        Math.abs(vTravel) > 1e-3 ||
        Math.abs(vDays) > 1e-3;
      if (!moving && (reduced || now - lastDraw < IDLE_MS)) return;
      lastDraw = now;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
      last = now;
      dirty = false;

      if (travel === null || reduced) {
        travel = target;
        days += turn;
        vTravel = vDays = 0;
      } else {
        const nt = smooth(travel, target, dt, 0.16);
        const nd = days + turn * (1 - Math.exp(-dt / 0.4));
        vTravel = smooth(vTravel, (nt - travel) / dt, dt, 0.12);
        vDays = smooth(vDays, (nd - days) / dt, dt, 0.12);
        travel = nt;
        days = nd;
        intro *= Math.exp(-dt / INTRO_TAU);
        if (intro < 1e-3) intro = 0;
      }

      const dpr = Math.max(0.25, Math.min(window.devicePixelRatio || 1, renderer.maxDpr ?? 2));
      const bw = Math.max(1, Math.round(w * dpr));
      const bh = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== bw) canvas.width = bw;
      if (canvas.height !== bh) canvas.height = bh;

      try {
        renderer.draw({
          time: reduced ? 0 : (now - started) / 1000,
          travel,
          depth: 0,
          days,
          vTravel,
          vDays,
          cx: w * dialX,
          cy: h * dialY,
          width: w,
          height: h,
          dpr,
          palette,
          reducedMotion: reduced,
        });
      } catch (e) {
        console.warn("[backdrop] renderer failed, falling back to CSS", e);
        cancelAnimationFrame(raf);
        failed = true;
      }
    }
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      resizer.disconnect();
      mql.removeEventListener("change", onMotion);
      repaint = () => {};
      renderer.dispose();
    };
  });
</script>

<div class="stage" bind:this={host} aria-hidden="true">
  <canvas bind:this={canvas} class:failed></canvas>
</div>

<style>
  .stage {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    /* The large viewport, so a phone's collapsing toolbar never resizes it. */
    height: 100vh;
    height: 100lvh;
    z-index: 0;
    pointer-events: none;
    overflow: hidden;
  }
  canvas {
    display: block;
    width: 100%;
    height: 100%;
  }
  canvas.failed {
    display: none;
  }
  /* Whoever sets their own colours wants text on a plain ground. */
  @media (forced-colors: active) {
    .stage {
      display: none;
    }
  }
</style>
