// Where each holon sits in the navigator: the sectors on Metatron's cube with
// the whole at its centre, and circles inside circles, in one coordinate space, so moving between whole and part is only a change of view.
// Pure, and tested in nest.test.ts.

import type { Project } from "./model";

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export const WHOLE: Circle = { x: 0, y: 0, r: 100 };
/** The cube's thirteen circles share one size. Its outer six stand twice as far out as its inner six. */
export const NODE_R = 17;
const STEP = 39.5;

/** Sector `n` (from 1 to 12) on the cube: two to a spoke, clockwise from the top, the odd one outside. */
export function sectorCircle(n: number): Circle {
  const a = -Math.PI / 2 + (Math.floor((n - 1) / 2) * Math.PI) / 3;
  const d = n % 2 ? 2 * STEP : STEP;
  return { x: d * Math.cos(a), y: d * Math.sin(a), r: NODE_R };
}

/** The same place on the smaller cube inside `c`. */
export function seatOf(n: number, c: Circle): Circle {
  const s = sectorCircle(n);
  const k = c.r / WHOLE.r;
  return { x: c.x + s.x * k, y: c.y + s.y * k, r: s.r * k };
}

/** The cube's lines: every centre joined to every other, as one path. */
export const CUBE = (() => {
  const all = [WHOLE, ...Array.from({ length: 12 }, (_, i) => sectorCircle(i + 1))];
  return all
    .flatMap((a, i) => all.slice(i + 1).map((b) => `M${a.x.toFixed(2)} ${a.y.toFixed(2)}L${b.x.toFixed(2)} ${b.y.toFixed(2)}`))
    .join("");
})();

/** Projects sit below their sector's name: one alone, more in a ring, each with room for its own name under it. */
export function projectCircle(i: number, count: number, sector: Circle): Circle {
  const middle = { x: sector.x, y: sector.y + sector.r * 0.27 };
  const room = sector.r * 0.64;
  if (count === 1) return { ...middle, r: room * 0.66 };
  const s = Math.sin(Math.PI / count);
  const r = (room * s) / (1 + s);
  // Six or more in an even ring start at the top, which keeps their names off their neighbours.
  const turn = count > 4 && count % 2 === 0 ? i : i + 0.5;
  const a = -Math.PI / 2 + (turn * 2 * Math.PI) / count;
  const d = room - r;
  return { x: middle.x + d * Math.cos(a), y: middle.y + d * Math.sin(a), r: r * 0.66 };
}

/** The part in view, with the sector it is or belongs to. */
export type Focus<S extends { slug: string } = { slug: string }> =
  | { kind: "whole" }
  | { kind: "sector"; sector: S }
  | { kind: "project"; sector: S; project: Project };

/** What an address's hash names; anything unknown is the whole. */
export function focusOf<S extends { slug: string }>(hash: string, sectors: S[], projects: Project[]): Focus<S> {
  const id = hash.replace(/^#/, "");
  const project = projects.find((p) => p.id === id);
  const sector = sectors.find((s) => s.slug === (project ? project.sector.slug : id));
  if (!sector) return { kind: "whole" };
  return project ? { kind: "project", sector, project } : { kind: "sector", sector };
}

/** The address one step out. */
export const outwardOf = (focus: Focus) => (focus.kind === "project" ? `#${focus.sector.slug}` : "#whole");
