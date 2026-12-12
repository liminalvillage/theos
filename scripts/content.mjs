// Fetches the site's text and images into content/.
//
// They are written in the GitBook at docs.theos.io, which GitBook keeps in
// step with the repository below. Every `pnpm dev` and `pnpm build` runs this
// first, so the site is always built from the latest published text.

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REPO = "https://github.com/liminalvillage/theosdocs.git";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIR = fileURLToPath(new URL("../content", import.meta.url));

const git = (cwd, ...args) =>
  execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

if (!existsSync(`${DIR}/.git`)) {
  git(ROOT, "clone", "--quiet", REPO, "content");
  console.log(`content/ fetched from ${REPO}`);
} else {
  const branch = git(DIR, "rev-parse", "--abbrev-ref", "HEAD");
  const edited = git(DIR, "status", "--porcelain") !== "";
  if (branch !== "main" || edited) {
    // Someone is drafting here: build from their copy and leave it untouched.
    const why = edited ? `has uncommitted edits on "${branch}"` : `is on the branch "${branch}"`;
    console.log(`content/ ${why}, so it was left as it is.`);
  } else {
    try {
      git(DIR, "pull", "--ff-only", "--quiet");
      console.log("content/ is up to date with the GitBook.");
    } catch {
      console.warn("Could not reach GitHub. Building from the copy already in content/.");
    }
  }
}
