// Gives a project its holon and profile, and has the sectors host it.
//
//   pnpm theos:project --file farm.yaml           prints its label and effects
//   HOLOSPHERE_NSEC=… THEOS_HOLON=<master> pnpm theos:project --file farm.yaml --write
//        founds the project's holon, or updates the project of that name
//   … --file farm.yaml --holon <id> --write       uses a holon you already have
//   … --admit <id> --write                        a steward hosts a project
//                                                 that someone else founded
//
// Two halves, each by the key that may do it. The profile is written in the
// project's own holon, by its people. Hosting is written in the sectors, by
// their steward: every sector the project affects gets a pointer to the
// profile, so Water sees what drains it, and the sector it helps most is
// linked to it as its host. The pointers stay live when the profile changes;
// run this again when a change adds or drops a sector.
//
// The file is one entry like those in scripts/projects-seed.yaml. Its `hex`
// (an H3 cell) or `at` (the town's latitude and longitude) becomes the home
// cell in the project's own settings, no finer than a town.

import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { acrossKm, cellOf, PLACE_RES, whereOf } from "../src/lib/place.js";
import { FRAMEWORK_ID, readProfile } from "../src/lib/projects/profile.js";
import { connect, finish, flag, frameworkOf, option, readProjects, sleep, speaksFor } from "./holons.mjs";
import { sectorsFromBook } from "./sectors.mjs";

const file = option("file");
const admit = option("admit");
if (!file === !admit) throw new Error("Pass either --file <project.yaml> or --admit <holon id>.");

/** Reads a project's profile. A chosen sector it does not help is refused here, where it can still be corrected. */
function check(raw, keys) {
  const profile = readProfile(raw, keys);
  if (raw.sector && raw.sector !== profile.label) throw new Error(`It is labelled "${raw.sector}", a sector it does not help.`);
  return profile;
}

const given = file ? parse(readFileSync(file, "utf8")) : null;
const cell = given ? (cellOf(given.hex) ?? cellOf(given.at)) : null;
if (given && (given.hex ?? given.at) != null && !cell) {
  throw new Error("Its place could not be read. Give `hex` as an H3 cell, or `at` as [latitude, longitude].");
}
if (given) {
  const { effects, label } = check(given, sectorsFromBook().map((s) => s.key));
  console.log(`${given.name}: ${label}`);
  if (cell) console.log(`  at ${cell}, about ${acrossKm(PLACE_RES)} km across, centred on ${whereOf(cell).at.join(", ")}`);
  for (const [key, e] of Object.entries(effects)) console.log(`  ${e.value > 0 ? "+" : ""}${e.value} ${key}${e.why ? `: ${e.why}` : ""}`);
}
if (!flag("write")) {
  console.log("\nNothing was written. Pass --write to write it to the holons.");
  process.exit(0);
}

const master = process.env.THEOS_HOLON?.trim();
if (!master) throw new Error("Set THEOS_HOLON to the master holon's id.");
const { foundNewHolon } = await import("@holons/core/protocol");
const { patchSettings, readHolonSettings } = await import("@holons/core/settings");
const { publishToFederation, removeFederationPartner, setFederationPartner, getFederationSnapshot } = await import(
  "@holons/core/federation"
);

const hs = await connect();
const framework = frameworkOf(await readHolonSettings(hs, master));
if (!framework) throw new Error(`${master} has no sectors yet. Run pnpm theos:found --master ${master} --write.`);
const keys = framework.sectors.map((s) => s.key);

let holon = admit ?? option("holon");
if (given) {
  if (!holon) {
    const same = (await readProjects(hs, framework)).filter((p) => p.name === given.name);
    if (same.length > 1) throw new Error(`Several projects are called "${given.name}": pass --holon.`);
    holon = same[0]?.id ?? (await foundNewHolon(hs, { name: given.name })).holon;
  }
  if (!(await speaksFor(hs, holon))) throw new Error(`This key does not speak for the project ${holon}.`);
  const { effects } = check(given, keys);
  const { name, description, place, sector } = given;
  const record = { id: holon, name, description, place, sector, framework: FRAMEWORK_ID, effects };
  await hs.put(holon, "projects", Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined)));
  await sleep(250);
  if (cell) {
    // Taking "could not read" for "empty" would write over the project's other settings.
    const settings = await readHolonSettings(hs, holon);
    if (!settings) console.log("Its settings could not be read, so its place was not written. Run this again.");
    else if (settings.hex !== cell) {
      await patchSettings(hs, holon, { hex: cell });
      await sleep(250);
      console.log(`home cell: ${cell}`);
    }
  }
}

const project = await hs.get(holon, "projects", holon);
if (!project) throw new Error(`${holon} has no profile in its projects.`);
const { effects, label } = check(project, keys);
console.log(`project: ${holon}`);

const steward = await Promise.all(framework.sectors.map((s) => speaksFor(hs, s.holon)));
if (steward.includes(false)) {
  await finish(hs);
  if (admit) throw new Error("This key does not speak for the sectors.");
  console.log(`The profile is written. Ask a steward of THΞOS to host it: pnpm theos:project --admit ${holon} --write`);
  process.exit(0);
}

const holds = await Promise.all(
  framework.sectors.map(async (s) => (await hs.getAll(s.holon, "projects")).some((p) => p?.id === holon)),
);
for (const [i, s] of framework.sectors.entries()) {
  const held = holds[i];
  if (effects[s.key] && !held) {
    const out = await publishToFederation(
      { holosphere: hs, holonId: holon, lens: "projects", item: project },
      { kind: "partner", holonId: s.holon },
      { useHolograms: true },
    );
    if (out.errors.length) throw new Error(`${s.title}: ${out.errors.join("; ")}`);
  } else if (!effects[s.key] && held) {
    await hs.delete(s.holon, "projects", holon);
  }
  if (s.key === label) {
    const link = await setFederationPartner(hs, s.holon, holon, {
      inbound: ["projects"],
      outbound: [],
      partnerName: project.name,
      holonName: s.title,
    });
    console.log(`hosted by ${s.title} (${s.holon})${link.partner === "requested" ? "; the project was asked to confirm the link" : ""}`);
  } else if ((await getFederationSnapshot(hs, s.holon)).federated.includes(holon)) {
    await removeFederationPartner(hs, s.holon, holon, { holonName: s.title });
  }
  await sleep(250);
}
await finish(hs);
process.exit(0);
