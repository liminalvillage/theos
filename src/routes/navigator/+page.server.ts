import { sectors } from "$lib/server/content";
import { drafts } from "$lib/server/drafts";
import { projects } from "$lib/server/projects";

export const load = () => ({
  source: projects().source,
  projects: projects().projects,
  sectors: sectors().map(({ slug, title, number, summary }) => ({ slug, title, number, summary })),
  // Known projects that have not joined, as on /projects/.
  known: drafts().roots.filter((r) => r.draft).length + drafts().works.length,
});
