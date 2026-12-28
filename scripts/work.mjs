// Reads the THΞOS holon: its quests into generated/work.json, and the projects
// its twelve sectors hold into generated/projects.json. Also writes
// generated/drafts.json: the projects that are known but not hosted, each with
// a drafted effect on the sectors. They are the ground THΞOS is rooted in
// (scripts/roots.yaml), each root at the home cell its own holon has set, and
// the works elsewhere (scripts/elsewhere.yaml).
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
import { cellOf } from "../src/lib/place.js";
import { frameworkOf, readProjects } from "./holons.mjs";
import { seedQuests } from "./seed-work.mjs";

const OUT = fileURLToPath(new URL("../generated/work.json", import.meta.url));
const PROJECTS_OUT = fileURLToPath(new URL("../generated/projects.json", import.meta.url));
const PROJECTS_SEED = fileURLToPath(new URL("./projects-seed.yaml", import.meta.url));
const DRAFTS_OUT = fileURLToPath(new URL("../generated/drafts.json", import.meta.url));
const ground = parse(readFileSync(fileURLToPath(new URL("./roots.yaml", import.meta.url)), "utf8"));
const elsewhere = parse(readFileSync(fileURLToPath(new URL("./elsewhere.yaml", import.meta.url)), "utf8"));
const TIMEOUT_MS = 45_000;

async function fromHolon(holon) {
  const { createHoloSphere, resolveRelays } = await import("@holons/core/holosphere");
  const { loadSettings } = await import("@holons/core/settings");
  const { resolveTaskStatuses } = await import("@holons/core/tasks");
  const relays = resolveRelays(process.env.HOLOSPHERE_RELAYS);
  // Reading needs no key: a throwaway one is made, and nothing is written.
  const hs = await createHoloSphere({ appName: process.env.HOLONS_APP ?? "Holons", relays, awaitReady: true });
  const { readSettingsHex } = await import("@holons/core/federation");
  const [{ settings, framework, projects }, quests, homes] = await Promise.all([
    loadSettings(hs, holon).then(async (settings) => {
      // A holon founded before the sectors has no framework, and so no projects.
      const framework = frameworkOf(settings);
      return { settings, framework, projects: framework ? await readProjects(hs, framework) : [] };
    }),
    hs.getAll(holon, "quests"),
    // Where each root says it is. One that cannot be read keeps the cell in roots.yaml.
    Promise.all(ground.roots.map((r) => readSettingsHex(hs, r.holon).catch(() => null))),
  ]);
  return {
    source: "holon",
    holon,
    relays,
    statuses: resolveTaskStatuses(settings),
    quests: (quests ?? []).filter((q) => q && !q._deleted),
    projects,
    sectorHolons: Object.fromEntries((framework?.sectors ?? []).map((s) => [s.key, s.holon])),
    homes,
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
  work = { source: "seed", holon: null, relays: [], statuses, quests, projects, sectorHolons: {}, homes: [] };
}

mkdirSync(fileURLToPath(new URL("../generated/", import.meta.url)), { recursive: true });
const { projects, sectorHolons, homes, ...plan } = work;
const fetchedAt = new Date().toISOString();
// A home cell is coarsened to a town before it is written anywhere.
const roots = ground.roots.map((r, i) => ({ ...r, hex: cellOf(homes[i]) ?? cellOf(r.hex), read: Boolean(cellOf(homes[i])) }));
// Each draft gets an address of its own on the site, from its name.
const taken = new Set();
const idOf = (...parts) => {
  const slug = parts.filter(Boolean).join(" ").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  let id = slug || "work";
  for (let n = 2; taken.has(id); n++) id = `${slug}-${n}`;
  taken.add(id);
  return id;
};
writeFileSync(
  DRAFTS_OUT,
  JSON.stringify(
    {
      fetchedAt,
      ground: { where: ground.where, host: ground.host },
      elsewhere: { source: elsewhere.source, by: elsewhere.by },
      drafts: [
        ...roots.map(({ read: _, what, url, ...r }) => ({ ...r, id: idOf(r.name), origin: "root", description: what, place: ground.where.replace(/^./, (c) => c.toUpperCase()), url })),
        ...elsewhere.works.map(({ site, ...w }) => ({ ...w, id: idOf(w.land, w.name), origin: "elsewhere", place: w.land, url: site ?? null })),
      ],
    },
    null,
    1,
  ),
);
writeFileSync(OUT, JSON.stringify({ ...plan, fetchedAt }, null, 2));
writeFileSync(
  PROJECTS_OUT,
  JSON.stringify({ source: work.source, holon: work.holon, fetchedAt, sectorHolons, projects }, null, 2),
);
console.log(`generated/projects.json: ${projects.length} ${work.source === "seed" ? "example " : ""}projects.`);
console.log(
  `generated/drafts.json: ${roots.length} roots, ${roots.filter((r) => r.read).length} at the cell their holon gives and the rest at the one in scripts/roots.yaml; ${elsewhere.works.length} works elsewhere.`,
);
console.log(
  work.source === "holon"
    ? `generated/work.json: ${work.quests.length} quests read from the holon ${holon}.`
    : `generated/work.json: a preview of ${work.quests.length} quests from scripts/work-seed.yaml (set THEOS_HOLON to read the holon).`,
);
// Relay sockets would keep the process alive.
process.exit(0);
