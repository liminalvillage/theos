// What the scripts that read and write THΞOS's holons share.

import { FRAMEWORK_ID } from "../src/lib/projects/profile.js";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The value after `--name` on the command line, or null. */
export const option = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  const value = i < 0 ? undefined : process.argv[i + 1];
  if (i >= 0 && (!value || value.startsWith("--"))) throw new Error(`--${name} needs a value.`);
  return value ?? null;
};
export const flag = (name) => process.argv.includes(`--${name}`);

/** Connects with the key in HOLOSPHERE_NSEC, which signs everything written. */
export async function connect() {
  const privateKey = process.env.HOLOSPHERE_NSEC;
  if (!privateKey) throw new Error("Set HOLOSPHERE_NSEC to the key that signs what is written.");
  const { createHoloSphere, resolveRelays } = await import("@holons/core/holosphere");
  return createHoloSphere({
    appName: process.env.HOLONS_APP ?? "Holons",
    privateKey,
    relays: resolveRelays(process.env.HOLOSPHERE_RELAYS),
    awaitReady: true,
  });
}

/** Whether this key is an ambassador of the holon, a role its log stores as "admin". */
export async function speaksFor(hs, holon) {
  const { myHolonRole } = await import("@holons/core/protocol");
  return (await myHolonRole(hs, holon)) === "admin";
}

/** Stopgap for @holons/core 3.0.0-alpha.1, whose close() drops writes in flight. Fixed upstream in holons dev (bc7fe34d1). */
export async function finish(hs) {
  await hs.flushOutbox();
  await sleep(4000);
  await hs.close();
}

/** The framework in a master holon's settings, or null when it has none. */
export function frameworkOf(settings) {
  const f = settings?.framework;
  return f?.id === FRAMEWORK_ID && Array.isArray(f.sectors) ? f : null;
}

/**
 * Every project the sectors hold, once each. A project's record lives in its
 * own holon; the sectors point to it. Its place is its holon's home cell
 * (`settings.hex`), as for any holon, so a Holons app and this site agree.
 */
export async function readProjects(hs, framework) {
  const { readSettingsHex } = await import("@holons/core/federation");
  const lists = await Promise.all(framework.sectors.map((s) => hs.getAll(s.holon, "projects")));
  const projects = [...new Map(lists.flat().filter((p) => p?.id && !p._deleted).map((p) => [p.id, p])).values()];
  return Promise.all(projects.map(async ({ hex: _, ...p }) => ({ ...p, hex: (await readSettingsHex(hs, p.id)) ?? undefined })));
}
