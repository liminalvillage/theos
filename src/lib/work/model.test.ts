import { describe, expect, it } from "vitest";
import { issueUrl, normalize, tally, type RawWork } from "./model";

const STATUSES = [
  { key: "open", label: "Open" },
  { key: "building", label: "Being built" },
  { key: "blocked", label: "Blocked" },
  { key: "done", label: "Done", closed: true },
];
const SECTORS = [
  { path: "sectors/water-availability.md", slug: "water-availability", title: "Water Availability", number: 5 },
];

const work = (quests: RawWork["quests"], statuses = STATUSES): RawWork => ({
  source: "seed",
  holon: null,
  fetchedAt: "2026-12-13T00:00:00.000Z",
  statuses,
  quests,
});

describe("places", () => {
  // Stands in for cellOf (place.js), which needs the H3 library.
  const toCell = (given: unknown) =>
    typeof given === "string" && given ? `cell:${given}` : given && typeof given === "object" && (given as { latitude?: unknown }).latitude ? "cell:where" : null;
  const raw = work([
    { id: "a", title: "A", hex: "x", builds: [{ repo: "https://r", place: "Lamu", hex: "y" }, { repo: "https://s" }] },
    { id: "b", title: "B", where: { latitude: "1.5", longitude: "2.5" } },
    { id: "c", title: "C", where: { latitude: "", longitude: "" } },
  ]);

  it("keeps where a quest is needed and where it was built, through the one check", () => {
    const { quests } = normalize(raw, SECTORS, toCell);
    expect(quests.map((q) => q.hex)).toEqual(["cell:x", "cell:where", null]);
    expect(quests[0].builds).toEqual([{ repo: "https://r", place: "Lamu", hex: "cell:y" }, { repo: "https://s" }]);
  });

  it("keeps no cell at all where nothing checks it", () => {
    const { quests } = normalize(raw, SECTORS);
    expect(quests.map((q) => q.hex)).toEqual([null, null, null]);
    expect(quests[0].builds[0]).not.toHaveProperty("hex");
  });
});

describe("normalize", () => {
  it("maps each status to a phase", () => {
    const { quests } = normalize(
      work([
        { id: "a", title: "A", workflowStatus: "open" },
        { id: "b", title: "B", workflowStatus: "building" },
        { id: "c", title: "C", workflowStatus: "blocked" },
        { id: "d", title: "D", workflowStatus: "done" },
      ]),
      [],
    );
    expect(Object.fromEntries(quests.map((q) => [q.id, q.phase]))).toEqual({
      a: "open",
      b: "active",
      c: "blocked",
      d: "done",
    });
  });

  it("treats a missing or unknown status as the first one", () => {
    const { quests } = normalize(
      work([
        { id: "a", title: "A" },
        { id: "b", title: "B", workflowStatus: "someday" },
      ]),
      [],
    );
    expect(quests.map((q) => q.status.key)).toEqual(["open", "open"]);
  });

  it("counts a quest completed in a Holons app as done", () => {
    const { quests } = normalize(work([{ id: "a", title: "A", status: "completed", workflowStatus: "open" }]), []);
    expect(quests[0].phase).toBe("done");
  });

  it("falls back to the Holons default statuses", () => {
    const { quests, statuses } = normalize(work([{ id: "a", title: "A", workflowStatus: "in_progress" }], []), []);
    expect(statuses[0].key).toBe("todo");
    expect(quests[0].phase).toBe("active");
  });

  it("is ready only when open and every dependency is done", () => {
    const { quests } = normalize(
      work([
        { id: "board", title: "Board", workflowStatus: "done" },
        { id: "ledger", title: "Ledger", workflowStatus: "open", dependencies: ["board"] },
        { id: "recipes", title: "Recipes", workflowStatus: "building" },
        { id: "tag", title: "Tag", workflowStatus: "open", dependencies: ["recipes", "gone"] },
      ]),
      [],
    );
    const by = Object.fromEntries(quests.map((q) => [q.id, q]));
    expect(by.ledger.ready).toBe(true);
    expect(by.tag.ready).toBe(false);
    expect(by.tag.waitingOn).toEqual(["recipes"]);
    // A dependency the holon no longer has is dropped.
    expect(by.tag.dependencies).toEqual(["recipes"]);
  });

  it("links a tool to its sector and drops broken records", () => {
    const { quests } = normalize(
      work([
        { id: "well", title: "Well Log", category: "tool", sector: "water-availability.md" },
        { id: "well", title: "Duplicate" },
        { title: "No id" },
        { id: "gone", title: "Deleted", _deleted: true },
      ]),
      SECTORS,
    );
    expect(quests).toHaveLength(1);
    expect(quests[0].sector).toEqual({ slug: "water-availability", title: "Water Availability", number: 5 });
  });

  it("reads people from assignees and from either shape of participant", () => {
    const { quests } = normalize(
      work([
        {
          id: "a",
          title: "A",
          assignees: ["ada"],
          participants: [{ username: "ada" }, { id: 42 }, "npub1xyz", {}],
          builds: [{ repo: "https://github.com/x/well", place: "Lamu" }, { place: "no repo" }],
          issue: "javascript:alert(1)",
        },
      ]),
      [],
    );
    expect(quests[0].people).toEqual(["ada", "42", "npub1xyz"]);
    expect(quests[0].builds).toEqual([{ repo: "https://github.com/x/well", place: "Lamu" }]);
    expect(quests[0].issue).toBeNull();
  });

  it("sorts by track, then priority", () => {
    const { quests } = normalize(
      work([
        { id: "w", title: "W", category: "writing", priority: "urgent" },
        { id: "t2", title: "T2", category: "tool", priority: "low" },
        { id: "t1", title: "T1", category: "tool", priority: "urgent" },
        { id: "p", title: "P", category: "protocol" },
      ]),
      [],
    );
    expect(quests.map((q) => q.id)).toEqual(["t1", "t2", "p", "w"]);
  });
});

describe("tally", () => {
  it("counts phases, ready quests and builds", () => {
    const { quests } = normalize(
      work([
        { id: "a", title: "A", builds: [{ repo: "https://x" }, { repo: "https://y" }] },
        { id: "b", title: "B", workflowStatus: "done" },
      ]),
      [],
    );
    expect(tally(quests)).toEqual({ open: 1, active: 0, blocked: 0, done: 1, ready: 1, builds: 2 });
  });
});

describe("issueUrl", () => {
  it("opens an issue filled in with the quest", () => {
    const url = new URL(issueUrl("https://github.com/o/r", "claim", { id: "tool-well-log", title: "Well Log" }));
    expect(url.pathname).toBe("/o/r/issues/new");
    expect(url.searchParams.get("title")).toBe("Claim: Well Log");
    expect(url.searchParams.get("body")).toMatch(/^Quest: tool-well-log\n/);
  });

  it("needs no quest for a proposal", () => {
    const url = new URL(issueUrl("https://github.com/o/r", "propose"));
    expect(url.searchParams.get("title")).toBe("Proposal: ");
    expect(url.searchParams.get("body")).not.toContain("Quest:");
  });
});
