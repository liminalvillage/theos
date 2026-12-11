import { sectors } from "$lib/server/content";

export const load = () => ({ sectors: sectors() });
