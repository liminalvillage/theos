// From issues to quests: what the holon should say, given the issues that are
// open in the GitBook's repository.
//
// The issues are the state, not a stream of events. An open claim holds a
// quest, and closing it lets go. Every run works the whole answer out again,
// so a run that was missed or failed is made good by the next one.
//
// Anyone can open an issue, and the holon's history is public and kept. So
// the only things that pass by themselves are a person's GitHub name and a
// status, and both go when the issue is closed. What people write (a
// repository, a place, a proposal) passes only once a steward has added the
// label "accepted", and only as it stood when they did. A proposed project is
// never written from here: a holon is founded with a key, so a steward does it.
//
// Pure: scripts/bridge.mjs does the reading and writing.

import { cellIn, withoutCell } from "../place.js";
import { readReport } from "./reports.js";

export const ACCEPTED = "accepted";
/** The labels that say what kind of work an accepted proposal is. */
export const TRACK_LABELS = ["tool", "protocol", "writing", "site"];

/**
 * @typedef {{
 *   number: number, title: string, body: string | null, url: string, open: boolean, createdAt: string,
 *   author: { id: number, login: string } | null,
 *   labels: string[],
 *   editedAt: string | null,
 *   accepted: { at: string, by: string } | null,
 * }} Issue `editedAt` is the last change to the title or the text; `accepted` the last time that label was added.
 * @typedef {{ repo: string, place?: string, hex?: string, by?: string, reportedAt?: string, issue?: string }} Build `hex` is the place's H3 cell, no finer than a town.
 * @typedef {{
 *   id: string, title: string, workflowStatus?: string, dependencies?: string[],
 *   participants?: { id?: string, username?: string }[], builds?: Build[], issue?: string | null,
 *   bridge?: { from: string, to: string } | null, [key: string]: unknown,
 * }} RawQuest `bridge` keeps the status a quest had before the bridge changed it.
 * @typedef {{ id: string, title: string, category: string, description: string, issue: string }} Proposed
 * @typedef {{ repo: string, stewards: string[], site: string, repoProblems?: Record<number, string | null> }} Options
 */

const FROM_GITHUB = "github:";

