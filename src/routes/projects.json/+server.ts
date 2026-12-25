import { projectsJson } from "$lib/server/llm";

export const prerender = true;
export const GET = () => new Response(projectsJson(), { headers: { "content-type": "application/json; charset=utf-8" } });
