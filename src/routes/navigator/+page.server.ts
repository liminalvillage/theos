import { sectors } from "$lib/server/content";
import { projects } from "$lib/server/projects";

export const load = () => ({
  source: projects().source,
  projects: projects().projects,
  sectors: sectors().map(({ slug, title, number, summary }) => ({ slug, title, number, summary })),
});
