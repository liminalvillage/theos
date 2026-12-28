import { error } from "@sveltejs/kit";
import { sector, sectors } from "$lib/server/content";
import { drafts } from "$lib/server/drafts";
import { projectsOf } from "$lib/server/projects";
import { toolOf } from "$lib/server/work";

export const entries = () => sectors().map((s) => ({ slug: s.slug }));

export const load = ({ params }) => {
  const found = sector(params.slug);
  if (!found) error(404, "There is no sector at this address");
  const tool = toolOf(params.slug);
  return {
    sector: found,
    projects: projectsOf(params.slug),
    // Works elsewhere that have not joined and would belong here, by a draft of their effects.
    drafts: drafts().works.filter((p) => p.sector.slug === params.slug).length,
    tool: tool && {
      id: tool.id,
      title: tool.title,
      phase: tool.phase,
      status: tool.status.label,
      people: tool.people.length,
      builds: tool.builds,
    },
  };
};
