// Builds the site's pages from the GitBook in content/ (see scripts/content.mjs).
// Titles and order come from its SUMMARY.md, each page's text from its file.
// Server-only, so the markdown parser never ships to the browser.

import { existsSync, readFileSync } from "node:fs";
import { marked } from "marked";
import { editUrl, roman } from "$lib/content/manifest";
import { FIGURE_NAMES, type FigureName, type Part } from "$lib/figures/names";
import { blocks, curly, join, parsePage, parseSummary, relink, slugify } from "./gitbook";

const ROOT = "/content/protocol/";
const ASSETS = ".gitbook/assets/";

const files: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob("/content/protocol/**/*.md", { query: "?raw", import: "default", eager: true }),
  ).map(([path, text]) => [path.slice(ROOT.length), String(text)]),
);

const file = (path: string): string => {
  if (!(path in files)) {
    throw new Error(
      `The GitBook has no "${path}". If content/ is missing, run "pnpm content" to fetch it.`,
    );
  }
  return files[path];
};

// The first group of the table of contents is the proposal. The second opens
// with the essay on slicing the pie, followed by the sectors themselves.
const [proposal, lenses] = parseSummary(file("SUMMARY.md"));
if (!proposal || !lenses) throw new Error("SUMMARY.md should list the proposal, then the sectors.");

const entry = (page: { title: string; path: string }) => ({
  title: page.title,
  slug: slugify(page.title),
  path: page.path,
});
const CHAPTERS = proposal.pages.map(entry);
const ESSAY = lenses.pages[0].path;
const SECTORS = lenses.pages.slice(1).map(entry);

/** Where each page of the GitBook is found on this site. */
const address = new Map<string, string>([
  ...CHAPTERS.map((c) => [c.path, `/#${c.slug}`] as const),
  [ESSAY, "/sectors/"],
  ...SECTORS.map((s) => [s.path, `/sectors/${s.slug}/`] as const),
]);

const decoded = (name: string): string => {
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
};

/** A link or image address written in `from`, as an address on this site. */
function resolve(from: string, target: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(target)) return target;
  const path = join(from, target.replace(/#.*$/, ""));
  if (path.startsWith(ASSETS)) {
    return `/media/${encodeURIComponent(decoded(path.slice(ASSETS.length)))}`;
  }
  return address.get(path) ?? target;
}

/** A diagram is stored in the GitBook as figure-<name>.svg; here it is drawn live. */
function diagram(image: string): FigureName | null {
  const name = image.match(/(?:^|\/)figure-([a-z-]+)\.svg$/)?.[1] as FigureName | undefined;
  return name && FIGURE_NAMES.includes(name) ? name : null;
}

/** The width and height of an image in pixels, read from its first bytes; null for any other file. */
function measure(b: Buffer): [number, number] | null {
  if (b.toString("latin1", 1, 4) === "PNG") return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.toString("latin1", 8, 12) === "WEBP") {
    const kind = b.toString("latin1", 12, 16);
    if (kind === "VP8X") return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (kind === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === "VP8L") return [(b.readUInt32LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >> 14) & 0x3fff) + 1];
  }
  if (b.length > 4 && b.readUInt16BE(0) === 0xffd8) {
    // A JPEG is a row of segments; the one that opens the frame holds its size.
    for (let at = 2; at + 9 < b.length && b[at] === 0xff; at += 2 + b.readUInt16BE(at + 2)) {
      const marker = b[at + 1];
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return [b.readUInt16BE(at + 7), b.readUInt16BE(at + 5)];
      }
    }
  }
  return null;
}

/** The size of an image served from /media/, as attributes, so the page keeps its place while it loads. */
function dimensions(src: string): string {
  const name = decoded(src.match(/^\/media\/([^/]+)$/)?.[1] ?? "");
  const path = `${process.cwd()}${ROOT}${ASSETS}${name}`;
  if (!name || !existsSync(path)) return "";
  const size = measure(readFileSync(path));
  return size ? `width="${size[0]}" height="${size[1]}" ` : "";
}

