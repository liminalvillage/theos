// The projects, as the site shows them: those the sectors host, and the drafts.
// A draft is a project that is known but has not joined: a root of THΞOS, or a
// work elsewhere. Its effect on the sectors was read from outside, from what it
// says of itself in public, and stands until its own people tell it themselves.
// Pure, and tested in model.test.ts. The rules for effects and labels are in
// profile.js.

import { readProfile, sectorKey } from "./profile.js";
import type { SectorRef, ToCell } from "$lib/work/model";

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
  /** The H3 cell it calls home, no finer than a town: its holon's `settings.hex`. */
  hex: string | null;
  /** From the seed file, not a real project. */
  example: boolean;
  /** Its label: the sector that hosts it. */
  sector: { slug: string; title: string; number: number };
  /** In the sectors' order. */
  effects: SectorEffect[];
  /** Its effects were read from outside, and its own people have not confirmed them. */
  draft: boolean;
}

/** A project that is known but not hosted. */
export interface Draft extends Project {
  /** A place THΞOS is rooted in, or a work elsewhere. */
  origin: "root" | "elsewhere";
  /** A root's own holon. When the sectors host it, its own profile replaces the draft. */
  holon: string | null;
  /** Its own site, or the link that tells most about it. */
  url: string | null;
  /** Films about it, by their YouTube ids. */
  films: string[];
}

/** Turns the holons' records into projects. A record that cannot be read is left out and handed to `skip`. */
export function normalizeProjects(
  raw: RawProjects,
  sectors: SectorRef[],
  skip: (id: string, reason: string) => void = () => {},
  toCell: ToCell = () => null,
): Project[] {
  const projects: Project[] = [];
  for (const p of raw.projects) {
    try {
      projects.push({ ...read(p, sectors, toCell), example: raw.source === "seed", draft: false });
    } catch (err) {
      skip(text(p.id), (err as Error).message);
    }
  }
  return projects.sort(inOrder);
}

const text = (v: unknown) => (typeof v === "string" ? v : "");
const inOrder = (a: Project, b: Project) => a.sector.number - b.sector.number || a.name.localeCompare(b.name);

/** One record as a project. Throws when it cannot be placed among the sectors. */
function read(p: Record<string, unknown>, sectors: SectorRef[], toCell: ToCell): Omit<Project, "example" | "draft"> {
  const keys = sectors.map((s) => sectorKey(s.path));
  const id = text(p.id);
  if (!id) throw new Error("It has no id.");
  const { effects, label } = readProfile(p, keys);
  const { slug, title, number } = sectors[keys.indexOf(label)];
  return {
    id,
    name: text(p.name),
    description: text(p.description),
    place: text(p.place) || null,
    hex: toCell(p.hex) ?? toCell(p.at),
    sector: { slug, title, number },
    effects: sectors.flatMap((s, i) => {
      const e = effects[keys[i]];
      return e ? [{ slug: s.slug, title: s.title, number: s.number, value: e.value, why: e.why ?? null }] : [];
    }),
  };
}

/**
 * Turns the drafts' records into projects, and lets what is hosted speak for
 * itself: a root the sectors host carries its own profile and is no longer a
 * draft, and a work elsewhere that has joined under its name is left out, since
 * it stands among the hosted.
 */
export function normalizeDrafts(
  raw: Record<string, unknown>[],
  sectors: SectorRef[],
  hosted: Project[],
  skip: (id: string, reason: string) => void = () => {},
  toCell: ToCell = () => null,
): Draft[] {
  const named = new Set(hosted.map((p) => p.name.trim().toLowerCase()));
  const drafts: Draft[] = [];
  for (const p of raw) {
    try {
      const origin = p.origin === "root" ? "root" : "elsewhere";
      const holon = text(p.holon) || null;
      const own = origin === "root" ? hosted.find((h) => h.id === holon) : undefined;
      const project = read(p, sectors, toCell);
      if (!own && named.has(project.name.trim().toLowerCase())) continue;
      drafts.push({
        ...project,
        ...(own && { description: own.description || project.description, sector: own.sector, effects: own.effects }),
        example: false,
        draft: !own,
        origin,
        holon,
        url: text(p.url) || null,
        films: Array.isArray(p.films) ? p.films.filter((f): f is string => typeof f === "string") : [],
      });
    } catch (err) {
      skip(text(p.id), (err as Error).message);
    }
  }
  return drafts.sort(inOrder);
}

/** Projects that affect a sector: the ones it hosts first, then by how strongly they touch it. */
export function affecting(projects: Project[], slug: string): Project[] {
  const size = (p: Project) => Math.abs(p.effects.find((e) => e.slug === slug)?.value ?? 0);
  return projects
    .filter((p) => size(p) > 0)
    .sort((a, b) => Number(b.sector.slug === slug) - Number(a.sector.slug === slug) || size(b) - size(a));
}
