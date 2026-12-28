import { cellToParent, getResolution, latLngToCell } from "h3-js";
import { describe, expect, it } from "vitest";
import { PLACE_RES } from "$lib/place.js";
import { boxOf, edge, everywhere, gridFor, litAt, resFor, ring, within } from "./grid";

const town = (lat: number, lng: number) => latLngToCell(lat, lng, PLACE_RES);
const ASCOLI = town(42.85, 13.57);
const ROME = town(41.9, 12.5);
const LAMU = town(-2.27, 40.9);

describe("resFor", () => {
  it("draws wider cells the further out, as the Holons kiosk does", () => {
    expect([0, 3, 3.1, 4.4, 5, 6, 8, 9.8].map(resFor)).toEqual([0, 0, 1, 1, 2, 3, 4, 5]);
  });
  it("never goes finer than a town", () => {
    expect([9.9, 14, 22].map(resFor)).toEqual([PLACE_RES, PLACE_RES, PLACE_RES]);
  });
});

describe("edge", () => {
  it("ends where it began", () => {
    const line = edge(ASCOLI);
    expect(line[line.length - 1]).toEqual(line[0]);
    // A town's cell keeps its six corners.
    expect(line).toHaveLength(7);
  });
  it("walks the edges of a wide cell in short pieces", () => {
    expect(edge(cellToParent(ASCOLI, 0)).length).toBeGreaterThan(60);
  });
  it("keeps a cell on the date line in one piece", () => {
    const line = edge(latLngToCell(0, 180, 1));
    const lngs = line.map((p) => p[0]);
    expect(Math.max(...lngs) - Math.min(...lngs)).toBeLessThan(20);
    expect(ring(latLngToCell(0, 180, 1))).not.toBeNull();
  });
  it("goes once round a pole, and is then no ring to fill", () => {
    const pole = latLngToCell(90, 0, 0);
    const line = edge(pole);
    expect(Math.abs(line[line.length - 1][0] - line[0][0])).toBeCloseTo(360, 5);
    expect(line[line.length - 1][1]).toBeCloseTo(line[0][1], 9);
    expect(ring(pole)).toBeNull();
  });
});

describe("the cells in view", () => {
  it("counts every cell of the Earth at the widest three sizes only", () => {
    expect([0, 1, 2, 3].map((r) => everywhere(r).length)).toEqual([122, 842, 5882, 0]);
  });
  it("answers a view of half the globe with all of them", () => {
    expect(within({ west: -180, east: 180, south: -85, north: 85 }, 1)).toHaveLength(842);
  });
  it("finds the cells of a small view, whichever turn of the world it is told on", () => {
    const view = { west: 12, east: 15, south: 42, north: 44 };
    const cells = within(view, 4);
    expect(cells).toContain(cellToParent(ASCOLI, 4));
    expect(within({ ...view, west: 372, east: 375 }, 4).sort()).toEqual([...cells].sort());
    expect(within({ ...view, west: -348, east: -345 }, 4).sort()).toEqual([...cells].sort());
  });
  it("draws the grid of the zoom, with the cells that only reach into the view", () => {
    const grid = gridFor({ west: 13, east: 14, south: 42.5, north: 43 }, 8);
    expect(grid.res).toBe(4);
    expect(grid.whole).toBe(false);
    expect(grid.cells).toContain(cellToParent(ASCOLI, 4));
    expect(grid.cells.length).toBeGreaterThan(1);
  });
  it("steps out to wider cells rather than draw too many, or none", () => {
    const world = { west: -180, east: 180, south: -85, north: 85 };
    // Seen whole at a zoom for regions: every cell of the second size is too many, so the first is drawn.
    expect(gridFor(world, 5)).toMatchObject({ res: 1, whole: true });
    expect(gridFor(world, 8).cells).toHaveLength(842);
    expect(gridFor({ west: 0, east: 60, south: 0, north: 50 }, 9.5, 50).res).toBeLessThan(5);
  });
});

describe("litAt", () => {
  const placed = [
    { hex: ASCOLI, sector: 6, weight: 2 },
    { hex: ROME, sector: 5, weight: 1 },
    { hex: LAMU, sector: 5, weight: 1 },
  ];
  it("lights each town that holds something", () => {
    expect(litAt(placed, PLACE_RES)).toEqual([
      { hex: ASCOLI, sector: 6, count: 2 },
      { hex: ROME, sector: 5, count: 1 },
      { hex: LAMU, sector: 5, count: 1 },
    ]);
  });
  it("gathers them in the wider cell they share, in the colour of what weighs most", () => {
    const lit = litAt(placed, 0);
    expect(cellToParent(ASCOLI, 0)).toBe(cellToParent(ROME, 0));
    expect(lit).toHaveLength(2);
    expect(lit[0]).toEqual({ hex: cellToParent(ASCOLI, 0), sector: 6, count: 3 });
    expect(lit.every((l) => getResolution(l.hex) === 0)).toBe(true);
  });
  it("takes the lower sector where two weigh the same, and a place with no sector last", () => {
    const even = [
      { hex: ASCOLI, sector: null, weight: 1 },
      { hex: ASCOLI, sector: 9, weight: 1 },
      { hex: ROME, sector: 3, weight: 1 },
    ];
    expect(litAt(even, 0)[0].sector).toBe(3);
    expect(litAt([{ hex: ASCOLI, sector: null, weight: 1 }], 2)[0].sector).toBeNull();
  });
});

describe("boxOf", () => {
  it("is the box round a cell", () => {
    const [[west, south], [east, north]] = boxOf(edge(ASCOLI));
    expect(west).toBeLessThan(13.57);
    expect(east).toBeGreaterThan(13.57);
    expect(south).toBeLessThan(42.85);
    expect(north).toBeGreaterThan(42.85);
  });
});
