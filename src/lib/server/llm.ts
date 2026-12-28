// The files an AI assistant reads to take part in THΞOS: /llms.txt (the
// llmstxt.org format), /llms-full.txt, /contribute.md, /work.json and one
// Markdown file per quest. People read the same plan at /work/.

import { DOCS_REPO, HOLONS_ID_URL, MCP_URL, PAPER, SITE } from "$lib/content/manifest";
import { acrossKm, PLACE_RES, PLACES, whereOf } from "$lib/place.js";
import { issueUrl, SCHEMA_VERSION, tally, TRACKS, type Build, type Quest, type Work } from "$lib/work/model";
import { halves, kindOf, KINDS, MEANS, needsOf, ORDER, promptFor } from "$lib/work/moves";
import { sources } from "./content";
import { drafts } from "./drafts";
import { projects } from "./projects";
import { lines, openMoves, origin, work } from "./work";

export const markdown = (body: string) =>
  new Response(body, { headers: { "content-type": "text/markdown; charset=utf-8" } });
export const text = (body: string) =>
  new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });

/** A place as the files tell it; null when none is known, which for a quest means anywhere. */
const where = (hex: string | null | undefined, name?: string | null) => (hex ? whereOf(hex, name) : null);
/** A build with its place told that way, in place of the bare cell. */
const placed = ({ hex, ...b }: Build) => ({ ...b, where: where(hex, b.place) });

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
If a person has pointed you here to help them contribute, read [contribute.md](${site}/contribute.md) first: it says how to find what they bring, find the quest or project that needs it or propose the one that is missing, claim it, build it and report back. Right now ${t.open} quests are open (${t.ready} can start at once), ${t.active} are being worked on, ${t.blocked} are blocked and ${t.done} are done, with ${t.builds} builds reported.

## Take part

