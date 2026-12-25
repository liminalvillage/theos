// Carries the issues of the GitBook's repository into the THΞOS holon.
//
//   node scripts/bridge.mjs            prints what it would do
//   node scripts/bridge.mjs --write    writes to the holon, answers the issues,
//                                      and has the site rebuilt if something changed
//
// The workflow .github/workflows/bridge.yml in that repository runs it when an
// issue changes and once a day. What passes and what waits for a steward is
// decided in src/lib/work/bridge.js.
//
// Needs, in the environment:
//   GITHUB_TOKEN, GITHUB_REPOSITORY   to read the issues and answer them
//   THEOS_HOLON                       the holon the quests are in
//   HOLOSPHERE_NSEC                   with --write: the bridge's own key, seated
//                                     as a member; never the founding key
//   STEWARDS                          GitHub names whose "accepted" counts
//   SITE_URL                          the site's address, for links in answers
//   NETLIFY_BUILD_HOOK                optional: rebuilds the site

import { createTask } from "@holons/core/tasks";
import { ACCEPTED, addressIn, plan, same } from "../src/lib/work/bridge.js";
import { readReport } from "../src/lib/work/reports.js";
import { connect, finish, flag, sleep } from "./holons.mjs";

const need = (name) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name}.`);
  return value;
};
const write = flag("write");
const token = need("GITHUB_TOKEN");
const repository = need("GITHUB_REPOSITORY");
const holon = need("THEOS_HOLON");
const site = need("SITE_URL").replace(/\/$/, "");
const stewards = need("STEWARDS").split(",").map((s) => s.trim()).filter(Boolean);
const api = process.env.GITHUB_API_URL ?? "https://api.github.com";
const graphql = process.env.GITHUB_GRAPHQL_URL ?? "https://api.github.com/graphql";
/** Marks the one comment on each issue that the bridge keeps up to date. */
const MARK = "<!-- theos-bridge -->";

async function github(url, { method = "GET", body, missing } = {}) {
  const res = await fetch(url, {
    method,
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "theos-bridge" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  if (missing && res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub answered ${res.status} to ${method} ${new URL(url).pathname}.`);
  return res.json();
}

const ISSUES = `query($owner: String!, $name: String!, $after: String) {
  repository(owner: $owner, name: $name) {
    issues(first: 50, after: $after, orderBy: { field: CREATED_AT, direction: ASC }) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number title body url state createdAt lastEditedAt
        author { login ... on User { databaseId } }
        labels(first: 30) { nodes { name } }
        labeled: timelineItems(last: 30, itemTypes: [LABELED_EVENT]) { nodes { ... on LabeledEvent { createdAt actor { login } label { name } } } }
        renamed: timelineItems(last: 1, itemTypes: [RENAMED_TITLE_EVENT]) { nodes { ... on RenamedTitleEvent { createdAt } } }
        comments(first: 50) { nodes { databaseId body viewerDidAuthor } }
      }
    }
  }
}`;

/** Every issue, with the bridge's own answer to it if there is one. */
async function readIssues() {
  const [owner, name] = repository.split("/");
  const all = [];
  for (let after = null; ; ) {
    const { data, errors } = await github(graphql, { method: "POST", body: { query: ISSUES, variables: { owner, name, after } } });
    if (errors?.length || !data?.repository) throw new Error(`GitHub could not list the issues: ${errors?.[0]?.message ?? "no such repository"}.`);
    const { nodes, pageInfo } = data.repository.issues;
    for (const n of nodes) {
      const label = n.labeled.nodes.filter((e) => e.label?.name === ACCEPTED).at(-1);
      all.push({
        number: n.number,
        title: n.title,
        body: n.body,
        url: n.url,
        open: n.state === "OPEN",
        createdAt: n.createdAt,
        author: n.author?.databaseId ? { id: n.author.databaseId, login: n.author.login } : null,
        labels: n.labels.nodes.map((l) => l.name),
        editedAt: [n.lastEditedAt, n.renamed.nodes[0]?.createdAt].filter(Boolean).sort().at(-1) ?? null,
        accepted: label ? { at: label.createdAt, by: label.actor?.login ?? "" } : null,
        answer: n.comments.nodes.find((c) => c.viewerDidAuthor && c.body.includes(MARK)) ?? null,
      });
    }
    if (!pageInfo.hasNextPage) return all;
    after = pageInfo.endCursor;
  }
}

