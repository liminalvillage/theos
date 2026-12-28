import { DOCS_REPO } from "$lib/content/manifest";
import { mapUrl } from "$lib/place.js";
import { sectors } from "$lib/server/content";
import { drafts } from "$lib/server/drafts";
import { curly } from "$lib/server/gitbook";
import { issueUrl } from "$lib/work/model";

export const load = () => {
  const d = drafts();
  // The texts are set as the proposal is, with curly quotes; projects.json keeps them as written.
  const shown = (list: typeof d.roots) =>
    list.map(({ hex, holon: _, example: __, ...p }) => ({
      ...p,
      name: curly(p.name),
      description: curly(p.description),
      effects: p.effects.map((e) => ({ ...e, why: e.why && curly(e.why) })),
      map: hex ? mapUrl(hex) : null,
    }));
  return {
    ground: d.ground,
    elsewhere: d.elsewhere,
    sectors: sectors().map(({ number, title, slug }) => ({ number, title, slug })),
    roots: shown(d.roots),
    works: shown(d.works),
    propose: issueUrl(DOCS_REPO, "project"),
  };
};
