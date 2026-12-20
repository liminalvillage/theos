// Founds a new holon for THΞOS Work with @holons/core, and prints its id.
//
//   HOLOSPHERE_NSEC=<hex or nsec> pnpm work:found --name "THΞOS Work"
//
// The key in HOLOSPHERE_NSEC becomes the holon's anchor: whoever holds it
// speaks for the holon and can seat other members. Keep it in a password
// manager or the system keychain, never in this repository.
//
// Then write the first quests with `pnpm work:seed --holon <id> --write`,
// and build the site from it with THEOS_HOLON=<id>.

import { createHoloSphere, resolveRelays } from "@holons/core/holosphere";
import { foundNewHolon } from "@holons/core/protocol";

const args = process.argv.slice(2);
const name = args.includes("--name") ? args[args.indexOf("--name") + 1] : "THΞOS Work";
const key = process.env.HOLOSPHERE_NSEC;
if (!key) {
  console.error("Set HOLOSPHERE_NSEC to the key that will found and speak for the holon.");
  process.exit(1);
}

const hs = await createHoloSphere({
  appName: process.env.HOLONS_APP ?? "Holons",
  privateKey: key,
  relays: resolveRelays(process.env.HOLOSPHERE_RELAYS),
  awaitReady: true,
});

const { holon, anchor } = await foundNewHolon(hs, { name });
await hs.flushOutbox();
console.log(`Founded "${name}".`);
console.log(`holon:  ${holon}`);
console.log(`anchor: ${anchor}`);
await hs.close();
process.exit(0);
