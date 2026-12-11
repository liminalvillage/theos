import { slicingThePie } from "$lib/server/content";

export const load = () => ({ slicing: slicingThePie() });
