// Where a quest, a build or a project is: an H3 cell, the hexagons Holons
// places holons on (a holon's home is the cell in its `settings.hex`).
//
// The site never publishes a cell finer than a town. A finer one is replaced
// by the town-sized cell around it, so a place can be told without pointing at
// a household. The rungs are those of Holons' scale ladder (SCALE_LADDER in
// @holons/core/offers), so a cell here means the same ground as there.
//
// Pure, and plain JavaScript, because the site, the bridge and the scripts
// that write to the holons share it. It loads h3-js, which is large: import it
// on the server and in scripts only. In the browser only the map's grid uses
// it (map/grid.ts), loaded once the map is drawn and not before.

import { cellToBoundary, cellToLatLng, cellToParent, getHexagonEdgeLengthAvg, getResolution, isValidCell, latLngToCell } from "h3-js";

/** The finest cell that is published: a town. */
export const PLACE_RES = 6;
/** The coarser rungs a place is also told at: a region, and a wide land. */
export const WIDER = [4, 2];

/** How far a cell of a resolution reaches from corner to corner, in whole km. @param {number} res */
export const acrossKm = (res) => Math.round(2 * getHexagonEdgeLengthAvg(res, "km"));

const CELL = /\b8[0-9a-f]{14}\b/i;
// Both numbers carry a decimal point, so "3, 12" in a sentence is not read as a place.
const PAIR = /(-?\d{1,2}\.\d+)\s*[,;]\s*(-?\d{1,3}\.\d+)/;

/** A number given as such, or as text that is nothing but one. @param {unknown} v */
const number = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN);

/** @param {unknown} lat @param {unknown} lng @returns {string | null} */
function fromLatLng(lat, lng) {
  const [a, b] = [number(lat), number(lng)];
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? latLngToCell(a, b, PLACE_RES) : null;
}

/**
 * The cell of a place, no finer than a town. Takes an H3 cell, a pair
 * `[lat, lng]`, or Holons' `{ latitude, longitude }`; null for anything else,
 * and for the empty `where` every Holons quest starts with.
 * @param {unknown} given
 * @returns {string | null}
 */
export function cellOf(given) {
  if (typeof given === "string") {
    const cell = given.trim().toLowerCase();
    if (!CELL.test(cell) || cell.length !== 15 || !isValidCell(cell)) return null;
    return getResolution(cell) > PLACE_RES ? cellToParent(cell, PLACE_RES) : cell;
  }
  if (Array.isArray(given)) return given.length === 2 ? fromLatLng(given[0], given[1]) : null;
  if (given && typeof given === "object") {
    const o = /** @type {Record<string, unknown>} */ (given);
    return fromLatLng(o.latitude ?? o.lat, o.longitude ?? o.lng);
  }
  return null;
}

/**
 * The cell named in what someone wrote: an H3 cell, or the first `lat, lng`.
 * @param {string | undefined} text
 * @returns {string | null}
 */
export function cellIn(text) {
  if (!text) return null;
  const pair = text.match(PAIR);
  return cellOf(text.match(CELL)?.[0]) ?? (pair ? fromLatLng(pair[1], pair[2]) : null);
}

/** What someone wrote, without the cell or the coordinates in it. @param {string} text */
export const withoutCell = (text) =>
  text
    .replace(CELL, "")
    .replace(PAIR, "")
    .replace(/\(\s*\)/g, "")
    .replace(/[\s,;:(-]+$/, "")
    .trim();

/**
 * A place as the site's files tell it: the cell, the wider cells it lies in
 * (so two places in one region share a value, with no library needed to see
 * it), and the cell's centre, for telling near from far.
 * @param {string} hex a cell from `cellOf`
 * @param {string | null} [name]
 * @returns {{ name: string | null, hex: string, within: string[], at: [number, number] }}
 */
export function whereOf(hex, name) {
  const [lat, lng] = cellToLatLng(hex);
  const res = getResolution(hex);
  return {
    name: name || null,
    hex,
    within: WIDER.filter((r) => r < res).map((r) => cellToParent(hex, r)),
    at: [Math.round(lat * 100) / 100, Math.round(lng * 100) / 100],
  };
}

/**
 * A cell's outline for a map: a closed ring of [longitude, latitude], as GeoJSON has it.
 * @param {string} hex
 * @returns {[number, number][]}
 */
export const ringOf = (hex) => /** @type {[number, number][]} */ (cellToBoundary(hex, true));

/** Where a cell is on a map people can read. @param {string} hex */
export function mapUrl(hex) {
  const [lat, lng] = whereOf(hex).at;
  return `https://www.openstreetmap.org/#map=${getResolution(hex) >= PLACE_RES ? 11 : 8}/${lat}/${lng}`;
}

/** The rule above, as it is told to assistants. */
export const PLACES =
  `Each \`where\` is a cell of the H3 grid (h3geo.org), the hexagons Holons places holons on. ` +
  `\`hex\` is never finer than a town, about ${acrossKm(PLACE_RES)} km across. ` +
  `\`within\` gives the cells it lies in, about ${WIDER.map(acrossKm).join(" and ")} km across: two places that share one are in the same region. ` +
  `\`at\` is the cell's centre as [latitude, longitude], for telling near from far. A \`where\` of null means anywhere.`;
