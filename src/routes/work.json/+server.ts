import { workJson } from "$lib/server/llm";

export const prerender = true;
export const GET = () => new Response(workJson(), { headers: { "content-type": "application/json; charset=utf-8" } });
