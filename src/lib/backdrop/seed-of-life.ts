// SPDX-FileCopyrightText: 2026 Rigenerativa SRL
// SPDX-License-Identifier: LicenseRef-Proprietary
//
// Ported from kronOS (apps/kronos/src/lib/themes/backdrop/skins/seed-of-life.ts).
// The renderer is unchanged; only the import paths differ. On this site the
// "dive" is the page scroll and the "days" are the twelve sectors: see
// camera.svelte.ts and components/Backdrop.svelte.
//
// seed-of-life — sacred geometry that unfolds as you dive. Every stage is one
// figure about the dial's centre, and what it shows depends on how large it
// has grown: a speck becomes the Seed of Life (seven circles), the seed
// blossoms into the Flower of Life (nineteen circles in their bounding ring),
// and the flower crystallises into Metatron's Cube (the thirteen circles of
// the Fruit of Life joined by all 78 lines). Stages nest by a factor of
// STAGE, so while one cube spreads past the edges a new seed is already
// opening at the centre — log-periodic, drawn at absolute indices, nothing
// wraps or pops. Travel and idle time counter-rotate alternate stages;
// sliding days turns the whole figure (two days = one sixfold step).
// Each cube carries one of the five Platonic solids drawn in its lines, as
// the old plates show them — the solid's near edges bold, its far ones
// faint, one face tinted, on the thirteen circles that make it — in its
// element's colour, glowing. One at a time: zooming out, each cube you meet
// brings the next (tetrahedron, cube, octahedron, icosahedron,
// dodecahedron), brightest while you travel outward.

import type { BackdropFactory, BackdropFrame, BackdropPalette } from "./types";
import { clamp, parseColor, rgb, rgba, smoothstep, type RGB } from "./color";
export { parseColor }; // the skin's tests read it here

const TAU = Math.PI * 2;
const SQRT3 = Math.sqrt(3);

/** Each stage's unit circle is this many times larger than the next one in. */
export const STAGE = 3;
const LOG_STAGE = Math.log(STAGE);
/** Stages per unit of travel: years → 3-day line ≈ 4.6 stages (≈ 150× zoom). */
export const STAGES_PER_TRAVEL = 0.4;
const ROT_PER_TRAVEL = 0.22;
const ROT_PER_SEC = 0.012;
const ROT_PER_DAY = Math.PI / 6;

// ── The figures (unit circle radius 1; tested) ────────────────────────────

type Pt = [number, number];
const ring = (n: number, d: number, off = 0): Pt[] =>
  Array.from({ length: n }, (_, k) => {
    const a = off + (k * TAU) / n;
    return [d * Math.cos(a), d * Math.sin(a)] as Pt;
  });

/** Seed of Life: the centre and six circles through it. */
export const SEED: readonly Pt[] = [[0, 0], ...ring(6, 1)];
/** Flower of Life: the seed plus the next twelve lattice circles (19 in all). */
export const FLOWER: readonly Pt[] = [...SEED, ...ring(6, SQRT3, Math.PI / 6), ...ring(6, 2)];
/** Fruit of Life: the thirteen centres Metatron's Cube joins. */
export const FRUIT: readonly Pt[] = [[0, 0], ...ring(6, 2), ...ring(6, 4)];
/** Metatron's Cube: every pair of the Fruit's centres (78 lines). */
export const METATRON: readonly [number, number][] = FRUIT.flatMap((_, a) =>
  FRUIT.slice(a + 1).map((__, k) => [a, a + 1 + k] as [number, number]),
);

// ── The Platonic solids in the cube ───────────────────────────────────────
// Each as the plates of Metatron's Cube draw it: the solid seen down a
// threefold axis, standing on the outer ring. The first four stand on the
// Fruit's centres, every edge one of the 78 lines; the dodecahedron's rim
// passes through the six outer centres, its other corners between them.
// Fruit indices: 0 the centre, 1–6 the inner ring, 7–12 the outer ring (the
// inner k and the outer k + 6 on one ray).

type Edge = [number, number];
const loop = (...v: number[]): Edge[] =>
  v.map((a, k) => [a, v[(k + 1) % v.length]] as Edge);
