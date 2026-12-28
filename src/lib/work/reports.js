// What people can report, each as an issue in the GitBook's repository: on a
// quest, or to propose a quest or a project that is missing. The words the
// site fills in, and how a program reads them back.
//
// Pure, and plain JavaScript, because the site and the bridge that carries
// issues into the holon (scripts/bridge.mjs) share it.

/** @typedef {{ key: string, label: string }} Field */
/** @typedef {"claim" | "build" | "blocker" | "tried" | "offer" | "propose" | "project"} Report */

const PLACE = "a town or region, never an address";

/** @type {Record<Report, { title: string, fields: Field[] }>} */
export const REPORTS = {
  claim: {
    title: "Claim",
    fields: [
      { key: "place", label: `Where I am (${PLACE})` },
      { key: "first", label: "What I will do first" },
    ],
  },
  build: {
    title: "Build",
    fields: [
      { key: "repo", label: "Repository" },
      { key: "place", label: `Place (${PLACE})` },
      { key: "next", label: "What is still missing, or what should come next" },
    ],
  },
  blocker: { title: "Blocked", fields: [{ key: "need", label: "What I need to go on" }] },
  tried: {
    title: "Tried",
    fields: [
      { key: "where", label: "Where I tried it (a town or region), and with how many people" },
      { key: "stopped", label: "Where they stopped" },
      { key: "worked", label: "What worked" },
    ],
  },
  offer: { title: "Offer", fields: [{ key: "gift", label: "What I can give" }] },
  propose: {
    title: "Proposal",
    fields: [
      { key: "missing", label: "What is missing, and who needs it" },
      { key: "needs", label: "It needs (skills, tools, a place, materials)" },
      { key: "done", label: "It is done when" },
    ],
  },
  // Something that goes on in a place, where a quest is a piece of work with an end.
  project: {
    title: "Project",
    fields: [
      { key: "what", label: "What it is, and who it serves" },
      { key: "place", label: `Place (${PLACE})` },
      { key: "effects", label: "Its effect on each sector it changes (the sector, a number from -3 to 3, and why)" },
      { key: "needs", label: "What it still needs" },
    ],
  },
};

/**
 * What a reader of the issue on GitHub does not see: comments, tags,
 * zero-width and direction marks. A steward accepts what they can see, so
 * nothing else may pass.
 * @param {string} s
 */
export const visible = (s) =>
  s
    .replace(/<!--[\s\S]*?(-->|$)/g, "")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/[\u00AD\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]|[\u{E0000}-\u{E007F}]/gu, "")
    .replace(/\r\n?/g, "\n");

/**
 * Reads a report back from an issue; null when it is some other issue.
 * @param {{ title: string, body: string | null }} issue
 * @returns {{ report: Report, subject: string, quest: string | null, fields: Record<string, string> } | null}
 */
export function readReport({ title, body }) {
  const [, word, subject] = visible(title).match(/^\s*([A-Za-z]+)\s*:\s*(.*?)\s*$/) ?? [];
  const found = Object.entries(REPORTS).find(([, r]) => r.title.toLowerCase() === word?.toLowerCase());
  if (!found) return null;
  const [report, { fields }] = found;

  const text = visible(body ?? "");
  const starts = fields
    .map(({ key, label }) => ({ key, label, at: text.indexOf(`${label}:`) }))
    .filter((f) => f.at >= 0)
    .sort((a, b) => a.at - b.at);
  return {
    report: /** @type {Report} */ (report),
    subject: subject ?? "",
    quest: text.match(/^\s*Quest:\s*`?([a-z0-9][a-z0-9-]*)`?\s*$/im)?.[1].toLowerCase() ?? null,
    fields: Object.fromEntries(
      starts.map((f, i) => [f.key, text.slice(f.at + f.label.length + 1, starts[i + 1]?.at).trim()]),
    ),
  };
}
