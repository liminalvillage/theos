// The twelve sectors as the GitBook lists them, read with the site's own parser.
//
// Apart from holons.mjs because Node loads that TypeScript file directly only
// from 22.18 on, and the site's build should not depend on that.

import { readFileSync } from "node:fs";
import { sectorKey } from "../src/lib/projects/profile.js";
import { parsePage, parseSummary } from "../src/lib/server/gitbook.ts";

const read = (path) => readFileSync(new URL(`../content/protocol/${path}`, import.meta.url), "utf8");

export function sectorsFromBook() {
  // The group's first page is the overview, not a sector.
  const pages = parseSummary(read("SUMMARY.md"))[1]?.pages.slice(1) ?? [];
  return pages.map(({ title, path }) => ({ key: sectorKey(path), title, purpose: parsePage(read(path)).description }));
}