const spokes = (...v: number[]): Edge[] => v.map((b) => [0, b] as Edge);
const HEXAGON = loop(7, 8, 9, 10, 11, 12);
/** The outer centre a step round from outer `j`. */
const beside = (j: number, step: number) => 7 + ((j - 7 + step + 6) % 6);
/** An icosahedron's edges out of the inner corners `v`: their triangle, and each to the three rim corners it touches. */
const icoSide = (...v: number[]): Edge[] => [
  ...loop(...v),
  ...v.flatMap((i) => [-1, 0, 1].map((d) => [i, beside(i + 6, d)] as Edge)),
];

export interface Solid {
  name: string;
  /** Its colour on a light ground and on a dark one: its element's. */
  day: RGB;
  night: RGB;
  /** The points its corners fall on (two corners may share one). */
  nodes: readonly Pt[];
  /** The edges on the side toward the eye, drawn bold; as pairs of `nodes`. */
  edges: readonly Edge[];
  /** The edges behind, drawn faint. */
  hidden: readonly Edge[];
  /** One face, tinted: its corners in order. */
  face: readonly number[];
  /** The `nodes` that are its corners. */
  corners: readonly number[];
}

type Frame = Pick<Solid, "nodes" | "edges" | "hidden" | "face" | "corners">;

/** A solid on the Fruit's centres: its edges and face as Fruit indices. */
const onFruit = (edges: Edge[], hidden: Edge[], face: number[]): Frame => ({
  nodes: FRUIT,
  edges,
  hidden,
  face,
  corners: [...new Set([...edges, ...hidden].flat())].sort((a, b) => a - b),
});

/**
 * The dodecahedron down a threefold axis (a corner toward the eye), sized
 * so that its rim lies on the outer ring: its eight corners that are a
 * cube's fall on the centre and the six outer centres. The three faces
 * round the near corner and the rim are toward the eye.
 */
function dodecahedron(): Frame {
  const g = (1 + Math.sqrt(5)) / 2;
  const v: [number, number, number][] = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      for (const z of [-1, 1]) v.push([x, y, z]);
      v.push([0, x / g, y * g], [x / g, y * g, 0], [x * g, 0, y / g]);
    }
  // The plane across (1, 1, 1): its x toward the corner (1, 1, −1).
  const flat = v.map(
    ([x, y, z]) =>
      [(x + y - 2 * z) / Math.sqrt(6), (y - x) / Math.sqrt(2)] as Pt,
  );
  /** How near the eye a corner is. */
  const depth = v.map(([x, y, z]) => (x + y + z) / Math.sqrt(3));
  const k = 4 / Math.max(...flat.map(([x, y]) => Math.hypot(x, y)));
  const edges: Edge[] = [];
  const hidden: Edge[] = [];
  const joined = (a: number, b: number) =>
    Math.abs(Math.hypot(...v[a].map((c, i) => c - v[b][i])) - 2 / g) < 1e-9;
  for (let a = 0; a < v.length; a++)
    for (let b = a + 1; b < v.length; b++)
      if (joined(a, b))
        (Math.min(depth[a], depth[b]) < -1 ? hidden : edges).push([a, b]);
  // A face at the near corner: the corner, two of its neighbours, and the
  // two corners beyond them that are joined to each other.
  const top = depth.indexOf(Math.max(...depth));
  const near = v.map((_, i) => i).filter((i) => joined(top, i));
  const beyond = (i: number) =>
    v.map((_, j) => j).filter((j) => j !== top && joined(i, j));
  const [a, b] = near;
  let face: number[] = [];
  for (const x of beyond(a))
    for (const y of beyond(b)) if (joined(x, y)) face = [top, a, x, y, b];
  return {
    nodes: flat.map(([x, y]) => [x * k, y * k] as Pt),
    edges,
    hidden,
    face,
    corners: v.map((_, i) => i),
  };
}

