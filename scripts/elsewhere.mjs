// Brings the regen.earth map into scripts/elsewhere.yaml: works of
// regeneration around the world, each with a film about it, gathered by
// Spherical (https://regen.earth). Each is a project like any other, with its
// own effect on the twelve sectors, but it has not joined: its effects are a
// draft read from outside until its own people confirm or correct them.
//
//   pnpm theos:elsewhere <the map exported as KML> [drafts.json]
//
// Kept of each: its land and name as the map gives them, the town-sized cell
// it lies in (as for every place on the site, see src/lib/place.js), its films
// by their YouTube ids, and the last link its text gives, which is most often
// the work's own site. The texts themselves are not copied.
//
// Effects already in scripts/elsewhere.yaml are kept, so corrections made
// there survive a new export. `drafts.json` maps "Land: Name" to
// `{ effects }` and fills in the works that have none yet.

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { cellOf } from "../src/lib/place.js";
import { parseEffects } from "../src/lib/projects/profile.js";
import { sectorsFromBook } from "./sectors.mjs";

const OUT = fileURLToPath(new URL("./elsewhere.yaml", import.meta.url));
const [file, draftsFile] = process.argv.slice(2);
if (!file) {
  console.error("Give the KML file: pnpm theos:elsewhere <file.kml> [drafts.json]");
  process.exit(1);
}

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
/** The text of an XML element, with CDATA unwrapped and entities read. */
const text = (xml) =>
  xml
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, (_, inner) => inner.replace(/&/g, "&amp;").replace(/</g, "&lt;"))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => ENTITIES[name])
    .trim();
const first = (xml, tag) => xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`))?.[1] ?? "";

const FILM = /youtu(?:be\.com\/(?:embed\/|watch\?v=)|\.be\/)([\w-]{11})/g;
const LINK = /https?:\/\/[^\s<>"')]+/g;
const NOT_A_SITE = /youtube\.com|youtu\.be|ytimg\.com|googleusercontent\.com/;
/** The name a work goes by across exports and in a file of drafts. */
const keyOf = (w) => `${w.land ? `${w.land}: ` : ""}${w.name}`;

const keys = sectorsFromBook().map((s) => s.key);
const kept = new Map((existsSync(OUT) ? (parse(readFileSync(OUT, "utf8"))?.works ?? []) : []).map((w) => [keyOf(w), w.effects]));
const drafted = draftsFile ? JSON.parse(readFileSync(draftsFile, "utf8")) : {};

const xml = readFileSync(file, "utf8");
const skipped = [];
const works = [];
for (const [, mark] of xml.matchAll(/<Placemark>([\s\S]*?)<\/Placemark>/g)) {
  const full = text(first(mark, "name")).replace(/\s+/g, " ");
  const [lng, lat] = text(first(mark, "coordinates")).split(",").map(Number);
  const hex = cellOf([lat, lng]);
  if (!full || !hex) {
    skipped.push(full || "(no name)");
    continue;
  }
  const colon = full.indexOf(":");
  const told = text(first(mark, "description"));
  const work = {
    land: colon > 0 ? full.slice(0, colon).trim() : null,
    name: colon > 0 ? full.slice(colon + 1).trim() : full,
    hex,
    films: [...new Set([...mark.matchAll(FILM)].map((m) => m[1]))],
    site: [...told.matchAll(LINK)].map((m) => m[0].replace(/[.,;]+$/, "")).filter((u) => !NOT_A_SITE.test(u)).at(-1) ?? null,
  };
  const effects = kept.get(keyOf(work)) ?? drafted[full]?.effects ?? drafted[keyOf(work)]?.effects ?? null;
  // A draft that names no sector, or one off the scale, stops here, where it can be corrected.
  works.push({ ...work, effects: effects && parseEffects(effects, keys) });
}
works.sort((a, b) => (a.land ?? "").localeCompare(b.land ?? "") || a.name.localeCompare(b.name));

/** A value as YAML: bare where that is safe, quoted otherwise. */
const y = (v) => (/^[A-Za-z][\w ,.'()/+-]*$/.test(v) && !/\s$/.test(v) && !/^(true|false|null|yes|no|on|off)$/i.test(v) ? v : JSON.stringify(v));
const lines = [
  "# Works of regeneration around the world, from the map Spherical keeps at",
  "# https://regen.earth. Written by scripts/elsewhere.mjs: see there.",
  "#",
  "# Each is a project like any other, in the shape `pnpm theos:project --file`",
  "# takes, so one whose people confirm it can be hosted from its entry here.",
  "# Until then its `effects` are a draft: read from outside, from what the work",
  "# says of itself in public, and shown as such. Correct one here and the",
  "# correction is kept when the map is brought in again.",
  "",
  "source: https://regen.earth",
  "by: Spherical",
  "",
  "works:",
];
for (const w of works) {
  lines.push(`  - name: ${y(w.name)}`);
  if (w.land) lines.push(`    land: ${y(w.land)}`);
  lines.push(`    hex: ${w.hex}`);
  if (w.films.length) lines.push(`    films: [${w.films.map((f) => JSON.stringify(f)).join(", ")}]`);
  if (w.site) lines.push(`    site: ${JSON.stringify(w.site)}`);
  if (w.effects && Object.keys(w.effects).length) {
    lines.push("    effects:");
    for (const [key, e] of Object.entries(w.effects)) lines.push(`      ${key}: { value: ${e.value}${e.why ? `, why: ${JSON.stringify(e.why)}` : ""} }`);
  }
  lines.push("");
}
writeFileSync(OUT, lines.join("\n"));
// What was written reads back as it was meant.
const back = parse(readFileSync(OUT, "utf8")).works;
if (back.length !== works.length || back.some((w, i) => w.name !== works[i].name || w.hex !== works[i].hex)) throw new Error("scripts/elsewhere.yaml did not read back as written.");

console.log(
  `scripts/elsewhere.yaml: ${works.length} works in ${new Set(works.map((w) => w.land)).size} lands, ${works.filter((w) => w.films.length).length} with a film, ${works.filter((w) => w.effects).length} with their effects drafted.`,
);
if (skipped.length) console.log(`Left out, with no name or no place: ${skipped.join("; ")}`);
