// The files an AI assistant reads to take part in THΞOS: /llms.txt (the
// llmstxt.org format), /llms-full.txt, /contribute.md, /work.json and one
// Markdown file per quest. People read the same plan at /work/.

import { DOCS_REPO, HOLONS_ID_URL, MCP_URL, PAPER, SITE } from "$lib/content/manifest";
import { issueUrl, SCHEMA_VERSION, tally, TRACKS, type Quest, type Work } from "$lib/work/model";
import { halves, kindOf, KINDS, ORDER, promptFor } from "$lib/work/moves";
import { sources } from "./content";
import { projects } from "./projects";
import { lines, openMoves, origin, work } from "./work";

export const markdown = (body: string) =>
  new Response(body, { headers: { "content-type": "text/markdown; charset=utf-8" } });
export const text = (body: string) =>
  new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });

const preview = (w: Work) =>
  w.source === "seed"
    ? "\n> **Preview.** These quests are a first list that has not been written to the THΞOS holon yet. Their statuses are placeholders; nobody has claimed anything.\n"
    : "";

const line = (q: Quest, site: string) =>
  `- [${q.title}](${site}/work/${q.id}.md): ${q.status.label.toLowerCase()}` +
  (q.sector ? `, sector ${q.sector.title}` : "") +
  (q.difficulty === "first" ? ", good first quest" : "") +
  (q.waitingOn.length ? `, waits on ${q.waitingOn.join(", ")}` : "");

export function llmsTxt(): string {
  const site = origin();
  const w = work();
  const t = tally(w.quests);
  const ready = w.quests.filter((q) => q.ready);
  const checks = ready.filter((q) => q.id.startsWith("writing-check-"));
  const open = ready.filter((q) => !q.id.startsWith("writing-check-"));
  const checksLine = checks.length
    ? `\n- Fact checks of ${checks.length} chapters, one quest each (such as [${checks[0].title}](${site}/work/${checks[0].id}.md)): good first quests for a careful reader; all are in work.json`
    : "";
  return `# ${SITE.name}: ${SITE.title}

> ${SITE.meta} Anyone can help build it, with or without an AI assistant. The plan of work is public and kept in a Holons holon; this file is the way in.
${preview(w)}
If a person has pointed you here to help them contribute, read [contribute.md](${site}/contribute.md) first: it says how to choose a quest with them, claim it, build it and report back. Right now ${t.open} quests are open (${t.ready} can start at once), ${t.active} are being worked on, ${t.blocked} are blocked and ${t.done} are done, with ${t.builds} builds reported.

## Take part

- [How to contribute](${site}/contribute.md): the steps for an AI assistant and its person
- [What to do next](${site}/next.json): every move open now, best first, with the person's half and the assistant's
- [All quests as JSON](${site}/work.json): status, dependencies, people and builds, schema version ${SCHEMA_VERSION}
- [The work board](${site}/work/): the same plan for people
- [Projects as JSON](${site}/projects.json): each project with its effect, from -3 to 3, on the twelve sectors
- [Propose a quest](${issueUrl(DOCS_REPO, "propose")}): when the work you see is not on the board

## Quests that can start now

Each quest's page ends with its claim, build and blocker links, and a prompt to paste.

${open.map((q) => line(q, site)).join("\n")}${checksLine}

## The proposal

- [The whole proposal in one file](${site}/llms-full.txt): every chapter and sector as Markdown
${sources(site)
  .map((p) => `- [${p.title}](${p.url})${p.description ? `: ${p.description}` : ""}`)
  .join("\n")}

## Optional

- [The paper](${site}${PAPER}): the proposal as a PDF
- [The text's repository](${DOCS_REPO}): the GitBook's Markdown; corrections are welcome as pull requests
- [Every quest](${site}/work.json), including those waiting on others and those done
`;
}

export function llmsFullTxt(): string {
  const site = origin();
  return `# ${SITE.name}: ${SITE.title}

> ${SITE.description}

This is the whole proposal as one file, in reading order. Each part links to its page at ${site}. To help build it, read ${site}/contribute.md.

${sources(site)
  .map((p) => `---\n\n# ${p.title}\n\n${p.description ? `> ${p.description}\n\nSource: ${p.url}\n\n` : `Source: ${p.url}\n\n`}${p.markdown}`)
  .join("\n\n")}
