// The site's name and where its sources live. The text itself is written in
// the GitBook at docs.theos.io and fetched into content/ (scripts/content.mjs).

export const REPO = "https://github.com/liminalvillage/theos";
export const DOCS_REPO = "https://github.com/liminalvillage/theosdocs";
export const PAPER = "/Prosocial.pdf";
/** The Holons MCP server members connect an AI assistant to, and the sign-in it uses. */
export const MCP_URL = "https://mcp.holons.io/mcp";
export const HOLONS_ID_URL = "https://id.holons.io";

export const SITE = {
  name: "THΞOS",
  title: "The Holonic Earth Operating System",
  // Shown under the name on the home page.
  description:
    "THΞOS is an open source proposal for a fractal operating system for the planet we share: a small set of rules by which people could make together everything we will ever need, within what the Earth can renew. You are invited to bring your piece.",
  // What every quest and project is held against, as it is told to assistants.
  purpose: "People make together everything they need, within what the Earth can renew.",
  // For search results and link previews, which cut a long text short.
  meta: "An open source proposal for a fractal operating system for the planet: a small set of rules by which people could make together everything we need, within what the Earth can renew.",
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const roman = (n: number): string => ROMAN[n - 1] ?? String(n);

/** Where a page of the GitBook can be edited; `path` is the page's file, as in SUMMARY.md. */
export const editUrl = (path: string): string => `${DOCS_REPO}/edit/main/protocol/${path}`;
