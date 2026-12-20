// Turns scripts/work-seed.yaml into Holons quests, and writes them to the
// THΞOS holon.
//
//   pnpm work:seed                       prints the quests, writes nothing
//   pnpm work:seed --holon <id> --write  writes the missing ones to the holon
//
// Writing needs HOLOSPHERE_NSEC, the secret key of a member of the holon, in
// the environment (never in a file in this repository). It is idempotent:
// a quest whose id is already in the holon is left as it is, because once
// written the holon, not this file, is the source of truth.
//
// The spec of each tool is read from its sector's "Build this first" section
// in content/ (run `pnpm content` first), so the text keeps one home.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { createTask } from "@holons/core/tasks";

const PROTOCOL = fileURLToPath(new URL("../content/protocol/", import.meta.url));
const SEED = fileURLToPath(new URL("./work-seed.yaml", import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const INITIATOR = { id: "theos-seed", username: "theos" };

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** GitBook links between pages mean nothing outside it: keep their text. */
const unlink = (md) => md.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");

/** The "Build this first" section of a sector, without its "Not built yet" line. */
export function buildThisFirst(markdown) {
  const section = markdown.split(/^## Build this first\s*$/m)[1];
  if (!section) return null;
  return unlink(
    section
      .split(/^## /m)[0]
      .split("\n")
      .filter((line) => !/^Not built yet/.test(line))
      .join("\n")
      .trim(),
  );
}

/** The chapters of the proposal, the first group of SUMMARY.md. */
export function chaptersOf(summary) {
  const first = summary.split(/^## /m)[1] ?? "";
  return [...first.matchAll(/^\* \[([^\]]+)\]\(([^)]+)\)/gm)].map((m) => ({ title: m[1], path: m[2] }));
}

const doneList = (items) => (items?.length ? `\n\n**Done when**\n\n${items.map((d) => `- ${d}`).join("\n")}` : "");

function quest(fields, { now, holon }) {
  const { id, title, category, dependencies = [], description, done, ...extra } = fields;
  return {
    ...createTask({ holonId: holon, initiator: INITIATOR, title, type: "quest", category, dependencies, now }),
    ...extra,
    id,
    description: `${description}${doneList(done)}`,
    workflowStatus: "open",
    builds: [],
  };
}

/** Every quest of the seed, with the statuses the holon should use. */
export function seedQuests({ protocolDir = PROTOCOL, seedFile = SEED, now = Date.now(), holon = "theos" } = {}) {
  const seed = parse(readFileSync(seedFile, "utf8"));
  const read = (path) => readFileSync(`${protocolDir}${path}`, "utf8");

  const tools = seed.tools.map((t) => {
    const spec = buildThisFirst(read(`sectors/${t.sector}`));
    if (!spec) throw new Error(`sectors/${t.sector} has no "Build this first" section.`);
    // The spec opens with "**Tool Name.** For whom…": the title is already the heading.
    const description = spec.replace(/^\*\*[^*]+\*\*\s*/, "");
    return quest({ ...t, category: "tool", description, done: seed.toolDone }, { now, holon });
  });

  const checks = chaptersOf(read("SUMMARY.md")).map((c) =>
    quest(
      {
        id: `writing-check-${slugify(c.title)}`,
        category: "writing",
        title: `Check the facts in “${c.title}”`,
        chapter: c.path,
        priority: "low",
        difficulty: "first",
        skills: ["research", "careful reading"],
        description: `Read the chapter “${c.title}” and check every fact, figure and quotation against a source. Where a claim has none, find one or propose a plainer wording.`,
        done: [
          "Every claim has a source, or a proposed change, listed in the issue thread.",
          "Corrections are suggested as a pull request to the GitBook's repository.",
        ],
      },
      { now, holon },
    ),
  );

  const others = seed.others.map((o) => quest(o, { now, holon }));
  const quests = [...tools, ...others, ...checks];

  const ids = new Set(quests.map((q) => q.id));
  for (const q of quests) {
    for (const ref of [...(q.dependencies ?? []), ...(q.feeds ?? [])]) {
      if (!ids.has(ref)) throw new Error(`Quest ${q.id} names ${ref}, which is not in the seed.`);
    }
  }
  return { statuses: seed.statuses, quests };
}

async function write(holon, { statuses, quests }) {
  const { createHoloSphere, resolveRelays } = await import("@holons/core/holosphere");
  const { loadSettings, saveSettings } = await import("@holons/core/settings");
  const nsec = process.env.HOLOSPHERE_NSEC;
  if (!nsec) throw new Error("Set HOLOSPHERE_NSEC to the key of a member of the holon.");
  const hs = await createHoloSphere({
    appName: process.env.HOLONS_APP ?? "Holons",
    privateKey: nsec,
    relays: resolveRelays(process.env.HOLOSPHERE_RELAYS),
    awaitReady: true,
  });

  const settings = (await loadSettings(hs, holon)) ?? {};
  if (!Array.isArray(settings.taskStatuses)) {
    await saveSettings(hs, holon, { ...settings, taskStatuses: statuses });
    console.log(`Set the holon's task statuses: ${statuses.map((s) => s.key).join(", ")}.`);
  }

  const existing = new Set(((await hs.getAll(holon, "quests")) ?? []).map((q) => String(q.id)));
  let added = 0;
  for (const q of quests) {
    if (existing.has(q.id)) continue;
    await hs.put(holon, "quests", q);
    added++;
    // Stopgap for @holons/core 3.0.0-alpha.1, whose close() drops writes still
    // in flight. Fixed upstream in holons dev (bc7fe34d1: close() drains the
    // outbox); remove this pause and the wait below once a release has it.
    await sleep(250);
  }
  await hs.flushOutbox();
  // put() returns once the record is stored locally; give the last events time to reach the relays.
  await sleep(4000);
  console.log(`${added} quests written to ${holon}; ${quests.length - added} were already there.`);
  await hs.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const holon = args.includes("--holon") ? args[args.indexOf("--holon") + 1] : null;
  const seed = seedQuests(holon ? { holon } : {});
  if (holon && args.includes("--write")) {
    await write(holon, seed);
    process.exit(0);
  }
  for (const q of seed.quests) console.log(`${q.category.padEnd(9)} ${q.id.padEnd(40)} ${q.title}`);
  console.log(`\n${seed.quests.length} quests. Nothing was written: pass --holon <id> --write to write them.`);
}
