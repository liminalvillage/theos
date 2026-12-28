import { error } from "@sveltejs/kit";
import { DOCS_REPO } from "$lib/content/manifest";
import { mapUrl } from "$lib/place.js";
import { markdownToHtml, origin, quest, work } from "$lib/server/work";
import { issueUrl } from "$lib/work/model";
import { halves, kindOf, KINDS, needsOf, promptFor } from "$lib/work/moves";

export const entries = () => work().quests.map((q) => ({ id: q.id }));

export const load = ({ params }) => {
  const q = quest(params.id);
  if (!q) error(404, "There is no quest with this id");
  const w = work();
  const kind = kindOf(q);
  // A quest that waits or is taken has no move of its own; joining it still starts with a claim.
  const act = KINDS[kind ?? "start"];
  const ref = (id: string) => {
    const other = w.quests.find((x) => x.id === id)!;
    return { id, title: other.title, phase: other.phase, status: other.status.label };
  };
  return {
    source: w.source,
    quest: {
      ...q,
      description: markdownToHtml(q.description),
      // Where it is needed and where it works, on a map people can read.
      map: q.hex ? mapUrl(q.hex) : null,
      builds: q.builds.map((b) => ({ ...b, map: b.hex ? mapUrl(b.hex) : null })),
    },
    dependencies: q.dependencies.map(ref),
    feeds: q.feeds.map(ref),
    fedBy: w.quests.filter((x) => x.feeds.includes(q.id)).map((x) => ref(x.id)),
    prompt: promptFor(q, origin()),
    halves: halves(kind, q.track),
    resources: needsOf(kind ?? "start", q).resources,
    act: { label: act.act, href: issueUrl(DOCS_REPO, act.report, q) },
    links: {
      build: issueUrl(DOCS_REPO, "build", q),
      blocker: issueUrl(DOCS_REPO, "blocker", q),
    },
  };
};
