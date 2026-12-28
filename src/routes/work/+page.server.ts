import { DOCS_REPO } from "$lib/content/manifest";
import { sectors } from "$lib/server/content";
import { openMoves, origin, work } from "$lib/server/work";
import { issueUrl, tally } from "$lib/work/model";

export const load = () => {
  const w = work();
  return {
    source: w.source,
    holon: w.holon,
    fetchedAt: w.fetchedAt,
    quests: w.quests.map(({ description: _, ...q }) => q),
    moves: openMoves(),
    tally: tally(w.quests),
    sectorCount: sectors().length,
    site: origin(),
    repo: DOCS_REPO,
    propose: issueUrl(DOCS_REPO, "propose"),
    proposeProject: issueUrl(DOCS_REPO, "project"),
  };
};
