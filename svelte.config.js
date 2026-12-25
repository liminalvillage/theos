import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: [vitePreprocess()],
  kit: {
    // Every page is prerendered to plain HTML; any static host can serve it.
    adapter: adapter({ fallback: "404.html" }),
    prerender: {
      // The navigator's hashes name a place in its picture, not an element.
      handleMissingId: ({ path, message }) => {
        if (path !== "/navigator/") throw new Error(message);
      },
    },
  },
};

export default config;
