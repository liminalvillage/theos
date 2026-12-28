import { describe, expect, it } from "vitest";
import type { Draft, Project } from "$lib/projects/model";
import { normalize, type RawQuest } from "$lib/work/model";
import { arc, km, linksOf, NEAR_KM, spotsOf, thingsOf, type LatLng, type Thing } from "./model";

const SECTORS = [
  { path: "sectors/water.md", slug: "water", title: "Water", number: 5 },
  { path: "sectors/food.md", slug: "food", title: "Food", number: 6 },
];
// Cells stand in as names here; the real ones come from place.js.
const AT: Record<string, LatLng> = { bologna: [44.49, 11.34], sasso: [44.39, 11.26], lamu: [-2.27, 40.9], nowhere: [0, 0] };
const quests = (raw: RawQuest[]) =>
  normalize({ source: "seed", holon: null, fetchedAt: "", statuses: [], quests: raw }, SECTORS, (v) => (typeof v === "string" && v in AT ? v : null)).quests;
const project = (name: string, hex: string | null, effects: Record<number, number>): Project => ({
  id: name, name, description: "", place: null, hex, example: false, draft: false,
  sector: { slug: "food", title: "Food", number: 6 },
  effects: Object.entries(effects).map(([n, value]) => ({ slug: "", title: "", number: Number(n), value, why: null })),
});
const well = (more: RawQuest): RawQuest => ({ id: "well", title: "Well Log", category: "tool", sector: "water.md", ...more });
const place = (things: Thing[]) => spotsOf(things, (hex) => AT[hex]);
const root = (name: string, hex: string, effects: Record<number, number> = {}, draft = true): Draft => ({
  ...project(name, hex, effects), id: name.toLowerCase(), description: "a place", draft,
  origin: "root", holon: `holon-${name}`, url: `https://${hex}.example`, films: [],
});
const told = (things: Thing[]) => linksOf(place(things)).map((l) => `${l.kind} ${l.sector} ${l.from}-${l.to}${l.strain ? " strain" : ""}`).sort();

describe("thingsOf", () => {
  it("takes what has a place, and nothing else", () => {
    const things = thingsOf(
      quests([well({ hex: "sasso", builds: [{ repo: "https://a", place: "Bologna", hex: "bologna" }, { repo: "https://b", place: "Elsewhere" }] }), { id: "essay", title: "Essay" }]),
      [project("Garden", "sasso", { 6: 3, 5: -2 }), project("Nowhere yet", null, { 6: 1 })],
    );
    expect(things.map((t) => `${t.kind} ${t.title} ${t.hex}`)).toEqual(["project Garden sasso", "build Well Log bologna", "need Well Log sasso"]);
    expect(things[1]).toMatchObject({ place: "Bologna", quest: "well", touches: [{ sector: 5, value: 1 }], href: "/work/well/" });
  });

  it("puts the roots first, so a place is named after its root", () => {
    const things = thingsOf([], [project("Garden", "sasso", { 6: 3 })], [root("The Village", "sasso")]);
    expect(things.map((t) => `${t.kind} ${t.title}`)).toEqual(["root The Village", "project Garden"]);
    expect(things[0]).toMatchObject({ href: "https://sasso.example", what: "a place", touches: [], draft: true, profile: "/projects/drafts/#the village" });
    expect(place(things)[0]).toMatchObject({ name: "The Village", sector: 6 });
  });

  it("gives a root its own effects, and shows one the sectors host once, as a root", () => {
    const village = root("Village", "sasso", { 5: 2, 6: -1 });
    expect(thingsOf([], [], [village])[0].touches).toEqual([{ sector: 5, value: 2 }, { sector: 6, value: -1 }]);
    expect(place(thingsOf([], [], [village]))[0].sector).toBe(5);
    // Hosted, it is among the projects under its holon's id, with its own profile.
    const hosted = { ...project("Village", "sasso", { 6: 3 }), id: "holon-Village" };
    const things = thingsOf([], [hosted], [{ ...root("Village", "sasso", { 6: 3 }, false) }]);
    expect(things.map((t) => t.kind)).toEqual(["root"]);
    expect(things[0]).toMatchObject({ draft: false, profile: "/projects/#holon-Village" });
  });

  it("no longer asks for a tool where the quest is finished", () => {
    expect(thingsOf(quests([well({ hex: "sasso", workflowStatus: "done", status: "completed" })]), [])).toEqual([]);
  });
});