function html(markdown: string): string {
  const out = marked.parse(markdown, { async: false });
  return curly(out)
    .replace(
      /<p><img (?=src="([^"]*)")/g,
      (_, src: string) => `<p class="plate"><img loading="lazy" decoding="async" ${dimensions(src)}`,
    )
    .replace(/<a href="(https?:)/g, '<a rel="noopener" href="$1');
}

function render(path: string): Part[] {
  const parts: Part[] = [];
  let running: string[] = [];
  const flush = () => {
    if (running.length) parts.push({ html: html(running.join("\n\n")) });
    running = [];
  };
  for (const block of blocks(parsePage(file(path)).body)) {
    if ("markdown" in block) {
      running.push(relink(block.markdown, (target) => resolve(path, target)));
      continue;
    }
    const figure = diagram(block.image);
    if (figure) {
      flush();
      parts.push(block.caption ? { figure, caption: curly(block.caption) } : { figure });
    } else {
      running.push(`![${block.alt || block.caption}](<${resolve(path, block.image)}>)`);
    }
  }
  flush();
  return parts;
}

/** The chapters of the proposal; `summary` is the page's description in the GitBook. */
export const chapters = () =>
  CHAPTERS.map((c, i) => ({
    slug: c.slug,
    title: c.title,
    numeral: roman(i + 1),
    summary: curly(parsePage(file(c.path)).description),
    parts: render(c.path),
  }));

/** The sectors, numbered from 1; `written` is false while a sector's page is empty. */
export const sectors = () =>
  SECTORS.map((s, i) => {
    const page = parsePage(file(s.path));
    return {
      slug: s.slug,
      title: s.title,
      number: i + 1,
      summary: curly(page.description),
      written: page.body.length > 0,
    };
  });

/**
 * A sector's "Build this first" section ends with a "Not built yet" line in
 * the GitBook. The site shows the tool's live status from THΞOS Work in its
 * place (routes/sectors/[slug]), so the line is left out here. Remove it from
 * the GitBook and this can go.
 */
const withoutBuildStatus = (parts: Part[]): Part[] =>
  parts
    .map((p) => ("html" in p ? { html: p.html.replace(/<p>Not built yet:[\s\S]*?<\/p>\n?/g, "") } : p))
    .filter((p) => !("html" in p) || p.html.trim());

export const sector = (slug: string) => {
  const list = sectors();
  const found = list.find((s) => s.slug === slug);
  if (!found) return null;
  const n = list.length;
  const { path } = SECTORS[found.number - 1];
  return {
    ...found,
    parts: found.written ? withoutBuildStatus(render(path)) : [],
    edit: editUrl(path),
    previous: list[(found.number - 2 + n) % n],
    next: list[found.number % n],
  };
};

export const slicingThePie = () => ({
  summary: curly(parsePage(file(ESSAY)).description),
  parts: render(ESSAY),
});

/** Each sector with the file it is written in, for matching quests to sectors. */
export const sectorRefs = () => SECTORS.map((s, i) => ({ path: s.path, slug: s.slug, title: s.title, number: i + 1 }));

/**
 * The whole proposal as Markdown, in reading order, for the files LLMs read.
 * Links point to this site's pages (`origin` + address), and each diagram is
 * replaced by its description, since a reader of plain text cannot see it.
 */
export const sources = (origin: string) =>
  [
    ...CHAPTERS.map((c) => ({ title: c.title, path: c.path, address: `/#${c.slug}` })),
    { title: lenses.pages[0].title, path: ESSAY, address: "/sectors/" },
    ...SECTORS.map((s) => ({ title: s.title, path: s.path, address: `/sectors/${s.slug}/` })),
  ].map((p) => {
    const page = parsePage(file(p.path));
    const absolute = (target: string) => {
      const to = resolve(p.path, target);
      return to.startsWith("/") ? `${origin}${to}` : to;
    };
    const markdown = blocks(page.body)
      .map((block) =>
        "markdown" in block
          ? relink(block.markdown, absolute)
          : `*[Figure: ${[block.caption, block.alt].filter(Boolean).join(" ")}]*`,
      )
      .join("\n\n");
    return { ...p, url: `${origin}${p.address}`, description: page.description, markdown };
  });
