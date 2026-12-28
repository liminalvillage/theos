import { describe, expect, it } from "vitest";
import { normalize, type RawQuest } from "./model";
import { entryPrompt, FIRST_OFFER, kindOf, moves, movesFor, needsOf, promptFor, prophecy } from "./moves";

const STATUSES = [
  { key: "open", label: "Open" },
  { key: "building", label: "Being built" },
  { key: "review", label: "In review" },
  { key: "blocked", label: "Blocked" },
  { key: "done", label: "Done", closed: true },
];
const SECTORS = [
  { path: "sectors/community.md", slug: "community", title: "Community", number: 1 },
  { path: "sectors/water.md", slug: "water", title: "Water", number: 5 },
];
const plan = (quests: RawQuest[]) =>
  normalize({ source: "seed", holon: null, fetchedAt: "2026-12-25T00:00:00.000Z", statuses: STATUSES, quests }, SECTORS).quests;
const ids = (quests: RawQuest[]) => moves(plan(quests)).map((m) => `${m.kind} ${m.quest.id}`);

const build = { repo: "https://github.com/x/well", place: "Lamu" };

describe("moves", () => {
  it("offers what is free, and leaves out what waits or is in good hands", () => {
    expect(
      ids([
        { id: "free", title: "Free" },
        { id: "waits", title: "Waits", dependencies: ["free"] },
        { id: "taken", title: "Taken", workflowStatus: "building" },
        { id: "over", title: "Over", category: "writing", workflowStatus: "done" },
      ]),
    ).toEqual(["start free"]);
  });

  it("puts finishing before starting, then urgency, then what frees the most", () => {
    expect(
      ids([
        { id: "low", title: "Low", priority: "low" },
        { id: "alone", title: "Alone", priority: "high" },
        { id: "key", title: "Key", priority: "high" },
        { id: "a", title: "A", dependencies: ["key"] },
        { id: "review", title: "Review", workflowStatus: "review" },
        { id: "stuck", title: "Stuck", workflowStatus: "blocked", priority: "low" },
      ]),
    ).toEqual(["unblock stuck", "try review", "start key", "start alone", "start low"]);
  });

  it("follows dependencies all the way, even in a circle", () => {
    const [first] = moves(
      plan([
        { id: "a", title: "A" },
        { id: "b", title: "B", dependencies: ["a", "c"] },
        { id: "c", title: "C", dependencies: ["b"] },
      ]),
    );
    expect(first.opens.map((o) => o.id).sort()).toEqual(["b", "c"]);
  });

  it("never runs out once a tool exists: what is done somewhere can go elsewhere", () => {
    const done = plan([{ id: "well", title: "Well Log", category: "tool", workflowStatus: "done", builds: [build] }]);
    const [move] = moves(done);
    expect(move.kind).toBe("spread");
    expect(move.why).toContain("Lamu");
  });

  it("offers a tool to other places while the first is still being finished", () => {
    const [q] = plan([{ id: "well", title: "Well Log", category: "tool", workflowStatus: "building", builds: [build] }]);
    expect(kindOf(q)).toBe("spread");
  });

  it("gives a person and an assistant each their half", () => {
    for (const m of moves(plan([{ id: "a", title: "A" }, { id: "b", title: "B", workflowStatus: "blocked" }]))) {
      expect(m.person).toBeTruthy();
      expect(m.assistant).toBeTruthy();
    }
  });
});

describe("needsOf", () => {
  const needs = (quest: RawQuest) => {
    const [q] = plan([{ id: "q", title: "Q", ...quest }]);
    return needsOf(kindOf(q), q);
  };

  it("tells what a move takes in the two lists a person's offer is told in", () => {
    expect(needs({ category: "tool", difficulty: "first", skills: ["forms"] })).toEqual({
      competences: ["forms"],
      resources: ["an evening", "a place where people share this need", "three people there to try it"],
    });
  });

  it("puts first what the quest itself says it takes", () => {
    expect(needs({ category: "writing", difficulty: "some", resources: ["a printer"] }).resources).toEqual(["a printer", "a few days"]);
  });

  it("asks for another place once a tool works in one", () => {
    expect(needs({ category: "tool", workflowStatus: "done", builds: [build] }).resources).toContain("a place it has not reached yet");
  });

  it("asks only for neighbours to try what is built", () => {
    expect(needs({ category: "tool", workflowStatus: "review", skills: ["forms"], difficulty: "deep" })).toEqual({
      competences: [],
      resources: ["two neighbours to try it with"],
    });
  });

  it("goes with every move", () => {
    for (const m of moves(plan([{ id: "a", title: "A", skills: ["x"] }, { id: "b", title: "B", workflowStatus: "blocked" }]))) {
      expect(m.needs).toEqual(needsOf(m.kind, m.quest));
    }
  });
});

