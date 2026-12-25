import { error } from "@sveltejs/kit";
import { markdown, questMd } from "$lib/server/llm";
import { quest, work } from "$lib/server/work";

export const prerender = true;
export const entries = () => work().quests.map((q) => ({ id: q.id }));

export const GET = ({ params }) => {
  const q = quest(params.id);
  if (!q) error(404, "There is no quest with this id");
  return markdown(questMd(q));
};