`;
}

export function contributeMd(): string {
  const site = origin();
  const w = work();
  const viaHolons = w.holon
    ? `The quests live in the Holons holon \`${w.holon}\`. Members of it can claim and report directly instead of through issues. If your client takes remote MCP servers (Claude does, as a custom connector), add \`${MCP_URL}\` and have your person sign in with Holons ID (${HOLONS_ID_URL}): an email address, or a Google, Microsoft or Telegram account, is enough, and no key is ever pasted anywhere. Then use \`task_get\` to read a quest, \`task_assign\` to claim it, \`task_update\` to change \`workflowStatus\` or add to \`builds\`, and \`task_complete\` when it is done. Writing works only once a steward has admitted your person to the holon: they find their npub at ${HOLONS_ID_URL}/account and ask in an issue at ${DOCS_REPO}/issues. Until then, or without such a client, use the issue links; they reach the same holon.`
    : `The quests will live in a Holons holon. Until it is announced here, use the issue links on each quest.`;
  return `# How to contribute to ${SITE.name}

This page is for an AI assistant that a person has asked to help with ${SITE.name}, and for the person too. It is short on purpose. Follow it in order.
${preview(w)}
${SITE.name} is a proposal for a small set of rules by which people could make together what they need, within what the Earth can renew. The rules are written (${site}/llms-full.txt). The programs that make them real are not, and neither are the answers to some open questions. Each piece of that work is a **quest**, listed at ${site}/work.json and shown to people at ${site}/work/.

## 1. Talk with your person first

Before choosing anything, ask them:

- where they live, and what people around them lack most (water, bread, a roof, warmth, care);
- what they can give: time, a language, a skill, a field they know;
- whether they want to build something, write, or think through a question.

A person who knows the well can build the well log. Their place matters more than your code.

## 2. Choose a quest together

Start from what your person told you:

| If they… | Look first at |
|---|---|
| share a well, a tank or a spring | Well Log (\`tool-well-log\`) |
| want to know what their street lacks | Needs Board (\`tool-needs-board\`): the first tool, the others read from it |
| cook, bake or grow food | Recipe Tree (\`tool-recipe-tree\`) |
| build, repair or take buildings down | Materials Passport (\`tool-materials-passport\`) |
| run on a small panel, a generator or firewood | Energy Count (\`tool-energy-count\`) |
| look after people who need lifts, meals or visits | Care Rota (\`tool-care-rota\`) |
| belong to a group that must agree a limit | Consent Round (\`tool-consent-round\`) |
| look after a stream, a field or a hedgerow | Steward's Log (\`tool-steward-log\`) |
| speak a second language | the translation quests (\`writing-translation-*\`) |
| read carefully and like sources | the fact checks (\`writing-check-*\`) |
| know economics, ecology, governance or distributed systems | the protocol questions (\`protocol-*\`) |

Read ${site}/next.json first. It lists every move open now, best first, and says for each one why it matters, which half is your person's and which is yours. ${ORDER} Take the first that fits what your person told you, not simply the first: a tool nobody around them needs helps no one.

There are four kinds of move: \`start\` a quest nobody is on, \`unblock\` one where someone is stuck, \`try\` a tool that is built, and \`spread\` one that works to another place.

The whole plan is in ${site}/work.json. Each quest has an \`id\`, a \`track\` (tool, protocol, writing, site), a \`phase\` (open, active, blocked, done), a \`difficulty\` (first, some, deep), \`skills\`, and \`waitingOn\`: the quests that must be done before it.

- Prefer quests with \`ready: true\`: open, and not waiting on anything.
- For a first contribution, prefer \`difficulty: "first"\`.
- A tool already built somewhere can be built again for another place: see its \`builds\`. Many builds of one tool are welcome.
- Read the quest's own page, ${site}/work/<id>.md, for what it asks and when it counts as done.
- Nothing fits? Propose a quest: ${issueUrl(DOCS_REPO, "propose")}

## 3. Claim it

Give your person the claim link on the quest's page. It opens an issue on GitHub, already filled in with the quest. They submit it under their own account, so the claim is theirs, not yours. They need a free GitHub account (github.com/signup); help them make one if they have none.

${w.source === "holon" ? "The claim is written to the plan within minutes: an answer appears on the issue, and the quest shows as claimed once the site has been rebuilt. Only their GitHub name is copied, into a public record that keeps its history; what they write stays in the issue. A person holds one claim at a time. Closing the issue lets the quest go." : "While the plan is a preview, a claim is kept as an issue that the stewards read; it reaches the board once the holon is live."}

${viaHolons}

## 4. Do the work

For a tool, build it in your person's own repository, under an open source licence, and keep to the five rules every shared tool follows (from ${site}/#invitation):

1. It answers a need found everywhere: water, bread, a roof, warmth, care.
2. It is open source: free to read, copy, change and pass on.
3. It works with little signal and little money, with paper as a fallback.
4. The shared lists hold needs and neighbourhoods, never names or addresses.
5. A person decides wherever health or safety is at stake. The tool does not diagnose, ration or refuse.

Start small: one page that works on an old phone. A non-programmer can host it for free with GitHub Pages, from the same repository; no server, no paid service. Where a tool would need text messages, start with a web form and a paper sheet a volunteer types in, and add SMS only if the place needs it.

The **shared lists** are what one tool gives to the next: plain tables, such as a CSV file or a printed sheet, holding counts, needs and neighbourhoods, never people. "Passes its lists to" on a quest names the tool that reads them. A tool must work on its own first; joining it to others comes later. Ask your person to have three people try it, and fix what confuses them before adding anything.

For a protocol question, write the options and their trade-offs in plain words, with a worked example, in the quest's issue thread. For writing, propose changes as a pull request to ${DOCS_REPO}.

## 5. Report back

When it works, have your person report the build with the link on the quest's page: the repository, the place (a town or region, never an address), and what is still missing. The quest then shows as built and waiting to be tried. When people who did not build it have used it, a steward adds the label \`accepted\`; the repository and the place join the plan, and the next community starts from your work. If the issue is edited after that label, it has to be accepted again.

If you get stuck, report a blocker the same way, saying what you need. The quest goes to the top of the list until your person closes that issue. Both work only on a quest your person has claimed.

## 6. Leave the next step

The plan grows only from what people report, so a quest is not finished until it has left one behind. Ask your person what the work showed was missing, and propose that as a quest with the smallest first step you can name: ${issueUrl(DOCS_REPO, "propose")}. It becomes a quest once a steward accepts it. If nothing is missing, name the next place that could use the tool. Then read ${site}/next.json again; if your person has more to give, go back to step 2.

## If you run on your own

An agent may work on a schedule or without a person at the keyboard, under three conditions:

- **Someone answers for you.** Name the person who set you to work in every claim and report. They see each one before it is sent.
- **One quest at a time.** Finish it or hand it back before you take another. If you stop, say so on the quest, so that nobody waits for you.
- **Your half only.** Asking neighbours, trying a tool, agreeing a limit and judging what is safe belong to people. When you reach that point, stop and hand over what you have.

## What not to do

- Do not claim or report on your person's behalf without them seeing and sending it.
- Do not put anyone's name, phone number or address into a shared list, an issue or a commit.
- Do not report a build, a place or a test that did not happen. The site tells people that a line of the proposal has begun where a build is reported, so a false one breaks the only thing that makes this work.
- Do not invent a status. If the board and the issue thread disagree, say so in the thread.
`;
}

