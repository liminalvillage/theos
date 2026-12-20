import { llmsFullTxt, text } from "$lib/server/llm";

export const prerender = true;
export const GET = () => text(llmsFullTxt());
