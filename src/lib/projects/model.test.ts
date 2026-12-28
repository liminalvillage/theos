import { describe, expect, it } from "vitest";
import { affecting, normalizeDrafts, normalizeProjects, type RawProjects } from "./model";
import { labelOf, parseEffects } from "./profile.js";

const SECTORS = [
  { path: "sectors/water.md", slug: "water-availability", title: "Water", number: 1 },
  { path: "sectors/food.md", slug: "food", title: "Food", number: 2 },
  { path: "sectors/energy.md", slug: "energy", title: "Energy", number: 3 },
];
const KEYS = ["water", "food", "energy"];
const raw = (projects: RawProjects["projects"]): RawProjects => ({
  source: "holon",
  holon: "holon_x",
  fetchedAt: "",
  sectorHolons: {},
  projects,
});
const farm = { id: "farm", name: "Farm", effects: { food: 3, water: { value: -2, why: "irrigation" } } };

describe("parseEffects", () => {
  it("accepts numbers and explained values, and drops zeros", () => {
    expect(parseEffects({ food: 3, water: { value: -2, why: "wells" }, energy: 0 }, KEYS)).toEqual({
      food: { value: 3 },
      water: { value: -2, why: "wells" },
    });
  });
  it("refuses unknown sectors and values off the scale", () => {
    expect(() => parseEffects({ fod: 1 }, KEYS)).toThrow(/not a sector/);
    for (const v of [4, -4, 1.5, "2", null]) expect(() => parseEffects({ food: v }, KEYS)).toThrow(/whole number/);
  });
});

describe("labelOf", () => {
  const label = (e: Record<string, number>, chosen?: string) => labelOf(parseEffects(e, KEYS), KEYS, chosen);
  it("is the highest positive effect, however large a negative one is", () => {
    expect(label({ water: -3, food: 1 })).toBe("food");
  });
  it("breaks a tie by the sectors' order", () => {
    expect(label({ energy: 2, food: 2 })).toBe("food");
  });
  it("can be chosen, but only among sectors the project helps", () => {
    expect(label({ food: 3, energy: 1 }, "energy")).toBe("energy");
    expect(label({ food: 3, water: -1 }, "water")).toBe("food");
  });
  it("is null when nothing is helped", () => {
    expect(label({ water: -1 })).toBeNull();
  });
});

describe("projects", () => {
  it("hosts a farm under food and shows it to water as well", () => {
    const projects = normalizeProjects(raw([farm]), SECTORS);
    expect(projects[0].sector.slug).toBe("food");
    expect(projects[0].effects.map((e) => [e.slug, e.value])).toEqual([["water-availability", -2], ["food", 3]]);
    expect(affecting(projects, "water-availability")).toHaveLength(1);
    expect(affecting(projects, "energy")).toHaveLength(0);
  });
  it("keeps a project's home cell, from its holon's settings or from the coordinates in its file", () => {
    const toCell = (given: unknown) => (typeof given === "string" ? `cell:${given}` : Array.isArray(given) ? "cell:at" : null);
    const found = normalizeProjects(raw([{ ...farm, hex: "x" }, { ...farm, id: "b", at: [1, 2] }, { ...farm, id: "c" }]), SECTORS, undefined, toCell);
    expect(found.map((p) => p.hex)).toEqual(["cell:x", "cell:at", null]);
    expect(normalizeProjects(raw([{ ...farm, hex: "x" }]), SECTORS)[0].hex).toBeNull();
  });

  it("leaves out a record it cannot read, and says why", () => {
    const skipped: string[] = [];
    const bad = [{ id: "a", name: "A", effects: { moon: 1 } }, { id: "b", name: "B", effects: { food: 1 }, framework: "other" }];
    expect(normalizeProjects(raw([...bad, farm]), SECTORS, (id) => skipped.push(id))).toHaveLength(1);
    expect(skipped).toEqual(["a", "b"]);
  });
  it("lists the projects a sector hosts before those that only affect it", () => {
    const dam = { id: "dam", name: "Dam", effects: { water: 1 } };
    expect(affecting(normalizeProjects(raw([farm, dam]), SECTORS), "water-availability").map((p) => p.id)).toEqual([
      "dam",
      "farm",
    ]);
  });
});

describe("drafts", () => {
  const village = { id: "village", origin: "root", holon: "holon_v", name: "Village", description: "a village", url: "https://v.example", hex: "cell", effects: { food: 2 } };
  const forest = { id: "land-forest", origin: "elsewhere", name: "Forest", place: "Land", films: ["abc", 3], url: null, effects: { water: { value: 3, why: "springs" }, energy: -1 } };
  const cell = (v: unknown) => (v === "cell" ? "CELL" : null);

  it("reads each as a project whose effects are a draft", () => {
    const [f, v] = normalizeDrafts([village, forest], SECTORS, [], undefined, cell);
    expect(f).toMatchObject({ id: "land-forest", name: "Forest", place: "Land", draft: true, origin: "elsewhere", holon: null, url: null, films: ["abc"], hex: null });
    expect(f.sector.slug).toBe("water-availability");
    expect(f.effects.map((e) => [e.slug, e.value, e.why])).toEqual([["water-availability", 3, "springs"], ["energy", -1, null]]);
    expect(v).toMatchObject({ id: "village", draft: true, origin: "root", holon: "holon_v", url: "https://v.example", hex: "CELL", example: false });
  });

  it("lets a hosted root speak for itself, and leaves out a work that has joined", () => {
    const hosted = normalizeProjects(raw([{ id: "holon_v", name: "The Village", description: "ours", effects: { energy: 3 } }, { id: "h2", name: "forest", effects: { food: 1 } }]), SECTORS);
    const drafts = normalizeDrafts([village, forest], SECTORS, hosted);
    expect(drafts).toHaveLength(1);
    expect(drafts[0]).toMatchObject({ id: "village", name: "Village", draft: false, description: "ours", sector: { slug: "energy" } });
    expect(drafts[0].effects.map((e) => [e.slug, e.value])).toEqual([["energy", 3]]);
  });

  it("leaves out a draft that helps no sector, and says why", () => {
    const skipped: string[] = [];
    expect(normalizeDrafts([{ ...forest, effects: { energy: -1 } }, { ...village, effects: { fod: 1 } }], SECTORS, [], (id, why) => skipped.push(`${id}: ${why}`))).toEqual([]);
    expect(skipped).toHaveLength(2);
    expect(skipped[1]).toMatch(/village: .*not a sector/);
  });
});
