// THΞOS Work: the quests of the THΞOS holon, as the site shows them.
//
// The quests are Holons quests (holons/packages/core/src/tasks/types.ts),
// read into generated/work.json by scripts/work.mjs. This file turns them
// into what the pages and the files for LLMs need. It is pure, so it is
// tested on its own (model.test.ts) and safe to import anywhere.

export const SCHEMA_VERSION = 1;

export const TRACKS = [
  { key: "tool", label: "Tools", blurb: "The twelve small programs that make the loop real, one need in one place." },
  { key: "protocol", label: "Protocol design", blurb: "Open questions in the proposal itself, to be answered and written down." },
  { key: "writing", label: "Writing", blurb: "Translations, fact checks and stories from the places where a tool is used." },
  { key: "site", label: "Website and coordination", blurb: "This site, these files, and the way work is claimed and reported." },
] as const;
export type Track = (typeof TRACKS)[number]["key"];

/**
 * Four phases every status maps to, whatever the holon names its statuses:
 * the first status is open, a closed one is done, "blocked" is blocked, and
 * everything between is active.
 */
export type Phase = "open" | "active" | "blocked" | "done";

export interface Status {
  key: string;
  label: string;
  closed?: boolean;
}

export interface Build {
  repo: string;
  place?: string;
  by?: string;
  demo?: string;
  reportedAt?: string;
}

/** A quest as it comes from the holon: a Holons Quest, read loosely. */
export interface RawQuest {
  id?: string | number;
  title?: string;
  description?: string;
  status?: string;
  completed?: unknown;
  workflowStatus?: string;
  category?: string;
  sector?: string;
  chapter?: string;
  priority?: string;
  difficulty?: string;
  skills?: unknown;
  dependencies?: unknown;
  feeds?: unknown;
  assignees?: unknown;
  participants?: unknown;
  builds?: unknown;
  issue?: string;
  orderIndex?: number;
  _deleted?: boolean;
  [key: string]: unknown;
}

export interface RawWork {
  source: "holon" | "seed";
  holon: string | null;
  fetchedAt: string;
  statuses: Status[];
  quests: RawQuest[];
}

export interface Quest {
  id: string;
  title: string;
  track: Track;
  /** The sector's address on this site, for a tool. */
  sector: { slug: string; title: string; number: number } | null;
  description: string;
  status: Status;
  phase: Phase;
  priority: "none" | "low" | "medium" | "high" | "urgent";
  difficulty: "first" | "some" | "deep" | null;
  skills: string[];
  dependencies: string[];
  feeds: string[];
  /** Dependencies not done yet. */
  waitingOn: string[];
  /** Open, with every dependency done: a good place to start. */
  ready: boolean;
  /** GitHub handles or npubs of the people on it. */
  people: string[];
  builds: Build[];
  issue: string | null;
}

export interface Work {
  source: "holon" | "seed";
  holon: string | null;
  fetchedAt: string;
  statuses: Status[];
  quests: Quest[];
}

export interface SectorRef {
  path: string;
  slug: string;
  title: string;
  number: number;
}

const PRIORITIES = ["none", "low", "medium", "high", "urgent"] as const;
const DIFFICULTIES = ["first", "some", "deep"] as const;
const DEFAULT_STATUSES: Status[] = [
  { key: "todo", label: "To do" },
  { key: "in_progress", label: "In progress" },
  { key: "blocked", label: "Blocked" },
  { key: "done", label: "Done", closed: true },
];

const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : String(x ?? ""))).filter(Boolean) : [];

const person = (p: unknown): string | null => {
  if (typeof p === "string") return p || null;
  if (p && typeof p === "object") {
    const o = p as { username?: unknown; id?: unknown };
    const name = o.username ?? o.id;
    return name == null || name === "" ? null : String(name);
  }
  return null;
};

const builds = (v: unknown): Build[] =>
  Array.isArray(v)
    ? v.filter((b): b is Build => !!b && typeof b === "object" && typeof (b as Build).repo === "string")
    : [];

function phaseOf(raw: RawQuest, status: Status, statuses: Status[]): Phase {
  // A quest finished in a Holons app may only carry the lifecycle status.
  if (status.closed || raw.status === "completed" || raw.status === "cancelled" || raw.completed) return "done";
  if (status.key === "blocked") return "blocked";
  if (status.key === statuses[0].key) return "open";
  return "active";
}

const RANK: Record<Quest["priority"], number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 };
const TRACK_ORDER = TRACKS.map((t) => t.key) as string[];

