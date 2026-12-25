// Reads the THΞOS holon: its quests into generated/work.json, and the projects
// its twelve sectors hold into generated/projects.json.
//
// Every `pnpm dev` and `pnpm build` runs this after scripts/content.mjs.
//
// - With THEOS_HOLON set, it reads the holon's quests and task statuses from
//   the Nostr relays. If they cannot be reached the build stops, so the site
//   never presents an old plan as the current one (Netlify keeps serving the
//   last deploy).
// - Without it, it writes a preview made from scripts/work-seed.yaml, marked
//   as such, so the site can be worked on before the holon exists.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { frameworkOf, readProjects } from "./holons.mjs";
import { seedQuests } from "./seed-work.mjs";

const OUT = fileURLToPath(new URL("../generated/work.json", import.meta.url));
const PROJECTS_OUT = fileURLToPath(new URL("../generated/projects.json", import.meta.url));
const PROJECTS_SEED = fileURLToPath(new URL("./projects-seed.yaml", import.meta.url));
const TIMEOUT_MS = 45_000;

async function fromHolon(holon) {
  const { createHoloSphere, resolveRelays } = await import("@holons/core/holosphere");
  const { loadSettings } = await import("@holons/core/settings");
  const { resolveTaskStatuses } = await import("@holons/core/tasks");
  const relays = resolveRelays(process.env.HOLOSPHERE_RELAYS);
  // Reading needs no key: a throwaway one is made, and nothing is written.
  const hs = await createHoloSphere({ appName: process.env.HOLONS_APP ?? "Holons", relays, awaitReady: true });
  const [{ settings, framework, projects }, quests] = await Promise.all([
    loadSettings(hs, holon).then(async (settings) => {
      // A holon founded before the sectors has no framework, and so no projects.
      const framework = frameworkOf(settings);
      return { settings, framework, projects: framework ? await readProjects(hs, framework) : [] };
    }),
    hs.getAll(holon, "quests"),
  ]);
  return {
    source: "holon",
    holon,
    relays,
    statuses: resolveTaskStatuses(settings),
    quests: (quests ?? []).filter((q) => q && !q._deleted),
    projects,
    sectorHolons: Object.fromEntries((framework?.sectors ?? []).map((s) => [s.key, s.holon])),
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
  const projects = parse(readFileSync(PROJECTS_SEED, "utf8")).map((p, i) => ({ id: `example-${i + 1}`, ...p }));
  work = { source: "seed", holon: null, relays: [], statuses, quests, projects, sectorHolons: {} };
}

mkdirSync(fileURLToPath(new URL("../generated/", import.meta.url)), { recursive: true });
const { projects, sectorHolons, ...plan } = work;
const fetchedAt = new Date().toISOString();
writeFileSync(OUT, JSON.stringify({ ...plan, fetchedAt }, null, 2));
writeFileSync(
  PROJECTS_OUT,
  JSON.stringify({ source: work.source, holon: work.holon, fetchedAt, sectorHolons, projects }, null, 2),
);
console.log(`generated/projects.json: ${projects.length} ${work.source === "seed" ? "example " : ""}projects.`);
console.log(
  work.source === "holon"
    ? `generated/work.json: ${work.quests.length} quests read from the holon ${holon}.`
    : `generated/work.json: a preview of ${work.quests.length} quests from scripts/work-seed.yaml (set THEOS_HOLON to read the holon).`,
);
// Relay sockets would keep the process alive.
process.exit(0);
