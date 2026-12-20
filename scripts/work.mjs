// Reads THΞOS Work, the quests of the THΞOS holon, into generated/work.json.
//
// Every `pnpm dev` and `pnpm build` runs this after scripts/content.mjs.
//
// - With THEOS_HOLON set, it reads the holon's quests and task statuses from
//   the Nostr relays. If they cannot be reached the build stops, so the site
//   never presents an old plan as the current one (Netlify keeps serving the
//   last deploy).
// - Without it, it writes a preview made from scripts/work-seed.yaml, marked
//   as such, so the site can be worked on before the holon exists.

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { seedQuests } from "./seed-work.mjs";

const OUT = fileURLToPath(new URL("../generated/work.json", import.meta.url));
const TIMEOUT_MS = 45_000;

async function fromHolon(holon) {
  const { createHoloSphere, resolveRelays } = await import("@holons/core/holosphere");
  const { loadSettings } = await import("@holons/core/settings");
  const { resolveTaskStatuses } = await import("@holons/core/tasks");
  const relays = resolveRelays(process.env.HOLOSPHERE_RELAYS);
  // Reading needs no key: a throwaway one is made, and nothing is written.
  const hs = await createHoloSphere({ appName: process.env.HOLONS_APP ?? "Holons", relays, awaitReady: true });
  const [settings, quests] = await Promise.all([loadSettings(hs, holon), hs.getAll(holon, "quests")]);
  return {
    source: "holon",
    holon,
    relays,
    statuses: resolveTaskStatuses(settings),
    quests: (quests ?? []).filter((q) => q && !q._deleted),
  };
}

function withTimeout(promise, ms, what) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} took longer than ${ms / 1000} s.`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

const holon = process.env.THEOS_HOLON?.trim();
let work;
if (holon) {
  try {
    work = await withTimeout(fromHolon(holon), TIMEOUT_MS, `Reading the holon ${holon}`);
  } catch (err) {
    console.error(`Could not read THΞOS Work from the holon ${holon}: ${err.message}`);
    process.exit(1);
  }
  if (work.quests.length === 0) {
    console.error(`The holon ${holon} has no quests. Is THEOS_HOLON right, and are the relays reachable?`);
    process.exit(1);
  }
} else {
  const { statuses, quests } = seedQuests();
  work = { source: "seed", holon: null, relays: [], statuses, quests };
}

mkdirSync(fileURLToPath(new URL("../generated/", import.meta.url)), { recursive: true });
writeFileSync(OUT, JSON.stringify({ ...work, fetchedAt: new Date().toISOString() }, null, 2));
console.log(
  work.source === "holon"
    ? `generated/work.json: ${work.quests.length} quests read from the holon ${holon}.`
    : `generated/work.json: a preview of ${work.quests.length} quests from scripts/work-seed.yaml (set THEOS_HOLON to read the holon).`,
);
// Relay sockets would keep the process alive.
process.exit(0);
