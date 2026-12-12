// Serves the images and files the text refers to, straight from the GitBook's
// assets in content/. Only those a page links to end up in the built site.

import { error } from "@sveltejs/kit";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const prerender = true;

const ASSETS = join(process.cwd(), "content/protocol/.gitbook/assets");

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  pdf: "application/pdf",
};

export const GET = async ({ params }) => {
  const name = params.file;
  const type = TYPES[name.split(".").pop()?.toLowerCase() ?? ""];
  if (!type || name.includes("/") || name.includes("\\") || name.startsWith(".")) {
    error(404, "There is no such file");
  }
  const body = await readFile(join(ASSETS, name)).catch(() => null);
  if (!body) error(404, "There is no such file");
  return new Response(new Uint8Array(body), { headers: { "content-type": type } });
};
