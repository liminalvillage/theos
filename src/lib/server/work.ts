// THΞOS Work on the server: generated/work.json (scripts/work.mjs) read,
// normalized against the GitBook's sectors, and rendered.

import { env } from "$env/dynamic/private";
import { marked } from "marked";
import { cellOf } from "$lib/place.js";
import { normalize, type Quest, type RawWork, type Work } from "$lib/work/model";
import { moves, prophecy } from "$lib/work/moves";
import { sectorRefs, sectors } from "./content";

const files = import.meta.glob("/generated/work.json", { import: "default", eager: true });

let cached: Work | null = null;

export function work(): Work {
  if (cached) return cached;
  const raw = files["/generated/work.json"] as RawWork | undefined;
  if (!raw) throw new Error('There is no generated/work.json. Run "pnpm work" to read THΞOS Work.');
  cached = normalize(raw, sectorRefs(), cellOf);
  return cached;
}

export const quest = (id: string): Quest | null => work().quests.find((q) => q.id === id) ?? null;

/** What can be done now, best first. */
export const openMoves = () => moves(work().quests);

/** The twelve lines of the future the proposal tells, and how far each has come. */
export const lines = () => prophecy(sectors(), work().quests);

/** The tool that a sector asks people to build first. */
export const toolOf = (sectorSlug: string): Quest | null =>
  work().quests.find((q) => q.track === "tool" && q.sector?.slug === sectorSlug) ?? null;

/**
 * The site's own address, for the absolute links that files for LLMs need.
 * Netlify sets URL at build time; elsewhere set SITE_URL.
 */
export const origin = (): string => (env.SITE_URL || env.URL || "http://localhost:4173").replace(/\/$/, "");

export const markdownToHtml = (md: string): string =>
  marked
    .parse(md, { async: false })
    .replace(/<a href="(https?:)/g, '<a rel="noopener" href="$1');