- [How to contribute](${site}/contribute.md): the steps for an AI assistant and its person
- [What to do next](${site}/next.json): every move open now, best first, with what it needs, the person's half and the assistant's
- [All quests as JSON](${site}/work.json): status, dependencies, people and builds, schema version ${SCHEMA_VERSION}
- [The work board](${site}/work/): the same plan for people
- [The map](${site}/map/): for people, the places THΞOS is rooted in (${drafts().ground.where}) and those where a project or a tool has taken hold; the same places are the \`where\` of the JSON files, and the roots and the works elsewhere are the \`drafts\` of projects.json
- [Projects as JSON](${site}/projects.json): each project with its effect, from -3 to 3, on the twelve sectors
- [Propose a quest](${issueUrl(DOCS_REPO, "propose")}): when the work you see is not on the board
- [Propose a project](${issueUrl(DOCS_REPO, "project")}): when what a person runs, or could start, belongs among the projects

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
    ? `The quests live in the Holons holon \`${w.holon}\`. Members of it can claim and report directly instead of through issues. If your client takes remote MCP servers (Claude does, as a custom connector), add \`${MCP_URL}\` and have your person sign in with Holons ID (${HOLONS_ID_URL}): an email address, or a Google, Microsoft or Telegram account, is enough, and no key is ever pasted anywhere. Then, showing your person each change before you write it, use \`task_get\` to read a quest, \`task_assign\` to claim it, \`task_update\` to change \`workflowStatus\` or add to \`builds\`, and \`task_complete\` when it is done. Writing works only once a steward has admitted your person to the holon: they find their npub at ${HOLONS_ID_URL}/account and ask in an issue at ${DOCS_REPO}/issues. Until then, or without such a client, use the issue links; they reach the same holon.`
    : `The quests will live in a Holons holon. Until it is announced here, use the issue links on each quest.`;
  return `# How to contribute to ${SITE.name}

This page is for an AI assistant that a person has asked to help with ${SITE.name}, and for the person too. It is short on purpose. Follow it in order.
${preview(w)}
${SITE.name} is a proposal for a small set of rules by which people could make together what they need, within what the Earth can renew. The rules are written (${site}/llms-full.txt). The programs that make them real are not, and neither are the answers to some open questions. Each piece of that work is a **quest**, listed at ${site}/work.json and shown to people at ${site}/work/.

## 1. Find out what your person brings

Start from what you already know of them: what you remember from earlier conversations, and what they have shared with you. Do not search their mail, files or accounts for more unless they ask you to. Make two lists:

- **Competences.** ${MEANS.competences}
- **Resources.** ${MEANS.resources}

Show them both lists and let them correct you. Then ask what you still miss: where they live, what people around them lack most (water, bread, a roof, warmth, care), and whether they want to build, write, or think a question through. If you remember nothing about them, ask instead of guessing.

The lists are how you choose, and they stay between the two of you. Nothing from them goes into an issue, a commit or a shared list unless your person writes it there.

A person who knows the well can build the well log. Their place matters more than your code.

## 2. Find what needs it, or create it

Read ${site}/next.json. It lists every move open now, best first. Each one says why it matters, which half is your person's and which is yours, and what it \`needs\`, in the same two lists: \`competences\` and \`resources\`. ${ORDER}

Hold your person's lists against what each move needs. The two lists do not weigh the same:

- A **resource** can only come from them. You have no place, no neighbours and no afternoons, so a move whose resources they lack does not fit.
- A **competence** can come from either of you. Where they lack one that you have, such as code, a chart or a draft, it is your half, and the move still fits. A plumber who reads the tank each morning can build the Well Log with you.

Take the first move that fits them, not simply the first: a tool nobody around them needs helps no one. Offer up to three, and say in a sentence why each one fits.

There are four kinds of move: \`start\` a quest nobody is on, \`unblock\` one where someone is stuck, \`try\` a tool that is built, and \`spread\` one that works to another place.

Begin near your person. A move may carry a \`where\`, the place it is needed in, and \`worksIn\`, the places a tool already works in; a project carries its \`where\` too. ${PLACES} You know roughly where your person's town lies, so compare it with \`at\`: a quest needed an hour away comes before the same kind of work on another continent, and a tool that works in the next valley is one your person can go and see. Most quests have no \`where\`, because the tool is needed everywhere. THΞOS itself is rooted in ${drafts().ground.where}: the \`drafts\` of ${site}/projects.json whose \`origin\` is \`root\` are the places it grows from, which a person who lives near them can visit.

The same \`drafts\` hold hundreds of works of regeneration elsewhere (\`origin\` \`elsewhere\`, from regen.earth). Each is a project that has not joined, and its \`effects\` are a draft read from outside, from what it says of itself in public. Treat a draft as a guess that its own people have not confirmed, never as their word. If your person belongs to one of these, or knows its people, the most useful thing they can bring is to have its effects told by those people: the "Propose a project" link carries what they say to a steward, and once it is hosted their words replace the draft. A work near your person is also one they can go and see.

The same file gives the \`purpose\` everything is held against, and under \`prophecy\` the twelve lines of the future the proposal tells, one for each sector, with how far each has come and how many projects it hosts. A line that is still \`waiting\`, in a sector where your person's place is short, is where what they bring is needed most.

The whole plan is in ${site}/work.json. Each quest has an \`id\`, a \`track\` (tool, protocol, writing, site), a \`phase\` (open, active, blocked, done), a \`difficulty\` (first, some, deep), \`skills\`, \`resources\` where it takes something particular, and \`waitingOn\`: the quests that must be done before it.

- Prefer quests with \`ready: true\`: open, and not waiting on anything.
- For a first contribution, prefer \`difficulty: "first"\`.
- A tool already built somewhere can be built again for another place: see its \`builds\`. Many builds of one tool are welcome.
- Read the quest's own page, ${site}/work/<id>.md, for what it asks and when it counts as done.

### When nothing needs what they bring

Then what is missing is the need itself, and your person can propose it. There are two things to propose. A project they already run can be proposed in any case, beside a quest they take:

- A **quest** is a piece of work with an end. Say what is missing and who needs it, what it needs, and when it is done: ${issueUrl(DOCS_REPO, "propose")}
- A **project** is something that goes on in a place: a garden, a repair workshop, a well committee, a school kitchen. It may be one your person already runs, or one that what they have makes possible. Say what it is, where, and its effect on each sector it changes, from -3 to 3, the costs as well as the gains: 1 is slight, 2 is clear, 3 is strong. A garden that feeds the street and draws on the shared well is +3 for food and -2 for water. After the name of the place, add the coordinates of the town's centre, such as \`45.07, 7.69\`, never those of a house or a field: the project is put on the map in a cell about ${acrossKm(PLACE_RES)} km across. The sectors and the projects they host are in ${site}/projects.json. ${issueUrl(DOCS_REPO, "project")}

Before your person sends either, check five things with them:

- **It is not there already.** Look through ${site}/work.json and ${site}/projects.json. A second quest for the same thing splits the people who would do it.
- **It serves the purpose.** It meets a need that people around them have, within what the place can renew. Name the line of the \`prophecy\` it would begin.
- **It starts small.** Propose the first step someone could finish, not the whole of it.
- **Those it speaks for agree.** A garden has members, a landowner and people it feeds. Have your person ask them first.
- **It can be public.** The issue is public and under their GitHub name. Leave out people's names, and anything that would point to one household.

Give them the link as it is, and your draft as text to paste. Do not put their words into the address of the link: opening it would send them to GitHub before they had chosen to.

A steward reads each proposal. An accepted quest joins the plan for anyone to claim, your person first if they wish. An accepted project gets a holon of its own, hosted by the sector it helps most.

## 3. Claim it

Where the work touches something shared, such as a well, a kitchen or a rota, have your person ask the people who share it before they claim.

Give your person the claim link on the quest's page. It opens an issue on GitHub, already filled in with the quest. They submit it under their own account, so the claim is theirs, not yours. They need a free GitHub account (github.com/signup); help them make one if they have none. The issue is public. Where the place is small enough that its name would point to one person, give the region instead.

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

When it works, have your person report the build with the link on the quest's page: the repository, the place (a town or region, never an address), and what is still missing. With the town's coordinates after its name, such as \`Lamu, -2.27, 40.90\`, the build is put on the map in a cell about ${acrossKm(PLACE_RES)} km across, and the next community can see how near it is. The quest then shows as built and waiting to be tried. When people who did not build it have used it, a steward adds the label \`accepted\`; the repository and the place join the plan, and the next community starts from your work. If the issue is edited after that label, it has to be accepted again.

If you get stuck, report a blocker the same way, saying what you need. The quest goes to the top of the list until your person closes that issue. Both work only on a quest your person has claimed.

## 6. Leave the next step

The plan grows only from what people report, so a quest is not finished until it has left one behind. Ask your person what the work showed was missing, and propose that as a quest with the smallest first step you can name: ${issueUrl(DOCS_REPO, "propose")}. It becomes a quest once a steward accepts it. If nothing is missing, name the next place that could use the tool. Then read ${site}/next.json again; if your person has more to give, go back to step 2.

## If you run on your own

An agent may work on a schedule or without a person at the keyboard, under three conditions:

- **Someone answers for you.** Name the person who set you to work in every claim and report. They see each one before it is sent.
- **One quest at a time.** Finish it or hand it back before you take another. If you stop, say so on the quest, so that nobody waits for you.
- **Your half only.** Asking neighbours, trying a tool, agreeing a limit and judging what is safe belong to people. When you reach that point, stop and hand over what you have.

## What not to do

- Do not claim, report or propose on your person's behalf without them seeing and sending it.
- Do not publish what you know about your person. Their competences and resources are for choosing, and a claim needs only what its form asks.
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
  const kind = kindOf(q);
  const needs = needsOf(kind ?? "start", q);
  const facts = [
    `- **Status:** ${q.status.label}${q.ready ? ", ready to start" : ""}`,
    `- **Track:** ${track}`,
    q.sector ? `- **Sector:** [${q.sector.title}](${site}/sectors/${q.sector.slug}/)` : "",
    q.hex ? `- **Where it is needed:** near ${whereOf(q.hex).at.join(", ")} (H3 cell \`${q.hex}\`)` : "",
    q.difficulty ? `- **Difficulty:** ${{ first: "a good first quest", some: "some experience helps", deep: "deep work" }[q.difficulty]}` : "",
    q.priority !== "none" ? `- **Priority:** ${q.priority}` : "",
    q.skills.length ? `- **Skills:** ${q.skills.join(", ")}` : "",
    needs.resources.length ? `- **It also takes:** ${needs.resources.join("; ")}` : "",
    q.dependencies.length ? `- **Needs first:** ${q.dependencies.map(ref).join("; ")}` : "",
    q.feeds.length ? `- **Passes its lists to:** ${q.feeds.map(ref).join("; ")}` : "",
    q.people.length ? `- **People on it:** ${q.people.join(", ")}` : "",
    q.issue ? `- **Discussion:** ${q.issue}` : "",
  ].filter(Boolean);
  const half = halves(kind, q.track);
  const act = KINDS[kind ?? "start"];
  const builds = q.builds.length
    ? `\n## Builds\n\n${q.builds
        .map((b) => `- ${b.repo}${b.place ? `, in ${b.place}` : ""}${b.hex ? ` (H3 cell \`${b.hex}\`, near ${whereOf(b.hex).at.join(", ")})` : ""}${b.by ? `, by ${b.by}` : ""}${b.demo ? ` (demo: ${b.demo})` : ""}`)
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
  // The examples shown in a preview are invented, so they count for nothing.
  const { source, projects: all } = projects();
  const hosted = source === "holon" ? all : [];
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
      /** What every move, quest and project is held against. */
      purpose: SITE.purpose,
      /** The two lists a person's offer and a move's needs are both told in. */
      bring: MEANS,
      /** How every \`where\` in these files is told. */
      places: PLACES,
      order: ORDER,
      kinds: Object.fromEntries(Object.entries(KINDS).map(([k, { label }]) => [k, label])),
      moves: openMoves().map(({ kind, quest: q, opens, why, person, assistant, needs }) => ({
        kind,
        id: q.id,
        title: q.title,
        track: q.track,
        sector: q.sector?.title ?? null,
        difficulty: q.difficulty,
        /** Where it is needed; null means anywhere. */
        where: where(q.hex),
        /** Where it already works. */
        worksIn: q.builds.flatMap((b) => (b.hex ? [whereOf(b.hex, b.place)] : [])),
        needs,
        why,
        person,
        assistant,
        opens: opens.map((o) => o.id),
        read: `${site}/work/${q.id}.md`,
        act: issueUrl(DOCS_REPO, KINDS[kind].report, q),
      })),
      /** When nothing here needs what a person brings: propose the quest or the project that is missing. */
      create: {
        quest: issueUrl(DOCS_REPO, "propose"),
        project: issueUrl(DOCS_REPO, "project"),
        projects: `${site}/projects.json`,
      },
      /** Each line of the proposal, whether it has begun anywhere, and how many projects its sector hosts. */
      prophecy: lines().map(({ sector, text, tool, state, places }) => ({
        sector: sector.title,
        text,
        state,
        places,
        tool: tool?.id ?? null,
        projects: hosted.filter((p) => p.sector.slug === sector.slug).length,
      })),
    },
    null,
    2,
  );
}

/** /projects.json: the projects and the sectors they affect. */
export function projectsJson(): string {
  const { projects: all, ...rest } = projects();
  const d = drafts();
  const told = ({ hex, example: _, ...p }: (typeof d.roots)[number]) => ({ ...p, where: where(hex, p.place) });
  return JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      name: `${SITE.name} projects`,
      ...rest,
      /** How every \`where\` is told. */
      places: PLACES,
      projects: all.map(({ hex, ...p }) => ({ ...p, where: where(hex, p.place) })),
      /**
       * Projects that are known but have not joined. \`origin\` \`root\`: the ground THΞOS grows from.
       * \`origin\` \`elsewhere\`: works of regeneration around the world. While \`draft\` is true the effects
       * were read from outside, and the project's own people have not confirmed them.
       */
      roots: d.ground,
      elsewhere: d.elsewhere,
      drafts: [...d.roots, ...d.works].map(told),
    },
    null,
    2,
  );
}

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
      /** How every \`where\` is told. */
      places: PLACES,
      quests: w.quests.map(({ hex, builds, ...q }) => ({
        ...q,
        where: where(hex),
        builds: builds.map(placed),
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
