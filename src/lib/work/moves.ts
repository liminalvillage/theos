// What to do next: the plan turned into moves, for people and their assistants.
//
// A quest says what is missing. A move says what someone can do about it now,
// which half is a person's and which an assistant's, and what it needs. Every
// surface reads the same moves: the finder on /work/, /next.json, and each
// quest's page.
//
// What a move needs and what a person brings are told in the same two lists,
// competences and resources (Means), so anything someone has can be held
// against anything that is needed. Where nothing needs it, the way on is to
// create: propose a quest or a project.
//
// The list renews itself. A tool that works in one place becomes a move for
// every other place, so finishing work never empties it.
//
// Pure, and tested in moves.test.ts.

import type { Phase, Quest, Report, SectorRef, Track } from "./model";

/**
 * - unblock: someone is stuck and has said what they need
 * - try: it is built, and people who did not build it should use it
 * - start: nobody is on it, and nothing holds it up
 * - spread: the tool works somewhere, and another place can have its own
 */
export type MoveKind = "unblock" | "try" | "start" | "spread";

/** What each kind asks for, and the issue that answers it. */
export const KINDS: Record<MoveKind, { label: string; act: string; report: Report }> = {
  unblock: { label: "Help someone who is stuck", act: "Offer what is missing", report: "offer" },
  try: { label: "Try what someone built", act: "Say how it went", report: "tried" },
  start: { label: "Start this", act: "Claim this quest", report: "claim" },
  spread: { label: "Bring this to your place", act: "Claim it for your place", report: "claim" },
};

export interface Ref {
  id: string;
  title: string;
}

export interface Move {
  kind: MoveKind;
  quest: Omit<Quest, "description">;
  /** Quests that cannot start until this one is done, directly or through others. */
  opens: Ref[];
  /** Why it is worth doing now, in one or two sentences. */
  why: string;
  /** The half that needs a person. */
  person: string;
  /** The half an assistant can carry. */
  assistant: string;
  /** What it takes, in the two lists a person's offer is told in. */
  needs: Means;
}

/**
 * The two lists everything is matched on. A person brings them and a move
 * needs them: competences are what someone can do, resources what they have
 * or can reach. A move needs its competences from the person and their
 * assistant together, and its resources from the person alone.
 */
export interface Means {
  competences: string[];
  resources: string[];
}

/** What to look for in each list, as it is told to assistants. */
export const MEANS: Record<keyof Means, string> = {
  competences: "What your person can do: a trade, a language, a field they know, what they have built, grown, run or taught.",
  resources:
    "What they have or can reach: time, a place and the people in it, land, water, buildings, tools, materials, money, computing, and the groups that trust them.",
};

/** What can be done about a quest now; null when it waits on others or is in good hands. */
export function kindOf(q: Omit<Quest, "description">): MoveKind | null {
  if (q.phase === "blocked") return "unblock";
  if (q.status.key === "review") return "try";
  if (q.track === "tool" && (q.phase === "done" || q.builds.length)) return "spread";
  return q.ready ? "start" : null;
}

const HALVES: Record<Track, { person: string; assistant: string }> = {
  tool: {
    person: "Ask the people who will use it, try it with three of them, and decide anything that touches health or safety.",
    assistant: "Ask about the place, write the code, the instructions and the paper version, and fix what confuses people.",
  },
  protocol: {
    person: "Say which trade-offs your community could live with, and put your name to the answer.",
    assistant: "Lay out the options with worked numbers, and find precedents with their sources.",
  },
  writing: {
    person: "Judge whether it is true and reads well, and send it under your own name.",
    assistant: "Draft, look up sources, and list every doubt instead of hiding it.",
  },
  site: {
    person: "Look at the result and send the change.",
    assistant: "Make the change, test it, and explain it in plain words.",
  },
};

/** Who does what: the same split for any quest of a track, unless the move asks for something else. */
export function halves(kind: MoveKind | null, track: Track) {
  if (kind === "unblock") {
    return {
      person: "Offer what is missing, or ask someone who has it.",
      assistant: "Read the conversation, say in one sentence what is missing, and suggest ways round it.",
    };
  }
  if (kind === "try") {
    return {
      person: "Use it with two neighbours and note where each of you stopped.",
      assistant: "Turn those notes into fixes, or into a clear report for the builder.",
    };
  }
  return HALVES[track];
}

const listed = (names: string[]): string =>
  names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

