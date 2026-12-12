// The site's name and where its sources live. The text itself is written in
// the GitBook at docs.theos.io and fetched into content/ (scripts/content.mjs).

export const REPO = "https://github.com/liminalvillage/theoswebsite";
export const DOCS_REPO = "https://github.com/liminalvillage/theosdocs";
export const PAPER = "/Prosocial.pdf";

export const SITE = {
  name: "THΞOS",
  title: "The Holonic Earth Operating System",
  description:
    "THΞOS is an open source proposal for a novel social coordination protocol which moves beyond blockchains and conventional scarcity economics to create an holistic behavioural system for humanity, aligned with planetary boundaries.",
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const roman = (n: number): string => ROMAN[n - 1] ?? String(n);

/** Where a page of the GitBook can be edited; `path` is the page's file, as in SUMMARY.md. */
export const editUrl = (path: string): string => `${DOCS_REPO}/edit/main/protocol/${path}`;
