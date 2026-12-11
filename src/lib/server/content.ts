// Renders the markdown in src/lib/content at build time. Server-only, so the
// markdown parser never ships to the browser.

import { marked } from "marked";
import { CHAPTERS, SECTORS, roman } from "$lib/content/manifest";

const raw = (glob: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(glob).map(([path, text]) => [
      path.split("/").pop()!.replace(/\.md$/, ""),
      String(text),
    ]),
  );

const chapterText = raw(
  import.meta.glob("../content/chapters/*.md", { query: "?raw", import: "default", eager: true }),
);
const sectorText = raw(
  import.meta.glob("../content/sectors/*.md", { query: "?raw", import: "default", eager: true }),
);

function render(markdown: string): string {
  const html = marked.parse(markdown, { async: false });
  return html
    .replace(/<p><img /g, '<p class="plate"><img loading="lazy" decoding="async" ')
    .replace(/<a href="(https?:)/g, '<a rel="noopener" href="$1');
}

const text = (source: Record<string, string>, slug: string): string => {
  if (!(slug in source)) throw new Error(`No markdown file for "${slug}"`);
  return source[slug];
};

export const chapters = () =>
  CHAPTERS.map((c, i) => ({
    ...c,
    numeral: roman(i + 1),
    html: render(text(chapterText, c.slug)),
  }));

/** The sectors, numbered from 1; `written` is false while a sector's file is empty. */
export const sectors = () =>
  SECTORS.map((s, i) => ({
    ...s,
    number: i + 1,
    written: text(sectorText, s.slug).trim().length > 0,
  }));

export const sector = (slug: string) => {
  const list = sectors();
  const found = list.find((s) => s.slug === slug);
  if (!found) return null;
  const n = list.length;
  return {
    ...found,
    html: found.written ? render(sectorText[slug]) : "",
    previous: list[(found.number - 2 + n) % n],
    next: list[found.number % n],
  };
};

export const slicingThePie = () => render(text(sectorText, "_slicing-the-pie"));
