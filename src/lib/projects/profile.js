// A project's profile: its effect on each of the twelve sectors.
//
// Pure, and plain JavaScript, because the scripts that write to the holons
// (scripts/theos.mjs, scripts/project.mjs) and the site share these rules.
//
// Effects run from -3 (drains it badly) to 3 (feeds it strongly). A sector
// that is not named is not affected. The label is worked out from the effects
// and never stored, so the two cannot disagree.

export const MAX_EFFECT = 3;

/** The framework of the master holon. "Slicing the Pie" allows for others, so a profile names the one it uses. */
export const FRAMEWORK_ID = "theos-12";

/**
 * A sector's key: its file's name in the GitBook, which outlives a change of title.
 * @param {string} path
 */
export const sectorKey = (path) => path.replace(/^sectors\/|\.md$/g, "");

/** @typedef {{ value: number, why?: string }} Effect */
/** @typedef {Record<string, Effect>} Effects */

/**
 * The effects of a record, by sector key: `3` and `{ value: 3, why: "…" }`
 * are both accepted. Throws on an unknown sector or a value off the scale.
 * @param {unknown} raw
 * @param {readonly string[]} keys the framework's sector keys
 * @returns {Effects}
 */
export function parseEffects(raw, keys) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Effects should map sectors to numbers.");
  /** @type {Effects} */
  const effects = {};
  for (const [key, given] of Object.entries(raw)) {
    if (!keys.includes(key)) throw new Error(`"${key}" is not a sector. The sectors are: ${keys.join(", ")}.`);
    const { value, why } = given && typeof given === "object" ? given : { value: given, why: undefined };
    if (!Number.isInteger(value) || Math.abs(value) > MAX_EFFECT) {
      throw new Error(`The effect on "${key}" should be a whole number from -${MAX_EFFECT} to ${MAX_EFFECT}.`);
    }
    if (value !== 0) effects[key] = { value, ...(typeof why === "string" && why ? { why } : {}) };
  }
  return effects;
}

/**
 * The sector a project is labelled with, which hosts it: the one it helps
 * most. A tie goes to the first in the framework's order. `chosen` overrides
 * this, as long as the project helps that sector. Null when it helps none.
 * @param {Effects} effects
 * @param {readonly string[]} keys
 * @param {string | null} [chosen]
 * @returns {string | null}
 */
export function labelOf(effects, keys, chosen) {
  if (chosen && keys.includes(chosen) && (effects[chosen]?.value ?? 0) > 0) return chosen;
  let label = null;
  let best = 0;
  for (const key of keys) {
    const value = effects[key]?.value ?? 0;
    if (value > best) {
      best = value;
      label = key;
    }
  }
  return label;
}

/**
 * Reads a project's record: its effects, and its label. Throws when it cannot
 * be placed among the sectors.
 * @param {Record<string, unknown> | null | undefined} raw
 * @param {readonly string[]} keys
 * @returns {{ effects: Effects, label: string }}
 */
export function readProfile(raw, keys) {
  if (typeof raw?.name !== "string" || !raw.name) throw new Error("It has no name.");
  if (raw.framework && raw.framework !== FRAMEWORK_ID) throw new Error(`It uses another framework, ${raw.framework}.`);
  const effects = parseEffects(raw.effects, keys);
  const label = labelOf(effects, keys, typeof raw.sector === "string" ? raw.sector : null);
  if (!label) throw new Error("It helps no sector, so none can host it.");
  return { effects, label };
}
