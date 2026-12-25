import { describe, expect, it } from "vitest";
import type { Project } from "./model";
import { CUBE, focusOf, outwardOf, projectCircle, seatOf, sectorCircle, WHOLE, type Circle } from "./nest";

const gap = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
const inside = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.y - b.y) + a.r <= b.r;

describe("nest", () => {
  it("keeps the sectors apart and inside the whole", () => {
    const all = Array.from({ length: 12 }, (_, i) => sectorCircle(i + 1));
    all.forEach((c, i) => {
      expect(inside(c, WHOLE)).toBe(true);
      for (const other of [...all.slice(i + 1), { ...WHOLE, r: c.r }]) expect(gap(c, other)).toBeGreaterThan(0);
    });
  });
  it("sets them on Metatron's cube: six spokes of two, every centre joined", () => {
    const all = Array.from({ length: 12 }, (_, i) => sectorCircle(i + 1));
    for (let i = 0; i < 12; i += 2) {
      expect(all[i].x).toBeCloseTo(2 * all[i + 1].x);
      expect(all[i].y).toBeCloseTo(2 * all[i + 1].y);
    }
    expect(CUBE.match(/M/g)).toHaveLength(78);
  });
  it("repeats the cube inside a part", () => {
    const c = { x: 10, y: 5, r: 8 };
    for (let n = 1; n <= 12; n++) expect(inside(seatOf(n, c), c)).toBe(true);
  });
  it("keeps any number of projects apart and inside their sector", () => {
    const sector = sectorCircle(4);
    for (const n of [1, 2, 3, 5, 12, 40]) {
      const all = Array.from({ length: n }, (_, i) => projectCircle(i, n, sector));
      all.forEach((c, i) => {
        expect(inside(c, sector)).toBe(true);
        if (n > 1) expect(gap(c, all[(i + 1) % n])).toBeGreaterThan(0);
      });
    }
  });
  it("reads the focus from the address", () => {
    const food = { slug: "food" };
    const project = { id: "farm", sector: food } as Project;
    expect(focusOf("#food", [food], [project])).toEqual({ kind: "sector", sector: food });
    expect(focusOf("#farm", [food], [project])).toEqual({ kind: "project", sector: food, project });
    expect(focusOf("#gone", [food], [project])).toEqual({ kind: "whole" });
    expect(focusOf("", [], [])).toEqual({ kind: "whole" });
  });
  it("leads out one step at a time", () => {
    const food = { slug: "food" };
    expect(outwardOf({ kind: "project", sector: food, project: {} as Project })).toBe("#food");
    expect(outwardOf({ kind: "sector", sector: food })).toBe("#whole");
  });
});