describe("spotsOf", () => {
  it("gathers what shares a cell, and colours it by the sector that weighs most", () => {
    const [spot, other] = place(thingsOf(quests([well({ builds: [{ repo: "https://a", place: "Sasso", hex: "sasso" }] })]), [project("Garden", "sasso", { 6: 3, 5: -1 }), project("Mill", "bologna", {})]));
    expect(spot).toMatchObject({ hex: "sasso", at: AT.sasso, name: "Sasso", sector: 6 });
    expect(spot.things).toHaveLength(2);
    expect(other.sector).toBeNull();
  });
});

describe("linksOf", () => {
  it("joins two near places that touch one sector, and says where one takes what the other gives", () => {
    expect(told(thingsOf([], [project("Garden", "sasso", { 6: 3, 5: -2 }), project("Cisterns", "bologna", { 5: 2, 6: 1 })]))).toEqual([
      "sector 5 bologna-sasso strain",
      "sector 6 bologna-sasso",
    ]);
  });

  it("joins each root to the nearest other, as one ground", () => {
    const roots = [root("Village", "bologna"), root("School", "sasso"), root("Far", "lamu")];
    expect(told(thingsOf([], [], roots))).toEqual(["root null bologna-sasso", "root null lamu-sasso"]);
    expect(told(thingsOf([], [], roots.slice(0, 1)))).toEqual([]);
    // A root that touches no sector is tied to a project beside it by nothing; one that does, as any project is.
    expect(told(thingsOf([], [project("Garden", "sasso", { 6: 3 })], roots.slice(0, 1)))).toEqual([]);
    expect(told(thingsOf([], [project("Garden", "sasso", { 6: 3 })], [root("Village", "bologna", { 6: 1 })]))).toEqual(["sector 6 bologna-sasso"]);
  });

  it("leaves far places apart, unless the same tool is in both", () => {
    expect(km(AT.bologna, AT.lamu)).toBeGreaterThan(NEAR_KM);
    expect(told(thingsOf([], [project("Garden", "bologna", { 5: 1 }), project("Nursery", "lamu", { 5: 1 })]))).toEqual([]);
    const builds = [{ repo: "https://a", hex: "bologna" }, { repo: "https://b", hex: "lamu" }];
    expect(told(thingsOf(quests([well({ builds })]), []))).toEqual(["spread 5 bologna-lamu"]);
  });

  it("joins a place that wants a tool to the nearest place that has it", () => {
    const builds = [{ repo: "https://a", hex: "bologna" }, { repo: "https://b", hex: "lamu" }];
    expect(told(thingsOf(quests([well({ hex: "sasso", builds })]), []))).toContain("spread 5 bologna-sasso");
  });

  it("draws each line once, and none within one cell", () => {
    expect(told(thingsOf([], [project("A", "sasso", { 5: 1 }), project("B", "sasso", { 5: -1 }), project("C", "bologna", { 5: 1 })]))).toEqual(["sector 5 bologna-sasso strain"]);
    expect(told(thingsOf([], [project("A", "sasso", { 5: 1 }), project("B", "sasso", { 5: 1 })]))).toEqual([]);
  });
});

describe("arc", () => {
  it("runs from one place to the other along the globe", () => {
    const path = arc(AT.bologna, AT.lamu, 8);
    expect(path).toHaveLength(9);
    expect(path[0][0]).toBeCloseTo(AT.bologna[0]);
    expect(path[8][1]).toBeCloseTo(AT.lamu[1]);
    const length = path.slice(1).reduce((sum, p, i) => sum + km(path[i], p), 0);
    expect(length).toBeCloseTo(km(AT.bologna, AT.lamu), 0);
  });

  it("crosses the date line without going round the world", () => {
    const path = arc([-17.7, 178.0], [-13.8, -171.8]);
    for (let i = 1; i < path.length; i++) expect(Math.abs(path[i][1] - path[i - 1][1])).toBeLessThan(5);
  });

  it("is two points where there is nowhere to go", () => {
    expect(arc(AT.sasso, AT.sasso)).toEqual([AT.sasso, AT.sasso]);
  });
});
