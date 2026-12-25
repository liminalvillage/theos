// The projects the sectors host, as the site shows them. Pure, and tested in
// model.test.ts. The rules for effects and labels are in profile.js.

import { readProfile, sectorKey } from "./profile.js";
import type { SectorRef } from "$lib/work/model";

export interface RawProjects {
  source: "holon" | "seed";
  holon: string | null;
  fetchedAt: string;
  sectorHolons: Record<string, string>;
  projects: Record<string, unknown>[];
}

export interface SectorEffect {
  slug: string;
  title: string;
  number: number;
  value: number;
  why: string | null;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  place: string | null;
  /** From the seed file, not a real project. */
  example: boolean;
  /** Its label: the sector that hosts it. */
  sector: { slug: string; title: string; number: number };
  /** In the sectors' order. */
  effects: SectorEffect[];
}

/** Turns the holons' records into projects. A record that cannot be read is left out and handed to `skip`. */
export function normalizeProjects(
  raw: RawProjects,
  sectors: SectorRef[],
  skip: (id: string, reason: string) => void = () => {},
): Project[] {
  const keys = sectors.map((s) => sectorKey(s.path));
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  const projects: Project[] = [];
  for (const p of raw.projects) {
    const id = text(p.id);
    try {
      if (!id) throw new Error("It has no id.");
      const { effects, label } = readProfile(p, keys);
      const { slug, title, number } = sectors[keys.indexOf(label)];
      projects.push({
        id,
        name: text(p.name),
        description: text(p.description),
        place: text(p.place) || null,
        example: raw.source === "seed",
        sector: { slug, title, number },
        effects: sectors.flatMap((s, i) => {
          const e = effects[keys[i]];
          return e ? [{ slug: s.slug, title: s.title, number: s.number, value: e.value, why: e.why ?? null }] : [];
        }),
      });
    } catch (err) {
      skip(id, (err as Error).message);
    }
  }
  return projects.sort((a, b) => a.sector.number - b.sector.number || a.name.localeCompare(b.name));
}

/** Projects that affect a sector: the ones it hosts first, then by how strongly they touch it. */
export function affecting(projects: Project[], slug: string): Project[] {
  const size = (p: Project) => Math.abs(p.effects.find((e) => e.slug === slug)?.value ?? 0);
  return projects
    .filter((p) => size(p) > 0)
    .sort((a, b) => Number(b.sector.slug === slug) - Number(a.sector.slug === slug) || size(b) - size(a));
}