/** @param {string | undefined} text the first https address in it, or null */
export function addressIn(text) {
  const found = text?.match(/https:\/\/[^\s<>()[\]"'`]+/)?.[0].replace(/[.,;:!?]+$/, "");
  if (!found || found.length > 200) return null;
  try {
    const url = new URL(found);
    return url.username || url.password || !url.hostname.includes(".") ? null : url.href.replace(/\/$/, "");
  } catch {
    return null;
  }
}

/** @param {string | undefined} text a place name on one short line, without any coordinates given after it, or null */
export function placeIn(text) {
  const line = withoutCell(text?.split("\n")[0] ?? "");
  return line && line.length <= 60 && /^[\p{L}\p{M}\p{N} ,.'’()/-]+$/u.test(line) ? line : null;
}

/** Whether two plain values say the same, whatever order their keys are in. @param {unknown} a @param {unknown} b @returns {boolean} */
export function same(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const [x, y] = [/** @type {Record<string, unknown>} */ (a), /** @type {Record<string, unknown>} */ (b)];
  const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
  return [...keys].every((k) => same(x[k], y[k]));
}

/** @param {string[]} names */
const listed = (names) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

/**
 * @param {Issue[]} issues
 * @param {RawQuest[]} quests
 * @param {Options} options
 * @returns {{ changed: RawQuest[], proposed: Proposed[], replies: { number: number, text: string }[] }}
 */
export function plan(issues, quests, { repo: repository, stewards, site, repoProblems = {} }) {
  const byId = new Map(quests.map((q) => [String(q.id), q]));
  const steward = (/** @type {string | undefined} */ login) =>
    !!login && stewards.some((s) => s.toLowerCase() === login.toLowerCase());
  const link = (/** @type {{ id: string, title: string }} */ q) => `[${q.title}](${site}/work/${q.id}/)`;

  /** @type {Map<number, string>} */
  const replies = new Map();
  const reports = issues
    .flatMap((issue) => {
      const read = issue.author && readReport(issue);
      return read ? [{ ...read, issue, author: /** @type {NonNullable<Issue["author"]>} */ (issue.author) }] : [];
    })
    .sort((a, b) => a.issue.number - b.issue.number);

  /** "yes", "no", or "changed" when the issue was edited after a steward accepted it. */
  const verdict = (/** @type {Issue} */ issue) => {
    if (!issue.labels.includes(ACCEPTED) || !steward(issue.accepted?.by)) return "no";
    return issue.editedAt && issue.accepted && issue.editedAt >= issue.accepted.at ? "changed" : "yes";
  };
  const CHANGED = `This was edited after a steward accepted it. A steward needs to read it again, then remove the label \`${ACCEPTED}\` and add it back.`;

  /** @type {Map<string, { people: typeof reports, blocked: typeof reports, review: typeof reports, builds: Build[] }>} */
  const on = new Map(quests.map((q) => [String(q.id), { people: [], blocked: [], review: [], builds: [] }]));
  const at = (/** @type {string} */ id) => /** @type {NonNullable<ReturnType<typeof on.get>>} */ (on.get(id));

  // ── Claims: one at a time for each person, the oldest first ──
  /** @type {Map<number, (typeof reports)[number]>} */
  const holding = new Map();
  for (const r of reports.filter((r) => r.report === "claim")) {
    const quest = r.quest ? byId.get(r.quest) : undefined;
    if (!r.issue.open) {
      replies.set(r.issue.number, "This claim is closed, so it no longer holds the quest. To take it up again, reopen the issue.");
    } else if (quest) {
      const held = holding.get(r.author.id);
      if (held) {
        replies.set(
          r.issue.number,
          held.quest === r.quest
            ? `You are already on this quest, in #${held.issue.number}, so this second claim can be closed.`
            : `You are on another quest, in #${held.issue.number}. One at a time: close that issue and this claim takes its place.`,
        );
      } else {
        holding.set(r.author.id, r);
        at(quest.id).people.push(r);
      }
    }
  }
  const isOn = (/** @type {string} */ id, /** @type {number} */ person) => at(id).people.some((p) => p.author.id === person);

  // ── Blockers and builds ──
  for (const r of reports) {
    const quest = r.quest ? byId.get(r.quest) : undefined;
    const { number, open, url, createdAt } = r.issue;
    if (r.report === "project") {
      const said = verdict(r.issue);
      if (!open) continue;
      if (!r.subject || !r.fields.what) replies.set(number, "Please give it a name after “Project:” in the title, and say what it is and who it serves.");
      else if (said === "changed") replies.set(number, CHANGED);
      else if (said === "yes") replies.set(number, `Accepted. A steward will give the project a holon of its own, and the sector it helps most will host it. It then shows at ${site}/projects/.`);
      else replies.set(number, `Thank you. A steward will read this. If it fits, the project gets a holon of its own and shows at ${site}/projects/ with its effect on each sector. Nothing is copied from here before that.`);
      continue;
    }
    if (r.report !== "propose" && !quest) {
      if (open) replies.set(number, `I could not find the quest this is about. The text needs a line such as \`Quest: tool-well-log\`; every quest's page at ${site}/work/ has links that fill it in.`);
      continue;
    }
    if (!quest) continue;
    const trusted = isOn(quest.id, r.author.id) || steward(r.author.login);

    if (r.report === "blocker") {
      if (!open) replies.set(number, "Closed, so this no longer holds the quest up.");
      else if (trusted) {
        at(quest.id).blocked.push(r);
        replies.set(number, `${link(quest)} now shows as stuck and goes to the top of the list, so that someone can help. Close this issue when you can go on.`);
      } else replies.set(number, `Thank you. Only someone who has claimed ${link(quest)} can mark it as stuck, so its status stays as it is. A steward will read this.`);
    }

    if (r.report === "build") {
      const kept = (quest.builds ?? []).find((b) => b.issue === url);
      const repo = addressIn(r.fields.repo);
      const place = placeIn(r.fields.place);
      const hex = cellIn(r.fields.place);
      const problem = !repo
        ? "I could not find the address of a repository. Please edit the issue and put it under “Repository”, starting with `https://`."
        : (repoProblems[number] ?? null);
      const said = verdict(r.issue);
      if (kept && r.issue.labels.includes(ACCEPTED)) {
        // Accepted once: it stays as it was, whatever the issue says now.
        at(quest.id).builds.push(kept);
        replies.set(number, `This build is part of ${link(quest)}. Thank you: the next place can start from your work.`);
      } else if (said === "yes" && repo && !problem) {
        at(quest.id).builds.push({ repo, ...(place ? { place } : {}), ...(hex ? { hex } : {}), by: r.author.login, reportedAt: createdAt.slice(0, 10), issue: url });
        replies.set(number, `This build is part of ${link(quest)}. Thank you: the next place can start from your work.`);
      } else if (!open) {
        replies.set(number, "Closed before it was accepted, so it is not in the plan.");
      } else if (said === "changed") {
        replies.set(number, CHANGED);
      } else if (problem) {
        replies.set(number, problem);
      } else {
        if (trusted) at(quest.id).review.push(r);
        const noPlace =
          (place ? "" : " I could not read a place; add a town or region if you want the site to name it.") +
          (hex ? "" : " To put it on the map, add the town's coordinates after its name, such as `45.07, 7.69`: never those of a house.");
        replies.set(
          number,
          (trusted
            ? `${link(quest)} now shows as built and waiting to be tried. When people who did not build it have used it, a steward adds the label \`${ACCEPTED}\`, and the build joins the plan.`
            : `Thank you. A steward will look at it, because this build comes from someone who had not claimed ${link(quest)}.`) + noPlace,
        );
      }
    }

    if ((r.report === "tried" || r.report === "offer") && open) {
      const people = at(quest.id).people.filter((p) => p.author.id !== r.author.id).map((p) => `@${p.author.login}`);
      replies.set(
        number,
        people.length
          ? `Thank you. ${listed(people)}, this is for you: ${r.report === "tried" ? "someone tried" : "someone offers help with"} ${link(quest)}.`
          : `Thank you. Nobody holds ${link(quest)} at the moment, so a steward will read this.`,
      );
    }
  }

  // ── Proposals ──
  /** @type {Proposed[]} */
  const proposed = [];
  for (const { report, subject, issue, fields } of reports) {
    if (report !== "propose") continue;
    const id = `proposal-${issue.number}`;
    const known = byId.get(id);
    const said = verdict(issue);
    const track = TRACK_LABELS.filter((t) => issue.labels.includes(t));
    if (known) replies.set(issue.number, `This is now a quest: ${link(known)}. Changes to it are made in the holon, not here.`);
    else if (!issue.open) replies.set(issue.number, "Closed before it was accepted, so it is not in the plan.");
    else if (!subject || !fields.missing) replies.set(issue.number, "Please give it a name after “Proposal:” in the title, and say what is missing and who needs it.");
    else if (said === "changed") replies.set(issue.number, CHANGED);
    else if (said === "no") replies.set(issue.number, `Thank you. A steward will read this. If it fits, they add the label \`${ACCEPTED}\` and it becomes a quest that anyone can claim.`);
    else if (track.length !== 1) replies.set(issue.number, `Accepted. It becomes a quest once it has exactly one of the labels ${listed(TRACK_LABELS.map((t) => `\`${t}\``)).replace(" and ", " or ")}, which say what kind of work it is.`);
    else {
      const title = subject.slice(0, 100);
      proposed.push({
        id,
        title,
        category: track[0],
        description:
          fields.missing.slice(0, 2000) +
          (fields.needs ? `\n\n**It needs**\n\n${fields.needs.slice(0, 1000)}` : "") +
          (fields.done ? `\n\n**Done when**\n\n${fields.done.slice(0, 1000)}` : ""),
        issue: issue.url,
      });
      replies.set(issue.number, `This is now a quest: ${link({ id, title })}. Changes to it are made in the holon, not here.`);
    }
  }

  // ── What each quest should say ──
  /** @type {RawQuest[]} */
  const changed = [];
  const isOurs = (/** @type {string | null | undefined} */ url) => !!url?.startsWith(`${repository}/issues/`);
  for (const quest of quests) {
    const { people, blocked, review, builds } = at(String(quest.id));
    // A status someone set in the holon since the last run is theirs, and is the new starting point.
    const now = quest.workflowStatus ?? "open";
    const base = quest.bridge && quest.bridge.to === now ? quest.bridge.from : now;
    const status =
      base === "done" ? base : builds.length ? "done" : blocked.length ? "blocked" : review.length ? "review" : people.length && base === "open" ? "claimed" : base;

    const theirs = (quest.participants ?? []).filter((p) => !String(p?.id ?? "").startsWith(FROM_GITHUB));
    const own = (quest.builds ?? []).filter((b) => !isOurs(b.issue));
    // A quest that began as a proposal keeps the link to it.
    const ownLink = isOurs(quest.issue) && !String(quest.id).startsWith("proposal-") ? null : quest.issue;
    const next = {
      workflowStatus: status,
      bridge: status === base ? null : { from: base, to: status },
      participants: [...theirs, ...people.map(({ author }) => ({ id: `${FROM_GITHUB}${author.id}`, username: author.login }))],
      builds: [...own, ...builds],
      issue: ownLink ?? (blocked[0] ?? review[0] ?? people[0])?.issue.url ?? null,
    };
    const before = {
      workflowStatus: now,
      bridge: quest.bridge ?? null,
      participants: quest.participants ?? [],
      builds: quest.builds ?? [],
      issue: quest.issue ?? null,
    };
    if (!same(next, before)) changed.push({ ...quest, ...next });

    for (const { issue, author } of people) {
      const others = people.filter((p) => p.author.id !== author.id).map((p) => `@${p.author.login} (#${p.issue.number})`);
      replies.set(
        issue.number,
        `You are on ${link(quest)}. The plan now shows your GitHub name; nothing else you wrote here is copied.` +
          (others.length ? ` Also on it: ${listed(others)}.` : "") +
          "\n\nWhen it works, report the build from the quest's page. If you get stuck, report that from the same page. If you stop, close this issue, so that someone else can take it.",
      );
    }
  }

  return { changed, proposed, replies: [...replies].map(([number, text]) => ({ number, text })) };
}
