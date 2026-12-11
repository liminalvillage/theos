// SPDX-FileCopyrightText: 2026 Rigenerativa SRL
// SPDX-License-Identifier: LicenseRef-Proprietary

import { describe, expect, it } from "vitest";
import {
  FLOWER,
  FRUIT,
  METATRON,
  REST_GLOW,
  SEED,
  SOLIDS,
  parseColor,
  phases,
  solidLight,
  solidOf,
} from "./seed-of-life";

const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

describe("seed-of-life geometry", () => {
  it("the seed is seven unit circles, each outer one through the centre", () => {
    expect(SEED).toHaveLength(7);
    for (const p of SEED.slice(1)) expect(dist(p, [0, 0])).toBeCloseTo(1, 12);
  });

  it("the flower has nineteen distinct centres on the unit hex lattice", () => {
    expect(FLOWER).toHaveLength(19);
    const keys = new Set(FLOWER.map(([x, y]) => `${x.toFixed(6)},${y.toFixed(6)}`));
    expect(keys.size).toBe(19);
    // Every centre has a lattice neighbour at distance exactly 1.
    for (const p of FLOWER)
      expect(FLOWER.some((q) => Math.abs(dist(p, q) - 1) < 1e-9)).toBe(true);
  });

  it("Metatron's cube joins all thirteen Fruit centres pairwise", () => {
    expect(FRUIT).toHaveLength(13);
    expect(METATRON).toHaveLength(78);
    const seen = new Set(METATRON.map(([a, b]) => `${a}-${b}`));
    expect(seen.size).toBe(78);
    for (const [a, b] of METATRON) expect(a).toBeLessThan(b);
  });

  it("unfolds seed → flower → cube as a stage grows, and fades before it leaves", () => {
    const small = phases(0.2);
    const mid = phases(0.9);
    const big = phases(2);
    expect(small.seed).toBeGreaterThan(small.flower);
    expect(small.cube).toBe(0);
    expect(mid.flower).toBeGreaterThan(mid.cube);
    expect(big.cube).toBe(1);
    expect(phases(0).seed).toBe(0);
    expect(phases(8).out).toBe(0);
  });

  const solid = (name: string) => SOLIDS.find((s) => s.name === name)!;

  it("the five Platonic solids: each with its whole frame, near edges and far", () => {
    expect(
      SOLIDS.map((s) => [s.name, s.edges.length, s.hidden.length]),
    ).toEqual([
      ["tetrahedron", 6, 3], // and its twin's base behind it (the star)
      ["cube", 9, 3],
      ["octahedron", 9, 3],
      ["icosahedron", 18, 12],
      ["dodecahedron", 21, 9],
    ]);
    for (const s of SOLIDS) {
      const seen = new Set<string>();
      for (const [a, b] of [...s.edges, ...s.hidden]) {
        expect(a).not.toBe(b);
        expect(s.nodes[a]).toBeDefined();
        expect(s.nodes[b]).toBeDefined();
        const key = `${Math.min(a, b)}-${Math.max(a, b)}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
      }
      // its corners are its edges' ends; its tinted face is among them,
      // each side of it one of the near edges
      expect(new Set(s.corners)).toEqual(
        new Set([...s.edges, ...s.hidden].flat()),
      );
      const near = new Set(
        s.edges.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`),
      );
      s.face.forEach((a, j) => {
        const b = s.face[(j + 1) % s.face.length];
        expect(near.has(`${Math.min(a, b)}-${Math.max(a, b)}`)).toBe(true);
      });
    }
    expect(SOLIDS.map((s) => s.face.length)).toEqual([3, 4, 3, 3, 5]);
  });

  it("the first four stand on the Fruit's centres, every edge one of the 78 lines", () => {
    const lines = new Set(METATRON.map(([a, b]) => `${a}-${b}`));
    for (const s of SOLIDS.slice(0, 4)) {
      expect(s.nodes).toBe(FRUIT);
      for (const [a, b] of [...s.edges, ...s.hidden])
        expect(lines.has(`${Math.min(a, b)}-${Math.max(a, b)}`)).toBe(true);
      // on the outer ring: as wide as the cube's own hexagon
      expect(s.corners.some((n) => n >= 7)).toBe(true);
    }
    // each corner of the icosahedron meets five edges
    const ico = solid("icosahedron");
    for (const k of ico.corners)
      expect(
        [...ico.edges, ...ico.hidden].filter((e) => e.includes(k)),
      ).toHaveLength(5);
  });

  it("the dodecahedron's rim lies on the outer ring, through its six centres", () => {
    const d = solid("dodecahedron");
    expect(d.nodes).toHaveLength(20);
    const radii = d.nodes.map(([x, y]) => Math.hypot(x, y));
    expect(Math.max(...radii)).toBeCloseTo(4, 9);
    expect(radii.filter((r) => Math.abs(r - 4) < 1e-9)).toHaveLength(12);
    expect(radii.filter((r) => r < 1e-9)).toHaveLength(2);
    for (const p of FRUIT.slice(7))
      expect(
        d.nodes.some((q) => dist(p as number[], q as number[]) < 1e-9),
      ).toBe(true);
    // three edges at every corner
    for (let k = 0; k < 20; k++)
      expect(
        [...d.edges, ...d.hidden].filter((e) => e.includes(k)),
      ).toHaveLength(3);
    // the tinted face is a pentagon round the near corner (at the centre)
    expect(Math.hypot(...(d.nodes[d.face[0]] as number[]))).toBeLessThan(1e-9);
  });

  it("each solid has its own colour, by day and by night", () => {
    for (const tone of ["day", "night"] as const)
      expect(new Set(SOLIDS.map((s) => s[tone].join())).size).toBe(5);
  });

  it("zooming out, each cube met brings the next solid, one at a time", () => {
    // cubes further out have lower indices
    expect([0, -1, -2, -3, -4, -5].map((i) => SOLIDS[solidOf(i)].name)).toEqual([
      "tetrahedron",
      "cube",
      "octahedron",
      "icosahedron",
      "dodecahedron",
      "tetrahedron",
    ]);
    expect(solidOf(1)).toBe(4);
    // lit while it stands about the dial, out before and after
    expect(solidLight(0.5)).toBe(0);
    expect(solidLight(1)).toBe(1);
    expect(solidLight(1.6)).toBe(1);
    expect(solidLight(2.2)).toBe(0);
    // one at a time: as one cube's goes out the next cube's (3× larger)
    // comes on, and never two at full
    for (let u = 0.5; u < 1.7; u += 0.01) {
      const a = solidLight(u);
      const b = solidLight(3 * u);
      expect(a + b).toBeGreaterThan(0.45);
      expect(a + b).toBeLessThan(1.3);
      // (the cube three sizes off is never lit with it)
      expect(solidLight(u / 9) * a).toBe(0);
      expect(solidLight(9 * u) * a).toBe(0);
    }
    expect(REST_GLOW).toBeGreaterThan(0.5);
    expect(REST_GLOW).toBeLessThan(1);
  });

  it("parses palette colours", () => {
    expect(parseColor("#120e22", [0, 0, 0])).toEqual([18, 14, 34]);
    expect(parseColor("bad", [1, 1, 1])).toEqual([1, 1, 1]);
  });
});