function whyOf(kind: MoveKind, q: Omit<Quest, "description">, opens: Ref[], feeds: Ref[]): string {
  const said: string[] = [];
  if (kind === "unblock") said.push("Someone began this and cannot go on alone.");
  if (kind === "try") said.push("It is built, and it counts as done only once people who did not build it have used it.");
  if (kind === "spread") {
    const places = [...new Set(q.builds.map((b) => b.place).filter((p): p is string => !!p))];
    said.push(places.length ? `It already works in ${listed(places)}.` : "It has been built once already.");
  }
  if (kind === "start") {
    said.push(q.priority === "urgent" ? "Nobody is on it, and it is the most urgent piece." : "Nobody is on it, and nothing holds it up.");
  }
  if (opens.length) said.push(`${listed(opens.map((o) => `“${o.title}”`))} ${opens.length === 1 ? "waits" : "wait"} for it.`);
  else if (feeds.length) said.push(`Its lists go to the ${listed(feeds.map((f) => f.title))}.`);
  return said.join(" ");
}

const KIND_ORDER: Record<MoveKind, number> = { unblock: 0, try: 1, start: 2, spread: 2 };
const PRIORITY_ORDER: Record<Quest["priority"], number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 };

/** The rule `moves` sorts by, as it is told to people and assistants. */
export const ORDER =
  "What is stuck comes first, then what needs trying, then new work: the most urgent, and among those what frees the most other quests.";

/** Every move open now, in the order of ORDER. */
export function moves(quests: Quest[]): Move[] {
  const ref = (q: Ref): Ref => ({ id: q.id, title: q.title });

  const opensOf = (id: string): Ref[] => {
    const found = new Map<string, Ref>();
    const queue = [id];
    while (queue.length) {
      const at = queue.shift()!;
      for (const q of quests) {
        if (q.phase === "done" || q.id === id || found.has(q.id) || !q.waitingOn.includes(at)) continue;
        found.set(q.id, ref(q));
        queue.push(q.id);
      }
    }
    return [...found.values()];
  };

  return quests
    .flatMap(({ description: _, ...quest }): Move[] => {
      const kind = kindOf(quest);
      if (!kind) return [];
      const opens = opensOf(quest.id);
      const feeds = quests.filter((q) => quest.feeds.includes(q.id)).map(ref);
      return [{ kind, quest, opens, why: whyOf(kind, quest, opens, feeds), ...halves(kind, quest.track), needs: needsOf(kind, quest) }];
    })
    .sort(
      (a, b) =>
        KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
        PRIORITY_ORDER[a.quest.priority] - PRIORITY_ORDER[b.quest.priority] ||
        b.opens.length - a.opens.length,
    );
}

// ── Finding someone's part ───────────────────────────────────────────────

/** What a person says they can do. The words complete "I can …". */
export const GIFTS = [
  { key: "tool", label: "build a small tool" },
  { key: "writing", label: "write or translate" },
  { key: "protocol", label: "think a question through" },
  { key: "site", label: "work on this website" },
] as const satisfies readonly { key: Track; label: string }[];

/** The five needs The Invitation starts from, each with the tool that answers it. "Where I live, people lack …" */
export const NEEDS = [
  { key: "ask", label: "I am not sure what", tool: "tool-needs-board" },
  { key: "water", label: "water", tool: "tool-well-log" },
  { key: "food", label: "food", tool: "tool-recipe-tree" },
  { key: "shelter", label: "a roof", tool: "tool-materials-passport" },
  { key: "energy", label: "warmth or power", tool: "tool-energy-count" },
  { key: "care", label: "care", tool: "tool-care-rota" },
] as const;

/** How much time there is, as the hardest quest it leaves room for. "I have …" */
export const TIMES = [
  { key: "first", label: "an evening" },
  { key: "some", label: "a few days" },
  { key: "deep", label: "as long as it takes" },
] as const;

/**
 * What a move takes. The competences are the quest's skills. The resources are
 * those the quest names itself, then what every move of its kind takes: the
 * time, and for a tool a place with people to try it.
 */
export function needsOf(kind: MoveKind | null, q: Omit<Quest, "description">): Means {
  // What someone stuck is missing is said in their own words, on the quest's issue.
  if (kind === "unblock") return { competences: q.skills, resources: q.resources };
  if (kind === "try") return { competences: [], resources: ["two neighbours to try it with"] };
  const time = TIMES.find((t) => t.key === q.difficulty)?.label;
  const place =
    q.track === "tool"
      ? [kind === "spread" ? "a place it has not reached yet" : "a place where people share this need", "three people there to try it"]
      : q.track === "protocol"
        ? ["a community whose choices you know"]
        : [];
  return { competences: q.skills, resources: [...new Set([...q.resources, ...(time ? [time] : []), ...place])] };
}

export interface Offer {
  gift: (typeof GIFTS)[number]["key"];
  need: (typeof NEEDS)[number]["key"];
  time: (typeof TIMES)[number]["key"];
}

export const FIRST_OFFER: Offer = { gift: "tool", need: "ask", time: "first" };

const EFFORT = { first: 0, some: 1, deep: 2 } as const;

/**
 * The moves that suit an offer, best first. Everything of the right kind of
 * work is kept, because a stretch is better than being sent away; `exact`
 * says whether a move meets all that was asked.
 */
