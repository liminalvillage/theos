import { DOCS_REPO } from "$lib/content/manifest";
import { arc, linksOf, profileOf, spotsOf, thingsOf } from "$lib/map/model";
import { acrossKm, mapUrl, PLACE_RES, ringOf, whereOf } from "$lib/place.js";
import { sectors } from "$lib/server/content";
import { drafts } from "$lib/server/drafts";
import { projects } from "$lib/server/projects";
import { work } from "$lib/server/work";
import { issueUrl } from "$lib/work/model";

export const load = () => {
  const w = work();
  const { source, projects: all } = projects();
  const d = drafts();
  const spots = spotsOf(thingsOf(w.quests, all, d.roots), (hex) => whereOf(hex).at);
  const at = new Map(spots.map((s) => [s.hex, s.at]));

  return {
    // Projects in a preview are invented examples.
    preview: source === "seed" && spots.some((s) => s.things.some((t) => t.kind === "project")),
    sectors: sectors().map(({ number, title, slug }) => ({ number, title, slug })),
    // The places' outlines are worked out here, so the page's list needs no H3 library.
    // A place with no name of its own is called by the first thing in it.
    spots: spots.map((s) => ({ ...s, label: s.name ?? s.things[0].title, ring: ringOf(s.hex), map: mapUrl(s.hex) })),
    links: linksOf(spots).map((l) => ({ ...l, path: arc(at.get(l.from)!, at.get(l.to)!) })),
    // How far a cell reaches, in km: a town's, and the widest the grid is drawn with.
    scale: { town: acrossKm(PLACE_RES), widest: acrossKm(0) },
    ground: { ...d.ground, roots: d.roots.map(({ name, url }) => ({ name, url })) },
    // The works elsewhere, at the centre of the town-sized cell each lies in. Told
    // briefly, since there are hundreds: the reasons are on the page each links to.
    elsewhere: {
      ...d.elsewhere,
      lands: new Set(d.works.map((w) => w.place)).size,
      works: d.works.flatMap((w) =>
        w.hex
          ? [{
              hex: w.hex,
              name: w.name,
              land: w.place,
              at: whereOf(w.hex).at,
              sector: w.sector.number,
              effects: w.effects.map((e) => [e.number, e.value] as [number, number]),
              films: w.films,
              site: w.url,
              profile: profileOf(w),
            }]
          : [],
      ),
    },
    propose: { project: issueUrl(DOCS_REPO, "project") },
  };
};
