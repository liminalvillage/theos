import { error } from "@sveltejs/kit";
import { SECTORS } from "$lib/content/manifest";
import { sector } from "$lib/server/content";

export const entries = () => SECTORS.map((s) => ({ slug: s.slug }));

export const load = ({ params }) => {
  const found = sector(params.slug);
  if (!found) error(404, "There is no sector at this address");
  return { sector: found };
};
