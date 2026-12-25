import { chapters } from "$lib/server/content";
import { lines } from "$lib/server/work";

export const load = () => ({ chapters: chapters(), prophecy: lines() });
