// Draws each diagram in src/lib/figures as an SVG file of its own, into the
// GitBook's assets in content/. The GitBook shows that file; this site sees
// its name (figure-<name>.svg) and draws the live diagram in its place.
//
// Run `pnpm figures` after changing a diagram, then commit the files in content/.

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = `${ROOT}content/protocol/.gitbook/assets`;

// The day palette of src/app.css, written out because a file on its own
// cannot read the page's variables.
const PALETTE = {
  "--paper": "#f8f4ea",
  "--ink": "#231c3a",
  "--ink-soft": "#4a4163",
  "--muted": "#5a5172",
  "--accent": "#6a3fa6",
  "--second": "#966e1e",
  "--font": '"EB Garamond", Garamond, "Times New Roman", Times, serif',
};
const MARGIN = 20;
const WIDTH = 720;

// The diagrams' rules are the last section of app.css, each starting ".figure".
const sheet = readFileSync(`${ROOT}src/app.css`, "utf8").split("Diagrams (src/lib/figures)")[1];
const css = [...sheet.matchAll(/\.figure ([^{}]+)\{([^{}]+)\}/g)]
  .filter(([, selector]) => !/^(svg|figcaption)\b/.test(selector.trim()))
  .map(([, selector, rules]) => {
    const body = rules
      .replace(/var\((--[a-z-]+)\)/g, (_, name) => PALETTE[name])
      .replace(/color-mix\(in srgb, (#\w+) (\d+)%, transparent\)/g, "$1; fill-opacity: 0.$2")
      .replace(/\s+/g, " ")
      .trim();
    // ":is(a, b)" written out as "a, b", for renderers older than browsers.
    return `${selector.trim().replace(/^:is\((.+)\)$/, "$1")} { ${body} }`;
  })
  .join("\n");

const vite = await createServer({
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true },
});
try {
  const { render } = await vite.ssrLoadModule("svelte/server");
  const { FIGURES } = await vite.ssrLoadModule("/src/lib/figures/index.ts");
  const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

  for (const [name, figure] of Object.entries(FIGURES)) {
    const drawn = render(figure.component).body.replace(/<!--.*?-->/g, "");
    const [, w, h, inner] = drawn.match(/<svg viewBox="0 0 (\d+) (\d+)"[^>]*>([\s\S]*)<\/svg>/);
    const width = Number(w) + MARGIN * 2;
    const height = Number(h) + MARGIN * 2;
    const svg = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-MARGIN} ${-MARGIN} ${width} ${height}" width="${WIDTH}" height="${Math.round((WIDTH * height) / width)}" role="img">`,
      `<title>${escape(figure.alt)}</title>`,
      `<style>\n${css}\n</style>`,
      `<rect x="${-MARGIN}" y="${-MARGIN}" width="${width}" height="${height}" rx="10" fill="${PALETTE["--paper"]}"/>`,
      inner.trim(),
      "</svg>",
      "",
    ].join("\n");
    writeFileSync(`${OUT}/figure-${name}.svg`, svg);
    console.log(`figure-${name}.svg`);
  }
} finally {
  await vite.close();
}
