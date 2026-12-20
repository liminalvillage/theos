import { error } from "@sveltejs/kit";
import { DOCS_REPO } from "$lib/content/manifest";
import { markdownToHtml, origin, quest, work } from "$lib/server/work";
import { issueUrl, promptFor } from "$lib/work/model";

export const entries = () => work().quests.map((q) => ({ id: q.id }));

export const load = ({ params }) => {
  const q = quest(params.id);
  if (!q) error(404, "There is no quest with this id");
  const w = work();
  const ref = (id: string) => {
    const other = w.quests.find((x) => x.id === id)!;
    return { id, title: other.title, phase: other.phase, status: other.status.label };
  };
  return {
    source: w.source,
    quest: { ...q, description: markdownToHtml(q.description) },
    dependencies: q.dependencies.map(ref),
    feeds: q.feeds.map(ref),
    fedBy: w.quests.filter((x) => x.feeds.includes(q.id)).map((x) => ref(x.id)),
    prompt: promptFor(q, origin()),
    links: {
      claim: issueUrl(DOCS_REPO, "claim", q),
      build: issueUrl(DOCS_REPO, "build", q),
      blocker: issueUrl(DOCS_REPO, "blocker", q),
    },
  };
};
