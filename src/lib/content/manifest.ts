// The site's name and where its sources live. The text itself is written in
// the GitBook at docs.theos.io and fetched into content/ (scripts/content.mjs).

export const REPO = "https://github.com/liminalvillage/theoswebsite";
export const DOCS_REPO = "https://github.com/liminalvillage/theosdocs";
export const PAPER = "/Prosocial.pdf";

export const SITE = {
  name: "THΞOS",
  title: "The Holonic Earth Operating System",
  // Shown under the name on the home page.
  description:
    "THΞOS is an open source proposal for an operating system for the planet we share: a small set of rules by which people could make together everything we will ever need, within what the Earth can renew. None of it runs yet. The first pieces are small enough to build in a weekend.",
  // For search results and link previews, which cut a long text short.
  meta: "An open source proposal, not yet built, for a small set of rules by which people could make together everything we need, within what the Earth can renew.",
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const roman = (n: number): string => ROMAN[n - 1] ?? String(n);

/** Where a page of the GitBook can be edited; `path` is the page's file, as in SUMMARY.md. */
export const editUrl = (path: string): string => `${DOCS_REPO}/edit/main/protocol/${path}`;