/** What stops others from using a reported repository; only GitHub's own can be checked. */
async function repoProblem(issue) {
  const read = readReport(issue);
  if (read?.report !== "build" || !issue.open) return null;
  const address = addressIn(read.fields.repo);
  const [, owner, name] = address?.match(/^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)/) ?? [];
  if (!owner) return null;
  const repo = await github(`${api}/repos/${owner}/${name.replace(/\.git$/, "")}`, { missing: true });
  if (!repo || repo.private) return "I could not open that repository. Please check the address, and that the repository is public.";
  if (!repo.license) return "That repository has no licence yet, so nobody else may use it. Please add an open source licence, then edit this issue so that I look again.";
  return null;
}

const issues = await readIssues();
const repoProblems = {};
for (const issue of issues) repoProblems[issue.number] = await repoProblem(issue);

/** Reads with a throwaway key, so what comes back is what any reader of the relays sees. */
async function readQuests() {
  const { createHoloSphere, resolveRelays } = await import("@holons/core/holosphere");
  const hs = await createHoloSphere({
    appName: process.env.HOLONS_APP ?? "Holons",
    relays: resolveRelays(process.env.HOLOSPHERE_RELAYS),
    awaitReady: true,
  });
  const quests = ((await hs.getAll(holon, "quests")) ?? []).filter((q) => q?.id && !q._deleted);
  await hs.close();
  if (!quests.length) throw new Error(`The holon ${holon} has no quests, or the relays did not answer. Nothing was written.`);
  return quests;
}

const { changed, proposed, replies } = plan(issues, await readQuests(), {
  repo: `https://github.com/${repository}`,
  stewards,
  site,
  repoProblems,
});
// An issue closed before it was ever answered needs no answer now.
const answers = replies.flatMap(({ number, text }) => {
  const { open, answer } = issues.find((i) => i.number === number);
  const body = `${text}\n\n${MARK}`;
  return (open || answer) && answer?.body !== body ? [{ number, body, answer }] : [];
});

for (const q of changed) console.log(`quest   ${q.id}: ${q.workflowStatus}, ${q.participants.length} on it, ${q.builds.length} builds`);
for (const q of proposed) console.log(`new     ${q.id} (${q.category})`);
for (const a of answers) console.log(`answer  #${a.number}`);
if (!changed.length && !proposed.length && !answers.length) console.log("The holon and the issues agree.");
if (!write) {
  console.log("\nNothing was written: pass --write.");
  process.exit(0);
}

if (changed.length || proposed.length) {
  const hs = await connect();
  const { myHolonRole } = await import("@holons/core/protocol");
  const role = await myHolonRole(hs, holon);
  if (!role) throw new Error(`The bridge's key is not a member of ${holon}, so nothing it writes would count.`);
  // A key kept on GitHub should not be able to speak for the holon.
  if (role === "admin") throw new Error("This key speaks for the holon. Give the bridge a key of its own, seated as a member.");
  const made = proposed.map(({ id, title, category, description, issue }) => ({
    ...createTask({ holonId: holon, initiator: { id: "theos-bridge", username: "theos" }, title, type: "quest", category, dependencies: [], now: Date.now() }),
    id,
    description,
    issue,
    priority: "medium",
    workflowStatus: "open",
    builds: [],
  }));
  for (const quest of [...changed, ...made]) {
    await hs.put(holon, "quests", quest);
    await sleep(250); // Part of the stopgap in finish().
  }
  await finish(hs);

  // The answers say what the plan shows, so first see that it does.
  const now = new Map((await readQuests()).map((q) => [String(q.id), q]));
  const lost = [...changed, ...made].filter((q) => {
    const there = now.get(String(q.id));
    return !there || !["workflowStatus", "participants", "builds"].every((k) => same(there[k], q[k]));
  });
  if (lost.length) throw new Error(`The relays do not show the change to ${lost.map((q) => q.id).join(", ")}. The next run tries again.`);
}

for (const { number, body, answer } of answers) {
  await (answer
    ? github(`${api}/repos/${repository}/issues/comments/${answer.databaseId}`, { method: "PATCH", body: { body } })
    : github(`${api}/repos/${repository}/issues/${number}/comments`, { method: "POST", body: { body } }));
}

// Once a day it is rebuilt in any case: members also change quests in the holon itself.
const hook = process.env.NETLIFY_BUILD_HOOK?.trim();
if (hook && (changed.length || proposed.length || flag("rebuild"))) {
  const res = await fetch(hook, { method: "POST", body: "{}", signal: AbortSignal.timeout(20_000) });
  console.log(res.ok ? "The site is being rebuilt." : `The site was not rebuilt: Netlify answered ${res.status}.`);
  if (!res.ok) process.exitCode = 1;
}
process.exit();
