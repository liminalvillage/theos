// The map: what has a place, and how the places hang together.
//
// A thing is a root (a place THΞOS grows from, see scripts/roots.yaml), a
// project, a build of a tool, or a quest needed in one place. Things in one H3
// cell make a spot. Two spots are linked in three ways, all worked out from
// what is already known, never stored:
//
// - root: the roots are one ground, so each is joined to the nearest other.
// - spread: the same tool in two places. Each place is joined to the nearest
//   one that has it, however far, so the lines show how a tool travels.
// - sector: two places within NEAR_KM that touch the same sector. A project
//   that feeds water and one that drains it share the same well, so the line
//   says they have something to settle. It is a strain where either side
//   takes from the sector.
//
// Pure, and tested in model.test.ts. The cells and their outlines come from
// place.js, on the server.

import type { Draft, Project } from "$lib/projects/model";
import type { Quest } from "$lib/work/model";

/** How far two places can be and still share a sector's ground. */
export const NEAR_KM = 100;

export type LatLng = [number, number];

export interface Thing {
  kind: "root" | "project" | "build" | "need";
  title: string;
  /** Its page on this site; a root's own site. */
  href: string;
  /** What a root is, in a few words. */
  what?: string;
  /** Where its effects are told in full, when that is not `href`. */
  profile?: string;
  /** Its effects were read from outside, and its own people have not confirmed them. */
  draft?: boolean;
  hex: string;
  place: string | null;
  /** The sectors it touches, by number, and how: -3 to 3. A tool counts for its sector. */
  touches: { sector: number; value: number }[];
  /** The tool's quest, for a build or a need. */
  quest: string | null;
}

export interface Spot {
  hex: string;
  at: LatLng;
  name: string | null;
  things: Thing[];
  /** The sector that weighs most here, which colours it; null when nothing here touches one. */
  sector: number | null;
}

export interface Link {
  kind: "root" | "spread" | "sector";
  from: string;
  to: string;
  sector: number | null;
  /** One side takes from the sector the other gives to. */
  strain: boolean;
  km: number;
}

/** Where a draft's effects are told in full; a hosted root's are among the projects. */
export const profileOf = (d: Draft): string => (d.draft ? `/projects/drafts/#${d.id}` : `/projects/#${d.holon}`);

/**
 * Everything that has a place: the roots first, so a place is named after its
 * root, then what the plan holds. A finished quest is no longer needed anywhere.
 */
export function thingsOf(quests: Omit<Quest, "description">[], projects: Project[], roots: Draft[] = []): Thing[] {
  const effects = (p: Project) => p.effects.map((e) => ({ sector: e.number, value: e.value }));
  const things: Thing[] = roots.flatMap((r) =>
    r.hex
      ? [{
          kind: "root" as const,
          title: r.name,
          href: r.url ?? profileOf(r),
          what: r.description,
          profile: profileOf(r),
          draft: r.draft,
          hex: r.hex,
          place: r.name,
          touches: effects(r),
          quest: null,
        }]
      : [],
  );
  // A root the sectors host is one thing, not two.
  const rooted = new Set(roots.map((r) => r.holon));
  for (const p of projects) {
    if (!p.hex || rooted.has(p.id)) continue;
    things.push({
      kind: "project",
      title: p.name,
      href: `/projects/#${p.id}`,
      hex: p.hex,
      place: p.place,
      touches: effects(p),
      quest: null,
    });
  }
  for (const q of quests) {
    const touches = q.sector ? [{ sector: q.sector.number, value: 1 }] : [];
    const tool = { title: q.title, href: `/work/${q.id}/`, quest: q.id };
    for (const b of q.builds) {
      if (b.hex) things.push({ kind: "build", ...tool, hex: b.hex, place: b.place ?? null, touches });
    }
    if (q.hex && q.phase !== "done") {
      // Wanting a tool does not yet give anything to its sector.
      things.push({ kind: "need", ...tool, hex: q.hex, place: null, touches: touches.map((t) => ({ ...t, value: 0 })) });
    }
  }
  return things;
}