/** Turns the holon's quests into the site's: checked, linked and sorted. */
export function normalize(raw: RawWork, sectors: SectorRef[]): Work {
  const statuses = raw.statuses?.length ? raw.statuses : DEFAULT_STATUSES;
  const byPath = new Map(sectors.map((s) => [s.path.replace(/^sectors\//, ""), s]));

  const seen = new Set<string>();
  const quests: Quest[] = [];
  for (const q of raw.quests) {
    const id = q.id == null ? "" : String(q.id).trim();
    if (!id || seen.has(id) || q._deleted || !q.title) continue;
    seen.add(id);
    const status = statuses.find((s) => s.key === q.workflowStatus) ?? statuses[0];
    const sector = q.sector ? byPath.get(q.sector.replace(/^sectors\//, "")) : undefined;
    const track = (TRACK_ORDER.includes(q.category ?? "") ? q.category : "site") as Track;
    quests.push({
      id,
      title: String(q.title),
      track,
      sector: sector ? { slug: sector.slug, title: sector.title, number: sector.number } : null,
      description: typeof q.description === "string" ? q.description : "",
      status,
      phase: phaseOf(q, status, statuses),
      priority: (PRIORITIES as readonly string[]).includes(q.priority ?? "") ? (q.priority as Quest["priority"]) : "none",
      difficulty: (DIFFICULTIES as readonly string[]).includes(q.difficulty ?? "")
        ? (q.difficulty as Quest["difficulty"])
        : null,
      skills: strings(q.skills),
      dependencies: strings(q.dependencies),
      feeds: strings(q.feeds),
      waitingOn: [],
      ready: false,
      people: [
        ...new Set([...strings(q.assignees), ...(Array.isArray(q.participants) ? q.participants : []).map(person)]),
      ].filter((p): p is string => !!p),
      builds: builds(q.builds),
      issue: typeof q.issue === "string" && /^https:\/\//.test(q.issue) ? q.issue : null,
    });
  }

  const done = new Set(quests.filter((q) => q.phase === "done").map((q) => q.id));
  const ids = new Set(quests.map((q) => q.id));
  for (const q of quests) {
    // A dependency the holon no longer has cannot hold anything up.
    q.dependencies = q.dependencies.filter((d) => ids.has(d));
    q.feeds = q.feeds.filter((d) => ids.has(d));
    q.waitingOn = q.dependencies.filter((d) => !done.has(d));
    q.ready = q.phase === "open" && q.waitingOn.length === 0;
  }

  quests.sort(
    (a, b) =>
      TRACK_ORDER.indexOf(a.track) - TRACK_ORDER.indexOf(b.track) ||
      RANK[a.priority] - RANK[b.priority] ||
      (a.sector?.number ?? 99) - (b.sector?.number ?? 99) ||
      a.title.localeCompare(b.title),
  );

  return { source: raw.source, holon: raw.holon, fetchedAt: raw.fetchedAt, statuses, quests };
}

/** How many quests are in each phase, and how many builds were reported. */
export function tally(quests: Quest[]) {
  const t = { open: 0, active: 0, blocked: 0, done: 0, ready: 0, builds: 0 };
  for (const q of quests) {
    t[q.phase]++;
    if (q.ready) t.ready++;
    t.builds += q.builds.length;
  }
  return t;
}

/** A link that opens a prefilled issue form for a quest in the GitBook's repository. */
export function issueUrl(
  repo: string,
  form: "claim" | "build" | "blocker" | "propose",
  quest?: { id: string; title: string },
): string {
  const titles = { claim: "Claim", build: "Build", blocker: "Blocked", propose: "Proposal" };
  const p = new URLSearchParams({ template: `${form}.yml` });
  if (quest) {
    p.set("title", `${titles[form]}: ${quest.title}`);
    p.set("quest", quest.id);
  }
  return `${repo}/issues/new?${p.toString()}`;
}

/** The words to paste into an AI assistant to start on a quest. */
export function promptFor(quest: Quest, site: string): string {
  return [
    `I want to help THΞOS, an open source proposal for meeting basic needs within what the Earth can renew.`,
    `Read ${site}/contribute.md for how to take part, then the quest "${quest.title}" at ${site}/work/${quest.id}.md.`,
    quest.track === "tool"
      ? `Help me build it for where I live. Ask me about my place and the people who will use it before you write any code.`
      : `Help me do it. Ask me what I know and what I can give before you start.`,
  ].join(" ");
}
