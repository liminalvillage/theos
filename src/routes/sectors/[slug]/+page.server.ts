import { error } from "@sveltejs/kit";
import { sector, sectors } from "$lib/server/content";
import { toolOf } from "$lib/server/work";

export const entries = () => sectors().map((s) => ({ slug: s.slug }));

export const load = ({ params }) => {
  const found = sector(params.slug);
  if (!found) error(404, "There is no sector at this address");
  const tool = toolOf(params.slug);
  return {
    sector: found,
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
