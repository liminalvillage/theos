// Reads the markdown that GitBook writes to its repository: the table of
// contents, a page's front matter, and GitBook's own tags, which are turned
// into plain markdown here. Nothing in this file touches the disk.

export type Group = { title: string; pages: { title: string; path: string }[] };

/** SUMMARY.md: the groups of the table of contents and the pages in each. */
export function parseSummary(text: string): Group[] {
  const groups: Group[] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const heading = line.match(/^##\s+(.+)$/);
    if (heading) {
      const title = heading[1].replace(/<[^>]+>/g, "").trim();
      groups.push({ title, pages: [] });
      continue;
    }
    const item = line.match(/^[*-]\s+\[(.+?)\]\((.+?)\)$/);
    if (item) {
      if (groups.length === 0) groups.push({ title: "", pages: [] });
      groups[groups.length - 1].pages.push({ title: item[1], path: item[2] });
    }
  }
  return groups.filter((g) => g.pages.length > 0);
}

/** "Cultural Values & Worldviews" becomes "cultural-values-and-worldviews". */
export const slugify = (title: string): string =>
  title
    .toLowerCase()
    .replace(/&/g, " and ")
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/^the-/, "");

/** A page's front matter and its text, without the title line GitBook repeats. */
export function parsePage(text: string): { description: string; body: string } {
  let body = text.replace(/\r\n/g, "\n");
  let description = "";
  const front = body.match(/^---\n([\s\S]*?)\n---\n?/);
  if (front) {
    body = body.slice(front[0].length);
    const lines = front[1].split("\n");
    const at = lines.findIndex((l) => /^description:/.test(l));
    if (at !== -1) {
      const first = lines[at].replace(/^description:\s*/, "");
      const folded: string[] = /^[>|][+-]?$/.test(first) ? [] : [first];
      // A long description continues on the indented lines beneath it.
      for (let i = at + 1; i < lines.length && /^\s+\S/.test(lines[i]); i++) {
        folded.push(lines[i].trim());
      }
      description = folded
        .join(" ")
        .trim()
        .replace(/^(['"])(.*)\1$/, "$2");
    }
  }
  body = body.replace(/^\s*#\s+.+\n?/, "");
  return { description, body: body.trim() };
}

const attribute = (tag: string, name: string): string =>
  tag.match(new RegExp(`${name}="([^"]*)"`))?.[1] ?? "";

const strip = (html: string): string =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** One piece of a page: running markdown, or an image standing on its own. */
export type Block = { markdown: string } | { image: string; caption: string; alt: string };

const IMAGE_LINE = /^!\[([^\]]*)\]\((<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)(?:<br\s*\/?>)?$/;
const FIGURE_LINE =
  /^<figure><img src="([^"]*)" alt="([^"]*)"[^>]*>(?:<figcaption>([\s\S]*?)<\/figcaption>)?<\/figure>$/;

const unbracket = (target: string): string => target.replace(/^<(.*)>$/, "$1");

/**
 * Turns GitBook's tags into plain markdown, and lifts out each image that
 * stands on a line of its own so the page can decide how to show it.
 */
export function blocks(body: string): Block[] {
  const out: Block[] = [];
  let running: string[] = [];
  const flush = () => {
    const markdown = running.join("\n").trim();
    if (markdown) out.push({ markdown });
    running = [];
  };

  let hint = false;
  let fenced = false;
  let file: { src: string; label: string[] } | null = null;

  for (const raw of body.split("\n")) {
    // Code is copied as it stands.
    if (/^\s*```/.test(raw)) fenced = !fenced;
    if (fenced || /^\s*```/.test(raw)) {
      running.push(hint ? `> ${raw}` : raw);
      continue;
    }
    const line = raw.replace(/&#x20;/g, " ").trimEnd();
    const tag = line.trim().match(/^\{%\s*(\w+)\s*(.*?)\s*%\}$/);

    if (file) {
      if (tag?.[1] === "endfile") {
        const name = decodeURIComponent(file.src.split("/").pop() ?? "").replace(/\.\w+$/, "");
        const label = file.label.join(" ").trim() || name;
        const kind = file.src.match(/\.(\w+)$/)?.[1].toUpperCase();
        running.push(`[${label}${kind ? ` (${kind})` : ""}](<${file.src}>)`);
        file = null;
      } else if (line.trim()) {
        file.label.push(line.trim());
      }
      continue;
    }

    if (tag) {
      const [, name, rest] = tag;
      if (name === "hint") hint = true;
      else if (name === "endhint") hint = false;
      else if (name === "file") file = { src: attribute(rest, "src"), label: [] };
      else if (name === "embed") running.push(`<${attribute(rest, "url")}>`);
      // Other tags (code, tabs, columns…) only wrap text: the text is kept.
      continue;
    }

    const figure = line.trim().match(FIGURE_LINE);
    const image = line.trim().match(IMAGE_LINE);
    if (figure || image) {
      flush();
      out.push(
        figure
          ? { image: figure[1], alt: figure[2], caption: strip(figure[3] ?? "") }
          : { image: unbracket(image![2]), alt: image![1], caption: "" },
      );
      continue;
    }

    running.push(hint ? `> ${line}` : line);
  }
  flush();
  return out;
}

const LINK = /\]\((<[^>]+>|[^)\s]+)((?:\s+"[^"]*")?)\)/g;
const ABSOLUTE = /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i;

/** Rewrites every relative link and image address in a piece of markdown. */
export const relink = (markdown: string, resolve: (target: string) => string): string =>
  markdown.replace(LINK, (whole, target: string, title: string) => {
    const address = unbracket(target);
    if (ABSOLUTE.test(address)) return whole;
    return `](<${resolve(address)}>${title})`;
  });

/** Resolves "../a/b.md" against the folder of the page that links to it. */
export function join(from: string, target: string): string {
  const parts = from.split("/").slice(0, -1);
  for (const step of target.split("/")) {
    if (step === "..") parts.pop();
    else if (step !== "." && step !== "") parts.push(step);
  }
  return parts.join("/");
}

// What keeps its straight quotes: code, a link that shows its own address, and tags with their attributes.
const QUOTES = /(<(pre|code)\b[\s\S]*?<\/\2>|<a\b[^>]*>https?:[^<]*|<[^>]*>)|&quot;|&#39;|["']/g;
const INLINE = /^<\/?(?:a|b|code|del|em|i|img|s|span|strong|sub|sup)\b/;

/**
 * Curly quotes and apostrophes, in plain text or in rendered HTML. A quote
 * opens at the start of a block and after a space, a dash or a bracket. The
 * tags inside a line do not count: in "<em>Yes</em>" the second still closes.
 */
export function curly(text: string): string {
  let end = 0;
  let before = " ";
  return text.replace(QUOTES, (found, kept: string | undefined, _tag, offset: number) => {
    if (offset > end) before = text[offset - 1];
    end = offset + found.length;
    if (kept) {
      if (!INLINE.test(kept)) before = " ";
      // Code, or an address: a quote after it closes.
      else if (!kept.endsWith(">") || kept.startsWith("<code")) before = "x";
      return kept;
    }
    const opens = /[\s([{\u2013\u2014\u201c\u2018]/.test(before);
    if (found === '"' || found === "&quot;") before = opens ? "\u201c" : "\u201d";
    // Before a number it stands for what is left out, as in the ’60s.
    else before = opens && !/\d/.test(text[end] ?? "") ? "\u2018" : "\u2019";
    return before;
  });
}