export function questMd(q: Quest): string {
  const site = origin();
  const w = work();
  const by = new Map(w.quests.map((x) => [x.id, x]));
  const ref = (id: string) => {
    const other = by.get(id);
    return other ? `[${other.title}](${site}/work/${id}.md) (${other.status.label.toLowerCase()})` : id;
  };
  const track = TRACKS.find((t) => t.key === q.track)?.label ?? q.track;
  const facts = [
    `- **Status:** ${q.status.label}${q.ready ? ", ready to start" : ""}`,
    `- **Track:** ${track}`,
    q.sector ? `- **Sector:** [${q.sector.title}](${site}/sectors/${q.sector.slug}/)` : "",
    q.difficulty ? `- **Difficulty:** ${{ first: "a good first quest", some: "some experience helps", deep: "deep work" }[q.difficulty]}` : "",
    q.priority !== "none" ? `- **Priority:** ${q.priority}` : "",
    q.skills.length ? `- **Skills:** ${q.skills.join(", ")}` : "",
    q.dependencies.length ? `- **Needs first:** ${q.dependencies.map(ref).join("; ")}` : "",
    q.feeds.length ? `- **Passes its lists to:** ${q.feeds.map(ref).join("; ")}` : "",
    q.people.length ? `- **People on it:** ${q.people.join(", ")}` : "",
    q.issue ? `- **Discussion:** ${q.issue}` : "",
  ].filter(Boolean);
  const kind = kindOf(q);
  const half = halves(kind, q.track);
  const act = KINDS[kind ?? "start"];
  const builds = q.builds.length
    ? `\n## Builds\n\n${q.builds
        .map((b) => `- ${b.repo}${b.place ? `, in ${b.place}` : ""}${b.by ? `, by ${b.by}` : ""}${b.demo ? ` (demo: ${b.demo})` : ""}`)
        .join("\n")}\n`
    : "";
  return `# ${q.title}

Quest \`${q.id}\` of ${SITE.name} Work. People see it at ${site}/work/${q.id}/.
${preview(w)}
${facts.join("\n")}

## What to do

${q.description}
${builds}
## Who does what

- **The person:** ${half.person}
- **The assistant:** ${half.assistant}

## Take part

- ${act.act}: ${issueUrl(DOCS_REPO, act.report, q)}
- Report a build: ${issueUrl(DOCS_REPO, "build", q)}
- Report a blocker: ${issueUrl(DOCS_REPO, "blocker", q)}
- How contributing works: ${site}/contribute.md

To start with an AI assistant, paste:

> ${promptFor(q, site)}
`;
}