describe("entryPrompt", () => {
  const words = entryPrompt("https://x");

  it("starts from what the assistant knows, and points at what is needed", () => {
    expect(words).toContain("what you already know about me");
    expect(words).toContain("competences");
    expect(words).toContain("resources");
    for (const file of ["llms.txt", "contribute.md", "next.json"]) expect(words).toContain(`https://x/${file}`);
  });

  it("keeps the person in charge of what is said about them and sent for them", () => {
    expect(words).toContain("let me correct them");
    expect(words).toContain("stay between us");
    expect(words).toContain("Send nothing in my name before I have read it");
  });

  it("leads on to creating what is missing", () => {
    expect(words).toContain("propose the one that is missing");
  });
});

describe("movesFor", () => {
  const all = moves(
    plan([
      { id: "tool-needs-board", title: "Needs Board", category: "tool", sector: "community.md", priority: "urgent", difficulty: "first" },
      { id: "tool-well-log", title: "Well Log", category: "tool", sector: "water.md", difficulty: "some" },
      { id: "essay", title: "Essay", category: "writing", difficulty: "first" },
    ]),
  );
  const found = (offer: Partial<typeof FIRST_OFFER>) =>
    movesFor(all, { ...FIRST_OFFER, ...offer }).map((f) => `${f.move.quest.id.replace(/^tool-/, "")}${f.exact ? "" : " (near)"}`);

  it("starts from the need someone names", () => {
    expect(found({})).toEqual(["needs-board", "well-log (near)"]);
    expect(found({ need: "water", time: "some" })).toEqual(["well-log", "needs-board (near)"]);
  });

  it("offers the right need even when it takes longer, and says so", () => {
    expect(found({ need: "water", time: "first" })).toEqual(["well-log (near)", "needs-board (near)"]);
  });

  it("asks nothing about needs of work that serves them all", () => {
    expect(found({ gift: "writing", need: "water" })).toEqual(["essay"]);
  });

  it("is empty only when there is no such work", () => {
    expect(found({ gift: "protocol" })).toEqual([]);
  });
});

describe("promptFor", () => {
  const [open, built] = plan([
    { id: "tool-well-log", title: "Well Log", category: "tool", priority: "high" },
    { id: "tool-care-rota", title: "Care Rota", category: "tool", workflowStatus: "done", builds: [build] },
  ]);

  it("carries what the person has already said", () => {
    const words = promptFor(open, "https://x", { gift: "tool", need: "water", time: "some" });
    expect(words).toContain("https://x/work/tool-well-log.md");
    expect(words).toContain("people lack water");
    expect(words).toContain("I have a few days");
  });

  it("starts from the builds of a tool that already works", () => {
    expect(promptFor(built, "https://x")).toContain("Start from the builds");
  });
});

describe("prophecy", () => {
  const sectors = SECTORS.map(({ path: _, ...s }) => ({ ...s, summary: `${s.title} for all.` }));
  const state = (quest: RawQuest) =>
    prophecy(sectors, plan([{ category: "tool", sector: "water.md", id: "well", title: "Well Log", ...quest }]))[1];

  it("moves a line from waiting to underway to begun, as the work does", () => {
    expect(state({}).state).toBe("waiting");
    expect(state({ workflowStatus: "building" }).state).toBe("underway");
    expect(state({ workflowStatus: "building", builds: [build, build] })).toMatchObject({
      state: "begun",
      places: ["Lamu"],
      builds: 2,
    });
  });

  it("does not call a line begun because a quest was closed without a build", () => {
    expect(state({ workflowStatus: "done" }).state).toBe("underway");
  });

  it("leaves out a sector with no description, and keeps one with no tool", () => {
    const [line, ...rest] = prophecy([{ ...sectors[0] }, { ...sectors[1], summary: "" }], []);
    expect(line.state).toBe("untold");
    expect(rest).toEqual([]);
  });
});
