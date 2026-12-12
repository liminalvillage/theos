// The diagrams. The GitBook places one by showing the image figure-<name>.svg,
// which `pnpm figures` draws from the component of the same name.
export const FIGURE_NAMES = [
  "peers",
  "loop",
  "food-web",
  "needs",
  "reward",
  "recipes",
  "price",
  "reserve",
  "boundary",
  "holons",
  "cradle",
] as const;

export type FigureName = (typeof FIGURE_NAMES)[number];

/** One stretch of a rendered page: running text, or a diagram. */
export type Part = { html: string } | { figure: FigureName; caption?: string };
