import { contributeMd, markdown } from "$lib/server/llm";

export const prerender = true;
export const GET = () => markdown(contributeMd());
