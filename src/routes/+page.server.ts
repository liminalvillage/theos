import { chapters } from "$lib/server/content";

export const load = () => ({ chapters: chapters() });