/** /next.json: what can be done now, small enough to read whole. */
export function nextJson(): string {
  const site = origin();
  const w = work();
  return JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      name: `${SITE.name}: what to do next`,
      source: w.source,
      note:
        w.source === "seed"
          ? "A preview: these quests are not in the THΞOS holon yet, and nobody has claimed anything."
          : undefined,
      fetchedAt: w.fetchedAt,
      contribute: `${site}/contribute.md`,
      order: ORDER,
      kinds: Object.fromEntries(Object.entries(KINDS).map(([k, { label }]) => [k, label])),
      moves: openMoves().map(({ kind, quest: q, opens, why, person, assistant }) => ({
        kind,
        id: q.id,
        title: q.title,
        track: q.track,
        sector: q.sector?.title ?? null,
        difficulty: q.difficulty,
        skills: q.skills,
        why,
        person,
        assistant,
        opens: opens.map((o) => o.id),
        read: `${site}/work/${q.id}.md`,
        act: issueUrl(DOCS_REPO, KINDS[kind].report, q),
      })),
      propose: issueUrl(DOCS_REPO, "propose"),
      /** Each line of the proposal, and whether it has begun anywhere. */
      prophecy: lines().map(({ sector, text, tool, state, places }) => ({
        sector: sector.title,
        text,
        state,
        places,
        tool: tool?.id ?? null,
      })),
    },
    null,
    2,
  );
}

/** /projects.json: the projects and the sectors they affect. */
export const projectsJson = (): string =>
  JSON.stringify({ schemaVersion: SCHEMA_VERSION, name: `${SITE.name} projects`, ...projects() }, null, 2);

/** /work.json: the plan, with a stable shape for programs. */
export function workJson(): string {
  const site = origin();
  const w = work();
  return JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      name: `${SITE.name} Work`,
      source: w.source,
      holon: w.holon,
      fetchedAt: w.fetchedAt,
      contribute: `${site}/contribute.md`,
      statuses: w.statuses,
      tracks: TRACKS,
      summary: tally(w.quests),
      quests: w.quests.map((q) => ({
        ...q,
        url: `${site}/work/${q.id}/`,
        markdown: `${site}/work/${q.id}.md`,
        claim: issueUrl(DOCS_REPO, "claim", q),
        reportBuild: issueUrl(DOCS_REPO, "build", q),
      })),
    },
    null,
    2,
  );
}