/** The solids, in the order their cubes are met zooming out. */
export const SOLIDS: readonly Solid[] = [
  {
    name: "tetrahedron", // fire
    day: [206, 66, 40],
    night: [255, 128, 92],
    // seen from over its apex; its twin, through it, behind (the star)
    ...onFruit(
      [...loop(7, 9, 11), ...spokes(7, 9, 11)],
      loop(8, 10, 12),
      [0, 7, 9],
    ),
  },
  {
    name: "cube", // earth
    day: [52, 138, 72],
    night: [124, 224, 140],
    // seen down its diagonal: the near corner's three edges, the far one's
    ...onFruit(
      [...HEXAGON, ...spokes(8, 10, 12)],
      spokes(7, 9, 11),
      [0, 8, 9, 10],
    ),
  },
  {
    name: "octahedron", // air
    day: [196, 142, 14],
    night: [255, 222, 110],
    // seen down a face: the near face, and the far one turned against it
    ...onFruit(
      [...HEXAGON, ...loop(7, 9, 11)],
      loop(8, 10, 12),
      [7, 8, 9],
    ),
  },
  {
    name: "icosahedron", // water
    day: [30, 112, 204],
    night: [96, 188, 255],
    // seen down a face: the near face and its corners' edges to the rim
    ...onFruit(
      [...HEXAGON, ...icoSide(1, 3, 5)],
      icoSide(2, 4, 6),
      [1, 7, 8],
    ),
  },
  {
    name: "dodecahedron", // aether
    day: [128, 68, 196],
    night: [206, 160, 255],
    ...dodecahedron(),
  },
];

/** The solid stage `i`'s cube carries: the next one for each cube further out. */
export const solidOf = (i: number): number =>
  ((-i % SOLIDS.length) + SOLIDS.length) % SOLIDS.length;

/**
 * How lit a cube's solid is at the cube's unit size `u`: while the solid
 * stands about the dial (its corners from a quarter of the screen's short
 * side out to past its edges), handing over to the next cube's — cubes
 * nest STAGE apart, so one solid shows at a time.
 */
export function solidLight(u: number): number {
  return (
    smoothstep(LIT_FROM, LIT_FROM * 1.25, u) *
    (1 - smoothstep(LIT_FROM * STAGE, LIT_FROM * STAGE * 1.25, u))
  );
}
const LIT_FROM = 0.56;

/** A solid's glow at rest, beside its full light while travelling outward (1). */
export const REST_GLOW = 0.55;
/** Seconds the light takes to settle once the travel stops. */
const SETTLE = 1.4;

/** How much of each figure a stage shows at unit size `u` (its radius / reference). */
export function phases(u: number): { seed: number; flower: number; cube: number; out: number } {
  return {
    seed: smoothstep(0.04, 0.3, u),
    flower: smoothstep(0.22, 0.7, u),
    cube: smoothstep(0.55, 1.2, u),
    out: 1 - smoothstep(3.5, 8, u),
  };
}



// ── Renderer ──────────────────────────────────────────────────────────────

interface Look {
  palette: BackdropPalette;
  ground: string;
  glow: RGB;
  circle: string;
  line: string;
  alpha: number;
  /** The lit solids: each one's colour, and their light at full. */
  solids: string[];
  litAlpha: number;
}

function lookOf(p: BackdropPalette): Look {
  const ground = parseColor(p.tones[0] ?? p.paper, p.dark ? [18, 14, 34] : [248, 244, 234]);
  const glow = parseColor(p.tones[1] ?? p.paperDeep, ground);
  // Day: amethyst circles, old-gold lines. Night: gold circles, lavender lines.
  const accent = parseColor(p.dark ? p.accent : p.accentDeep, p.dark ? [227, 191, 106] : [81, 47, 130]);
  const second: RGB = p.dark ? [170, 146, 236] : [150, 110, 30];
  return {
    palette: p,
    ground: rgb(ground),
    glow,
    circle: rgb(accent),
    line: rgb(second),
    alpha: p.dark ? 0.26 : 0.24,
    solids: SOLIDS.map((sd) => rgb(p.dark ? sd.night : sd.day)),
    // Kept faint: a figure to find in the ground, not one that calls the
    // eye from the dial.
    litAlpha: p.dark ? 0.5 : 0.42,
  };
}

