// The drafts on the server: generated/drafts.json (scripts/work.mjs), checked
// against the GitBook's sectors and against what the sectors already host.

import { normalizeDrafts, type Draft } from "$lib/projects/model";
import { cellOf } from "$lib/place.js";
import { sectorRefs } from "./content";
import { projects } from "./projects";

interface Raw {
  ground: { where: string; host: { name: string; url: string } };
  elsewhere: { source: string; by: string };
  drafts: Record<string, unknown>[];
}

interface Drafts {
  /** The land THΞOS is rooted in, in words, and who holds its roots. */
  ground: Raw["ground"];
  /** Where the works elsewhere were gathered. */
  elsewhere: Raw["elsewhere"];
  /** The places THΞOS is rooted in. One the sectors host is no longer a draft. */
  roots: Draft[];
  /** The works elsewhere that have not joined. */
  works: Draft[];
}

const files = import.meta.glob("/generated/drafts.json", { import: "default", eager: true });
let cached: Drafts | null = null;

export function drafts(): Drafts {
  if (cached) return cached;
  const raw = files["/generated/drafts.json"] as Raw | undefined;
  if (!raw) throw new Error('There is no generated/drafts.json. Run "pnpm work" to write it.');
  // Invented examples speak for no real place.
  const { source, projects: hosted } = projects();
  const all = normalizeDrafts(
    raw.drafts,
    sectorRefs(),
    source === "holon" ? hosted : [],
    (id, reason) => console.warn(`The draft ${id} is not shown. ${reason}`),
    cellOf,
  );
  cached = {
    ground: raw.ground,
    elsewhere: raw.elsewhere,
    roots: all.filter((d) => d.origin === "root"),
    works: all.filter((d) => d.origin === "elsewhere"),
  };
  return cached;
}