/** The things gathered by cell, in the order their cells first appear. */
export function spotsOf(things: Thing[], centre: (hex: string) => LatLng): Spot[] {
  const by = new Map<string, Thing[]>();
  for (const t of things) by.set(t.hex, [...(by.get(t.hex) ?? []), t]);
  return [...by].map(([hex, here]) => {
    const weight = new Map<number, number>();
    for (const t of here) for (const { sector, value } of t.touches) weight.set(sector, (weight.get(sector) ?? 0) + Math.max(1, Math.abs(value)));
    const [sector] = [...weight].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0] ?? [null];
    return { hex, at: centre(hex), name: here.find((t) => t.place)?.place ?? null, things: here, sector };
  });
}

const RAD = Math.PI / 180;

/** The distance over the ground between two points, in km. */
export function km([lat1, lng1]: LatLng, [lat2, lng2]: LatLng): number {
  const h =
    Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 +
    Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lng2 - lng1) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** The lines between spots: see the top of this file. One line for each pair and reason. */
export function linksOf(spots: Spot[]): Link[] {
  const links = new Map<string, Link>();
  const add = (kind: Link["kind"], a: Spot, b: Spot, sector: number | null, strain: boolean) => {
    const [from, to] = a.hex < b.hex ? [a, b] : [b, a];
    const key = `${kind} ${sector} ${from.hex} ${to.hex}`;
    const known = links.get(key);
    if (known) known.strain ||= strain;
    else links.set(key, { kind, from: from.hex, to: to.hex, sector, strain, km: Math.round(km(a.at, b.at)) });
  };
  const nearest = (a: Spot, among: Spot[]) =>
    among.filter((b) => b.hex !== a.hex).sort((x, y) => km(a.at, x.at) - km(a.at, y.at))[0];

  // The roots, one ground.
  const rooted = spots.filter((s) => s.things.some((t) => t.kind === "root"));
  for (const a of rooted) {
    const b = nearest(a, rooted);
    if (b) add("root", a, b, null, false);
  }

  // The same tool, from place to place.
  const tools = new Set(spots.flatMap((s) => s.things.flatMap((t) => (t.quest ? [t.quest] : []))));
  for (const quest of tools) {
    const having = spots.filter((s) => s.things.some((t) => t.quest === quest));
    const sector = having[0].things.find((t) => t.quest === quest)?.touches[0]?.sector ?? null;
    for (const a of having) {
      const b = nearest(a, having);
      if (b) add("spread", a, b, sector, false);
    }
  }

  // The same sector, on the same ground.
  const sum = (s: Spot, sector: number) =>
    s.things.flatMap((t) => t.touches).filter((t) => t.sector === sector).map((t) => t.value);
  for (const a of spots) {
    for (const sector of new Set(a.things.flatMap((t) => t.touches.map((x) => x.sector)))) {
      const b = nearest(a, spots.filter((s) => sum(s, sector).length && km(a.at, s.at) <= NEAR_KM));
      if (b) add("sector", a, b, sector, [...sum(a, sector), ...sum(b, sector)].some((v) => v < 0));
    }
  }
  return [...links.values()];
}

/**
 * The shortest way over the globe from one point to another, as points along
 * it, so a line drawn through them bends as the Earth does.
 */
export function arc(from: LatLng, to: LatLng, steps = 32): LatLng[] {
  const xyz = ([lat, lng]: LatLng) => [Math.cos(lat * RAD) * Math.cos(lng * RAD), Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD)];
  const [a, b] = [xyz(from), xyz(to)];
  const angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (angle < 1e-9) return [from, to];
  const points: LatLng[] = [];
  let before = from[1];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const [p, q] = [Math.sin((1 - f) * angle) / Math.sin(angle), Math.sin(f * angle) / Math.sin(angle)];
    const [x, y, z] = [p * a[0] + q * b[0], p * a[1] + q * b[1], p * a[2] + q * b[2]];
    let lng = Math.atan2(y, x) / RAD;
    // Past the date line the longitude runs on, so the line does not jump round the world.
    while (lng - before > 180) lng -= 360;
    while (before - lng > 180) lng += 360;
    before = lng;
    points.push([Math.atan2(z, Math.hypot(x, y)) / RAD, lng]);
  }
  return points;
}
