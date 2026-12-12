import { error } from "@sveltejs/kit";
import { sector, sectors } from "$lib/server/content";

export const entries = () => sectors().map((s) => ({ slug: s.slug }));

export const load = ({ params }) => {
  const found = sector(params.slug);
  if (!found) error(404, "There is no sector at this address");
  return { sector: found };
};
