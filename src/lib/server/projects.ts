// The projects on the server: generated/projects.json (scripts/work.mjs),
// checked against the GitBook's sectors.

import { affecting, normalizeProjects, type Project, type RawProjects } from "$lib/projects/model";
import { cellOf } from "$lib/place.js";
import { sectorKey } from "$lib/projects/profile.js";
import { sectorRefs } from "./content";

const files = import.meta.glob("/generated/projects.json", { import: "default", eager: true });

interface Projects {
  source: RawProjects["source"];
  /** The master holon. */
  holon: string | null;
  fetchedAt: string;
  sectors: { slug: string; title: string; number: number; holon: string | null }[];
  projects: Project[];
}

let cached: Projects | null = null;

export function projects(): Projects {
  if (cached) return cached;
  const raw = files["/generated/projects.json"] as RawProjects | undefined;
  if (!raw) throw new Error('There is no generated/projects.json. Run "pnpm work" to read the projects.');
  const refs = sectorRefs();
  cached = {
    source: raw.source,
    holon: raw.holon,
    fetchedAt: raw.fetchedAt,
    sectors: refs.map((s) => ({ slug: s.slug, title: s.title, number: s.number, holon: raw.sectorHolons[sectorKey(s.path)] ?? null })),
    projects: normalizeProjects(raw, refs, (id, reason) => console.warn(`Project ${id} is not shown. ${reason}`), cellOf),
  };
  return cached;
}

export const projectsOf = (sectorSlug: string): Project[] => affecting(projects().projects, sectorSlug);
