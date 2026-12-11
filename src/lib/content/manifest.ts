// The site's table of contents. Each entry's text lives beside this file as
// markdown: chapters/<slug>.md and sectors/<slug>.md.

export const REPO = "https://github.com/liminalvillage/theoswebsite";
export const PAPER = "/Prosocial.pdf";

export const SITE = {
  name: "THΞOS",
  title: "The Holonic Earth Operating System",
  description:
    "THΞOS is an open source proposal for a novel social coordination protocol which moves beyond blockchains and conventional scarcity economics to create an holistic behavioural system for humanity, aligned with planetary boundaries.",
};

/** The proposal, in reading order. */
export const CHAPTERS = [
  { slug: "introduction", title: "Introduction" },
  { slug: "objectives", title: "The Objectives" },
  { slug: "food-web", title: "The Food Web" },
  { slug: "needs-driven-economy", title: "Needs-driven Economy" },
  { slug: "prosocial-incentives", title: "Prosocial Incentives" },
  { slug: "resource-ecology", title: "Resource Ecology" },
  { slug: "resource-based-economy", title: "Resource-Based Economy" },
  { slug: "regeneration", title: "Regeneration" },
  { slug: "planetary-boundaries", title: "Planetary Boundaries" },
  { slug: "transition", title: "The Transition" },
] as const;

/** The twelve sectors, clockwise from the top of the wheel. */
export const SECTORS = [
  { slug: "community-and-resilience", title: "Community & Resilience" },
  { slug: "governance-and-institutions", title: "Governance & Institutions" },
  { slug: "economy-and-wealth", title: "Economy & Wealth" },
  { slug: "habitat-and-infrastructure", title: "Habitat & Infrastructure" },
  { slug: "water-availability", title: "Water Availability" },
  { slug: "ecosystem-services", title: "Ecosystem Services" },
  { slug: "climate-change-intensity", title: "Climate Change Intensity" },
  { slug: "energy-and-earth-resources", title: "Energy & Earth Resources" },
  { slug: "business-and-trade", title: "Business & Trade" },
  { slug: "food-and-agriculture", title: "Food & Agriculture" },
  { slug: "cultural-values-and-worldviews", title: "Cultural Values & Worldviews" },
  { slug: "health-and-wellbeing", title: "Health & Wellbeing" },
] as const;

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const roman = (n: number): string => ROMAN[n - 1] ?? String(n);

export const editUrl = (path: string): string => `${REPO}/edit/main/src/lib/content/${path}`;
