import { DOCS_REPO } from "$lib/content/manifest";
import { mapUrl } from "$lib/place.js";
import { drafts } from "$lib/server/drafts";
import { projects } from "$lib/server/projects";
import { issueUrl } from "$lib/work/model";

export const load = () => {
  const { projects: all, ...rest } = projects();
  return {
    ...rest,
    // Where each project is, on a map people can read; the cell itself is in /projects.json.
    projects: all.map((p) => ({ ...p, map: p.hex ? mapUrl(p.hex) : null })),
    propose: issueUrl(DOCS_REPO, "project"),
    // Known projects that have not joined, each with a draft of its effects.
    drafts: drafts().roots.filter((r) => r.draft).length + drafts().works.length,
  };
};
