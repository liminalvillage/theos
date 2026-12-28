// The grid the map draws: the H3 cells at the scale in view, and which of them
// hold something.
//
// Kept in step with the Holons kiosk's dock map (apps/kiosk/src/lib/maplens.ts
// in liminalvillage/holons), so a zoom shows the same cells here as there: the
// same zoom bands, the same outlines walked along the globe, the same way of
// finding the cells in view. Two things differ. The site never draws a cell
// finer than a town (PLACE_RES), and an outline here is a line that may end a
// whole turn from where it began, so the cell round a pole is drawn too.
//
// Pure, and tested in grid.test.ts. It loads h3-js, which is large: the map
// imports this file only once it is drawn.

import { cellToBoundary, cellToChildren, cellToParent, getHexagonEdgeLengthAvg, getRes0Cells, getResolution, polygonToCells } from "h3-js";
import { PLACE_RES } from "$lib/place.js";

/** Up to each zoom, the resolution drawn: the bands of the Holons dashboard and kiosk. */
const BANDS: readonly (readonly [number, number])[] = [
  [3.0, 0],
  [4.4, 1],
  [5.7, 2],
  [7.1, 3],
  [8.4, 4],
  [9.8, 5],
];

/** The resolution the grid is drawn at for a zoom: coarser the further out, never finer than a town. */
export function resFor(zoom: number): number {
  for (const [upTo, res] of BANDS) if (zoom <= upTo) return res;
  return PLACE_RES;
}

const DEG = Math.PI / 180;
type LngLat = [number, number];
type Vec = [number, number, number];

const vec = ([lng, lat]: LngLat): Vec => [Math.cos(lat * DEG) * Math.cos(lng * DEG), Math.cos(lat * DEG) * Math.sin(lng * DEG), Math.sin(lat * DEG)];
const dot = (a: Vec, b: Vec) => Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));

/** The points from `a` towards `b` along the globe, `a` included and `b` not, no further apart than `step` degrees. */
function walk(a: LngLat, b: LngLat, step: number): LngLat[] {
  const [A, B] = [vec(a), vec(b)];
  const angle = Math.acos(dot(A, B));
  const steps = Math.max(1, Math.ceil(angle / DEG / step));
  const points: LngLat[] = [a];
  for (let k = 1; k < steps; k++) {
    const [p, q] = [Math.sin((1 - k / steps) * angle) / Math.sin(angle), Math.sin((k / steps) * angle) / Math.sin(angle)];
    const [x, y, z] = [p * A[0] + q * B[0], p * A[1] + q * B[1], p * A[2] + q * B[2]];
    points.push([Math.atan2(y, x) / DEG, Math.asin(Math.max(-1, Math.min(1, z))) / DEG]);
  }
  return points;
}

/**
 * How finely an edge is walked, in degrees of arc. A cell's edge is straight
 * on the globe, and a map draws each piece straight on its own sheet, so the
 * edge of a wide cell is given as many short pieces. A cell the size of a
 * region or less keeps its six corners.
 */
export const STEP = 0.5;

/**
 * A cell's outline as a line of [longitude, latitude] that ends where it
 * began. The longitudes run on past ±180 instead of jumping, so a cell on the
 * date line stays one small shape; the map brings them back. Round a pole the
 * line ends a whole turn from its start, which is the same point on the Earth.
 */
export function edge(cell: string, step = STEP): LngLat[] {
  const corners = cellToBoundary(cell, true) as LngLat[];
  // h3 repeats the first corner at the end.
  const open = corners.slice(0, -1);
  const points = open.flatMap((a, i) => walk(a, open[(i + 1) % open.length], step));
  points.push(points[0]);
  let turn = 0;
  let before: number | null = null;
  return points.map(([lng, lat]) => {
    if (before !== null) {
      if (lng + turn - before > 180) turn -= 360;
      else if (lng + turn - before < -180) turn += 360;
    }
    before = lng + turn;
    return [before, lat];
  });
}

/** The outline as a ring that can be filled, or null for the cell round a pole, which has no inside on a flat sheet. */
export function ring(cell: string, step = STEP): LngLat[] | null {
  const line = edge(cell, step);
  return Math.abs(line[line.length - 1][0] - line[0][0]) < 1 ? line : null;
}

