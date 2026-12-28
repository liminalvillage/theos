import { cellToParent, getResolution, latLngToCell } from "h3-js";
import { describe, expect, it } from "vitest";
import { cellIn, cellOf, mapUrl, PLACE_RES, whereOf, withoutCell } from "./place.js";

const LISBON = [38.7223, -9.1393] as const;
const town = latLngToCell(...LISBON, PLACE_RES);

describe("cellOf", () => {
  it("reads a place from coordinates, in either of the shapes it comes in", () => {
    expect(cellOf([...LISBON])).toBe(town);
    expect(cellOf({ latitude: "38.7223", longitude: "-9.1393" })).toBe(town);
    expect(cellOf({ lat: LISBON[0], lng: LISBON[1] })).toBe(town);
  });

  // The town around a finer cell is its ancestor, as in Holons' scalespace. Hexagons
  // do not nest exactly, so near an edge this is the neighbour of the town a point falls in.
  it("never keeps a cell finer than a town", () => {
    const house = latLngToCell(...LISBON, 12);
    expect(cellOf(house)).toBe(cellToParent(house, PLACE_RES));
    expect(cellOf(house.toUpperCase())).toBe(cellToParent(house, PLACE_RES));
    expect(getResolution(cellOf(house)!)).toBe(PLACE_RES);
  });

  it("keeps a wider cell as it is, for a project that spans a region", () => {
    const region = latLngToCell(...LISBON, 4);
    expect(cellOf(region)).toBe(region);
  });

  it("takes the empty place every Holons quest starts with for no place, not for 0, 0", () => {
    expect(cellOf({ latitude: "", longitude: "" })).toBeNull();
    for (const nothing of [null, undefined, "", "Lisbon", "8f", [91, 0], [1], {}, 7]) expect(cellOf(nothing)).toBeNull();
  });
});

describe("cellIn", () => {
  it("finds the cell or the coordinates in what someone wrote", () => {
    expect(cellIn("Lisbon (38.7223, -9.1393)")).toBe(town);
    expect(cellIn(`Lisbon\n${latLngToCell(...LISBON, 10)}`)).toBe(cellToParent(latLngToCell(...LISBON, 10), PLACE_RES));
  });

  it("does not take counts in a sentence for a place", () => {
    for (const text of ["Lamu, 3 wells, 12 households", "about 2,5 km from the tank", "", undefined]) expect(cellIn(text)).toBeNull();
  });

  it("leaves the name once the coordinates are taken out", () => {
    expect(withoutCell("Lisbon (38.7223, -9.1393)")).toBe("Lisbon");
    expect(withoutCell(`Lamu, ${town}`)).toBe("Lamu");
    expect(withoutCell("Alto Minho")).toBe("Alto Minho");
  });
});

describe("whereOf", () => {
  it("tells a place with the wider cells it lies in and its centre", () => {
    const where = whereOf(town, "Lisbon");
    expect(where).toMatchObject({ name: "Lisbon", hex: town });
    expect(where.within.map(getResolution)).toEqual([4, 2]);
    expect(Math.abs(where.at[0] - LISBON[0])).toBeLessThan(0.1);
    expect(Math.abs(where.at[1] - LISBON[1])).toBeLessThan(0.1);
  });

  it("puts two towns of one region in one wider cell", () => {
    const next = whereOf(latLngToCell(38.7, -9.2, PLACE_RES));
    expect(next.hex).not.toBe(town);
    expect(next.within[0]).toBe(whereOf(town).within[0]);
  });

  it("gives a wide cell only the cells wider than itself", () => {
    expect(whereOf(latLngToCell(...LISBON, 4)).within.map(getResolution)).toEqual([2]);
  });

  it("links to a map at the centre", () => {
    expect(mapUrl(town)).toMatch(/^https:\/\/www\.openstreetmap\.org\/#map=11\/38\.\d+\/-9\.\d+$/);
  });
});