const factory: BackdropFactory = () => {
  let ctx: CanvasRenderingContext2D | null = null;
  let look: Look | null = null;
  let glowGrad: { key: string; g: CanvasGradient } | null = null;

  let cx = 0;
  let cy = 0;
  let diag = 0;
  let dpr = 1;
  /** The solids' light, 0..1: up at once while zooming out, settling after. */
  let outward = 0;
  let lastTime = 0;

  function circles(
    c: CanvasRenderingContext2D,
    pts: readonly Pt[],
    from: number,
    r: number,
    cos: number,
    sin: number,
  ): void {
    for (let k = from; k < pts.length; k++) {
      const [px, py] = pts[k];
      const x = cx + r * (px * cos - py * sin);
      const y = cy + r * (px * sin + py * cos);
      // Skip circles wholly off screen.
      if (Math.hypot(x - cx, y - cy) - r > diag) continue;
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    }
  }

  function drawStages(
    c: CanvasRenderingContext2D,
    L: Look,
    ref: number,
    zoom: number,
    drive: number,
    turn: number,
    alphaMul: number,
    glow: number,
  ): void {
    // Stage i's unit radius on screen: ref · STAGE^(zoom − i).
    const iMin = Math.ceil(zoom - Math.log(8) / LOG_STAGE);
    const iMax = Math.floor(zoom - Math.log(0.04) / LOG_STAGE);
    for (let i = iMin; i <= iMax; i++) {
      const u = Math.pow(STAGE, zoom - i);
      const r = ref * u;
      const ph = phases(u);
      const base = alphaMul * L.alpha * ph.out;
      if (base <= 0.002 || ph.seed <= 0.002) continue;
      const rot = (i & 1 ? -drive : drive) + (i * Math.PI) / 6 + turn;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      c.lineWidth = dpr * clamp(0.6 + r / (260 * dpr), 0.6, 1.6);

      // Seed of Life, with its vesica ring.
      c.strokeStyle = L.circle;
      c.globalAlpha = base * ph.seed * (1 - 0.35 * ph.cube);
      c.beginPath();
      circles(c, SEED, 0, r, cos, sin);
      c.moveTo(cx + 2 * r, cy);
      c.arc(cx, cy, 2 * r, 0, TAU);
      c.stroke();

      // Flower of Life: the next twelve circles and the bounding ring.
      if (ph.flower > 0.002) {
        c.globalAlpha = base * ph.flower * (1 - 0.5 * ph.cube);
        c.beginPath();
        circles(c, FLOWER, SEED.length, r, cos, sin);
        if (3 * r < diag) {
          c.moveTo(cx + 3 * r, cy);
          c.arc(cx, cy, 3 * r, 0, TAU);
        }
        c.stroke();
      }

      // Metatron's Cube: the Fruit's outer circles and all 78 lines.
      if (ph.cube > 0.002) {
        c.globalAlpha = base * ph.cube * 0.8;
        c.beginPath();
        circles(c, FRUIT, 7, r, cos, sin);
        c.stroke();
        c.strokeStyle = L.line;
        c.globalAlpha = base * ph.cube;
        c.beginPath();
        for (const [a, b] of METATRON) {
          const [ax, ay] = FRUIT[a];
          const [bx, by] = FRUIT[b];
          c.moveTo(cx + r * (ax * cos - ay * sin), cy + r * (ax * sin + ay * cos));
          c.lineTo(cx + r * (bx * cos - by * sin), cy + r * (bx * sin + by * cos));
        }
        c.stroke();
        // The thirteen centres, as points of light.
        c.fillStyle = L.line;
        c.beginPath();
        const dr = Math.max(1.2 * dpr, r * 0.04);
        for (const [px, py] of FRUIT) {
          const x = cx + r * (px * cos - py * sin);
          const y = cy + r * (px * sin + py * cos);
          c.moveTo(x + dr, y);
          c.arc(x, y, dr, 0, TAU);
        }
        c.globalAlpha = base * ph.cube * 1.6;
        c.fill();
      }

      // The solid this cube carries, as the plates draw it: the thirteen
      // circles that make it, a face tinted, the far edges faint, the near
      // ones bold under a glow (wide soft strokes: canvas blur is not
      // everywhere), its corners bright.
      const lit = alphaMul * L.litAlpha * glow * solidLight(u);
      if (lit > 0.01) {
        const k = solidOf(i);
        const S = SOLIDS[k];
        const w = c.lineWidth;
        const bold = Math.max(1.5 * dpr, w * 1.5);
        const X = (q: Pt) => cx + r * (q[0] * cos - q[1] * sin);
        const Y = (q: Pt) => cy + r * (q[0] * sin + q[1] * cos);
        const trace = (edges: readonly Edge[]) => {
          c.beginPath();
          for (const [a, b] of edges) {
            c.moveTo(X(S.nodes[a]), Y(S.nodes[a]));
            c.lineTo(X(S.nodes[b]), Y(S.nodes[b]));
          }
        };
        // the Fruit of Life it is drawn on
        c.strokeStyle = L.circle;
        c.lineWidth = w;
        c.globalAlpha = lit * 0.42;
        c.beginPath();
        circles(c, FRUIT, 0, r, cos, sin);
        c.stroke();

        c.strokeStyle = L.solids[k];
        c.fillStyle = L.solids[k];
        c.lineCap = "round";
        // one face, tinted
        c.beginPath();
        S.face.forEach((n, j) => {
          if (j) c.lineTo(X(S.nodes[n]), Y(S.nodes[n]));
          else c.moveTo(X(S.nodes[n]), Y(S.nodes[n]));
        });
        c.closePath();
        c.globalAlpha = lit * 0.14;
        c.fill();
        // the far edges
        trace(S.hidden);
        c.lineWidth = Math.max(dpr, w);
        c.globalAlpha = lit * 0.42;
        c.stroke();
        // the near edges, glowing
        trace(S.edges);
        c.lineWidth = bold * 5;
        c.globalAlpha = lit * 0.07;
        c.stroke();
        c.lineWidth = bold * 2.6;
        c.globalAlpha = lit * 0.17;
        c.stroke();
        c.lineWidth = bold;
        c.globalAlpha = lit;
        c.stroke();
        // its corners
        const nr = bold * 1.3;
        c.beginPath();
        for (const n of S.corners) {
          const x = X(S.nodes[n]);
          const y = Y(S.nodes[n]);
          c.moveTo(x + nr, y);
          c.arc(x, y, nr, 0, TAU);
        }
        c.fill();
        c.lineWidth = w;
      }
    }
  }

  return {
    maxDpr: 2,
    init(canvas) {
      ctx = canvas.getContext("2d", { alpha: false });
      return ctx !== null;
    },
    draw(f: BackdropFrame) {
      const c = ctx;
      if (!c) return;
      const W = c.canvas.width;
      const H = c.canvas.height;
      if (W <= 1 || H <= 1) return;
      if (!look || look.palette !== f.palette) {
        look = lookOf(f.palette);
        glowGrad = null;
      }
      const L = look;
      dpr = f.dpr;
      cx = f.cx * dpr;
      cy = f.cy * dpr;
      diag = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4 * dpr;

      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 1;
      c.fillStyle = L.ground;
      c.fillRect(0, 0, W, H);

      const key = `${W}x${H}@${Math.round(cx)},${Math.round(cy)}`;
      if (!glowGrad || glowGrad.key !== key) {
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, diag * 0.8);
        g.addColorStop(0, rgba(L.glow, 1));
        g.addColorStop(1, rgba(L.glow, 0));
        glowGrad = { key, g };
      }
      c.fillStyle = glowGrad.g;
      c.fillRect(0, 0, W, H);

      // At u = 1 the full cube (radius 5) spans about half the short side.
      const ref = Math.min(W, H) * 0.1;
      const zoom = f.travel * STAGES_PER_TRAVEL;
      // A slow breath at rest, so the figure is alive but never busy.
      const breath = f.reducedMotion ? 0 : 0.015 * Math.sin(f.time * 0.4);
      const drive = f.travel * ROT_PER_TRAVEL + f.time * ROT_PER_SEC;
      const turn = f.days * ROT_PER_DAY;

      // The solids' light: full while travelling outward, then settling to
      // the glow they keep at rest.
      const dt = clamp(f.time - lastTime, 0, 0.25);
      lastTime = f.time;
      outward = f.reducedMotion
        ? 0
        : Math.max(
            smoothstep(0.08, 1.2, -f.vTravel),
            outward * Math.exp(-dt / SETTLE),
          );
      const glow = REST_GLOW + (1 - REST_GLOW) * outward;

      c.lineJoin = "round";
      if (!f.reducedMotion) {
        const vt = clamp(f.vTravel, -12, 12);
        const vd = clamp(f.vDays, -4, 4);
        const g = clamp(Math.abs(vt) * 0.06 + Math.abs(vd) * 0.25, 0, 0.6);
        if (g > 0.02) {
          drawStages(
            c,
            L,
            ref,
            zoom - vt * STAGES_PER_TRAVEL * 0.06,
            drive - vt * ROT_PER_TRAVEL * 0.06,
            turn - vd * ROT_PER_DAY * 0.15,
            g,
            // (the trail is the geometry's alone: a solid drawn twice
            // would not read)
            0,
          );
        }
      }
      drawStages(c, L, ref * (1 + breath), zoom, drive, turn, 1, glow);
      c.globalAlpha = 1;
    },
    dispose() {
      ctx = null;
      look = null;
      glowGrad = null;
    },
  };
};

export default factory;