/** A view of the map in degrees, as Mapbox tells it: longitudes may run past ±180. */
export interface View {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** Every cell on the Earth at a resolution: 122, 842 or 5,882 of them. None for a finer one, which would be tens of thousands. */
export function everywhere(res: number): string[] {
  if (res < 0 || res > 2) return [];
  const base = getRes0Cells();
  return res === 0 ? base : base.flatMap((c) => cellToChildren(c, res));
}

/** Kilometres in a degree of latitude. */
const KM = 40008 / 360;

/**
 * A view widened by a cell on each side, and a tenth of itself. h3 keeps a
 * cell when its centre is inside, so without the margin the cells that only
 * reach into the view would be missing round its edge. Never widened past
 * half the globe, where h3 no longer fills.
 */
export function widened(view: View, res: number): View {
  const span = view.east - view.west;
  const cell = (getHexagonEdgeLengthAvg(res, "km") * 2) / KM;
  // A degree of longitude is shorter towards the poles.
  const narrow = Math.max(0.15, Math.cos(((view.north + view.south) / 2) * DEG));
  const dy = Math.max((view.north - view.south) * 0.1, cell);
  const dx = Math.min(Math.max(span * 0.1, cell / narrow), Math.max(0, (179.9 - span) / 2));
  return { west: view.west - dx, east: view.east + dx, south: view.south - dy, north: view.north + dy };
}

/** The cells in a view. A view of half the globe or more is answered with every cell there is. */
export function within(view: View, res: number): string[] {
  let { west, east } = view;
  const span = east - west;
  if (!(span > 0)) return [];
  if (span >= 180) return everywhere(res);
  // h3 copes with an east edge past 180, not with a west edge out of range.
  const turns = Math.floor((west + 180) / 360) * 360;
  west -= turns;
  east -= turns;
  const [north, south] = [Math.min(89.5, view.north), Math.max(-89.5, view.south)];
  if (!(north > south)) return [];
  try {
    return polygonToCells([[north, west], [north, east], [south, east], [south, west], [north, west]], res);
  } catch {
    return [];
  }
}

/**
 * The grid for a view at a zoom: the cells of the zoom's resolution, or of the
 * first coarser one that is no more than `most`. A grid one size too wide still
 * says where one is; bare ground says nothing.
 */
export function gridFor(view: View, zoom: number, most = 3000): { res: number; cells: string[]; whole: boolean } {
  const whole = view.east - view.west >= 180;
  for (let res = resFor(zoom); res >= 0; res--) {
    const cells = within(widened(view, res), res);
    if (cells.length && cells.length <= most) return { res, cells, whole };
  }
  return { res: 0, cells: everywhere(0), whole: true };
}

/** Something with a place: its town-sized cell, the sector it is coloured by, and how much it counts for. */
export interface Placed {
  hex: string;
  sector: number | null;
  weight: number;
}

/** A cell that holds something: how much, and the sector that weighs most in it. */
export interface Lit {
  hex: string;
  count: number;
  sector: number | null;
}

/** The cells of a resolution that hold something, each with the sector that weighs most there; the lower number where two weigh the same. */
export function litAt(placed: Placed[], res: number): Lit[] {
  const by = new Map<string, Map<number | null, number>>();
  for (const p of placed) {
    const cell = getResolution(p.hex) > res ? cellToParent(p.hex, res) : p.hex;
    const tally = by.get(cell) ?? new Map<number | null, number>();
    tally.set(p.sector, (tally.get(p.sector) ?? 0) + p.weight);
    by.set(cell, tally);
  }
  return [...by].map(([hex, tally]) => {
    const [sector] = [...tally].sort((a, b) => b[1] - a[1] || (a[0] ?? 99) - (b[0] ?? 99))[0];
    return { hex, sector, count: [...tally.values()].reduce((a, b) => a + b, 0) };
  });
}

/** The smallest box round a line, as Mapbox takes it: south-west, then north-east. */
export function boxOf(line: LngLat[]): [LngLat, LngLat] {
  const [lngs, lats] = [line.map((p) => p[0]), line.map((p) => p[1])];
  return [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]];
}
