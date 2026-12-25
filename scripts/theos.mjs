// Founds THΞOS as a master holon with its twelve sectors, each a holon too.
//
//   pnpm theos:found                          prints what it would do
//   HOLOSPHERE_NSEC=… pnpm theos:found --write            founds everything
//   HOLOSPHERE_NSEC=… pnpm theos:found --master <id> --write
//                                             adds the sectors to a holon
//                                             you founded, or finishes a run
//
// The key in HOLOSPHERE_NSEC becomes the anchor of all thirteen: whoever
// holds it speaks for them and can seat other members. Keep it in a password
// manager or the system keychain, never in this repository.
//
// The master's settings hold the framework: the sectors in order, each with
// its holon's id. It is written before the sectors are founded, so a run that
// stops halfway is finished by running it again with --master.

import { FRAMEWORK_ID } from "../src/lib/projects/profile.js";
import { connect, finish, flag, frameworkOf, option, sleep, speaksFor } from "./holons.mjs";
import { sectorsFromBook } from "./sectors.mjs";

const name = option("name") ?? "THΞOS";
const given = option("master");
const sectors = sectorsFromBook();
if (sectors.length !== 12) throw new Error(`Expected twelve sectors in the GitBook, found ${sectors.length}.`);

if (!flag("write")) {
  console.log(`${given ?? `${name} (new)`}`);
  for (const s of sectors) console.log(`  ${s.key.padEnd(28)} ${s.title}`);
  console.log("\nNothing was written. Pass --write to found these holons on the relays; this cannot be undone.");
  process.exit(0);
}

const { foundHolon, foundNewHolon, newHolonIdFor } = await import("@holons/core/protocol");
const { patchSettings, readHolonSettings } = await import("@holons/core/settings");
const { setFederationPartner } = await import("@holons/core/federation");
const { putGene, readGenes } = await import("@holons/core/dna");

const hs = await connect();
const master = given ?? (await foundNewHolon(hs, { name })).holon;
console.log(`master: ${master}`);
if (given && !(await speaksFor(hs, master))) {
  throw new Error(`This key does not speak for ${master}.`);
}

const settings = await readHolonSettings(hs, master);
if (given && !settings) throw new Error(`Could not read the settings of ${master}.`);
const masterName = settings?.name ?? name;
const known = new Map((frameworkOf(settings)?.sectors ?? []).map((s) => [s.key, s.holon]));
const placed = sectors.map((s) => ({ ...s, holon: known.get(s.key) ?? newHolonIdFor(hs) }));
await patchSettings(hs, master, {
  framework: { id: FRAMEWORK_ID, sectors: placed.map(({ key, title, holon }) => ({ key, title, holon })) },
});
await sleep(250);

for (const s of placed) {
  const { founded } = await foundHolon(hs, s.holon, { name: s.title });
  if (s.purpose && !(await readGenes(hs, s.holon)).some((g) => g.kind === "purpose")) {
    await putGene(hs, s.holon, { kind: "purpose", title: s.title, blurb: s.purpose, lang: "en" });
  }
  const link = await setFederationPartner(hs, master, s.holon, {
    inbound: ["projects"],
    outbound: [],
    partnerName: s.title,
    holonName: masterName,
  });
  if (link.self !== "linked" || !["linked", "unchanged"].includes(link.partner)) {
    throw new Error(`Could not link ${s.title}: ${JSON.stringify(link)}. Run again with --master ${master}.`);
  }
  console.log(`  ${founded ? "founded" : "kept   "} ${s.title.padEnd(30)} ${s.holon}`);
  await sleep(250);
}
await finish(hs);
console.log(`\nBuild the site from it with THEOS_HOLON=${master}`);
process.exit(0);