export function movesFor(all: Move[], offer: Offer): { move: Move; exact: boolean }[] {
  const { tool } = NEEDS.find((n) => n.key === offer.need)!;
  return all
    .filter((m) => m.quest.track === offer.gift)
    .map((move, i) => {
      // Only a tool belongs to a need; the rest of the work serves them all.
      const wrongNeed = offer.gift === "tool" && move.quest.id !== tool;
      const tooLong = Math.max(0, EFFORT[move.quest.difficulty ?? "first"] - EFFORT[offer.time]);
      return { move, i, exact: !wrongNeed && !tooLong, misses: (wrongNeed ? 3 : 0) + tooLong };
    })
    .sort((a, b) => a.misses - b.misses || a.i - b.i)
    .map(({ move, exact }) => ({ move, exact }));
}

const FIRST_WORDS: Record<MoveKind, string> = {
  unblock: "Someone is stuck on it. Read what they need, and help me see what I could offer.",
  try: "It is built and needs trying. Help me try it with two neighbours and report where we stopped.",
  start: "Help me do it. Start from what you already know about me, and ask me the rest before you begin.",
  spread: "It already works somewhere. Start from the builds listed there, and help me make it fit where I live.",
};

/** The words to paste into an AI assistant to begin on a quest, with what the person has already said. */
export function promptFor(quest: Omit<Quest, "description">, site: string, offer?: Offer): string {
  const kind = kindOf(quest) ?? "start";
  const need = offer?.gift === "tool" && NEEDS.find((n) => n.key === offer.need && n.key !== "ask");
  const time = offer && TIMES.find((t) => t.key === offer.time);
  return [
    "I want to help THΞOS, an open source proposal for meeting basic needs within what the Earth can renew.",
    `Read ${site}/contribute.md for how to take part, then the quest "${quest.title}" at ${site}/work/${quest.id}.md.`,
    need ? `Where I live, people lack ${need.label}.` : "",
    time ? `I have ${time.label}.` : "",
    quest.track === "tool" && kind === "start"
      ? "Help me build it for where I live. Ask me about my place and the people who will use it before you write any code."
      : FIRST_WORDS[kind],
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * The words to paste when no quest is chosen yet, and the one way in for
 * anything a person has. The assistant starts from what it remembers of them,
 * holds it against what is needed, and where nothing needs it helps them
 * propose what is missing. The steps are in /contribute.md; the prompt says
 * the two things that must not depend on a page being read: the person sees
 * the lists first, and nothing is sent without them.
 */
export function entryPrompt(site: string): string {
  return [
    "I want to bring what I can to THΞOS, an open source proposal for meeting basic needs within what the Earth can renew.",
    `Read ${site}/llms.txt and ${site}/contribute.md.`,
    "Then, from what you already know about me, list my competences (what I can do) and my resources (what I have or can reach: time, a place, land, tools, materials, money, people). If you know little about me, ask.",
    "Show me both lists and let me correct them before you go on. They stay between us.",
    `Then read ${site}/next.json and find the quest or project that most needs what I bring. If none does, help me propose the one that is missing.`,
    "Send nothing in my name before I have read it.",
  ].join(" ");
}

// ── The prophecy ─────────────────────────────────────────────────────────

/** Where a line has begun, in words. */
export const whereBegun = (places: string[]): string =>
  places.length > 3 ? `${places.length} places` : places.length ? listed(places) : "one place";

/**
 * One line of the future the proposal describes, and how far it has come.
 * A line is "begun" where a build is reported, and never "fulfilled": it is
 * for everyone, and a build is one place.
 */
export interface Line {
  sector: { slug: string; title: string; number: number };
  /** The sector's description in the GitBook, which tells it as if it were so. */
  text: string;
  tool: (Ref & { phase: Phase }) | null;
  state: "untold" | "waiting" | "underway" | "begun";
  /** Where it has begun, and how many people are on it. */
  places: string[];
  builds: number;
  people: number;
}

export function prophecy(sectors: (Omit<SectorRef, "path"> & { summary: string })[], quests: Quest[]): Line[] {
  return sectors
    .filter((s) => s.summary)
    .map(({ slug, title, number, summary }) => {
      const tool = quests.find((q) => q.track === "tool" && q.sector?.slug === slug);
      return {
        sector: { slug, title, number },
        text: summary,
        tool: tool ? { id: tool.id, title: tool.title, phase: tool.phase } : null,
        state: !tool ? "untold" : tool.builds.length ? "begun" : tool.phase === "open" ? "waiting" : "underway",
        places: [...new Set((tool?.builds ?? []).map((b) => b.place).filter((p): p is string => !!p))],
        builds: tool?.builds.length ?? 0,
        people: tool?.people.length ?? 0,
      };
    });
}
