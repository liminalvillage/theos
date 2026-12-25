import { nextJson } from "$lib/server/llm";

export const prerender = true;
export const GET = () => new Response(nextJson(), { headers: { "content-type": "application/json; charset=utf-8" } });
